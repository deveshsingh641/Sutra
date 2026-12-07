"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Globe,
  Loader2,
  Search,
  Server,
  ShieldCheck,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import type { DnsVerifyResult } from "@/lib/dnsVerify";

const MX_STATUS_LABELS: Record<
  DnsVerifyResult["mxStatus"],
  { label: string; className: string }
> = {
  mx_configured: {
    label: "MX Configured",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  null_mx: {
    label: "Null MX (Rejects Mail)",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  no_mx: {
    label: "No MX Records",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  dns_timeout: {
    label: "DNS Timeout / Unavailable",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
};

export function EmailLabView() {
  const { rankedFounders, inspectedFounderId, showToast } = useOutreach();

  const initialRecord =
    rankedFounders.find((r) => r.record.id === inspectedFounderId)?.record ??
    rankedFounders[0]?.record;

  const [selectedId, setSelectedId] = useState(initialRecord?.id ?? "");
  const [founderName, setFounderName] = useState(initialRecord?.founderName ?? "");
  const [domain, setDomain] = useState(initialRecord?.domain ?? "");
  const [teamHint, setTeamHint] = useState<"small" | "growth">("small");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DnsVerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lookupSeqRef = useRef(0);

  const runCheck = async (overrideFounderName?: string, overrideDomain?: string, overrideHint?: "small" | "growth") => {
    const seq = ++lookupSeqRef.current;
    const targetName = overrideFounderName ?? founderName;
    const targetDomain = overrideDomain ?? domain;
    const targetHint = overrideHint ?? teamHint;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderName: targetName,
          domain: targetDomain,
          teamSizeHint: targetHint,
        }),
      });
      const data = await res.json();
      if (seq !== lookupSeqRef.current) return;
      if (!res.ok) {
        setError(data.error || "Lookup failed.");
        return;
      }
      setResult(data as DnsVerifyResult);
    } catch {
      if (seq !== lookupSeqRef.current) return;
      setError("Network error while running DNS lookup.");
    } finally {
      if (seq === lookupSeqRef.current) setLoading(false);
    }
  };

  const handleSelectFounder = (id: string) => {
    setSelectedId(id);
    const rec = rankedFounders.find((r) => r.record.id === id)?.record;
    if (rec) {
      setFounderName(rec.founderName);
      setDomain(rec.domain);
      setTeamHint(
        rec.stage === "Pre-Seed / Seed" || rec.stage === "Series A"
          ? "small"
          : "growth"
      );
    }
  };

  const statusMeta = result ? MX_STATUS_LABELS[result.mxStatus] : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
          Domain Infrastructure & Address Conventions
        </p>
        <h1 className="font-editorial text-3xl text-[#14171C]">
          Email Discovery & DNS Configuration Lab
        </h1>
        <p className="text-sm text-[#14171C]/70 mt-1 max-w-3xl">
          Inspects real DNS records (MX, SPF, DMARC) for any public startup domain and lists unverified address syntax conventions. DNS checks verify domain mail routing—they do not confirm individual founder mailboxes.
        </p>
      </div>

      {/* Interactive Lookup Card */}
      <div className="rounded-2xl bg-white border border-black/8 card-elevated p-5 sm:p-6 space-y-5">
        <div className="grid md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label htmlFor="lab-select" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
              Pick from Curated Pool
            </label>
            <select
              id="lab-select"
              name="labFounderSelect"
              value={selectedId}
              onChange={(e) => handleSelectFounder(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-black/10 text-sm bg-white"
            >
              {rankedFounders.map((r) => (
                <option key={r.record.id} value={r.record.id}>
                  {r.record.founderName} — {r.record.startupName} ({r.record.domain})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="lab-founder-name" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
              Founder Name
            </label>
            <input
              id="lab-founder-name"
              name="labFounderName"
              value={founderName}
              onChange={(e) => setFounderName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runCheck()}
              className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="lab-domain" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
              Startup Domain
            </label>
            <input
              id="lab-domain"
              name="labDomain"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runCheck()}
              placeholder="sarvam.ai"
              className="w-full px-3 py-2 rounded-xl border border-black/10 font-mono text-sm focus:outline-none focus:border-[#0032FF]"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => runCheck()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] transition cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Run DNS Check
            </button>
          </div>
        </div>

        {/* 1-Click Benchmark Domains */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-[#14171C]/55 mr-1">Quick benchmarks:</span>
          {[
            { name: "Vivek Raghavan", domain: "sarvam.ai", hint: "growth" as const },
            { name: "Soham Ganatra", domain: "composio.dev", hint: "small" as const },
            { name: "Pranay Prateek", domain: "signoz.io", hint: "small" as const },
            { name: "Harshil Mathur", domain: "razorpay.com", hint: "growth" as const },
          ].map((preset) => (
            <button
              key={preset.domain}
              type="button"
              disabled={loading}
              onClick={() => {
                setFounderName(preset.name);
                setDomain(preset.domain);
                setTeamHint(preset.hint);
                runCheck(preset.name, preset.domain, preset.hint);
              }}
              className="font-mono px-2.5 py-1 rounded-lg bg-[#F3F5F8] hover:bg-[#E8EEFF] hover:text-[#0032FF] text-[#14171C]/75 border border-black/8 transition cursor-pointer disabled:opacity-50"
            >
              {preset.domain}
            </button>
          ))}
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {!result && !error && (
          <div className="rounded-xl bg-[#FAFBFD] border border-dashed border-black/15 p-5 text-xs text-[#14171C]/65">
            Click <strong>Run DNS Check</strong> to inspect live MX, SPF, and DMARC records for{" "}
            <code className="font-mono text-[#0032FF]">{domain || "sarvam.ai"}</code> and view unverified address syntax suggestions.
          </div>
        )}

        {result && statusMeta && (
          <div className="grid lg:grid-cols-12 gap-5 pt-2 border-t border-black/8">
            {/* DNS Signals */}
            <div className="lg:col-span-6 min-w-0 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/60 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-[#0032FF]" /> Mail-Related DNS ({result.domain})
                </span>
                <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${statusMeta.className}`}>
                  {statusMeta.label}
                </span>
              </div>

              <div className="rounded-xl bg-[#FAFBFD] border border-black/8 p-4 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#14171C]/60">Domain Syntax:</span>
                  <span className="font-semibold text-emerald-700">Valid public hostname ✓</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#14171C]/60">Mail Host / Provider:</span>
                  <span className="font-semibold text-[#14171C] text-right">{result.provider}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#14171C]/60">SPF Record (v=spf1):</span>
                  <span className="font-mono text-[#14171C]">
                    {result.hasSpf ? "Present ✓" : "Not found"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#14171C]/60">DMARC Policy (_dmarc):</span>
                  <span className="font-mono text-[#14171C]">
                    {result.hasDmarc ? "Present ✓" : "Not found"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#14171C]/60">Lookup Source & Time:</span>
                  <span className="font-mono text-[11px] text-[#14171C]/75 text-right">
                    {result.lookupSource} ·{" "}
                    {new Date(result.checkedAtIso).toLocaleTimeString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      timeZoneName: "short",
                    })}
                  </span>
                </div>

                {result.mxRecords.length > 0 && (
                  <div className="pt-2 border-t border-black/8">
                    <div className="text-[11px] font-semibold text-[#14171C]/60 mb-1">
                      MX Hosts (Priority)
                    </div>
                    <div className="space-y-1 font-mono text-[11px] text-[#14171C]/80">
                      {result.mxRecords.map((m, idx) => (
                        <div key={idx}>
                          [{m.priority}] {m.exchange}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {result.dnsError && (
                  <div className="pt-2 border-t border-black/8 text-[11px] text-amber-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{result.dnsError}</span>
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-[#E8EEFF]/60 border border-[#0032FF]/15 p-3 text-xs text-[#0b227a] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0032FF] shrink-0 mt-0.5" />
                <span>{result.limitationsNote}</span>
              </div>
            </div>

            {/* Unverified Address Suggestions */}
            <div className="lg:col-span-6 min-w-0 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/60 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#0032FF]" /> Unverified Address Suggestions
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  Not mailbox-verified
                </span>
              </div>

              <div className="space-y-2">
                {result.candidates.map((cand) => (
                  <div
                    key={cand.patternName}
                    className="rounded-xl border border-black/8 p-3.5 bg-white flex flex-wrap items-start justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-sm font-semibold text-[#14171C] break-all">
                        {cand.email}
                      </div>
                      <div className="text-xs text-[#14171C]/65 mt-0.5">
                        {cand.rationale}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-medium text-[#14171C]/75 bg-[#F3F5F8] px-2 py-0.5 rounded-md">
                        {cand.conventionTier}
                      </span>
                      <button
                        type="button"
                        aria-label={`Copy ${cand.email}`}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(cand.email);
                            showToast(`Copied ${cand.email} (unverified suggestion).`);
                          } catch {
                            showToast("Clipboard unavailable.", "warn");
                          }
                        }}
                        className="p-1.5 rounded-lg border border-black/10 hover:bg-[#F3F5F8] text-[#14171C]/65 hover:text-[#14171C] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#FAFBFD] border border-black/8 p-3 text-xs text-[#14171C]/70">
                <strong>Independently Confirmed Contact Info:</strong> None recorded in Sutra. Always confirm founder addresses from public company websites, team pages, or GitHub commits before real outreach.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Honest Workflow & Cost Considerations */}
      <div className="rounded-2xl bg-white border border-black/8 card-elevated p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl text-[#14171C]">
              Frugal Email-Finding Approach & Cost Notes
            </h2>
            <p className="text-xs text-[#14171C]/65">
              How a candidate can source and sanity-check founder emails without paying SaaS credit fees—and what each step actually verifies.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> $0 DNS & Public Checks
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-black/8 text-[#14171C]/60 uppercase tracking-wider">
                <th className="py-2.5 pr-4">Method</th>
                <th className="py-2.5 px-4">What It Actually Confirms</th>
                <th className="py-2.5 px-4">Known Limitation</th>
                <th className="py-2.5 pl-4 text-right">Indicative Cost / 1,000</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 text-sm">
              <tr>
                <td className="py-3 pr-4 font-semibold">1. Public Web & GitHub Signals</td>
                <td className="py-3 px-4 text-xs text-[#14171C]/75">
                  Independently published addresses from open-source commits, team/contact pages, or YC announcements.
                </td>
                <td className="py-3 px-4 text-xs text-[#14171C]/65">
                  Only available when founders publish an address publicly.
                </td>
                <td className="py-3 pl-4 text-right font-mono font-semibold text-emerald-700">$0.00</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">2. Pattern Generation + DNS MX/SPF/DMARC</td>
                <td className="py-3 px-4 text-xs text-[#14171C]/75">
                  Domain syntax validity and active mail-server routing (or RFC 7505 Null MX rejection).
                </td>
                <td className="py-3 px-4 text-xs text-[#14171C]/65">
                  Cannot confirm a specific mailbox or detect catch-all behavior.
                </td>
                <td className="py-3 pl-4 text-right font-mono font-semibold text-emerald-700">$0.00</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">3. Optional Self-Hosted / Bulk Verification</td>
                <td className="py-3 px-4 text-xs text-[#14171C]/75">
                  SMTP mailbox response on non-catch-all domains; external verification APIs vary in catch-all accuracy.
                </td>
                <td className="py-3 px-4 text-xs text-[#14171C]/65">
                  Many cloud mail servers block silent SMTP probes or return catch-all responses; not run by Sutra.
                </td>
                <td className="py-3 pl-4 text-right font-mono text-[#14171C]/75">Varies by provider (~$3–$10+ or $5 VPS)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
