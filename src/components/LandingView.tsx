"use client";

import React from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import { SAMPLE_PROFILES, withComputedFacts } from "@/lib/outreachReducer";
import { rankFoundersForUser } from "@/lib/matcher";
import startupsData from "@/data/startups.json";
import type { FounderRecord } from "@/types";

export function LandingView() {
  const { setViewMode, setActiveTab, switchMode } = useOutreach();

  const startRealWorkspace = (tab: "overview" | "onboarding" | "directory" | "email-lab" = "onboarding") => {
    switchMode("real");
    setActiveTab(tab);
    setViewMode("workspace");
  };

  const startDemoWorkspace = () => {
    switchMode("demo", "fullstack-ai");
    setActiveTab("overview");
    setViewMode("workspace");
  };

  const demoPreviewMatches = rankFoundersForUser(
    withComputedFacts(SAMPLE_PROFILES["fullstack-ai"]),
    startupsData as FounderRecord[]
  ).slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F8] text-[#14171C]">
      {/* Restrained Linear/Notion-inspired Header */}
      <header className="bg-white border-b border-black/8">
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#0032FF] text-white flex items-center justify-center font-editorial text-lg font-medium">
              S
            </div>
            <span className="font-editorial text-2xl tracking-tight text-[#14171C]">
              Sutra
            </span>
            <span className="hidden sm:inline-block ml-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#E8EEFF] text-[#0032FF]">
              India Startups
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm">
            <button
              type="button"
              onClick={startDemoWorkspace}
              className="px-3 py-2 rounded-lg text-[#14171C]/75 hover:bg-[#F3F5F8] font-medium transition cursor-pointer"
            >
              Try Demo
            </button>
            <button
              type="button"
              onClick={() => startRealWorkspace("onboarding")}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-[#0032FF] text-white font-medium hover:bg-[#0028cc] transition cursor-pointer"
            >
              Start Your Profile <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-12 w-full">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-black/8 text-xs font-medium text-[#14171C]/80">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0032FF]" />
            Local-first · Zero paid API keys · Real founders are never emailed
          </div>

          <h1 className="font-editorial text-4xl sm:text-6xl leading-[1.03] text-[#14171C]">
            Thoughtful cold outreach to Indian startup founders.
          </h1>

          <p className="text-sm sm:text-base text-[#14171C]/70 max-w-2xl mx-auto leading-relaxed">
            Upload your CV and review every extracted fact before applying it. Rank{" "}
            {startupsData.length} curated Indian startup founders on transparent shared ground, edit one verified connection sentence beside their dossier, and preview safely in your own inbox.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startRealWorkspace("onboarding")}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0032FF] text-white font-medium text-sm hover:bg-[#0028cc] transition cursor-pointer"
            >
              Start With Your Profile <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={startDemoWorkspace}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#14171C] font-medium text-sm border border-black/10 hover:border-[#0032FF]/40 transition cursor-pointer"
            >
              Explore Demo Workspace
            </button>
          </div>
        </div>

        {/* Authentic Product Preview Card (Clearly labeled Demo Data) */}
        <div className="mt-10 rounded-2xl bg-white border border-black/10 shadow-sm overflow-hidden">
          <div className="px-4 py-2.5 border-b border-black/8 bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-2 text-xs text-[#14171C]/65">
            <span className="font-mono text-[11px]">
              sutra / demo-preview · IIT Delhi sample profile
            </span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
              Sample Demo Preview
            </span>
          </div>

          <div className="grid md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-black/8">
            <div className="md:col-span-5 p-5 bg-[#FAFBFD] space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#14171C]/60">
                <span>Ranked Pool</span>
                <span className="font-mono text-[#0032FF]">{startupsData.length} founders</span>
              </div>
              {demoPreviewMatches.map((item, idx) => (
                <div
                  key={item.record.id}
                  className={`p-3 rounded-xl border ${
                    idx === 0
                      ? "bg-white border-[#0032FF]/35"
                      : "bg-white/80 border-black/8"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#14171C] truncate">
                        {item.record.founderName}
                      </div>
                      <div className="text-xs text-[#14171C]/60 truncate">
                        {item.record.founderRole} · {item.record.startupName}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#0032FF] bg-[#E8EEFF] px-2 py-0.5 rounded shrink-0">
                      {item.score} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="md:col-span-7 p-5 bg-white space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/60">
                  Side-by-Side Grounded Draft
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E8EEFF] text-[#0032FF] font-medium">
                  1 verified sentence highlighted
                </span>
              </div>
              {demoPreviewMatches[0] && (
                <div className="rounded-xl border border-black/10 p-4 text-sm leading-relaxed space-y-2.5 text-[#14171C]/85">
                  <div className="text-xs text-[#14171C]/60 border-b border-black/8 pb-2 font-mono">
                    Subject: Founding Engineering Intern — {demoPreviewMatches[0].record.startupName}
                  </div>
                  <p>Hi {demoPreviewMatches[0].record.founderName.split(" ")[0]},</p>
                  <p>
                    <span className="ai-highlight">
                      I&apos;ve been building hands-on with TypeScript &amp; AI Agents and am interested in Developer Tools, which is why {demoPreviewMatches[0].record.startupName}&apos;s approach caught my eye.
                    </span>
                  </p>
                  <p className="text-[#14171C]/70 text-xs">
                    Your manual edits are always preserved, and test previews only ever go to your own email via Ethereal or local sandbox simulation.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Overview */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 w-full">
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
              className="rounded-2xl bg-white border border-black/8 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg bg-[#E8EEFF] text-[#0032FF] flex items-center justify-center">
                  <card.icon className="w-4 h-4" />
                </div>
                <span className="font-mono text-xs text-[#14171C]/50">{card.step}</span>
              </div>
              <h2 className="text-sm font-semibold text-[#14171C]">{card.title}</h2>
              <p className="text-xs text-[#14171C]/65 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Safety Footer */}
      <footer className="mt-auto bg-white border-t border-black/8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#14171C]/65">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#0032FF]" />
            <span>
              <strong>Privacy & Safety:</strong> Profile data stays in your browser&apos;s LocalStorage; raw resume binaries are never persisted.
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => startRealWorkspace("email-lab")}
              className="text-[#0032FF] font-medium hover:underline cursor-pointer"
            >
              Email & DNS Lab
            </button>
            <button
              type="button"
              onClick={() => startRealWorkspace("directory")}
              className="text-[#0032FF] font-medium hover:underline cursor-pointer"
            >
              Browse {startupsData.length} Founders
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
