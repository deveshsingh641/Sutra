"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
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
import { composeEmailCopy, type TonePreset } from "@/lib/emailComposer";
import { buildLandingShowcase } from "@/lib/landingData";
import startupsData from "@/data/startups.json";
import type { FounderRecord } from "@/types";
import { BrandMark } from "./BrandMark";

function renderHeroBody(body: string, sentence: string) {
  if (!sentence || !body.includes(sentence)) {
    return <div className="whitespace-pre-wrap">{body}</div>;
  }
  const idx = body.indexOf(sentence);
  return (
    <div className="whitespace-pre-wrap">
      {body.slice(0, idx)}
      <span className="ai-highlight">{sentence}</span>
      {body.slice(idx + sentence.length)}
    </div>
  );
}

export function LandingView() {
  const {
    setViewMode,
    setActiveTab,
    switchMode,
    setInspectedFounderId,
    hasSavedProgress,
    appMode,
  } = useOutreach();
  const [heroPreset, setHeroPreset] = useState<"fullstack-ai" | "fintech-builder">("fullstack-ai");
  const [previewIndex, setPreviewIndex] = useState(0);
  const [previewTone, setPreviewTone] = useState<TonePreset>("builder");

  const startRealWorkspace = (
    tab: "overview" | "onboarding" | "directory" | "email-lab" = "onboarding"
  ) => {
    switchMode("real");
    setActiveTab(tab);
    setViewMode("workspace");
  };

  const inspectStartupInPool = (founderId: string) => {
    switchMode("real");
    setInspectedFounderId(founderId);
    setActiveTab("directory");
    setViewMode("workspace");
  };

  const startDemoWorkspace = () => {
    switchMode("demo", heroPreset);
    setActiveTab("overview");
    setViewMode("workspace");
  };

  const datasetStats = useMemo(() => {
    const records = startupsData as FounderRecord[];
    const { uniqueStartupCount, totalFounderCount, showcase } = buildLandingShowcase(
      records,
      12
    );
    const hubs = ["Bengaluru", "Delhi-NCR", "Mumbai", "Chennai"].map((hub) => ({
      hub,
      count: records.filter((r) =>
        hub === "Delhi-NCR"
          ? ["New Delhi", "Gurugram", "Noida", "Delhi-NCR"].includes(r.city)
          : r.city === hub
      ).length,
    }));
    return {
      founderCount: totalFounderCount,
      startupCount: uniqueStartupCount,
      showcase,
      hubs,
    };
  }, []);

  const { demoPreviewMatches, selectedMatch, draftPreview, previewWordCount } = useMemo(() => {
    const demoProfile = withComputedFacts(SAMPLE_PROFILES[heroPreset]);
    const ranked = rankFoundersForUser(demoProfile, startupsData as FounderRecord[]);
    const topThree = ranked.slice(0, 3);
    const active = topThree[previewIndex] ?? topThree[0] ?? null;
    const copy = active ? composeEmailCopy(active, demoProfile, previewTone) : null;
    const words = copy?.body.trim() ? copy.body.trim().split(/\s+/).length : 0;
    return {
      demoPreviewMatches: topThree,
      selectedMatch: active,
      draftPreview: copy,
      previewWordCount: words,
    };
  }, [heroPreset, previewIndex, previewTone]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F8] text-[#14171C]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-black/8">
        <nav
          aria-label="Primary"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 shrink-0">
            <BrandMark size="md" />
            <span className="font-editorial text-2xl tracking-tight text-[#14171C]">
              Sutra
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 ml-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#E8EEFF] text-[#0032FF] border border-[#0032FF]/15">
              India Startups
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-5 text-xs font-medium text-[#14171C]/70">
            <a href="#how-it-works" className="hover:text-[#14171C] transition">
              How it works
            </a>
            <a href="#dataset-coverage" className="hover:text-[#14171C] transition">
              Dataset
            </a>
            <a href="#safety-privacy" className="hover:text-[#14171C] transition">
              Safety
            </a>
            <button
              type="button"
              onClick={() => startRealWorkspace("directory")}
              className="hover:text-[#14171C] transition cursor-pointer"
            >
              Founders Pool
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
            {hasSavedProgress ? (
              <>
                <button
                  type="button"
                  onClick={() => setViewMode("workspace")}
                  className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#0032FF] text-white font-medium hover:bg-[#0028cc] shadow-xs transition cursor-pointer"
                >
                  Continue {appMode === "demo" ? "Demo" : "Workspace"}{" "}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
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
              </>
            )}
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
              {hasSavedProgress ? (
                <>
                  <button
                    type="button"
                    onClick={() => setViewMode("workspace")}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0032FF] text-white font-semibold text-sm hover:bg-[#0028cc] shadow-md shadow-[#0032FF]/20 transition cursor-pointer"
                  >
                    Continue {appMode === "demo" ? "Demo Workspace" : "Your Profile"}{" "}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {appMode === "demo" ? (
                    <button
                      type="button"
                      onClick={() => startRealWorkspace("onboarding")}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#14171C] font-semibold text-sm border border-black/12 hover:border-[#0032FF]/40 shadow-xs transition cursor-pointer"
                    >
                      Start With Your Profile
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startDemoWorkspace}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#14171C] font-semibold text-sm border border-black/12 hover:border-[#0032FF]/40 shadow-xs transition cursor-pointer"
                    >
                      Explore Demo Workspace
                    </button>
                  )}
                </>
              ) : (
                <>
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
                </>
              )}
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
                  aria-pressed={heroPreset === "fullstack-ai"}
                  onClick={() => {
                    setHeroPreset("fullstack-ai");
                    setPreviewIndex(0);
                  }}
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
                  aria-pressed={heroPreset === "fintech-builder"}
                  onClick={() => {
                    setHeroPreset("fintech-builder");
                    setPreviewIndex(0);
                  }}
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
                  <span>Click Any Match to Preview</span>
                  <span className="font-mono text-[#0032FF]">
                    {datasetStats.founderCount} founders
                  </span>
                </div>
                {demoPreviewMatches.map((item, idx) => {
                  const isActive = selectedMatch?.record.id === item.record.id;
                  return (
                    <button
                      key={item.record.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setPreviewIndex(idx)}
                      className={`w-full text-left p-3 rounded-xl border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF] ${
                        isActive
                          ? "bg-white border-[#0032FF]/45 shadow-xs ring-1 ring-[#0032FF]/15"
                          : "bg-white/85 border-black/8 hover:border-black/20"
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
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-7 p-5 sm:p-6 bg-white space-y-3.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/60">
                      Side-by-Side Grounded Draft
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {previewWordCount} words · verified hook
                    </span>
                  </div>

                  <div className="inline-flex rounded-lg bg-[#F3F5F8] border border-black/8 p-0.5">
                    {(
                      [
                        ["builder", "Builder"],
                        ["alumni", "Alumni"],
                        ["curious", "Curious"],
                      ] as const
                    ).map(([tKey, label]) => (
                      <button
                        key={tKey}
                        type="button"
                        aria-pressed={previewTone === tKey}
                        onClick={() => setPreviewTone(tKey)}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                          previewTone === tKey
                            ? "bg-[#14171C] text-white"
                            : "text-[#14171C]/70 hover:text-[#14171C]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedMatch && draftPreview && (
                  <div className="rounded-xl border border-black/10 bg-[#FAFBFD]/60 overflow-hidden">
                    <div className="px-4 py-2.5 bg-white border-b border-black/8 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#14171C]/80 truncate">
                        Subject: {draftPreview.subject}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Preview Safe
                      </span>
                    </div>
                    <div className="p-4 text-xs sm:text-sm leading-relaxed text-[#14171C]/85 bg-white space-y-3">
                      {renderHeroBody(draftPreview.body, draftPreview.aiConnectionSentence)}

                      {selectedMatch.connections.length > 0 && (
                        <div className="pt-2.5 border-t border-black/8 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="text-[#14171C]/55 font-medium">Grounded proof:</span>
                          {selectedMatch.connections.slice(0, 3).map((c) => (
                            <span
                              key={`${c.category}-${c.label}`}
                              className="px-2 py-0.5 rounded-full bg-[#F3F5F8] border border-black/8 text-[#14171C]/80"
                            >
                              {c.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Dataset Coverage Strip */}
          <div
            id="dataset-coverage"
            className="mt-6 rounded-2xl bg-white/90 border border-black/8 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs scroll-mt-20"
          >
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
      <section
        id="how-it-works"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-12 w-full scroll-mt-20 space-y-12"
      >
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

        {/* Generic AI Blast vs. Sutra Comparison */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0032FF]">
                Why Constrained Personalization Wins
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl text-[#14171C] mt-0.5">
                Stop sending obvious AI flattery.
              </h2>
            </div>
            <p className="text-xs text-[#14171C]/65 max-w-md">
              Sutra locks the email structure to ~95 words and grounds the single custom hook directly in verified founder &amp; candidate facts.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4 items-stretch">
            {/* Generic Blast */}
            <div className="rounded-2xl bg-[#FAFBFD] border border-black/10 p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#14171C]/75">
                    Typical AI Cold Email
                  </span>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                    Unverified Blast
                  </span>
                </div>
                <div className="rounded-xl bg-white/80 border border-black/8 p-4 text-xs text-[#14171C]/65 leading-relaxed space-y-2">
                  <p className="font-mono text-[11px] text-[#14171C]/50">
                    Subject: Excited to connect &amp; explore synergies!
                  </p>
                  <p>
                    I&apos;ve been following your groundbreaking journey revolutionizing the ecosystem and am deeply inspired by your visionary culture...
                  </p>
                </div>
              </div>
              <div className="space-y-1.5 pt-2 text-xs text-red-700/90">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Generic flattery with zero concrete shared facts</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Full LLM rewrites erase your manual voice on tone change</span>
                </div>
              </div>
            </div>

            {/* Sutra Approach */}
            <div className="rounded-2xl bg-white border-2 border-[#0032FF]/25 card-elevated p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#14171C]">
                    Sutra Grounded Draft
                  </span>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#E8EEFF] text-[#0032FF] border border-[#0032FF]/20">
                    1 Verified Hook
                  </span>
                </div>
                <div className="rounded-xl bg-[#FAFBFD] border border-black/8 p-4 text-xs text-[#14171C]/85 leading-relaxed space-y-2">
                  <p className="font-mono text-[11px] text-[#14171C]/65">
                    Subject: Founding Engineering Intern — SigNoz
                  </p>
                  <p>
                    <span className="ai-highlight">
                      I&apos;ve been working with TypeScript and Next.js, and SigNoz&apos;s engineering work in Bengaluru feels closely aligned with my background.
                    </span>
                  </p>
                </div>
              </div>
              <div className="space-y-1.5 pt-2 text-xs text-emerald-800">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Staged CV review ensures only confirmed skills/colleges are cited</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Tone switches swap only the hook—never overwriting your edits</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Curated Startup Showcase Grid (click to inspect in Founders Pool) */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0032FF]">
                Inside The Pool
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl text-[#14171C] mt-0.5">
                Startups featured across India
              </h2>
            </div>
            <button
              type="button"
              onClick={() => startRealWorkspace("directory")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0032FF] hover:underline cursor-pointer"
            >
              Browse all {datasetStats.founderCount} founders <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {datasetStats.showcase.map((item) => (
              <button
                key={item.founderId}
                type="button"
                aria-label={`Inspect ${item.startupName} in Founders Pool`}
                onClick={() => inspectStartupInPool(item.founderId)}
                className="text-left rounded-2xl bg-white border border-black/8 card-elevated p-4 hover:border-[#0032FF]/40 transition cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-lg text-white text-[11px] font-semibold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: item.accentHue }}
                    >
                      {item.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#14171C] group-hover:text-[#0032FF] truncate transition">
                        {item.startupName}
                      </div>
                      <div className="text-[11px] text-[#14171C]/60 truncate">
                        {item.founderName}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F3F5F8] border border-black/8 text-[#14171C]/70 shrink-0">
                    {item.stageLabel}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[#14171C]/60">
                  <span className="truncate">{item.sector}</span>
                  <span className="shrink-0 ml-2">{item.city}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Contrast Architecture & Assignment-Safe Guarantees */}
        <div
          id="safety-privacy"
          className="rounded-2xl bg-gradient-to-br from-[#14171C] to-[#1e2430] text-white p-6 sm:p-8 shadow-lg scroll-mt-20 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7aa2ff]">
                Zero-Key Architecture &amp; Assignment Safety
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl text-white">
                Built to verify locally—never spam real founders.
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => startRealWorkspace("email-lab")}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition cursor-pointer"
              >
                Open Email &amp; MX Lab
              </button>
              <button
                type="button"
                onClick={() => startRealWorkspace("onboarding")}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0032FF] hover:bg-[#1a47ff] text-xs font-semibold text-white transition cursor-pointer"
              >
                Start Clean Profile <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-white/10 text-xs">
            <div className="space-y-1">
              <div className="font-semibold text-white">$0 Paid API Keys Required</div>
              <p className="text-white/70 leading-relaxed">
                Local PDF parsing, deterministic matching, and Node DNS checks run out of the box, with optional local Ollama support.
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-white">Startup Domains Strictly Blocked</div>
              <p className="text-white/70 leading-relaxed">
                Test previews route only to your own email via Ethereal or Sandbox Sim and never mark founders as Contacted.
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-white">Isolated Demo vs. Real Storage</div>
              <p className="text-white/70 leading-relaxed">
                Sample candidates stay strictly isolated from your clean workspace; binary resumes remain session-only in memory.
              </p>
            </div>
          </div>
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
