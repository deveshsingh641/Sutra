"use client";

import React, { useMemo, useRef, useState } from "react";
import { Check, RefreshCw, RotateCcw, Sparkles } from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import { applyTemplateVars, buildConnectionSentence } from "@/lib/emailComposer";

const MERGE_TAGS = [
  "{{first_name}}",
  "{{startup}}",
  "{{ai.connection}}",
  "{{user.name}}",
  "{{user.college}}",
  "{{user.skills}}",
  "{{target_role}}",
];

export function TemplateView() {
  const {
    customTemplate,
    setCustomTemplate,
    resetTemplateToDefault,
    reapplyTemplateToDrafts,
    rankedFounders,
    profile,
    tone,
  } = useOutreach();

  const [previewFounderId, setPreviewFounderId] = useState(
    rankedFounders[0]?.record.id ?? ""
  );
  const [appliedCount, setAppliedCount] = useState<number | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const previewMatch =
    rankedFounders.find((r) => r.record.id === previewFounderId) ?? rankedFounders[0];

  const previewRendered = useMemo(() => {
    if (!previewMatch) return { subject: "", body: "", connection: "" };
    const connection = buildConnectionSentence(previewMatch, profile, tone);
    return {
      subject: applyTemplateVars(customTemplate.subject, previewMatch, profile, connection),
      body: applyTemplateVars(customTemplate.body, previewMatch, profile, connection),
      connection,
    };
  }, [previewMatch, customTemplate, profile, tone]);

  const insertMergeTag = (tag: string) => {
    const el = bodyTextareaRef.current;
    if (!el) {
      setCustomTemplate({
        ...customTemplate,
        body: `${customTemplate.body} ${tag}`,
      });
      return;
    }
    const start = el.selectionStart ?? customTemplate.body.length;
    const end = el.selectionEnd ?? customTemplate.body.length;
    const nextBody =
      customTemplate.body.slice(0, start) + tag + customTemplate.body.slice(end);
    setCustomTemplate({ ...customTemplate, body: nextBody });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + tag.length, start + tag.length);
    });
  };

  const renderPreviewBody = () => {
    const idx = previewRendered.connection
      ? previewRendered.body.indexOf(previewRendered.connection)
      : -1;
    if (idx === -1) return previewRendered.body;
    return (
      <>
        {previewRendered.body.slice(0, idx)}
        <span className="ai-highlight">{previewRendered.connection}</span>
        {previewRendered.body.slice(idx + previewRendered.connection.length)}
      </>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
            Constrained Template Architecture
          </p>
          <h1 className="font-editorial text-3xl text-[#14171C]">
            Email Template & Merge Tags
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              resetTemplateToDefault();
              setAppliedCount(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-black/10 text-xs font-medium text-[#14171C]/75 hover:bg-[#F3F5F8] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Default
          </button>
          <button
            type="button"
            onClick={() => setAppliedCount(reapplyTemplateToDrafts())}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Re-apply to Drafts
          </button>
        </div>
      </div>

      {appliedCount !== null && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>
            {appliedCount > 0
              ? `Re-applied template across ${appliedCount} unscheduled ${appliedCount === 1 ? "draft" : "drafts"}.`
              : "No unscheduled drafts in Drafts bucket to update."}
          </span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-2xl bg-white border border-black/8 p-6 space-y-4 shadow-2xs">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 mb-2">
              Click to Insert Merge Variable
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MERGE_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => insertMergeTag(tag)}
                  className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-[#E8EEFF] text-[#0032FF] hover:bg-[#dbe4ff] cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="tpl-subject" className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
              Subject Template
            </label>
            <input
              id="tpl-subject"
              value={customTemplate.subject}
              onChange={(e) =>
                setCustomTemplate({ ...customTemplate, subject: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-black/10 font-mono text-xs focus:outline-none focus:border-[#0032FF]"
            />
          </div>

          <div>
            <label htmlFor="tpl-body" className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
              Body Template
            </label>
            <textarea
              id="tpl-body"
              ref={bodyTextareaRef}
              rows={11}
              value={customTemplate.body}
              onChange={(e) =>
                setCustomTemplate({ ...customTemplate, body: e.target.value })
              }
              className="w-full px-3.5 py-3 rounded-xl border border-black/10 font-mono text-xs leading-relaxed focus:outline-none focus:border-[#0032FF]"
            />
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-black/8 p-6 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Live Preview Against Directory
            </span>
            <select
              aria-label="Choose founder for live template preview"
              value={previewMatch?.record.id ?? ""}
              onChange={(e) => setPreviewFounderId(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-black/10 text-xs font-medium bg-white"
            >
              {rankedFounders.slice(0, 15).map((r) => (
                <option key={r.record.id} value={r.record.id}>
                  {r.record.founderName} · {r.record.startupName}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-[#FAFBFD] border border-black/8 p-5 space-y-3 text-sm">
            <div className="font-mono text-xs text-[#14171C]/65 border-b border-black/5 pb-2.5">
              Subject: {previewRendered.subject}
            </div>
            <div className="whitespace-pre-wrap leading-relaxed text-[#14171C]/85">
              {renderPreviewBody()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
