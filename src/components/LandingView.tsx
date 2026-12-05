"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileText,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import { SAMPLE_PROFILES, withComputedFacts } from "@/lib/outreachReducer";
import { rankFoundersForUser } from "@/lib/matcher";
import { buildConnectionSentence } from "@/lib/emailComposer";
import startupsData from "@/data/startups.json";
import type { FounderRecord } from "@/types";

export function LandingView() {
  const { setViewMode, setActiveTab, switchMode } = useOutreach();
  const [heroPreset, setHeroPreset] = useState<"fullstack-ai" | "fintech-builder">("fullstack-ai");

  const startRealWorkspace = (
    tab: "overview" | "onboarding" | "directory" | "email-lab" = "onboarding"
  ) => {
    switchMode("real");
    setActiveTab(tab);
    setViewMode("workspace");
  };

  const startDemoWorkspace = () => {
    switchMode("demo", heroPreset);
    setActiveTab("overview");
    setViewMode("workspace");
  };

  const datasetStats = useMemo(() => {
    const records = startupsData as FounderRecord[];
    const uniqueStartups = new Set(records.map((r) => r.startupName)).size;
    const hubs = ["Bengaluru", "Delhi-NCR", "Mumbai", "Chennai"].map((hub) => ({
      hub,
      count: records.filter((r) =>
        hub === "Delhi-NCR"
          ? ["New Delhi", "Gurugram", "Noida", "Delhi-NCR"].includes(r.city)
          : r.city === hub
      ).length,
    }));
    return { founderCount: records.length, startupCount: uniqueStartups, hubs };
  }, []);

  const { demoPreviewMatches, topSubject, topHookSentence } = useMemo(() => {
    const demoProfile = withComputedFacts(SAMPLE_PROFILES[heroPreset]);
    const ranked = rankFoundersForUser(demoProfile, startupsData as FounderRecord[]);
    const topThree = ranked.slice(0, 3);
    const first = topThree[0];
    const subject = first
      ? `${demoProfile.targetRoles[0] ?? "Engineering Intern"} — ${first.record.startupName}`
      : "";
    const hook = first ? buildConnectionSentence(first, demoProfile, "builder") : "";
    return { demoPreviewMatches: topThree, topSubject: subject, topHookSentence: hook };
  }, [heroPreset]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F8] text-[#14171C]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-black/8">
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0032FF] to-[#0021aa] text-white flex items-center justify-center font-editorial text-lg font-medium shadow-xs">
              S
            </div>
            <span className="font-editorial text-2xl tracking-tight text-[#14171C]">
              Sutra
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 ml-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#E8EEFF] text-[#0032FF] border border-[#0032FF]/15">
              India Startups
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
            <button
              type="button"
              onClick={() => startRealWorkspace("directory")}
              className="hidden md:inline-flex px-3 py-2 rounded-xl text-[#14171C]/70 hover:text-[#14171C] hover:bg-black/[0.04] font-medium transition cursor-pointer"
            >
              Founders Pool
            </button>
            <button
              type="button"
              onClick={startDemoWorkspace}
              className="px-3 py-2 rounded-xl text-[#14171C]/80 hover:bg-[#F3F5F8] border border-transparent hover:border-black/10 font-medium transition cursor-pointer"
            >
              Try Demo
            </button>
            <button
              type="button"
              onClick={() => startRealWorkspace("onboarding")}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#0032FF] text-white font-medium hover:bg-[#0028cc] shadow-xs transition cursor-pointer"
            >
              Start Your Profile <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </nav>
      </header>

      {/* Atmospheric Hero */}
      <section className="bg-hero-grid border-b border-black/[0.06]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-11 sm:pt-14 pb-12 w-full">
          <div className="max-w-3xl mx-auto text-center space-y-5 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 border border-black/10 text-xs font-medium text-[#14171C]/80 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <ShieldCheck className="w-3.5 h-3.5 text-[#0032FF]" />
              Local-first · Zero paid API keys · Real founders are never emailed
            </div>

            <h1 className="font-editorial text-4xl sm:text-6xl leading-[1.03] text-[#14171C]">
              Thoughtful cold outreach to{" "}
              <span className="italic text-[#0032FF]">Indian startup</span> founders.
            </h1>

            <p className="text-sm sm:text-base text-[#14171C]/70 max-w-2xl mx-auto leading-relaxed">
              Upload your CV and verify every extracted fact before applying it. Rank{" "}
              {datasetStats.founderCount} curated founders across {datasetStats.startupCount}{" "}
              high-craft startups on shared ground, refine one factual hook beside their dossier,
              and preview safely in your own inbox.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => startRealWorkspace("onboarding")}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0032FF] text-white font-semibold text-sm hover:bg-[#0028cc] shadow-md shadow-[#0032FF]/20 transition cursor-pointer"
              >
                Start With Your Profile <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={startDemoWorkspace}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#14171C] font-semibold text-sm border border-black/12 hover:border-[#0032FF]/40 shadow-xs transition cursor-pointer"
              >
                Explore Demo Workspace
              </button>
            </div>
          </div>

          {/* Interactive Product Preview Window */}
          <div className="mt-10 rounded-2xl bg-white border border-black/12 shadow-[0_22px_60px_-18px_rgba(20,23,28,0.14)] overflow-hidden">
            {/* Browser Chrome Header + Interactive Persona Switcher */}
            <div className="px-4 py-3 border-b border-black/8 bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-black/15" />
                  <span className="w-2.5 h-2.5 rounded-full bg-black/15" />
                  <span className="w-2.5 h-2.5 rounded-full bg-black/15" />
                </div>
                <span className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-white border border-black/8 text-[#14171C]/65 truncate">
                  sutra.local / workspace · interactive preview
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#14171C]/55 mr-1 hidden sm:inline">
                  Preview persona:
                </span>
                <button
                  type="button"
                  onClick={() => setHeroPreset("fullstack-ai")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                    heroPreset === "fullstack-ai"
                      ? "bg-[#14171C] text-white"
                      : "bg-white text-[#14171C]/70 border border-black/10 hover:border-[#0032FF]/35"
                  }`}
                >
                  IIT Delhi · AI Agents
                </button>
                <button
                  type="button"
                  onClick={() => setHeroPreset("fintech-builder")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                    heroPreset === "fintech-builder"
                      ? "bg-[#14171C] text-white"
                      : "bg-white text-[#14171C]/70 border border-black/10 hover:border-[#0032FF]/35"
                  }`}
                >
                  BITS Pilani · Fintech
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-black/8">
              <div className="md:col-span-5 p-5 bg-[#FAFBFD] space-y-2.5 min-w-0">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#14171C]/60">
                  <span>Top Ranked Matches</span>
                  <span className="font-mono text-[#0032FF]">
                    {datasetStats.founderCount} founders
                  </span>
                </div>
                {demoPreviewMatches.map((item, idx) => (
                  <div
                    key={item.record.id}
                    className={`p-3 rounded-xl border transition ${
                      idx === 0
                        ? "bg-white border-[#0032FF]/40 shadow-xs"
                        : "bg-white/85 border-black/8"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg text-white text-[11px] font-semibold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: item.record.accentHue }}
                        >
                          {item.record.avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#14171C] truncate">
                            {item.record.founderName}
                          </div>
                          <div className="text-xs text-[#14171C]/60 truncate">
                            {item.record.founderRole} · {item.record.startupName}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#0032FF] bg-[#E8EEFF] px-2 py-0.5 rounded shrink-0">
                        {item.score} pts
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 rounded-full bg-[#F3F5F8] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0032FF] transition-all duration-300"
                        style={{ width: `${Math.min(100, item.score)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="md:col-span-7 p-5 sm:p-6 bg-white space-y-3.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/60">
                    Side-by-Side Grounded Draft
                  </span>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#E8EEFF] text-[#0032FF] font-medium">
                    1 verified connection sentence highlighted
                  </span>
                </div>
                {demoPreviewMatches[0] && topHookSentence && (
                  <div className="rounded-xl border border-black/10 bg-[#FAFBFD]/60 overflow-hidden">
                    <div className="px-4 py-2.5 bg-white border-b border-black/8 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#14171C]/75 truncate">
                        Subject: {topSubject}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Preview Safe
                      </span>
                    </div>
                    <div className="p-4 text-sm leading-relaxed space-y-2.5 text-[#14171C]/85 bg-white">
                      <p>Hi {demoPreviewMatches[0].record.founderName.split(" ")[0]},</p>
                      <p>
                        <span className="ai-highlight">{topHookSentence}</span>
                      </p>
                      <p className="text-[#14171C]/65 text-xs pt-1 border-t border-black/5">
                        Manual edits remain intact across tone toggles, with Undo history and zero live emails sent to founders.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Dataset Coverage Strip */}
          <div className="mt-6 rounded-2xl bg-white/90 border border-black/8 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#14171C]/75 font-medium">
              <Building2 className="w-4 h-4 text-[#0032FF] shrink-0" />
              <span>
                <strong>{datasetStats.startupCount} Indian startups</strong> ·{" "}
                <strong>{datasetStats.founderCount} founders</strong> curated for high-craft tech internships
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {datasetStats.hubs.map((item) => (
                <span
                  key={item.hub}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F3F5F8] border border-black/8 text-[11px] font-medium text-[#14171C]/80"
                >
                  <MapPin className="w-3 h-3 text-[#0032FF]" />
                  {item.hub}
                  <span className="font-mono text-[#14171C]/55">({item.count})</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Overview */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 w-full">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: FileText,
              step: "01",
              title: "Review Extracted CV Facts",
              desc: "Upload PDF/TXT/MD locally. Confirm extracted skills, college, and past orgs before anything touches a draft.",
            },
            {
              icon: Users,
              step: "02",
              title: "Transparent Ranking",
              desc: "Canonical matching across institutions, tech stack, hub cities, and sectors with a clear point breakdown.",
            },
            {
              icon: Sparkles,
              step: "03",
              title: "Edit Without Overwrites",
              desc: "Switch tones or regenerate hooks without wiping manual edits, complete with version history and Undo.",
            },
            {
              icon: Lock,
              step: "04",
              title: "Assignment-Safe Testing",
              desc: "Real startup domains are blocked. Previews stay separate from manual outreach status and pipeline metrics.",
            },
          ].map((card) => (
            <div
              key={card.step}
              className="rounded-2xl bg-white border border-black/8 p-5 space-y-3 card-elevated hover:border-[#0032FF]/30 transition"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-[#E8EEFF] text-[#0032FF] flex items-center justify-center">
                  <card.icon className="w-4 h-4" />
                </div>
                <span className="font-mono text-xs text-[#14171C]/45">{card.step}</span>
              </div>
              <h2 className="text-sm font-semibold text-[#14171C]">{card.title}</h2>
              <p className="text-xs text-[#14171C]/65 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Safety Footer */}
      <footer className="mt-auto bg-white border-t border-black/8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-wrap items-center justify-between gap-4 text-xs text-[#14171C]/65">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#0032FF] shrink-0" />
            <span>
              <strong>Privacy &amp; Safety:</strong> Profile data stays in your browser&apos;s LocalStorage; raw resume binaries are never persisted.
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => startRealWorkspace("email-lab")}
              className="text-[#0032FF] font-medium hover:underline cursor-pointer"
            >
              Email &amp; DNS Lab
            </button>
            <button
              type="button"
              onClick={() => startRealWorkspace("directory")}
              className="text-[#0032FF] font-medium hover:underline cursor-pointer"
            >
              Browse {datasetStats.founderCount} Founders
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
