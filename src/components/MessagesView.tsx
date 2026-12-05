"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  Paperclip,
  RefreshCw,
  Send,
  SkipForward,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import { buildConnectionSentence, type TonePreset } from "@/lib/emailComposer";
import { generateFounderEmailPatterns } from "@/lib/emailFinder";
import { FounderDossier } from "./FounderDossier";
import { SchedulerModal } from "./SchedulerModal";
import { isProtectedStartupEmail, isValidEmailAddress } from "@/lib/safety";

function renderBodyWithHighlight(body: string, sentence: string) {
  if (!sentence || !body.includes(sentence)) {
    return <div className="whitespace-pre-wrap">{body}</div>;
  }
  const idx = body.indexOf(sentence);
  const before = body.slice(0, idx);
  const after = body.slice(idx + sentence.length);
  return (
    <div className="whitespace-pre-wrap">
      {before}
      <span className="ai-highlight">{sentence}</span>
      {after}
    </div>
  );
}

export function MessagesView() {
  const {
    drafts,
    rankedFounders,
    profile,
    activeDraftId,
    setActiveDraftId,
    updateDraft,
    deleteDraft,
    generateDrafts,
    scheduleDrafts,
    scheduleConfig,
    markDraftSentTest,
    updateStatus,
    tone,
    setTone,
    setActiveTab,
  } = useOutreach();

  const [bucket, setBucket] = useState<"draft" | "scheduled" | "contacted">("draft");
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [testEmailInput, setTestEmailInput] = useState(profile.email || "");
  const [sendingTest, setSendingTest] = useState(false);
  const [testNotice, setTestNotice] = useState<{
    ok: boolean;
    text: string;
    previewUrl?: string;
  } | null>(null);
  const [ollamaBusy, setOllamaBusy] = useState(false);
  const [ollamaNote, setOllamaNote] = useState<string | null>(null);

  const bucketList = useMemo(() => {
    const list = Object.values(drafts).filter((d) => {
      if (bucket === "draft") return d.status === "draft";
      if (bucket === "scheduled") return d.status === "scheduled";
      return d.status === "contacted" || d.status === "replied" || d.status === "completed";
    });
    return list;
  }, [drafts, bucket]);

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

  const handleToneChange = (nextTone: TonePreset) => {
    setTone(nextTone);
    if (currentDraft) {
      generateDrafts([currentDraft.founderId], nextTone);
    }
  };

  const handleOllamaPolish = async () => {
    if (!currentDraft || !currentMatch) return;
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
      };
      if (data.available && data.sentence) {
        const oldSentence = currentDraft.aiConnectionSentence;
        const newBody = currentDraft.body.includes(oldSentence)
          ? currentDraft.body.replace(oldSentence, data.sentence)
          : `${data.sentence}\n\n${currentDraft.body}`;
        updateDraft(currentDraft.founderId, {
          aiConnectionSentence: data.sentence,
          body: newBody,
        });
        setOllamaNote(`Polished via local Ollama (${data.model}).`);
      } else {
        setOllamaNote(
          "Local Ollama not detected on :11434 — using zero-cost deterministic factual personalizer."
        );
      }
    } catch {
      setOllamaNote("Ollama unavailable; keeping deterministic factual sentence.");
    } finally {
      setOllamaBusy(false);
    }
  };

  const handleTestSend = async () => {
    if (!currentDraft || !currentMatch) return;
    setSendingTest(true);
    setTestNotice(null);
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
          mode: "ethereal",
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        note?: string;
        previewUrl?: string;
        recipient?: string;
      };
      if (!res.ok) {
        setTestNotice({ ok: false, text: data.error || "Test send failed." });
        return;
      }

      markDraftSentTest(currentDraft.founderId, {
        testRecipient: data.recipient || testEmailInput,
        etherealPreviewUrl: data.previewUrl,
      });
      setTestNotice({
        ok: true,
        text: data.note || "Test email dispatched safely!",
        previewUrl: data.previewUrl,
      });
    } catch {
      setTestNotice({ ok: false, text: "Network error during test send." });
    } finally {
      setSendingTest(false);
    }
  };

  const skipToNext = () => {
    if (bucketList.length <= 1) return;
    const nextIdx = (currentIndex + 1) % bucketList.length;
    setActiveDraftId(bucketList[nextIdx].founderId);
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

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-5">
      {/* Header & Bucket Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
            Step 3 · Review & Safe Test Send
          </p>
          <h1 className="font-editorial text-3xl text-[#14171C]">Messages Workspace</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-white border border-black/10 p-0.5">
            {(
              [
                ["draft", "Drafts"],
                ["scheduled", "Outbox"],
                ["contacted", "Sent Log"],
              ] as const
            ).map(([key, label]) => {
              const count = Object.values(drafts).filter((d) =>
                key === "draft"
                  ? d.status === "draft"
                  : key === "scheduled"
                    ? d.status === "scheduled"
                    : d.status === "contacted" || d.status === "replied" || d.status === "completed"
              ).length;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setBucket(key);
                    setTestNotice(null);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    bucket === key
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
            <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-white border border-black/10 text-[#14171C]/70">
              {currentIndex + 1} of {bucketList.length}
            </span>
          )}
        </div>
      </div>

      {!currentDraft || !currentMatch ? (
        <div className="rounded-2xl bg-white border border-black/8 p-12 text-center space-y-3">
          <Mail className="w-8 h-8 text-[#0032FF] mx-auto opacity-80" />
          <h2 className="text-base font-semibold text-[#14171C]">
            No messages in {bucket === "draft" ? "Drafts" : bucket === "scheduled" ? "Outbox" : "Sent Log"}
          </h2>
          <p className="text-sm text-[#14171C]/60 max-w-md mx-auto">
            Pick founders from the directory to generate personalized drafts, or switch tabs above.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab("directory")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold cursor-pointer"
          >
            Go to Founder Directory <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Composer + Highlight Preview + Safe Test Send */}
          <div className="lg:col-span-7 space-y-4">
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
                    className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
                      active
                        ? "bg-white border-[#0032FF] text-[#0032FF] shadow-2xs"
                        : "bg-white/70 border-black/8 text-[#14171C]/70 hover:bg-white"
                    }`}
                  >
                    <span className="font-semibold">{m.record.founderName.split(" ")[0]}</span>
                    <span className="text-[#14171C]/45">· {m.record.startupName}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-white border border-black/8 shadow-2xs overflow-hidden">
              {/* Composer Header */}
              <div className="px-5 py-3.5 border-b border-black/5 bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs space-y-0.5">
                  <div>
                    <span className="text-[#14171C]/50">To:</span>{" "}
                    <span className="font-semibold text-[#14171C]">
                      {currentMatch.record.founderName}
                    </span>{" "}
                    <span className="font-mono text-[#14171C]/60">
                      &lt;{candidatePattern?.email ?? `founder@${currentMatch.record.domain}`}&gt;
                    </span>
                    <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-[#E8EEFF] text-[#0032FF] font-mono">
                      inferred pattern · sandboxed
                    </span>
                  </div>
                  {currentDraft.scheduledAt && (
                    <div className="text-[11px] text-[#0032FF] font-medium">
                      Scheduled window: {currentDraft.scheduledAt}
                    </div>
                  )}
                </div>

                {/* Tone & Regenerate */}
                <div className="flex items-center gap-1.5">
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
                      onClick={() => handleToneChange(tKey)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                        tone === tKey
                          ? "bg-[#14171C] text-white border-[#14171C]"
                          : "bg-white text-[#14171C]/70 border-black/10"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    title="Regenerate connection sentence"
                    aria-label="Regenerate connection sentence"
                    onClick={() => {
                      const nextSentence = buildConnectionSentence(
                        currentMatch,
                        profile,
                        tone
                      );
                      generateDrafts([currentDraft.founderId], tone);
                      setOllamaNote(`Regenerated using ${nextSentence.slice(0, 38)}...`);
                    }}
                    className="p-1.5 rounded-lg border border-black/10 bg-white hover:bg-[#F3F5F8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF]"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#14171C]/70" />
                  </button>
                </div>
              </div>

              {/* Subject + Editable Body */}
              <div className="p-5 space-y-4">
                <div>
                  <label htmlFor="draft-subject" className="block text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 mb-1">
                    Subject
                  </label>
                  <input
                    id="draft-subject"
                    value={currentDraft.subject}
                    onChange={(e) =>
                      updateDraft(currentDraft.founderId, { subject: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm font-medium focus:outline-none focus:border-[#0032FF]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="draft-body" className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60">
                      Email Body (Editable)
                    </label>
                    <span className="text-[11px] text-[#14171C]/60 font-mono">
                      {currentDraft.body.trim() ? currentDraft.body.trim().split(/\s+/).length : 0} words · saved locally
                    </span>
                  </div>
                  <textarea
                    id="draft-body"
                    rows={9}
                    value={currentDraft.body}
                    onChange={(e) =>
                      updateDraft(currentDraft.founderId, { body: e.target.value })
                    }
                    className="w-full px-3.5 py-3 rounded-xl border border-black/10 text-sm leading-relaxed focus:outline-none focus:border-[#0032FF]"
                  />
                </div>

                {/* Highlighted Fact-Verification Preview */}
                <div className="rounded-xl bg-[#FAFBFD] border border-black/5 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0032FF] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Highlighted Personalization Check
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
                  <div className="text-xs leading-relaxed text-[#14171C]/80">
                    {renderBodyWithHighlight(
                      currentDraft.body,
                      currentDraft.aiConnectionSentence
                    )}
                  </div>
                  {ollamaNote && (
                    <div className="text-[11px] text-[#0032FF] pt-1">{ollamaNote}</div>
                  )}
                </div>

                {/* Bottom Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(currentDraft.founderId, {
                          attachResume: !currentDraft.attachResume,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                        currentDraft.attachResume
                          ? "bg-[#E8EEFF] text-[#0032FF] border-[#0032FF]/25"
                          : "bg-white text-[#14171C]/60 border-black/10"
                      }`}
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      {currentDraft.attachResume
                        ? profile.resumeFileName || "Resume attached"
                        : "Attach CV"}
                    </button>

                    <button
                      type="button"
                      aria-label="Delete draft"
                      onClick={() => {
                        deleteDraft(currentDraft.founderId);
                        setTestNotice(null);
                        setOllamaNote(null);
                      }}
                      className="p-2 rounded-lg text-[#14171C]/50 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="Delete draft"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={skipToNext}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-black/10 text-xs font-medium text-[#14171C]/75 hover:bg-[#F3F5F8] cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Next
                    </button>

                    {bucket === "scheduled" ? (
                      <button
                        type="button"
                        onClick={() => updateStatus(currentDraft.founderId, "draft")}
                        className="px-3.5 py-2 rounded-xl border border-black/10 text-xs font-medium text-[#14171C] hover:bg-[#F3F5F8] cursor-pointer"
                      >
                        Move back to Drafts
                      </button>
                    ) : bucket === "draft" ? (
                      <button
                        type="button"
                        onClick={() => setSchedulerOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] transition cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5" /> Schedule Send (
                        {Math.max(1, draftIdsAll.length)})
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {/* Safe Test Send Card */}
            <div className="rounded-2xl bg-white border border-black/8 p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#14171C]">
                  Test-Send to Yourself (Assignment Safe Mode)
                </h3>
                <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  Founder domains blocked
                </span>
              </div>
              <p className="text-xs text-[#14171C]/60">
                Enter your own email to dispatch a real test preview via free Ethereal SMTP (returns a live hosted inbox preview link) and mark this founder as &ldquo;Contacted&rdquo; in your tracker.
              </p>

              <div className="flex flex-wrap gap-2">
                <input
                  type="email"
                  aria-label="Your personal email address for safe test send"
                  value={testEmailInput}
                  onChange={(e) => setTestEmailInput(e.target.value)}
                  placeholder="your.email@gmail.com"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                />
                <button
                  type="button"
                  disabled={sendingTest}
                  onClick={handleTestSend}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#14171C] text-white text-xs font-semibold hover:bg-black transition cursor-pointer disabled:opacity-50"
                >
                  {sendingTest ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Send Test to Myself
                </button>
                {isValidEmailAddress(testEmailInput) &&
                  !isProtectedStartupEmail(testEmailInput) && (
                    <a
                      href={`mailto:${encodeURIComponent(testEmailInput)}?subject=${encodeURIComponent(currentDraft.subject)}&body=${encodeURIComponent(currentDraft.body)}`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-black/10 text-xs font-medium text-[#14171C]/80 hover:bg-[#F3F5F8]"
                    >
                      Open Mail App
                    </a>
                  )}
              </div>

              {testNotice && (
                <div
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
                      Open Ethereal Inbox Preview <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Side-by-Side Founder Dossier */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-black/8 p-5 shadow-2xs lg:sticky lg:top-6 max-h-[84vh] overflow-y-auto">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/45 pb-3 mb-4 border-b border-black/5">
              Side-by-Side Dossier Verification
            </div>
            <FounderDossier match={currentMatch} compact />
          </div>
        </div>
      )}

      <SchedulerModal
        open={schedulerOpen}
        draftCount={draftIdsAll.length > 0 ? draftIdsAll.length : currentDraft ? 1 : 0}
        initialConfig={scheduleConfig}
        onClose={() => setSchedulerOpen(false)}
        onConfirm={(cfg) => {
          const targets =
            draftIdsAll.length > 0
              ? draftIdsAll
              : currentDraft
                ? [currentDraft.founderId]
                : [];
          scheduleDrafts(targets, cfg);
          setSchedulerOpen(false);
          setBucket("scheduled");
        }}
      />
    </div>
  );
}
