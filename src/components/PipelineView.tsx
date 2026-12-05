"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  Kanban,
  Plus,
  Search,
  Table2,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import type { OutreachStatus } from "@/types";
import { ModalDialog } from "./ModalDialog";

const STATUS_META: Record<
  OutreachStatus,
  { label: string; badgeClass: string }
> = {
  draft: {
    label: "Draft",
    badgeClass: "bg-[#F3F5F8] text-[#14171C]/75 border-black/10",
  },
  scheduled: {
    label: "Scheduled (Sim)",
    badgeClass: "bg-[#E8EEFF] text-[#0032FF] border-[#0032FF]/20",
  },
  contacted: {
    label: "Manually Contacted",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  replied: {
    label: "Replied",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  completed: {
    label: "Completed",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  archived: {
    label: "Archived",
    badgeClass: "bg-gray-100 text-gray-600 border-gray-200",
  },
};

export function PipelineView() {
  const {
    drafts,
    rankedFounders,
    updateStatus,
    updateDraftText,
    dismissFollowUp,
    previewPastChats,
    commitPastChats,
    setActiveTab,
    setActiveDraftId,
    showToast,
  } = useOutreach();

  const [viewLayout, setViewLayout] = useState<"list" | "kanban">("list");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pastModalOpen, setPastModalOpen] = useState(false);
  const [pastText, setPastText] = useState("");
  const [pastPreview, setPastPreview] = useState<ReturnType<typeof previewPastChats> | null>(null);
  const [selectedPastIds, setSelectedPastIds] = useState<string[]>([]);
  const [pastNotice, setPastNotice] = useState<string | null>(null);

  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(drafts)
      .map((draft) => ({
        draft,
        match: rankedFounders.find((r) => r.record.id === draft.founderId),
      }))
      .filter((item): item is { draft: typeof item.draft; match: NonNullable<typeof item.match> } =>
        Boolean(item.match)
      )
      .filter((item) => {
        if (filterStatus !== "all" && item.draft.status !== filterStatus) return false;
        if (!q) return true;
        return (
          item.match.record.founderName.toLowerCase().includes(q) ||
          item.match.record.startupName.toLowerCase().includes(q) ||
          item.draft.subject.toLowerCase().includes(q) ||
          item.draft.notes.toLowerCase().includes(q)
        );
      });
  }, [drafts, rankedFounders, filterStatus, search]);

  const counts = useMemo(() => {
    const all = Object.values(drafts);
    return {
      draft: all.filter((d) => d.status === "draft").length,
      scheduled: all.filter((d) => d.status === "scheduled").length,
      contacted: all.filter((d) => d.status === "contacted").length,
      replied: all.filter((d) => d.status === "replied").length,
      completed: all.filter((d) => d.status === "completed").length,
      archived: all.filter((d) => d.status === "archived").length,
      previews: all.filter(
        (d) =>
          d.previewStatus === "preview_created" ||
          d.previewStatus === "sandbox_simulated"
      ).length,
    };
  }, [drafts]);

  const openInMessages = (founderId: string, status: OutreachStatus) => {
    const bucket =
      status === "draft"
        ? "draft"
        : status === "scheduled"
          ? "scheduled"
          : "contacted";
    setActiveDraftId(founderId, bucket);
    setActiveTab("messages");
  };

  const handlePreviewPastChats = () => {
    if (!pastText.trim()) {
      setPastNotice("Enter at least one founder or startup name first.");
      setPastPreview(null);
      return;
    }
    const res = previewPastChats(pastText);
    setPastPreview(res);
    setSelectedPastIds(res.exact.map((m) => m.founderId));
    if (res.exact.length === 0 && res.ambiguous.length === 0) {
      setPastNotice("No matching founder or startup names found in your database.");
    } else {
      setPastNotice(null);
    }
  };

  const handleConfirmPastChats = () => {
    if (selectedPastIds.length === 0) {
      setPastNotice("Select at least one match to mark Completed.");
      return;
    }
    commitPastChats(selectedPastIds);
    setPastNotice(`Marked ${selectedPastIds.length} record(s) as Completed.`);
    setPastPreview(null);
    setPastText("");
    setSelectedPastIds([]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
            Step 4 · Real Outreach State Machine
          </p>
          <h1 className="font-editorial text-3xl text-[#14171C]">
            Outreach Pipeline & Reminders
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white border border-black/10 p-0.5">
            <button
              type="button"
              onClick={() => setViewLayout("list")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                viewLayout === "list" ? "bg-[#0032FF] text-white" : "text-[#14171C]/70"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewLayout("kanban")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                viewLayout === "kanban" ? "bg-[#0032FF] text-white" : "text-[#14171C]/70"
              }`}
            >
              <Kanban className="w-3.5 h-3.5" /> Board
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setPastNotice(null);
              setPastPreview(null);
              setSelectedPastIds([]);
              setPastModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-black/10 hover:border-[#0032FF]/40 text-xs font-semibold text-[#14171C] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#0032FF]" /> Add Past Chats
          </button>
        </div>
      </div>

      {/* Real Status Counters + Separate Preview Metric */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {(
          [
            ["All", Object.keys(drafts).length, "all", "bg-[#14171C]"],
            ["Drafts", counts.draft, "draft", "bg-slate-400"],
            ["Scheduled (Sim)", counts.scheduled, "scheduled", "bg-[#0032FF]"],
            ["Contacted (Real)", counts.contacted, "contacted", "bg-amber-500"],
            ["Replied", counts.replied, "replied", "bg-emerald-500"],
            ["Completed", counts.completed, "completed", "bg-indigo-500"],
            ["Archived", counts.archived, "archived", "bg-gray-400"],
          ] as const
        ).map(([label, val, filterVal, dotClass]) => (
          <button
            key={label}
            type="button"
            onClick={() => setFilterStatus(filterVal)}
            className={`text-left rounded-2xl bg-white border card-elevated p-3.5 transition cursor-pointer ${
              filterStatus === filterVal
                ? "border-[#0032FF] ring-1 ring-[#0032FF]/20"
                : "border-black/8 hover:border-black/20"
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#14171C]/60">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
              <span className="truncate">{label}</span>
            </div>
            <div className="font-mono text-xl font-bold text-[#14171C] mt-1">
              {val}
            </div>
          </button>
        ))}
      </div>

      {/* Search + Preview Info Bar */}
      <div className="rounded-2xl bg-white border border-black/8 card-elevated p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#14171C]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="pipeline-search"
            name="pipelineSearch"
            aria-label="Search pipeline records"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search founder, startup, subject, or notes..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#F3F5F8] text-sm focus:outline-none focus:ring-2 focus:ring-[#0032FF]/25"
          />
        </div>
        <span className="text-xs text-[#14171C]/65 font-mono">
          Safe previews logged separately: {counts.previews}
        </span>
      </div>

      {/* Board or Table */}
      {viewLayout === "kanban" ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-start">
          {(Object.keys(STATUS_META) as OutreachStatus[]).map((colStatus) => {
            const colItems = entries.filter((e) => e.draft.status === colStatus);
            const meta = STATUS_META[colStatus];
            return (
              <div
                key={colStatus}
                className="rounded-2xl bg-[#FAFBFD] border border-black/10 p-3 space-y-2.5 min-h-[190px]"
              >
                <div className="flex items-center justify-between border-b border-black/8 pb-2">
                  <span className="text-xs font-semibold text-[#14171C]">
                    {meta.label}
                  </span>
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white border border-black/8 text-[#14171C]/70">
                    {colItems.length}
                  </span>
                </div>
                {colItems.length === 0 ? (
                  <p className="text-[11px] text-[#14171C]/45 py-4 text-center">
                    Empty
                  </p>
                ) : (
                  colItems.map(({ draft, match }) => (
                    <div
                      key={draft.founderId}
                      className="rounded-xl bg-white border border-black/10 shadow-xs p-3 space-y-2 hover:border-[#0032FF]/35 transition"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#14171C]">
                          {match.record.founderName}
                        </div>
                        <div className="text-[11px] text-[#14171C]/60">
                          {match.record.startupName}
                        </div>
                      </div>
                      {draft.previewStatus !== "none" && (
                        <div className="text-[10px] font-mono text-emerald-700">
                          {draft.previewStatus.replace(/_/g, " ")}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => openInMessages(draft.founderId, draft.status)}
                        className="w-full py-1.5 rounded-lg bg-white border border-black/10 text-[11px] font-medium hover:border-[#0032FF]/40 cursor-pointer"
                      >
                        Open in Messages
                      </button>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-black/8 card-elevated overflow-hidden">
          {entries.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#14171C]/60">
              No records match this stage or search query.
            </div>
          ) : (
            <div className="divide-y divide-black/8">
              {entries.map(({ draft, match }) => {
                const meta = STATUS_META[draft.status];
                const isExpanded = expandedId === draft.founderId;
                const activeFollowUps = draft.followUps.filter(
                  (f) => f.status === "queued"
                );
                const followUpsSuppressed =
                  draft.status === "replied" ||
                  draft.status === "completed" ||
                  draft.status === "archived";

                return (
                  <div key={draft.founderId} className="p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-full text-white text-xs font-semibold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: match.record.accentHue }}
                        >
                          {match.record.avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm text-[#14171C]">
                              {match.record.founderName}
                            </span>
                            <span className="text-xs text-[#14171C]/60">
                              · {match.record.startupName}
                            </span>
                            <span
                              className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            {draft.previewStatus !== "none" && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {draft.previewStatus.replace(/_/g, " ")}
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-[#14171C]/60 mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="truncate max-w-md">{draft.subject}</span>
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
                                Ethereal Preview <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          id={`pipeline-status-${draft.founderId}`}
                          name={`outreachStatus-${draft.founderId}`}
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
                          onClick={() => openInMessages(draft.founderId, draft.status)}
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
                          Details ({activeFollowUps.length})
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-black/8 space-y-4">
                        <div>
                          <label
                            htmlFor={`notes-${draft.founderId}`}
                            className="block text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 mb-1"
                          >
                            Outreach & Call Notes
                          </label>
                          <input
                            id={`notes-${draft.founderId}`}
                            name={`notes-${draft.founderId}`}
                            value={draft.notes}
                            onChange={(e) =>
                              updateDraftText(draft.founderId, { notes: e.target.value })
                            }
                            placeholder="Add notes (e.g. 'Sent manually via Gmail; asked to share GitHub repo')"
                            className="w-full px-3 py-2 rounded-xl border border-black/10 text-xs focus:outline-none focus:border-[#0032FF]"
                          />
                        </div>

                        {/* Manual Follow-Up Reminders */}
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 mb-2">
                            Manual Follow-Up Reminders (Never Auto-Sent)
                            {followUpsSuppressed && " — Suppressed (Replied / Completed / Archived)"}
                          </div>
                          <div className="grid md:grid-cols-3 gap-3">
                            {draft.followUps.map((fu) => (
                              <div
                                key={fu.day}
                                className={`rounded-xl border p-3.5 text-xs space-y-2 ${
                                  fu.status !== "queued" || followUpsSuppressed
                                    ? "bg-gray-50 border-black/5 opacity-55"
                                    : "bg-[#FAFBFD] border-black/10"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-mono font-semibold text-[#0032FF]">
                                    Day +{fu.day}
                                    {fu.dueAtIso
                                      ? ` · ${new Date(fu.dueAtIso).toLocaleDateString("en-IN", {
                                          month: "short",
                                          day: "numeric",
                                        })}`
                                      : " (dates start when Contacted)"}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      aria-label={`Copy Day +${fu.day} follow-up`}
                                      onClick={async () => {
                                        try {
                                          await navigator.clipboard.writeText(
                                            `Subject: ${fu.subject}\n\n${fu.body}`
                                          );
                                          showToast(`Copied Day +${fu.day} follow-up draft.`);
                                        } catch {
                                          showToast("Clipboard unavailable.", "warn");
                                        }
                                      }}
                                      className="inline-flex items-center gap-1 text-[11px] text-[#0032FF] hover:underline cursor-pointer"
                                    >
                                      <Copy className="w-3 h-3" /> Copy
                                    </button>
                                    {fu.status === "queued" && !followUpsSuppressed && (
                                      <button
                                        type="button"
                                        onClick={() => dismissFollowUp(draft.founderId, fu.day)}
                                        className="text-[11px] text-[#14171C]/60 hover:text-red-600 cursor-pointer"
                                      >
                                        Dismiss
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <div className="font-mono text-[11px] text-[#14171C]/60 truncate">
                                  {fu.subject}
                                </div>
                                <p className="whitespace-pre-wrap text-[#14171C]/80 leading-relaxed">
                                  {fu.body}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Activity History */}
                        {draft.activityHistory.length > 0 && (
                          <div>
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 mb-1.5">
                              Activity History
                            </div>
                            <div className="space-y-1 text-xs text-[#14171C]/70">
                              {draft.activityHistory.slice(-5).map((ev) => (
                                <div key={ev.id} className="flex items-center justify-between gap-2">
                                  <span>• {ev.detail}</span>
                                  <span className="font-mono text-[10px] text-[#14171C]/50 shrink-0">
                                    {new Date(ev.timestamp).toLocaleString("en-IN", {
                                      month: "short",
                                      day: "numeric",
                                      hour: "numeric",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Two-Step Past Chats Import Modal */}
      <ModalDialog
        open={pastModalOpen}
        onClose={() => setPastModalOpen(false)}
        titleId="past-chats-title"
        title="Import Past Chats"
        subtitle="Marks founders you already spoke with as Completed and clears any simulated schedule."
        footer={
          <>
            <button
              type="button"
              onClick={() => setPastModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#14171C]/75 cursor-pointer"
            >
              Close
            </button>
            {!pastPreview ? (
              <button
                type="button"
                onClick={handlePreviewPastChats}
                className="px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold cursor-pointer"
              >
                Find Matches
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmPastChats}
                className="px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold cursor-pointer"
              >
                Confirm & Mark Completed ({selectedPastIds.length})
              </button>
            )}
          </>
        }
      >
        <div className="space-y-3">
          <label htmlFor="past-chats-input" className="block text-xs text-[#14171C]/70 leading-relaxed">
            Paste founder or startup names separated by commas or new lines. Ambiguous matches require explicit confirmation before changing any record.
          </label>
          <textarea
            id="past-chats-input"
            name="pastChatsInput"
            data-autofocus
            rows={3}
            value={pastText}
            onChange={(e) => {
              setPastText(e.target.value);
              setPastPreview(null);
            }}
            placeholder="e.g. Soham Ganatra, SigNoz, Razorpay"
            className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
          />

          {pastPreview && (pastPreview.exact.length > 0 || pastPreview.ambiguous.length > 0) && (
            <div className="space-y-2 rounded-xl bg-[#FAFBFD] border border-black/8 p-3 text-xs">
              <div className="font-semibold text-[#14171C]">
                Confirm records to mark Completed:
              </div>
              {[...pastPreview.exact, ...pastPreview.ambiguous].map((m) => {
                const isAmbig = pastPreview.ambiguous.some((a) => a.founderId === m.founderId);
                const checked = selectedPastIds.includes(m.founderId);
                return (
                  <label key={m.founderId} className="flex items-center gap-2 cursor-pointer">
                    <input
                      id={`past-chk-${m.founderId}`}
                      name={`pastChat-${m.founderId}`}
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedPastIds((prev) =>
                          e.target.checked
                            ? [...prev, m.founderId]
                            : prev.filter((id) => id !== m.founderId)
                        )
                      }
                    />
                    <span>
                      <strong>{m.founderName}</strong> ({m.startupName})
                    </span>
                    {isAmbig && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                        Needs confirmation (&ldquo;{m.matchedToken}&rdquo;)
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          )}

          {pastNotice && (
            <div role="status" className="rounded-xl bg-[#E8EEFF] text-[#0b227a] px-3.5 py-2.5 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0032FF] shrink-0" />
              <span>{pastNotice}</span>
            </div>
          )}
        </div>
      </ModalDialog>
    </div>
  );
}
