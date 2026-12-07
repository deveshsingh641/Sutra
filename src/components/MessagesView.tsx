"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  Paperclip,
  RefreshCw,
  Send,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import {
  type TonePreset,
  validateOllamaSentence,
} from "@/lib/emailComposer";
import { generateFounderEmailPatterns } from "@/lib/emailFinder";
import {
  isProtectedStartupEmail,
  isValidEmailAddress,
  MAX_PREVIEW_ATTACHMENT_BYTES,
  validateAttachmentFile,
} from "@/lib/safety";
import { FounderDossier } from "./FounderDossier";
import { ModalDialog } from "./ModalDialog";
import { SchedulerModal } from "./SchedulerModal";

function renderBodyWithHighlight(body: string, sentence: string) {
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

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function MessagesView() {
  const {
    drafts,
    rankedFounders,
    profile,
    activeDraftId,
    setActiveDraftId,
    messagesBucket,
    setMessagesBucket,
    updateDraftText,
    switchTone,
    applyOllamaSentence,
    undoDraftVersion,
    deleteDraft,
    generateDrafts,
    scheduleDrafts,
    cancelSchedule,
    scheduleConfig,
    recordPreviewOutcome,
    updateStatus,
    tone,
    setActiveTab,
    sessionAttachment,
    setSessionAttachment,
    showToast,
  } = useOutreach();

  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [regenerateConfirmOpen, setRegenerateConfirmOpen] = useState(false);
  const [testEmailInput, setTestEmailInput] = useState(profile.email || "");
  const [consentThirdParty, setConsentThirdParty] = useState(false);
  const [previewBusy, setPreviewBusy] = useState<"ethereal" | "sandbox" | null>(null);
  const [testNotice, setTestNotice] = useState<{
    ok: boolean;
    text: string;
    previewUrl?: string;
  } | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [ollamaBusy, setOllamaBusy] = useState(false);
  const [ollamaNote, setOllamaNote] = useState<string | null>(null);

  const ollamaSeqRef = useRef(0);
  const attachInputRef = useRef<HTMLInputElement | null>(null);
  const latestDraftsRef = useRef(drafts);

  useEffect(() => {
    latestDraftsRef.current = drafts;
  }, [drafts]);

  const bucketList = useMemo(() => {
    return Object.values(drafts).filter((d) => {
      if (messagesBucket === "draft") return d.status === "draft";
      if (messagesBucket === "scheduled") return d.status === "scheduled";
      return (
        d.status === "contacted" ||
        d.status === "replied" ||
        d.status === "completed" ||
        d.status === "archived"
      );
    });
  }, [drafts, messagesBucket]);

  const currentDraft =
    bucketList.find((d) => d.founderId === activeDraftId) ?? bucketList[0] ?? null;

  const currentMatch = currentDraft
    ? rankedFounders.find((r) => r.record.id === currentDraft.founderId) ?? null
    : null;

  const currentIndex = currentDraft
    ? bucketList.findIndex((d) => d.founderId === currentDraft.founderId)
    : -1;

  const draftIdsAll = Object.values(drafts)
    .filter((d) => d.status === "draft")
    .map((d) => d.founderId);

  const wordCount = currentDraft?.body.trim()
    ? currentDraft.body.trim().split(/\s+/).length
    : 0;

  const handleAttachmentPick = async (file: File) => {
    setAttachmentError(null);
    const check = validateAttachmentFile(file, MAX_PREVIEW_ATTACHMENT_BYTES);
    if (!check.valid) {
      setAttachmentError(check.error || "Invalid attachment.");
      return;
    }
    const buf = await file.arrayBuffer();
    setSessionAttachment({
      fileName: file.name,
      sizeBytes: file.size,
      mimeType: file.type || "application/pdf",
      contentBase64: arrayBufferToBase64(buf),
    });
    if (currentDraft) {
      updateDraftText(currentDraft.founderId, { attachResume: true });
    }
  };

  const handleOllamaPolish = async () => {
    if (!currentDraft || !currentMatch) return;
    const seq = ++ollamaSeqRef.current;
    const targetFounderId = currentDraft.founderId;
    const initialBody = currentDraft.body;
    const initialSubject = currentDraft.subject;

    setOllamaBusy(true);
    setOllamaNote(null);

    try {
      const res = await fetch("/api/ollama", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderName: currentMatch.record.founderName,
          startupName: currentMatch.record.startupName,
          tagline: currentMatch.record.tagline,
          sharedFacts: currentMatch.connections.map((c) => c.detail),
          userHeadline: profile.headline,
        }),
      });
      const data = (await res.json()) as {
        available?: boolean;
        sentence?: string;
        model?: string;
        reason?: string;
      };

      // Guard against stale async responses or live user edits/switches mid-flight
      if (seq !== ollamaSeqRef.current) return;
      const latestDraft = latestDraftsRef.current[targetFounderId];
      if (
        !latestDraft ||
        latestDraft.body !== initialBody ||
        latestDraft.subject !== initialSubject
      ) {
        setOllamaNote(
          "Skipped applying Ollama suggestion because you edited or switched drafts while it ran."
        );
        return;
      }

      if (!data.available || !data.sentence) {
        setOllamaNote(
          data.reason ||
            "Optional Ollama integration is unavailable or unconfigured — keeping deterministic factual sentence."
        );
        return;
      }

      const validation = validateOllamaSentence(data.sentence, currentMatch, profile);
      if (!validation.valid) {
        setOllamaNote(
          `${validation.reason} Kept deterministic sentence instead.`
        );
        return;
      }

      applyOllamaSentence(targetFounderId, data.sentence, data.model || "llama3.2");
      setOllamaNote(`Polished connection hook via local Ollama (${data.model || "llama3.2"}).`);
    } catch {
      if (seq === ollamaSeqRef.current) {
        setOllamaNote("Ollama unavailable; keeping deterministic factual sentence.");
      }
    } finally {
      if (seq === ollamaSeqRef.current) setOllamaBusy(false);
    }
  };

  const handlePreviewDispatch = async (mode: "ethereal" | "sandbox") => {
    if (!currentDraft || !currentMatch) return;
    setPreviewBusy(mode);
    setTestNotice(null);

    const willAttach =
      mode === "ethereal" && currentDraft.attachResume && Boolean(sessionAttachment);

    try {
      const res = await fetch("/api/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testEmail: testEmailInput,
          subject: currentDraft.subject,
          body: currentDraft.body,
          founderName: currentMatch.record.founderName,
          startupName: currentMatch.record.startupName,
          mode,
          consentConfirmed: willAttach ? consentThirdParty : true,
          attachment: willAttach ? sessionAttachment : undefined,
        }),
      });
      const data = (await res.json()) as {
        outcome?: "preview_created" | "sandbox_simulated" | "preview_failed";
        error?: string;
        note?: string;
        previewUrl?: string;
        recipient?: string;
      };

      if (!res.ok || data.outcome === "preview_failed") {
        recordPreviewOutcome(currentDraft.founderId, {
          previewStatus: "preview_failed",
          recipient: testEmailInput,
          error: data.error || "Preview failed.",
        });
        setTestNotice({ ok: false, text: data.error || "Test preview failed." });
        return;
      }

      recordPreviewOutcome(currentDraft.founderId, {
        previewStatus: data.outcome ?? (mode === "sandbox" ? "sandbox_simulated" : "preview_created"),
        recipient: data.recipient || testEmailInput,
        previewUrl: data.previewUrl,
      });
      setTestNotice({
        ok: true,
        text: data.note || "Preview logged safely without marking founder contacted.",
        previewUrl: data.previewUrl,
      });
    } catch {
      recordPreviewOutcome(currentDraft.founderId, {
        previewStatus: "preview_failed",
        recipient: testEmailInput,
        error: "Network error during preview request.",
      });
      setTestNotice({ ok: false, text: "Network error during preview request." });
    } finally {
      setPreviewBusy(null);
    }
  };

  const skipToNext = () => {
    if (bucketList.length <= 1) return;
    const nextIdx = (currentIndex + 1) % bucketList.length;
    setActiveDraftId(bucketList[nextIdx].founderId);
    setTestNotice(null);
    setOllamaNote(null);
  };

  const skipToPrev = () => {
    if (bucketList.length <= 1) return;
    const prevIdx = (currentIndex - 1 + bucketList.length) % bucketList.length;
    setActiveDraftId(bucketList[prevIdx].founderId);
    setTestNotice(null);
    setOllamaNote(null);
  };

  const candidatePattern = currentMatch
    ? generateFounderEmailPatterns(
        currentMatch.record.founderName,
        currentMatch.record.domain,
        currentMatch.record.stage === "Pre-Seed / Seed" ? "small" : "growth"
      )[0]
    : null;

  const isBlockedDomain = isProtectedStartupEmail(testEmailInput);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Header & Bucket Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
            Step 3 · Review, Preview & Plan
          </p>
          <h1 className="font-editorial text-3xl text-[#14171C]">Messages Workspace</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-white border border-black/10 p-0.5">
            {(
              [
                ["draft", "Drafts"],
                ["scheduled", "Scheduled (Sim)"],
                ["contacted", "Outreach Log"],
              ] as const
            ).map(([key, label]) => {
              const count = Object.values(drafts).filter((d) =>
                key === "draft"
                  ? d.status === "draft"
                  : key === "scheduled"
                    ? d.status === "scheduled"
                    : d.status === "contacted" ||
                      d.status === "replied" ||
                      d.status === "completed" ||
                      d.status === "archived"
              ).length;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setMessagesBucket(key);
                    setTestNotice(null);
                    setOllamaNote(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    messagesBucket === key
                      ? "bg-[#0032FF] text-white"
                      : "text-[#14171C]/70 hover:text-[#14171C]"
                  }`}
                >
                  {label} ({count})
                </button>
              );
            })}
          </div>

          {currentDraft && bucketList.length > 0 && (
            <div className="inline-flex items-center rounded-xl bg-white border border-black/10 p-0.5">
              <button
                type="button"
                aria-label="Previous founder draft"
                disabled={bucketList.length <= 1}
                onClick={skipToPrev}
                className="p-1.5 rounded-lg text-[#14171C]/70 hover:bg-[#F3F5F8] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-xs px-2 text-[#14171C]/75">
                {currentIndex + 1} of {bucketList.length}
              </span>
              <button
                type="button"
                aria-label="Next founder draft"
                disabled={bucketList.length <= 1}
                onClick={skipToNext}
                className="p-1.5 rounded-lg text-[#14171C]/70 hover:bg-[#F3F5F8] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {!currentDraft || !currentMatch ? (
        <div className="rounded-2xl bg-white border border-black/8 p-10 text-center space-y-3">
          <Mail className="w-8 h-8 text-[#0032FF] mx-auto opacity-80" />
          <h2 className="text-base font-semibold text-[#14171C]">
            No messages in{" "}
            {messagesBucket === "draft"
              ? "Drafts"
              : messagesBucket === "scheduled"
                ? "Scheduled (Sim)"
                : "Outreach Log"}
          </h2>
          <p className="text-sm text-[#14171C]/65 max-w-md mx-auto">
            Select founders in the directory to generate grounded drafts, or switch buckets above.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab("directory")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold cursor-pointer"
          >
            Go to Founders Pool <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Composer + Preview Controls */}
          <div className="lg:col-span-7 min-w-0 space-y-4">
            {/* Queue Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {bucketList.map((d) => {
                const m = rankedFounders.find((r) => r.record.id === d.founderId);
                if (!m) return null;
                const active = d.founderId === currentDraft.founderId;
                return (
                  <button
                    key={d.founderId}
                    type="button"
                    onClick={() => {
                      setActiveDraftId(d.founderId);
                      setTestNotice(null);
                      setOllamaNote(null);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
                      active
                        ? "bg-white border-[#0032FF] text-[#0032FF]"
                        : "bg-white/75 border-black/8 text-[#14171C]/75 hover:bg-white"
                    }`}
                  >
                    <span className="font-semibold">{m.record.founderName.split(" ")[0]}</span>
                    <span className="text-[#14171C]/50">· {m.record.startupName}</span>
                    {d.manuallyEdited && (
                      <span className="text-[10px] font-mono text-amber-700" title="Manually edited">
                        •
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-white border border-black/10 card-elevated overflow-hidden">
              {/* Email Client Envelope Header */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-black/8 bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-2.5">
                <div className="text-xs space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#14171C]/50 w-10">
                      From
                    </span>
                    <span className="font-medium text-[#14171C]">
                      {profile.name.trim() || "Your Profile"}
                    </span>
                    {profile.email.trim() && (
                      <span className="font-mono text-[11px] text-[#14171C]/60">
                        &lt;{profile.email.trim()}&gt;
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#14171C]/50 w-10">
                      Target
                    </span>
                    <span className="font-semibold text-[#14171C]">
                      {currentMatch.record.founderName}
                    </span>
                    <span className="font-mono text-[#14171C]/65 break-all">
                      &lt;{candidatePattern?.email ?? `founder@${currentMatch.record.domain}`}&gt;
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-black/10 text-[#14171C]/60">
                      unverified convention
                    </span>
                  </div>
                  {currentDraft.scheduledAt && (
                    <div className="text-[11px] text-[#0032FF] font-medium pt-0.5">
                      Simulated schedule: {currentDraft.scheduledAt}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex rounded-lg bg-white border border-black/10 p-0.5">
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
                        onClick={() => {
                          switchTone(tKey as TonePreset, currentDraft.founderId);
                          showToast(`Applied ${label} hook tone.`, "info");
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                          tone === tKey
                            ? "bg-[#14171C] text-white"
                            : "text-[#14171C]/75 hover:text-[#14171C]"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    title="Copy subject and body"
                    aria-label="Copy subject and body"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          `Subject: ${currentDraft.subject}\n\n${currentDraft.body}`
                        );
                        showToast("Copied subject and email body.");
                      } catch {
                        showToast("Clipboard unavailable — select text to copy.", "warn");
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/10 bg-white hover:bg-[#F3F5F8] text-[11px] font-medium cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>

                  {currentDraft.versions.length > 0 && (
                    <button
                      type="button"
                      title="Undo last draft change"
                      aria-label="Undo last draft change"
                      onClick={() => {
                        undoDraftVersion(currentDraft.founderId);
                        showToast("Reverted to previous draft snapshot.", "info");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/10 bg-white hover:bg-[#F3F5F8] text-[11px] font-medium cursor-pointer"
                    >
                      <Undo2 className="w-3 h-3" /> Undo
                    </button>
                  )}

                  <button
                    type="button"
                    title="Full regenerate draft"
                    aria-label="Full regenerate draft"
                    onClick={() => {
                      if (currentDraft.manuallyEdited) {
                        setRegenerateConfirmOpen(true);
                      } else {
                        generateDrafts([currentDraft.founderId], {
                          tone,
                          forceOverwrite: true,
                        });
                        showToast("Regenerated draft cleanly.", "info");
                      }
                    }}
                    className="p-1.5 rounded-lg border border-black/10 bg-white hover:bg-[#F3F5F8] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#14171C]/75" />
                  </button>
                </div>
              </div>

              {/* Subject + Editable Body */}
              <div className="p-4 sm:p-5 space-y-4">
                <div>
                  <label htmlFor="draft-subject" className="block text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 mb-1">
                    Subject
                  </label>
                  <input
                    id="draft-subject"
                    name="draftSubject"
                    value={currentDraft.subject}
                    onChange={(e) =>
                      updateDraftText(currentDraft.founderId, { subject: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm font-medium focus:outline-none focus:border-[#0032FF]"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="draft-body" className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60">
                      Email Body (Manual edits preserved on tone switch)
                    </label>
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded-full border ${
                        wordCount > 135
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : wordCount >= 70
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-[#F3F5F8] text-[#14171C]/65 border-black/10"
                      }`}
                    >
                      {wordCount} words · {wordCount > 135 ? "trim <130" : "sweet spot"} · autosaved
                    </span>
                  </div>
                  <textarea
                    id="draft-body"
                    name="draftBody"
                    rows={9}
                    value={currentDraft.body}
                    onChange={(e) =>
                      updateDraftText(currentDraft.founderId, { body: e.target.value })
                    }
                    className="w-full px-3.5 py-3 rounded-xl border border-black/10 text-sm leading-relaxed focus:outline-none focus:border-[#0032FF]"
                  />
                </div>

                {/* Highlighted Fact-Verification Preview + Evidence */}
                <div className="rounded-xl bg-[#F8FAFF] border border-[#0032FF]/15 border-l-[3px] border-l-[#0032FF] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0032FF] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Grounded Hook Check
                    </span>
                    <button
                      type="button"
                      disabled={ollamaBusy}
                      onClick={handleOllamaPolish}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-black/10 hover:border-[#0032FF]/40 font-medium text-[#14171C] cursor-pointer disabled:opacity-50"
                    >
                      {ollamaBusy ? "Checking Ollama..." : "Polish Hook via Local Ollama"}
                    </button>
                  </div>

                  <div className="text-xs leading-relaxed text-[#14171C]/85">
                    {renderBodyWithHighlight(
                      currentDraft.body,
                      currentDraft.aiConnectionSentence
                    )}
                  </div>

                  {currentMatch.connections.length > 0 && (
                    <div className="pt-2 border-t border-black/8 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-[#14171C]/60 font-medium">Evidence:</span>
                      {currentMatch.connections.slice(0, 3).map((c) => (
                        <span
                          key={`${c.category}-${c.label}`}
                          className="px-2 py-0.5 rounded-full bg-white border border-black/10 text-[#14171C]/75"
                        >
                          {c.label} ({c.basis})
                        </span>
                      ))}
                    </div>
                  )}

                  {ollamaNote && (
                    <div className="text-[11px] text-[#0032FF]">{ollamaNote}</div>
                  )}
                </div>

                {/* Genuine Session Attachment Controls */}
                <div className="rounded-xl border border-black/8 p-3.5 bg-[#FAFBFD] space-y-2">
                  <input
                    id="draft-attach-input"
                    name="draftAttachment"
                    ref={attachInputRef}
                    type="file"
                    accept=".pdf,.txt,.md"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleAttachmentPick(f);
                      if (attachInputRef.current) attachInputRef.current.value = "";
                    }}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <Paperclip className="w-3.5 h-3.5 text-[#0032FF]" />
                      {sessionAttachment ? (
                        <span>
                          <strong>{sessionAttachment.fileName}</strong> (
                          {Math.max(1, Math.round(sessionAttachment.sizeBytes / 1024))} KB · session memory only)
                        </span>
                      ) : profile.resumeMeta ? (
                        <span className="text-[#14171C]/70">
                          CV metadata recorded ({profile.resumeMeta.fileName}). Re-select file to attach to preview.
                        </span>
                      ) : (
                        <span className="text-[#14171C]/65">
                          No attachment loaded (optional, max 2 MB .pdf/.txt/.md).
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => attachInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-black/10 text-[11px] font-medium hover:bg-[#F3F5F8] cursor-pointer"
                      >
                        <Upload className="w-3 h-3" /> {sessionAttachment ? "Replace" : "Attach File"}
                      </button>
                      {sessionAttachment && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraftText(currentDraft.founderId, {
                                attachResume: !currentDraft.attachResume,
                              })
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                              currentDraft.attachResume
                                ? "bg-[#E8EEFF] text-[#0032FF] border-[#0032FF]/25"
                                : "bg-white text-[#14171C]/65 border-black/10"
                            }`}
                          >
                            {currentDraft.attachResume ? "Included ✓" : "Excluded"}
                          </button>
                          <button
                            type="button"
                            aria-label="Remove attachment"
                            onClick={() => {
                              setSessionAttachment(null);
                              updateDraftText(currentDraft.founderId, { attachResume: false });
                            }}
                            className="p-1 rounded-lg text-[#14171C]/55 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {attachmentError && (
                    <p className="text-[11px] text-red-700">{attachmentError}</p>
                  )}
                </div>

                {/* Bottom Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/8">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Delete draft"
                      onClick={() => {
                        deleteDraft(currentDraft.founderId);
                        setTestNotice(null);
                        setOllamaNote(null);
                      }}
                      className="p-2 rounded-lg text-[#14171C]/60 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="Delete draft"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    {currentDraft.status !== "contacted" &&
                      currentDraft.status !== "replied" &&
                      currentDraft.status !== "completed" && (
                        <button
                          type="button"
                          onClick={() => updateStatus(currentDraft.founderId, "contacted")}
                          className="px-3 py-1.5 rounded-lg border border-black/10 text-xs font-medium text-[#14171C]/80 hover:bg-[#F3F5F8] cursor-pointer"
                        >
                          Record Real Outreach Manually
                        </button>
                      )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={skipToNext}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-black/10 text-xs font-medium text-[#14171C]/75 hover:bg-[#F3F5F8] cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Next
                    </button>

                    {messagesBucket === "scheduled" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setSchedulerOpen(true)}
                          className="px-3.5 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] cursor-pointer"
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelSchedule(currentDraft.founderId)}
                          className="px-3.5 py-2 rounded-xl border border-black/10 text-xs font-medium text-[#14171C] hover:bg-[#F3F5F8] cursor-pointer"
                        >
                          Cancel Schedule
                        </button>
                      </>
                    ) : messagesBucket === "draft" ? (
                      <button
                        type="button"
                        onClick={() => setSchedulerOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] transition cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5" /> Schedule (Sim) (
                        {Math.max(1, draftIdsAll.length)})
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {/* Safe Test Preview Card */}
            <div className="rounded-2xl bg-white border border-black/10 card-elevated p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#14171C]">
                  Safe Test Preview (Does Not Mark Contacted)
                </h3>
                <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  Preview: {currentDraft.previewStatus.replace(/_/g, " ")}
                </span>
              </div>
              <p className="text-xs text-[#14171C]/65">
                <strong>Ethereal Preview</strong> sends a single test message to your personal email via third-party Ethereal SMTP (returns a public preview link). <strong>Sandbox Simulation</strong> logs locally with zero external network transfer.
              </p>

              <div className="flex flex-wrap gap-2">
                <input
                  id="test-preview-email"
                  name="testPreviewEmail"
                  type="email"
                  aria-label="Your personal email address for safe test preview"
                  value={testEmailInput}
                  onChange={(e) => setTestEmailInput(e.target.value)}
                  placeholder="your.email@gmail.com"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                />
                <button
                  type="button"
                  disabled={previewBusy !== null}
                  onClick={() => handlePreviewDispatch("ethereal")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#14171C] text-white text-xs font-semibold hover:bg-black transition cursor-pointer disabled:opacity-50"
                >
                  {previewBusy === "ethereal" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Create Ethereal Preview
                </button>
                <button
                  type="button"
                  disabled={previewBusy !== null}
                  onClick={() => handlePreviewDispatch("sandbox")}
                  className="px-3.5 py-2 rounded-xl border border-black/10 text-xs font-semibold text-[#14171C] hover:bg-[#F3F5F8] cursor-pointer disabled:opacity-50"
                >
                  Run Sandbox Sim
                </button>
              </div>

              {sessionAttachment && currentDraft.attachResume && (
                <label className="flex items-start gap-2 text-xs text-[#14171C]/75 cursor-pointer bg-[#FAFBFD] border border-black/8 rounded-xl p-2.5">
                  <input
                    id="consent-ethereal-upload"
                    name="consentThirdParty"
                    type="checkbox"
                    checked={consentThirdParty}
                    onChange={(e) => setConsentThirdParty(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I consent to transferring <strong>{sessionAttachment.fileName}</strong> to Ethereal&apos;s third-party test SMTP server when creating an Ethereal Preview.
                  </span>
                </label>
              )}

              {isBlockedDomain && (
                <div role="alert" className="text-xs text-red-700 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Startup domains and subdomains are blocked. Enter your personal email address.</span>
                </div>
              )}

              {isValidEmailAddress(testEmailInput) && !isBlockedDomain && (
                <div>
                  <a
                    href={`mailto:${encodeURIComponent(testEmailInput)}?subject=${encodeURIComponent(currentDraft.subject)}&body=${encodeURIComponent(currentDraft.body)}`}
                    className="text-xs font-medium text-[#0032FF] hover:underline"
                  >
                    Open draft in your local mail app (mailto) →
                  </a>
                </div>
              )}

              {testNotice && (
                <div
                  role={testNotice.ok ? "status" : "alert"}
                  className={`rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-2 ${
                    testNotice.ok
                      ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
                      : "bg-red-50 border border-red-200 text-red-700"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{testNotice.text}</span>
                  </div>
                  {testNotice.previewUrl && (
                    <a
                      href={testNotice.previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline text-emerald-800"
                    >
                      Open Ethereal Preview <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Side-by-Side Founder Dossier */}
          <div className="lg:col-span-5 min-w-0 rounded-2xl bg-white border border-black/10 card-elevated p-5 lg:sticky lg:top-6 max-h-[84vh] overflow-y-auto">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 pb-3 mb-4 border-b border-black/8">
              Side-by-Side Founder Evidence
            </div>
            <FounderDossier
              match={currentMatch}
              outreachStatus={currentDraft.status}
              compact
            />
          </div>
        </div>
      )}

      {/* Scheduler Modal */}
      <SchedulerModal
        open={schedulerOpen}
        draftCount={
          messagesBucket === "scheduled" && currentDraft
            ? 1
            : draftIdsAll.length > 0
              ? draftIdsAll.length
              : currentDraft
                ? 1
                : 0
        }
        initialConfig={scheduleConfig}
        isRescheduling={messagesBucket === "scheduled"}
        onClose={() => setSchedulerOpen(false)}
        onConfirm={(cfg) => {
          const targets =
            messagesBucket === "scheduled" && currentDraft
              ? [currentDraft.founderId]
              : draftIdsAll.length > 0
                ? draftIdsAll
                : currentDraft
                  ? [currentDraft.founderId]
                  : [];
          scheduleDrafts(targets, cfg);
          setSchedulerOpen(false);
          setMessagesBucket("scheduled");
        }}
        onCancelSchedule={() => {
          if (currentDraft) cancelSchedule(currentDraft.founderId);
          setSchedulerOpen(false);
          setMessagesBucket("draft");
        }}
      />

      {/* Full Regenerate Confirmation Modal */}
      <ModalDialog
        open={regenerateConfirmOpen}
        onClose={() => setRegenerateConfirmOpen(false)}
        titleId="regen-confirm-title"
        title="Overwrite Manually Edited Draft?"
        subtitle="Your previous text will still be saved in Undo history."
        footer={
          <>
            <button
              type="button"
              onClick={() => setRegenerateConfirmOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#14171C]/75 hover:bg-black/5 cursor-pointer"
            >
              Keep My Edits
            </button>
            <button
              type="button"
              onClick={() => {
                if (currentDraft) {
                  generateDrafts([currentDraft.founderId], {
                    tone,
                    forceOverwrite: true,
                  });
                }
                setRegenerateConfirmOpen(false);
              }}
              className="px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold cursor-pointer"
            >
              Regenerate Draft
            </button>
          </>
        }
      >
        <p className="text-xs text-[#14171C]/75 leading-relaxed">
          You have manually edited this email. Regenerating replaces both the subject and body with a fresh template while keeping your notes, preview status, and an Undo snapshot.
        </p>
      </ModalDialog>
    </div>
  );
}
