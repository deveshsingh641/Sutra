"use client";

import React, { useMemo } from "react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Mail,
  MessageSquare,
  Sparkles,
  Users,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import { isUserProfileEmpty } from "@/lib/matcher";

export function OverviewPanel() {
  const {
    appMode,
    switchMode,
    profile,
    rankedFounders,
    drafts,
    setActiveTab,
    setInspectedFounderId,
    setActiveDraftId,
    generateDrafts,
  } = useOutreach();

  const profileCompletion = useMemo(() => {
    const checks = [
      Boolean(profile.name.trim()),
      Boolean(profile.college.trim()),
      profile.skills.length > 0,
      profile.targetSectors.length > 0,
      Boolean(profile.city.trim()),
      Boolean(profile.outsideWorkAnswer.trim() || profile.whyStartupsAnswer.trim()),
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [profile]);

  const draftList = useMemo(() => Object.values(drafts), [drafts]);

  const metrics = useMemo(() => {
    const existingDrafts = draftList.filter((d) => d.status === "draft").length;
    const scheduledSandbox = draftList.filter((d) => d.status === "scheduled").length;
    const previewsCreated = draftList.filter(
      (d) =>
        d.previewStatus === "preview_created" ||
        d.previewStatus === "sandbox_simulated"
    ).length;
    const realReplies = draftList.filter(
      (d) => d.status === "replied" || d.status === "completed"
    ).length;
    const manuallyContacted = draftList.filter((d) => d.status === "contacted").length;
    const totalFunnel = Math.max(
      1,
      existingDrafts + scheduledSandbox + manuallyContacted + realReplies
    );
    return {
      existingDrafts,
      scheduledSandbox,
      previewsCreated,
      realReplies,
      manuallyContacted,
      totalFunnel,
    };
  }, [draftList]);

  const profileEmpty = isUserProfileEmpty(profile);

  const recommendedAction = useMemo(() => {
    if (profileEmpty || profileCompletion < 50) {
      return {
        title: "Add your background or upload a CV",
        desc: "Your profile has no confirmed skills or education yet. Add your details or load Demo Mode to rank founders meaningfully.",
        cta: "Complete Background & CV",
        action: () => setActiveTab("onboarding"),
      };
    }
    if (draftList.length === 0) {
      return {
        title: "Explore your ranked Indian startup founders",
        desc: `${rankedFounders.length} founders are ranked against your profile. Select your top matches to generate grounded drafts.`,
        cta: "Open Founders Pool",
        action: () => setActiveTab("directory"),
      };
    }
    if (metrics.existingDrafts > 0) {
      return {
        title: "Review your unscheduled drafts",
        desc: `You have ${metrics.existingDrafts} draft${metrics.existingDrafts === 1 ? "" : "s"} waiting for review, test preview, or simulated scheduling.`,
        cta: "Review Messages",
        action: () => setActiveTab("messages"),
      };
    }
    return {
      title: "Track outreach & manual follow-up reminders",
      desc: "Check your pipeline statuses, record manual outreach replies, or verify startup domain MX records.",
      cta: "Open Outreach Tracker",
      action: () => setActiveTab("pipeline"),
    };
  }, [
    profileEmpty,
    profileCompletion,
    draftList.length,
    metrics.existingDrafts,
    rankedFounders.length,
    setActiveTab,
  ]);

  const topMatches = useMemo(() => rankedFounders.slice(0, 4), [rankedFounders]);

  const recentActivity = useMemo(() => {
    const events = draftList.flatMap((d) => {
      const founder = rankedFounders.find((r) => r.record.id === d.founderId)?.record;
      return d.activityHistory.map((ev) => ({
        ...ev,
        founderId: d.founderId,
        founderLabel: founder ? `${founder.founderName} (${founder.startupName})` : d.founderId,
      }));
    });
    return events
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 6);
  }, [draftList, rankedFounders]);

  const upcomingReminders = useMemo(() => {
    const items: {
      founderId: string;
      founderName: string;
      startupName: string;
      day: number;
      dueAtIso?: string;
    }[] = [];

    for (const d of draftList) {
      if (d.status !== "contacted") continue;
      const founder = rankedFounders.find((r) => r.record.id === d.founderId)?.record;
      if (!founder) continue;
      for (const fu of d.followUps) {
        if (fu.status === "queued") {
          items.push({
            founderId: d.founderId,
            founderName: founder.founderName,
            startupName: founder.startupName,
            day: fu.day,
            dueAtIso: fu.dueAtIso,
          });
        }
      }
    }

    return items
      .sort((a, b) => {
        if (a.dueAtIso && b.dueAtIso) {
          return new Date(a.dueAtIso).getTime() - new Date(b.dueAtIso).getTime();
        }
        return a.day - b.day;
      })
      .slice(0, 5);
  }, [draftList, rankedFounders]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0032FF]">
              Workspace Overview
            </span>
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                appMode === "demo"
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              {appMode === "demo" ? "Demo Mode (Sample Data)" : "Your Profile (Local-First)"}
            </span>
          </div>
          <h1 className="font-editorial text-3xl text-[#14171C]">
            {profile.name.trim() ? `Welcome back, ${profile.name.split(" ")[0]}` : "Start your Indian startup outreach"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {appMode === "real" ? (
            <button
              type="button"
              onClick={() => switchMode("demo", "fullstack-ai")}
              className="px-3.5 py-2 rounded-xl bg-white border border-black/10 text-xs font-medium text-[#14171C] hover:border-[#0032FF]/40 transition cursor-pointer"
            >
              Switch to Demo Mode
            </button>
          ) : (
            <button
              type="button"
              onClick={() => switchMode("real")}
              className="px-3.5 py-2 rounded-xl bg-white border border-black/10 text-xs font-medium text-[#14171C] hover:border-[#0032FF]/40 transition cursor-pointer"
            >
              Exit Demo → Clean Profile
            </button>
          )}
          <button
            type="button"
            onClick={recommendedAction.action}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] transition cursor-pointer"
          >
            {recommendedAction.cta} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Real-Derived KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Profile Complete", value: `${profileCompletion}%`, ring: profileCompletion, icon: FileText, tab: "onboarding" as const },
          { label: "Founders Ranked", value: String(rankedFounders.length), ring: null, icon: Users, tab: "directory" as const },
          { label: "Active Drafts", value: String(metrics.existingDrafts), ring: null, icon: Mail, tab: "messages" as const },
          { label: "Scheduled (Sim)", value: String(metrics.scheduledSandbox), ring: null, icon: CalendarClock, tab: "pipeline" as const },
          { label: "Test Previews", value: String(metrics.previewsCreated), ring: null, icon: Eye, tab: "messages" as const },
          { label: "Real Replies", value: String(metrics.realReplies), ring: null, icon: MessageSquare, tab: "pipeline" as const },
        ].map((card) => {
          const circumference = 2 * Math.PI * 12;
          const dashOffset =
            card.ring !== null ? circumference * (1 - card.ring / 100) : 0;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setActiveTab(card.tab)}
              className="text-left rounded-2xl bg-white border border-black/8 card-elevated p-4 hover:border-[#0032FF]/40 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF]"
            >
              <div className="flex items-center justify-between text-[#14171C]/60 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  {card.label}
                </span>
                <card.icon className="w-3.5 h-3.5 text-[#0032FF]" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono text-2xl font-bold text-[#14171C]">{card.value}</div>
                {card.ring !== null && (
                  <svg className="w-8 h-8 -rotate-90 shrink-0" viewBox="0 0 32 32" aria-hidden="true">
                    <circle
                      cx="16"
                      cy="16"
                      r="12"
                      fill="none"
                      stroke="#E8EEFF"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="16"
                      cy="16"
                      r="12"
                      fill="none"
                      stroke="#0032FF"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Pipeline Funnel Strip */}
      <div className="rounded-2xl bg-white border border-black/8 card-elevated px-4 sm:px-5 py-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#14171C]">Outreach Pipeline Mix</span>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#14171C]/70">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-400" /> Draft ({metrics.existingDrafts})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0032FF]" /> Scheduled ({metrics.scheduledSandbox})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Contacted ({metrics.manuallyContacted})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Replied/Done ({metrics.realReplies})
            </span>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-[#F3F5F8] overflow-hidden flex">
          {draftList.length === 0 ? (
            <div className="h-full w-full bg-[#F3F5F8]" />
          ) : (
            <>
              <div
                className="h-full bg-slate-400 transition-all"
                style={{ width: `${(metrics.existingDrafts / metrics.totalFunnel) * 100}%` }}
              />
              <div
                className="h-full bg-[#0032FF] transition-all"
                style={{ width: `${(metrics.scheduledSandbox / metrics.totalFunnel) * 100}%` }}
              />
              <div
                className="h-full bg-amber-500 transition-all"
                style={{ width: `${(metrics.manuallyContacted / metrics.totalFunnel) * 100}%` }}
              />
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${(metrics.realReplies / metrics.totalFunnel) * 100}%` }}
              />
            </>
          )}
        </div>
      </div>

      {/* High-Contrast Recommended Next Action Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#14171C] to-[#1f2633] text-white p-5 sm:p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 text-[#7aa2ff] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7aa2ff]">
              Recommended Next Step
            </div>
            <h2 className="text-base font-semibold text-white mt-0.5">
              {recommendedAction.title}
            </h2>
            <p className="text-xs text-white/75 mt-0.5 max-w-2xl leading-relaxed">
              {recommendedAction.desc}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={recommendedAction.action}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#1a47ff] shadow-sm transition cursor-pointer shrink-0"
        >
          {recommendedAction.cta} <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Highest-Relevance Matches */}
        <div className="lg:col-span-7 min-w-0 rounded-2xl bg-white border border-black/8 card-elevated p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#14171C]">
                Highest-Relevance Matches
              </h2>
              <p className="text-xs text-[#14171C]/60">
                Heuristic overlap points (max 100) — never a calibrated reply probability.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("directory")}
              className="text-xs font-semibold text-[#0032FF] hover:underline cursor-pointer"
            >
              View all {rankedFounders.length} →
            </button>
          </div>

          {profileEmpty ? (
            <div className="rounded-xl bg-[#FAFBFD] border border-dashed border-black/15 p-6 text-center space-y-2">
              <p className="text-sm font-medium text-[#14171C]">
                Add your skills, education, or target sectors to compute match scores.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("onboarding")}
                className="px-4 py-2 rounded-xl bg-[#E8EEFF] text-[#0032FF] text-xs font-semibold cursor-pointer"
              >
                Open Background & CV
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {topMatches.map((m) => (
                <div
                  key={m.record.id}
                  className="rounded-xl border border-black/8 p-3.5 flex flex-wrap items-center justify-between gap-3 hover:border-[#0032FF]/35 transition"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className="w-9 h-9 rounded-full text-white text-xs font-semibold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: m.record.accentHue }}
                    >
                      {m.record.avatarInitials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[#14171C] truncate">
                        {m.record.founderName} ·{" "}
                        <span className="text-[#0032FF]">{m.record.startupName}</span>
                      </div>
                      <div className="text-xs text-[#14171C]/65 truncate">
                        {m.relevanceReason}
                      </div>
                      <div className="mt-1.5 h-1 w-28 max-w-full rounded-full bg-[#F3F5F8] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0032FF]"
                          style={{ width: `${Math.min(100, m.score)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs font-semibold px-2 py-1 rounded-md bg-[#E8EEFF] text-[#0032FF]">
                      {m.score} pts
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedFounderId(m.record.id);
                        setActiveTab("directory");
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-black/10 text-xs font-medium hover:bg-[#F3F5F8] cursor-pointer"
                    >
                      Dossier
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const existing = drafts[m.record.id];
                        if (existing) {
                          const bucket =
                            existing.status === "scheduled"
                              ? "scheduled"
                              : existing.status === "draft"
                                ? "draft"
                                : "contacted";
                          setActiveDraftId(m.record.id, bucket);
                        } else {
                          generateDrafts([m.record.id]);
                          setActiveDraftId(m.record.id, "draft");
                        }
                        setActiveTab("messages");
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#14171C] text-white text-xs font-medium hover:bg-black cursor-pointer"
                    >
                      {drafts[m.record.id] ? "Open Draft" : "Draft"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Recent Activity + Manual Reminders */}
        <div className="lg:col-span-5 min-w-0 space-y-5">
          <div className="rounded-2xl bg-white border border-black/8 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#14171C]">
              Upcoming Manual Follow-Up Reminders
            </h2>
            {upcomingReminders.length === 0 ? (
              <p className="text-xs text-[#14171C]/60">
                No queued follow-up reminders. Mark an actual outreach as{" "}
                <strong>Contacted</strong> in the Pipeline to calculate Day +7/+14/+21 due dates.
              </p>
            ) : (
              <div className="space-y-2">
                {upcomingReminders.map((rem) => (
                  <button
                    key={`${rem.founderId}-${rem.day}`}
                    type="button"
                    onClick={() => setActiveTab("pipeline")}
                    className="w-full text-left rounded-xl bg-[#FAFBFD] border border-black/8 p-3 flex items-center justify-between gap-2 hover:border-[#0032FF]/35 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#14171C]">
                        {rem.founderName} · {rem.startupName}
                      </div>
                      <div className="text-[11px] text-[#14171C]/60">
                        Day +{rem.day} manual bump
                        {rem.dueAtIso
                          ? ` · Due ${new Date(rem.dueAtIso).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                            })}`
                          : ""}
                      </div>
                    </div>
                    <Clock className="w-3.5 h-3.5 text-[#0032FF] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-black/8 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#14171C]">Recent Activity</h2>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-[#14171C]/60">
                No activity recorded yet. Generate a draft, run a test preview, or update a status to see history here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentActivity.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-2.5 text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0032FF] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-medium text-[#14171C] truncate">
                        {ev.founderLabel}
                      </div>
                      <div className="text-[#14171C]/65">{ev.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
