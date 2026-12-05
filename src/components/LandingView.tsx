"use client";

import React from "react";
import { ArrowRight, CheckCircle2, FileText, ShieldCheck, Sparkles, Users } from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";

export function LandingView() {
  const { setViewMode, setActiveTab, rankedFounders, loadSampleProfile } = useOutreach();

  const enterWorkspace = (tab: "onboarding" | "directory" | "messages" | "email-lab" = "onboarding") => {
    setActiveTab(tab);
    setViewMode("workspace");
  };

  const topThree = rankedFounders.slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F5F8] text-[#14171C]">
      {/* Daytime Sky Hero */}
      <header className="sky-hero relative overflow-hidden border-b border-black/5">
        <nav className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0032FF] text-white flex items-center justify-center font-editorial text-lg font-medium shadow-sm">
              S
            </div>
            <span className="font-editorial text-2xl tracking-tight text-[#14171C]">
              Sutra
            </span>
            <span className="ml-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/75 text-[#0032FF] border border-[#0032FF]/15">
              India Startups Edition
            </span>
          </div>

          <div className="flex items-center gap-5 text-sm">
            <button
              onClick={() => enterWorkspace("directory")}
              className="text-[#14171C]/75 hover:text-[#14171C] transition cursor-pointer"
            >
              Founders Pool ({rankedFounders.length})
            </button>
            <button
              onClick={() => enterWorkspace("email-lab")}
              className="text-[#14171C]/75 hover:text-[#14171C] transition cursor-pointer hidden sm:inline"
            >
              Email & MX Lab
            </button>
            <button
              onClick={() => enterWorkspace("onboarding")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0032FF] text-white font-medium hover:bg-[#0028cc] transition shadow-sm cursor-pointer"
            >
              Open Workspace <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </nav>

        <div className="max-w-4xl mx-auto px-6 pt-12 pb-16 text-center">
          <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 backdrop-blur border border-black/5 text-xs font-medium text-[#14171C]/80 mb-6">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0032FF]" />
            Zero API keys · Open-source & local-first · Safe test-send sandbox
          </p>
          <h1 className="font-editorial text-5xl sm:text-7xl leading-[0.98] text-[#14171C] mb-6">
            Cold emails to Indian founders that read like you wrote them.
          </h1>
          <p className="text-base sm:text-lg text-[#14171C]/70 max-w-2xl mx-auto mb-8 leading-relaxed">
            Upload your CV, see every fact Sutra extracts, rank {rankedFounders.length} curated startup founders across Bengaluru, Mumbai, Delhi-NCR, and Chennai by real shared ground, and review one honest personalized sentence side-by-side.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => enterWorkspace("onboarding")}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0032FF] text-white font-medium text-sm hover:bg-[#0028cc] transition shadow-md cursor-pointer"
            >
              Try it out <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                loadSampleProfile("fullstack-ai");
                enterWorkspace("directory");
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/90 text-[#14171C] font-medium text-sm border border-black/10 hover:bg-white transition cursor-pointer"
            >
              Explore Ranked Founders
            </button>
          </div>
        </div>

        {/* Floating App Preview Frame */}
        <div className="max-w-5xl mx-auto px-6 pb-14">
          <div className="rounded-2xl bg-white/95 backdrop-blur border border-black/10 shadow-[0_24px_60px_-15px_rgba(10,21,66,0.18)] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-black/5 bg-[#F8FAFC] flex items-center justify-between text-xs text-[#14171C]/60">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E2E8F0]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#E2E8F0]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#E2E8F0]" />
                <span className="ml-2 font-mono text-[11px]">sutra / workspace / messages</span>
              </div>
              <span className="text-[#0032FF] font-medium">Live Preview</span>
            </div>

            <div className="grid md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-black/5">
              {/* Mini Ranked Pool */}
              <div className="md:col-span-5 p-5 bg-[#FAFBFD]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/50">
                    Top Ranked Matches
                  </span>
                  <span className="text-xs font-mono text-[#0032FF]">{rankedFounders.length} curated</span>
                </div>
                <div className="space-y-2.5">
                  {topThree.map((item, idx) => (
                    <div
                      key={item.record.id}
                      onClick={() => enterWorkspace("directory")}
                      className={`p-3 rounded-xl border transition cursor-pointer ${
                        idx === 0
                          ? "bg-white border-[#0032FF]/40 shadow-sm"
                          : "bg-white/70 border-black/5 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-full text-white text-xs font-semibold flex items-center justify-center"
                            style={{ backgroundColor: item.record.accentHue }}
                          >
                            {item.record.avatarInitials}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-[#14171C]">
                              {item.record.founderName}
                            </div>
                            <div className="text-xs text-[#14171C]/60">
                              {item.record.founderRole} · {item.record.startupName}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-semibold text-[#0032FF] bg-[#E8EEFF] px-2 py-0.5 rounded-md">
                          {item.score}%
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {item.connections.slice(0, 2).map((c) => (
                          <span
                            key={c.label}
                            className="text-[11px] px-2 py-0.5 rounded-full bg-[#F3F5F8] text-[#14171C]/75 border border-black/5"
                          >
                            {c.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mini Highlighted Draft */}
              <div className="md:col-span-7 p-5 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/50">
                    Constrained Personalization
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E8EEFF] text-[#0032FF] font-medium">
                    1 verifiable sentence highlighted
                  </span>
                </div>
                {topThree[0] && (
                  <div className="rounded-xl border border-black/10 p-4 text-sm leading-relaxed space-y-3 text-[#14171C]/85">
                    <div className="text-xs text-[#14171C]/55 border-b border-black/5 pb-2 font-mono">
                      Subject: Founding Engineering Intern — {topThree[0].record.startupName} ({topThree[0].primaryConnection})
                    </div>
                    <p>Hi {topThree[0].record.founderName.split(" ")[0]},</p>
                    <p>
                      <span className="ai-highlight">
                        I&apos;ve been building hands-on with TypeScript &amp; AI Agents and follow {topThree[0].record.startupName}&apos;s work in {topThree[0].record.sector} closely.
                      </span>
                    </p>
                    <p className="text-[#14171C]/70">
                      I&apos;m Aarav, a final-year CS student shipping Next.js and Python tools. Would you be open to a brief 15-minute chat next week?
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hub & Ecosystem Strip */}
      <section className="border-b border-black/5 bg-white py-5">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#14171C]/55">
          <span className="font-medium uppercase tracking-wider">Curated Indian Startups Across</span>
          <div className="flex flex-wrap items-center gap-6 font-medium text-[#14171C]/75">
            <span>Sarvam AI</span>
            <span>Composio</span>
            <span>Bolna AI (YC F25)</span>
            <span>Cardboard (YC W26)</span>
            <span>SigNoz</span>
            <span>Razorpay</span>
            <span>Appsmith</span>
            <span>Sprinto</span>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0032FF] mb-2">
            How Sutra Works
          </p>
          <h2 className="font-editorial text-4xl sm:text-5xl text-[#14171C] leading-tight">
            Built around honest overlap, not AI volume.
          </h2>
        </div>

        <div className="grid md:grid-cols-4 gap-5">
          {[
            {
              icon: FileText,
              step: "01",
              title: "Glass-Box CV Parsing",
              desc: "Drop a PDF or TXT resume and answer two prompts. Watch exact colleges, stacks, and companies light up under 'What Sutra read'.",
            },
            {
              icon: Users,
              step: "02",
              title: "Explainable Founder Ranking",
              desc: "Score 44 verified Indian startup founders across 38 startups on shared alma mater, past orgs, tech stack, hub, and stage.",
            },
            {
              icon: Sparkles,
              step: "03",
              title: "Side-by-Side Review",
              desc: "Lock the body into a crisp 100-word note and isolate AI to one highlighted connection sentence beside the founder's full dossier.",
            },
            {
              icon: CheckCircle2,
              step: "04",
              title: "Safe Test Send & Cadence",
              desc: "Test-send to your own inbox via free Ethereal SMTP, schedule send windows, and manage Day 7/14/21 follow-ups.",
            },
          ].map((card) => (
            <div
              key={card.step}
              className="rounded-2xl bg-white border border-black/5 p-6 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-9 h-9 rounded-xl bg-[#E8EEFF] text-[#0032FF] flex items-center justify-center">
                    <card.icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono text-xs text-[#14171C]/40">{card.step}</span>
                </div>
                <h3 className="text-base font-semibold text-[#14171C] mb-2">{card.title}</h3>
                <p className="text-sm text-[#14171C]/65 leading-relaxed">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Night Sky Footer CTA */}
      <footer className="night-sky-footer text-white mt-auto">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <h2 className="font-editorial text-4xl sm:text-5xl mb-4">
            Start with one thoughtful batch of five founders.
          </h2>
          <p className="text-white/70 text-sm sm:text-base max-w-xl mx-auto mb-8">
            Built for the Proofr Founding Tech Internship assignment. No paid API keys required, and real founders are strictly protected from accidental sends.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => enterWorkspace("onboarding")}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0032FF] text-white text-sm font-medium hover:bg-[#1a47ff] transition cursor-pointer"
            >
              Launch Sutra Workspace <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => enterWorkspace("email-lab")}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 text-white text-sm font-medium border border-white/15 hover:bg-white/15 transition cursor-pointer"
            >
              Inspect Email & MX Lab
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
