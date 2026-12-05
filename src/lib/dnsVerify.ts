import dns from "node:dns/promises";
import { generateFounderEmailPatterns, type CandidatePattern } from "./emailFinder";
import { isValidPublicDomain } from "./safety";

export type MxConfigStatus =
  | "mx_configured"
  | "null_mx"
  | "no_mx"
  | "dns_timeout";

export interface DnsVerifyResult {
  domain: string;
  domainSyntaxValid: boolean;
  mxStatus: MxConfigStatus;
  mxValid: boolean;
  provider: string;
  mxRecords: { exchange: string; priority: number }[];
  hasSpf: boolean;
  spfRecord: string | null;
  hasDmarc: boolean;
  dmarcRecord: string | null;
  lookupSource: "node-dns" | "dns-over-https" | "unavailable";
  checkedAtIso: string;
  limitationsNote: string;
  dnsError: string | null;
  candidates: CandidatePattern[];
}

export interface DnsDeps {
  resolveMx?: (domain: string) => Promise<{ exchange: string; priority: number }[]>;
  resolveTxt?: (domain: string) => Promise<string[][]>;
  fetchDoh?: (name: string, type: "MX" | "TXT") => Promise<string[]>;
  now?: () => Date;
}

function detectMailProvider(mxHosts: string[]): string {
  const joined = mxHosts.join(" ").toLowerCase();
  if (!mxHosts.length) return "No MX hosts";
  if (joined.includes("google") || joined.includes("gmail") || joined.includes("aspmx")) {
    return "Google Workspace";
  }
  if (joined.includes("outlook") || joined.includes("protection.outlook")) {
    return "Microsoft 365";
  }
  if (joined.includes("zoho")) return "Zoho Mail";
  if (joined.includes("protonmail") || joined.includes("proton.ch")) return "Proton Mail";
  if (joined.includes("fastmail")) return "Fastmail";
  if (joined.includes("amazonses")) return "Amazon SES";
  return `Custom MX (${mxHosts[0]})`;
}

async function defaultFetchDoh(name: string, type: "MX" | "TXT"): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`,
      { signal: controller.signal }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { Answer?: { data: string }[] };
    return (data.Answer ?? []).map((a) => a.data.replace(/^"|"$/g, ""));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export function normalizeCleanDomain(rawDomain: string): string {
  return rawDomain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split(":")[0];
}

export async function verifyDomainDns(
  input: {
    founderName?: string;
    domain?: string;
    teamSizeHint?: "small" | "growth";
  },
  deps: DnsDeps = {}
): Promise<
  | { ok: true; data: DnsVerifyResult }
  | { ok: false; status: number; error: string }
> {
  const founderName = input.founderName?.trim() || "Founder";
  const cleanDomain = normalizeCleanDomain(input.domain || "");

  if (!isValidPublicDomain(cleanDomain)) {
    return {
      ok: false,
      status: 400,
      error: "Provide a valid public domain (e.g. sarvam.ai). IPs and local hostnames are rejected.",
    };
  }

  const resolveMxFn = deps.resolveMx ?? dns.resolveMx;
  const resolveTxtFn = deps.resolveTxt ?? dns.resolveTxt;
  const fetchDohFn = deps.fetchDoh ?? defaultFetchDoh;
  const checkedAtIso = (deps.now ? deps.now() : new Date()).toISOString();

  const candidates = generateFounderEmailPatterns(
    founderName,
    cleanDomain,
    input.teamSizeHint === "growth" ? "growth" : "small"
  );

  let mxRecords: { exchange: string; priority: number }[] = [];
  let spfRecord: string | null = null;
  let dmarcRecord: string | null = null;
  let dnsError: string | null = null;
  let lookupSource: "node-dns" | "dns-over-https" | "unavailable" = "node-dns";
  let nodeMxErrored = false;

  try {
    const rawMx = await resolveMxFn(cleanDomain);
    mxRecords = rawMx
      .map((r) => ({
        priority: Number.isFinite(r.priority) ? r.priority : 10,
        exchange: (r.exchange || "").trim().replace(/\.$/, ""),
      }))
      .sort((a, b) => a.priority - b.priority);
  } catch (err) {
    nodeMxErrored = true;
    const code = err && typeof err === "object" && "code" in err ? String((err as { code: unknown }).code) : "";
    if (code === "ENODATA" || code === "ENOTFOUND") {
      // Confirm with DoH or treat as missing
      const dohMx = await fetchDohFn(cleanDomain, "MX");
      if (dohMx.length > 0) {
        lookupSource = "dns-over-https";
        mxRecords = dohMx
          .map((line) => {
            const parts = line.trim().split(/\s+/);
            const parsedPrio = Number(parts[0]);
            const priority = Number.isFinite(parsedPrio) ? parsedPrio : 10;
            const exchange = (parts[1] ?? "").replace(/\.$/, "");
            return { priority, exchange };
          })
          .sort((a, b) => a.priority - b.priority);
      } else {
        dnsError = `No MX records (${code})`;
      }
    } else {
      const dohMx = await fetchDohFn(cleanDomain, "MX");
      if (dohMx.length > 0) {
        lookupSource = "dns-over-https";
        mxRecords = dohMx
          .map((line) => {
            const parts = line.trim().split(/\s+/);
            const parsedPrio = Number(parts[0]);
            const priority = Number.isFinite(parsedPrio) ? parsedPrio : 10;
            const exchange = (parts[1] ?? "").replace(/\.$/, "");
            return { priority, exchange };
          })
          .sort((a, b) => a.priority - b.priority);
      } else {
        lookupSource = "unavailable";
        dnsError = "DNS MX lookup timed out or failed across both UDP DNS and DoH.";
      }
    }
  }

  // RFC 7505 Null MX check: priority 0 with empty or "." exchange
  const isNullMx =
    mxRecords.length > 0 &&
    mxRecords.every((r) => r.priority === 0 && (r.exchange === "" || r.exchange === "."));

  try {
    const txtRecords = await resolveTxtFn(cleanDomain);
    const flat = txtRecords.map((chunks) => chunks.join(""));
    spfRecord = flat.find((r) => r.toLowerCase().startsWith("v=spf1")) ?? null;
  } catch {
    const dohTxt = await fetchDohFn(cleanDomain, "TXT");
    spfRecord = dohTxt.find((r) => r.toLowerCase().startsWith("v=spf1")) ?? null;
  }

  try {
    const dmarcTxt = await resolveTxtFn(`_dmarc.${cleanDomain}`);
    const flat = dmarcTxt.map((chunks) => chunks.join(""));
    dmarcRecord = flat.find((r) => r.toLowerCase().startsWith("v=dmarc1")) ?? null;
  } catch {
    const dohDmarc = await fetchDohFn(`_dmarc.${cleanDomain}`, "TXT");
    dmarcRecord = dohDmarc.find((r) => r.toLowerCase().startsWith("v=dmarc1")) ?? null;
  }

  const activeMx = isNullMx ? [] : mxRecords.filter((r) => Boolean(r.exchange) && r.exchange !== ".");
  let mxStatus: MxConfigStatus = "no_mx";
  if (isNullMx) mxStatus = "null_mx";
  else if (activeMx.length > 0) mxStatus = "mx_configured";
  else if (nodeMxErrored && lookupSource === "unavailable") mxStatus = "dns_timeout";

  const mxValid = mxStatus === "mx_configured";
  const provider =
    mxStatus === "null_mx"
      ? "Null MX (RFC 7505 — domain explicitly rejects email)"
      : detectMailProvider(activeMx.map((m) => m.exchange));

  let limitationsNote = "";
  if (mxStatus === "mx_configured") {
    limitationsNote =
      "DNS confirms this domain can receive mail, but DNS cannot verify whether any individual founder mailbox exists or whether the domain uses catch-all routing.";
  } else if (mxStatus === "null_mx") {
    limitationsNote =
      "Domain publishes an RFC 7505 Null MX record (0 .), meaning it explicitly does not accept email.";
  } else if (mxStatus === "dns_timeout") {
    limitationsNote =
      "DNS query timed out or network access to resolvers was unavailable; retry later before assuming missing mail config.";
  } else {
    limitationsNote =
      "No active MX records were returned for this domain. It may not have mail hosting configured.";
  }

  return {
    ok: true,
    data: {
      domain: cleanDomain,
      domainSyntaxValid: true,
      mxStatus,
      mxValid,
      provider,
      mxRecords: activeMx.slice(0, 5),
      hasSpf: Boolean(spfRecord),
      spfRecord,
      hasDmarc: Boolean(dmarcRecord),
      dmarcRecord,
      lookupSource,
      checkedAtIso,
      limitationsNote,
      dnsError,
      candidates,
    },
  };
}
