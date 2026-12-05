"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Plus,
  X,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import type { OutreachStatus } from "@/types";

const STATUS_META: Record<
  OutreachStatus,
  { label: string; badgeClass: string }
> = {
  draft: {
    label: "Draft",
    badgeClass: "bg-[#F3F5F8] text-[#14171C]/70 border-black/10",
  },
  scheduled: {
    label: "Scheduled",
    badgeClass: "bg-[#E8EEFF] text-[#0032FF] border-[#0032FF]/20",
  },
  contacted: {
    label: "Contacted (Test)",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  replied: {
    label: "Replied",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  completed: {
    label: "Chat Completed",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  archived: {
    label: "Archived",
    badgeClass: "bg-gray-100 text-gray-500 border-gray-200",
  },
};

export function PipelineView() {
  const {
    drafts,
    rankedFounders,
    updateStatus,
    updateDraft,
    dismissFollowUp,
    importPastChats,
    setActiveTab,
    setActiveDraftId,
  } = useOutreach();

  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pastModalOpen, setPastModalOpen] = useState(false);
  const [pastText, setPastText] = useState("");
  const [pastResult, setPastResult] = useState<string | null>(null);

  const entries = useMemo(() => {
    return Object.values(drafts)
      .map((draft) => ({
        draft,
        match: rankedFounders.find((r) => r.record.id === draft.founderId),
      }))
      .filter((item) => Boolean(item.match))
      .filter((item) =>
        filterStatus === "all" ? true : item.draft.status === filterStatus
      );
  }, [drafts, rankedFounders, filterStatus]);

  const counts = useMemo(() => {
    const all = Object.values(drafts);
    return {
      ranked: rankedFounders.length,
      drafted: all.filter((d) => d.status === "draft").length,
      scheduled: all.filter((d) => d.status === "scheduled").length,
      contacted: all.filter((d) => d.status === "contacted").length,
      replied: all.filter((d) => d.status === "replied").length,
      completed: all.filter((d) => d.status === "completed").length,
    };
  }, [drafts, rankedFounders.length]);

  useEffect(() => {
    if (!pastModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPastModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pastModalOpen]);

  const handleImportPast = () => {
    if (!pastText.trim()) {
      setPastResult("Enter at least one founder or startup name first.");
      return;
    }
    const res = importPastChats(pastText);
    setPastResult(
      res.matchedCount > 0
        ? `Marked ${res.matchedCount} as Chat Completed: ${res.names.join(", ")}`
        : "No matching founder or startup names found in your database."
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
            Step 4 · Track Outreach & Cadence
          </p>
          <h1 className="font-editorial text-3xl text-[#14171C]">
            Outreach Pipeline & Follow-Ups
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setPastResult(null);
            setPastModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-black/10 hover:border-[#0032FF]/40 text-xs font-semibold text-[#14171C] transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#0032FF]" /> Add Past Chats
        </button>
      </div>

      {/* Funnel Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          ["Pool Ranked", counts.ranked, "all"],
          ["Drafts", counts.drafted, "draft"],
          ["Scheduled", counts.scheduled, "scheduled"],
          ["Contacted", counts.contacted, "contacted"],
          ["Replied", counts.replied, "replied"],
          ["Chats Done", counts.completed, "completed"],
        ].map(([label, val, filterVal]) => (
          <button
            key={String(label)}
            type="button"
            onClick={() => setFilterStatus(String(filterVal))}
            className={`text-left rounded-2xl bg-white border p-4 transition cursor-pointer ${
              filterStatus === filterVal
                ? "border-[#0032FF] shadow-xs"
                : "border-black/8 hover:border-black/20"
            }`}
          >
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/45">
              {label}
            </div>
            <div className="font-mono text-2xl font-bold text-[#14171C] mt-1">
              {val}
            </div>
          </button>
        ))}
      </div>

      {/* Pipeline Table */}
      <div className="rounded-2xl bg-white border border-black/8 overflow-hidden shadow-2xs">
        {entries.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#14171C]/60">
            No contacts in this stage yet. Draft or schedule emails from the Directory or Messages tab.
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {entries.map(({ draft, match }) => {
              if (!match) return null;
              const meta = STATUS_META[draft.status];
              const isExpanded = expandedId === draft.founderId;
              const activeFollowUps = draft.followUps.filter(
                (f) => f.status !== "dismissed"
              );

              return (
                <div key={draft.founderId} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-full text-white text-xs font-semibold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: match.record.accentHue }}
                      >
                        {match.record.avatarInitials}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[#14171C]">
                            {match.record.founderName}
                          </span>
                          <span className="text-xs text-[#14171C]/55">
                            · {match.record.startupName}
                          </span>
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <div className="text-xs text-[#14171C]/55 mt-0.5 flex flex-wrap items-center gap-2">
                          <span>{draft.subject}</span>
                          {draft.scheduledAt && (
                            <span className="inline-flex items-center gap-1 text-[#0032FF]">
                              <Clock className="w-3 h-3" /> {draft.scheduledAt}
                            </span>
                          )}
                          {draft.etherealPreviewUrl && (
                            <a
                              href={draft.etherealPreviewUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-700 font-medium underline"
                            >
                              Test Preview <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Outreach status for ${match.record.founderName}`}
                        value={draft.status}
                        onChange={(e) =>
                          updateStatus(draft.founderId, e.target.value as OutreachStatus)
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-black/10 text-xs font-medium bg-white"
                      >
                        {Object.entries(STATUS_META).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveDraftId(draft.founderId);
                          setActiveTab("messages");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#F3F5F8] hover:bg-black/5 text-xs font-medium cursor-pointer"
                      >
                        Open Draft
                      </button>

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedId(isExpanded ? null : draft.founderId)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-black/10 text-xs font-medium text-[#14171C]/75 hover:bg-[#FAFBFD] cursor-pointer"
                      >
                        Follow-ups ({activeFollowUps.length})
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-black/5 space-y-4">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/45 mb-1">
                          Outreach & Call Notes
                        </label>
                        <input
                          value={draft.notes || ""}
                          onChange={(e) =>
                            updateDraft(draft.founderId, { notes: e.target.value })
                          }
                          placeholder="Add notes (e.g. 'Asked to share GitHub repo of MCP project')"
                          className="w-full px-3 py-2 rounded-xl border border-black/10 text-xs focus:outline-none focus:border-[#0032FF]"
                        />
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/45 mb-2">
                          Day 7 / 14 / 21 Follow-Up Cadence (Never Auto-Sent)
                        </div>
                        <div className="grid md:grid-cols-3 gap-3">
                          {draft.followUps.map((fu) => (
                            <div
                              key={fu.day}
                              className={`rounded-xl border p-3.5 text-xs space-y-2 ${
                                fu.status === "dismissed"
                                  ? "bg-gray-50 border-black/5 opacity-50"
                                  : "bg-[#FAFBFD] border-black/10"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono font-semibold text-[#0032FF]">
                                  Day +{fu.day}
                                </span>
                                {fu.status !== "dismissed" && (
                                  <button
                                    type="button"
                                    onClick={() => dismissFollowUp(draft.founderId, fu.day)}
                                    className="text-[11px] text-[#14171C]/50 hover:text-red-600 cursor-pointer"
                                  >
                                    Dismiss
                                  </button>
                                )}
                              </div>
                              <p className="whitespace-pre-wrap text-[#14171C]/80 leading-relaxed">
                                {fu.body}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Past Chats Modal */}
      {pastModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="past-chats-title"
          className="fixed inset-0 z-50 bg-[#0A1542]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-black/10 max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-black/5 flex items-center justify-between">
              <h2 id="past-chats-title" className="font-editorial text-2xl text-[#14171C]">
                Import Past Chats
              </h2>
              <button
                type="button"
                aria-label="Close import modal"
                onClick={() => setPastModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F3F5F8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-[#14171C]/65 leading-relaxed">
                Paste founder or startup names you&apos;ve already spoken with (one per line or comma-separated). Sutra marks them <strong>Chat Completed</strong> and pulls any scheduled cold emails out of Outbox so you never double-email someone.
              </p>
              <textarea
                rows={4}
                value={pastText}
                onChange={(e) => setPastText(e.target.value)}
                placeholder="e.g. Soham Ganatra, SigNoz, Razorpay"
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
              />
              {pastResult && (
                <div className="rounded-xl bg-[#E8EEFF] text-[#0b227a] px-3.5 py-2.5 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0032FF] shrink-0" />
                  <span>{pastResult}</span>
                </div>
              )}
            </div>
            <div className="px-5 py-3.5 border-t border-black/5 bg-[#FAFBFD] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPastModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-[#14171C]/70 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleImportPast}
                className="px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold cursor-pointer"
              >
                Mark as Completed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
