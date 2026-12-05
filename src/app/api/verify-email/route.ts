import dns from "node:dns/promises";
import { NextResponse } from "next/server";
import { generateFounderEmailPatterns } from "@/lib/emailFinder";
import { isValidPublicDomain } from "@/lib/safety";

function detectMailProvider(mxHosts: string[]): string {
  const joined = mxHosts.join(" ").toLowerCase();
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
  return mxHosts[0] ? `Custom MX (${mxHosts[0]})` : "No MX found";
}

interface DohResponse {
  Answer?: { data: string }[];
}

async function fetchDoh(name: string, type: "MX" | "TXT"): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`,
      { signal: controller.signal }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as DohResponse;
    return (data.Answer ?? []).map((a) => a.data.replace(/^"|"$/g, ""));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      founderName?: string;
      domain?: string;
      teamSizeHint?: "small" | "growth";
    };

    const founderName = body.founderName?.trim() || "Founder";
    const rawDomain = body.domain?.trim() || "";
    const cleanDomain = rawDomain
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .split(":")[0];

    if (!isValidPublicDomain(cleanDomain)) {
      return NextResponse.json(
        { error: "Please provide a valid public startup domain (e.g. sarvam.ai)." },
        { status: 400 }
      );
    }

    const candidates = generateFounderEmailPatterns(
      founderName,
      cleanDomain,
      body.teamSizeHint ?? "small"
    );

    let mxRecords: { exchange: string; priority: number }[] = [];
    let spfRecord: string | null = null;
    let dmarcRecord: string | null = null;
    let dnsError: string | null = null;
    let lookupSource: "node-dns" | "dns-over-https" | "unavailable" = "node-dns";

    try {
      mxRecords = await dns.resolveMx(cleanDomain);
      mxRecords.sort((a, b) => a.priority - b.priority);
    } catch {
      // Fallback to free DNS-over-HTTPS (handles networks blocking raw UDP port 53)
      const dohMx = await fetchDoh(cleanDomain, "MX");
      if (dohMx.length > 0) {
        lookupSource = "dns-over-https";
        mxRecords = dohMx
          .map((line) => {
            const parts = line.trim().split(/\s+/);
            const priority = Number(parts[0]) || 10;
            const exchange = (parts[1] || parts[0] || "").replace(/\.$/, "");
            return { priority, exchange };
          })
          .filter((r) => Boolean(r.exchange))
          .sort((a, b) => a.priority - b.priority);
      } else {
        lookupSource = "unavailable";
        dnsError = "MX lookup failed or timed out";
      }
    }

    try {
      const txtRecords = await dns.resolveTxt(cleanDomain);
      const flat = txtRecords.map((chunks) => chunks.join(""));
      spfRecord = flat.find((r) => r.toLowerCase().startsWith("v=spf1")) ?? null;
    } catch {
      const dohTxt = await fetchDoh(cleanDomain, "TXT");
      spfRecord = dohTxt.find((r) => r.toLowerCase().startsWith("v=spf1")) ?? null;
    }

    try {
      const dmarcTxt = await dns.resolveTxt(`_dmarc.${cleanDomain}`);
      const flat = dmarcTxt.map((chunks) => chunks.join(""));
      dmarcRecord = flat.find((r) => r.toLowerCase().startsWith("v=dmarc1")) ?? null;
    } catch {
      const dohDmarc = await fetchDoh(`_dmarc.${cleanDomain}`, "TXT");
      dmarcRecord = dohDmarc.find((r) => r.toLowerCase().startsWith("v=dmarc1")) ?? null;
    }

    const mxValid = mxRecords.length > 0;
    const provider = detectMailProvider(mxRecords.map((m) => m.exchange));
    const hasCatchAllHint =
      provider === "Google Workspace" || provider === "Microsoft 365";

    const catchAllNote = !mxValid
      ? "No MX records resolved (either domain has no mail server configured or DNS queries are blocked in this environment)."
      : hasCatchAllHint
        ? `Resolved via ${lookupSource}: ${provider} uses catch-all / anti-probe policies that block silent SMTP RCPT TO checks, so pattern scoring + public signal checks are safest.`
        : `Resolved via ${lookupSource}: standard MX host detected.`;

    return NextResponse.json({
      domain: cleanDomain,
      mxValid,
      provider,
      mxRecords: mxRecords.slice(0, 5),
      hasSpf: Boolean(spfRecord),
      spfRecord,
      hasDmarc: Boolean(dmarcRecord),
      dmarcRecord,
      catchAllNote,
      dnsError,
      candidates,
    });
  } catch (err) {
    console.error("Email verification error:", err);
    return NextResponse.json(
      { error: "Failed to verify domain MX records." },
      { status: 500 }
    );
  }
}
