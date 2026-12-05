"use client";

import React, { useState } from "react";
import { CheckCircle2, Globe, Loader2, Search, Server, ShieldCheck } from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import type { CandidatePattern } from "@/lib/emailFinder";

interface VerifyResponse {
  domain: string;
  mxValid: boolean;
  provider: string;
  mxRecords: { exchange: string; priority: number }[];
  hasSpf: boolean;
  spfRecord: string | null;
  hasDmarc: boolean;
  dmarcRecord: string | null;
  catchAllNote: string;
  dnsError: string | null;
  candidates: CandidatePattern[];
}

export function EmailLabView() {
  const { rankedFounders, inspectedFounderId } = useOutreach();

  const initialRecord =
    rankedFounders.find((r) => r.record.id === inspectedFounderId)?.record ??
    rankedFounders[0]?.record;

  const [selectedId, setSelectedId] = useState(initialRecord?.id ?? "");
  const [founderName, setFounderName] = useState(initialRecord?.founderName ?? "");
  const [domain, setDomain] = useState(initialRecord?.domain ?? "");
  const [teamHint, setTeamHint] = useState<"small" | "growth">("small");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const runCheck = async (targetName = founderName, targetDomain = domain, hint = teamHint) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderName: targetName,
          domain: targetDomain,
          teamSizeHint: hint,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Lookup failed.");
        return;
      }
      setResult(data as VerifyResponse);
    } catch {
      setError("Network error while running DNS MX lookup.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
          Real Sample Verification & Unit Economics
        </p>
        <h1 className="font-editorial text-3xl text-[#14171C]">
          Founder Email Discovery & DNS MX Lab
        </h1>
        <p className="text-sm text-[#14171C]/65 mt-1 max-w-3xl">
          How Sutra infers candidate founder emails from public startup domains and verifies mail infrastructure in real time using Node.js DNS lookups—without paying commercial enrichment APIs or sending unsolicited probes.
        </p>
      </div>

      {/* Interactive Lookup Card */}
      <div className="rounded-2xl bg-white border border-black/8 p-6 space-y-5 shadow-2xs">
        <div className="grid md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
              Pick from Curated Pool
            </label>
            <select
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
            <label htmlFor="lab-founder-name" className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
              Founder Name
            </label>
            <input
              id="lab-founder-name"
              value={founderName}
              onChange={(e) => setFounderName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runCheck()}
              className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="lab-domain" className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
              Startup Domain
            </label>
            <input
              id="lab-domain"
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

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {!result && !error && (
          <div className="rounded-xl bg-[#FAFBFD] border border-dashed border-black/10 p-5 text-xs text-[#14171C]/65 flex flex-wrap items-center justify-between gap-3">
            <span>
              Click <strong>Run DNS Check</strong> to fetch live MX, SPF, and DMARC records for{" "}
              <code className="font-mono text-[#0032FF]">{domain || "sarvam.ai"}</code> and rank founder email patterns.
            </span>
          </div>
        )}

        {result && (
          <div className="grid lg:grid-cols-12 gap-5 pt-2 border-t border-black/5">
            {/* DNS & MX Signals */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/50 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-[#0032FF]" /> Live DNS Infrastructure (
                  {result.domain})
                </span>
                <span
                  className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                    result.mxValid
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-red-50 text-red-700 border-red-200"
                  }`}
                >
                  {result.mxValid ? "MX Valid" : "No MX Found"}
                </span>
              </div>

              <div className="rounded-xl bg-[#FAFBFD] border border-black/8 p-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#14171C]/55">Detected Mail Provider:</span>
                  <span className="font-semibold text-[#14171C]">{result.provider}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#14171C]/55">SPF Record (v=spf1):</span>
                  <span className="font-mono text-[#14171C]">
                    {result.hasSpf ? "Present ✓" : "Not found"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#14171C]/55">DMARC Policy (_dmarc):</span>
                  <span className="font-mono text-[#14171C]">
                    {result.hasDmarc ? "Present ✓" : "Not found"}
                  </span>
                </div>

                {result.mxRecords.length > 0 && (
                  <div className="pt-2 border-t border-black/5">
                    <div className="text-[11px] font-semibold text-[#14171C]/50 mb-1">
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
              </div>

              <div className="rounded-xl bg-[#E8EEFF]/60 border border-[#0032FF]/15 p-3 text-xs text-[#0b227a] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0032FF] shrink-0 mt-0.5" />
                <span>{result.catchAllNote}</span>
              </div>
            </div>

            {/* Candidate Patterns */}
            <div className="lg:col-span-6 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/50 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#0032FF]" /> Ranked Candidate Patterns (Pattern-Only, Not Emailed)
              </div>

              <div className="space-y-2">
                {result.candidates.map((cand) => (
                  <div
                    key={cand.patternName}
                    className="rounded-xl border border-black/8 p-3.5 bg-white flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="font-mono text-sm font-semibold text-[#14171C]">
                        {cand.email}
                      </div>
                      <div className="text-xs text-[#14171C]/60 mt-0.5">
                        {cand.rationale}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#0032FF] bg-[#E8EEFF] px-2 py-0.5 rounded-md shrink-0">
                      {Math.round(cand.confidence * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Cost per 1,000 Founders Table */}
      <div className="rounded-2xl bg-white border border-black/8 p-6 space-y-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-2xl text-[#14171C]">
              Cost Breakdown per 1,000 Founders
            </h2>
            <p className="text-xs text-[#14171C]/60">
              Comparing Sutra&apos;s frugal 4-stage pipeline against commercial B2B data APIs.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> $0 – $4 per 1,000 verified
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-black/8 text-[#14171C]/50 uppercase tracking-wider">
                <th className="py-2.5 pr-4">Stage / Tier</th>
                <th className="py-2.5 px-4">Method</th>
                <th className="py-2.5 px-4">Yield / Accuracy</th>
                <th className="py-2.5 pl-4 text-right">Cost / 1,000 Founders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 text-sm">
              <tr>
                <td className="py-3 pr-4 font-semibold">1. Public Commit & Web Signals</td>
                <td className="py-3 px-4 text-xs text-[#14171C]/70">
                  Founder GitHub org commits, YC / company team pages, blog & privacy-policy contacts.
                </td>
                <td className="py-3 px-4 font-mono text-xs">~25–35% exact hit</td>
                <td className="py-3 pl-4 text-right font-mono font-semibold text-emerald-700">$0.00</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">2. Pattern + DNS MX / SPF</td>
                <td className="py-3 px-4 text-xs text-[#14171C]/70">
                  Domain pattern generator (<code className="font-mono">first@</code>,{" "}
                  <code className="font-mono">first.last@</code>) + free Node DNS MX/SPF check (live above).
                </td>
                <td className="py-3 px-4 font-mono text-xs">~98% valid domains</td>
                <td className="py-3 pl-4 text-right font-mono font-semibold text-emerald-700">$0.00</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">3. Open-Source SMTP Check (Self-Hosted)</td>
                <td className="py-3 px-4 text-xs text-[#14171C]/70">
                  Open-source <code className="font-mono">Reacher</code> /{" "}
                  <code className="font-mono">AfterTheDeadline</code> SMTP RCPT probe from a cheap ₹400/mo VPS (catches non-catch-all bounces).
                </td>
                <td className="py-3 px-4 font-mono text-xs">~65–75% verified</td>
                <td className="py-3 pl-4 text-right font-mono font-semibold text-[#0032FF]">~$0.50 – $1.50</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">4. Bulk Verification Fallback (Optional)</td>
                <td className="py-3 px-4 text-xs text-[#14171C]/70">
                  Catch-all / strict Google Workspace domains run through MillionVerifier or BounceBan bulk credits only when needed.
                </td>
                <td className="py-3 px-4 font-mono text-xs">~90%+ safe-to-send</td>
                <td className="py-3 pl-4 text-right font-mono font-semibold text-[#0032FF]">~$2.00 – $4.00</td>
              </tr>
              <tr className="bg-[#FAFBFD] text-[#14171C]/60">
                <td className="py-3 pr-4 font-medium">Commercial Baseline (Apollo / Hunter)</td>
                <td className="py-3 px-4 text-xs">
                  Paid B2B contact databases (~$0.05–$0.15 per credit).
                </td>
                <td className="py-3 px-4 font-mono text-xs">~85%</td>
                <td className="py-3 pl-4 text-right font-mono">$49 – $149</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
