"use client";

import React, { useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, RefreshCw, RotateCcw, Sparkles } from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import {
  applyTemplateVars,
  buildConnectionSentence,
  SUPPORTED_TEMPLATE_TOKENS,
  validateTemplate,
} from "@/lib/emailComposer";
import { ModalDialog } from "./ModalDialog";

export function TemplateView() {
  const {
    customTemplate,
    setCustomTemplate,
    resetTemplateToDefault,
    reapplyTemplateToDrafts,
    rankedFounders,
    profile,
    tone,
    showToast,
  } = useOutreach();

  const [previewFounderId, setPreviewFounderId] = useState(
    rankedFounders[0]?.record.id ?? ""
  );
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const [onlyUnedited, setOnlyUnedited] = useState(true);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const previewMatch =
    rankedFounders.find((r) => r.record.id === previewFounderId) ?? rankedFounders[0];

  const validation = useMemo(
    () => validateTemplate(customTemplate.subject, customTemplate.body),
    [customTemplate]
  );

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

  const previewWords = previewRendered.body.trim()
    ? previewRendered.body.trim().split(/\s+/).length
    : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
            Constrained Template Architecture
          </p>
          <h1 className="font-editorial text-3xl text-[#14171C]">
            Email Template & Merge Tags
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-1.5 text-xs text-[#14171C]/75 cursor-pointer bg-white px-3 py-2 rounded-xl border border-black/10">
            <input
              id="tpl-only-unedited"
              name="preserveManualEdits"
              type="checkbox"
              checked={onlyUnedited}
              onChange={(e) => setOnlyUnedited(e.target.checked)}
            />
            Preserve manually edited drafts
          </label>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-black/10 text-xs font-medium text-[#14171C]/75 hover:bg-[#F3F5F8] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Default
          </button>

          <button
            type="button"
            disabled={!validation.valid}
            onClick={() => {
              const updated = reapplyTemplateToDrafts(onlyUnedited);
              const msg =
                updated > 0
                  ? `Applied template to ${updated} ${onlyUnedited ? "unedited " : ""}draft${updated === 1 ? "" : "s"}.`
                  : "No eligible drafts in Drafts bucket matched the selected preservation rule.";
              setAppliedNotice(msg);
              showToast(msg, updated > 0 ? "success" : "info");
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] disabled:opacity-40 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Apply to Drafts
          </button>
        </div>
      </div>

      {!validation.valid && (
        <div
          role="alert"
          className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            Unsupported template variables detected:{" "}
            <strong className="font-mono">{validation.unsupportedTokens.join(", ")}</strong>. Remove or replace them with supported tokens below before applying.
          </span>
        </div>
      )}

      {appliedNotice && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{appliedNotice}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 min-w-0 rounded-2xl bg-white border border-black/8 card-elevated p-5 sm:p-6 space-y-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 mb-2">
              Supported Merge Variables (click to insert)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUPPORTED_TEMPLATE_TOKENS.map((tag) => (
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
            <label htmlFor="tpl-subject" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
              Subject Template
            </label>
            <input
              id="tpl-subject"
              name="templateSubject"
              value={customTemplate.subject}
              onChange={(e) =>
                setCustomTemplate({ ...customTemplate, subject: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-black/10 font-mono text-xs focus:outline-none focus:border-[#0032FF]"
            />
          </div>

          <div>
            <label htmlFor="tpl-body" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
              Body Template
            </label>
            <textarea
              id="tpl-body"
              name="templateBody"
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

        <div className="lg:col-span-6 min-w-0 rounded-2xl bg-white border border-black/8 card-elevated p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Live Preview Against Directory
            </span>
            <select
              id="tpl-preview-founder"
              name="previewFounder"
              aria-label="Choose founder for live template preview"
              value={previewMatch?.record.id ?? ""}
              onChange={(e) => setPreviewFounderId(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-black/10 text-xs font-medium bg-white max-w-full"
            >
              {rankedFounders.slice(0, 15).map((r) => (
                <option key={r.record.id} value={r.record.id}>
                  {r.record.founderName} · {r.record.startupName}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-[#FAFBFD] border border-black/8 overflow-hidden text-sm">
            <div className="px-4 py-3 bg-white border-b border-black/8 flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-xs text-[#14171C]/80 truncate">
                Subject: {previewRendered.subject}
              </div>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded-full border shrink-0 ${
                  previewWords > 135
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                {previewWords} words
              </span>
            </div>
            <div className="p-4 sm:p-5 whitespace-pre-wrap leading-relaxed text-[#14171C]/85">
              {renderPreviewBody()}
            </div>
          </div>
        </div>
      </div>

      <ModalDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        titleId="reset-tpl-title"
        title="Reset Email Template?"
        subtitle="Restores the default subject and body template without altering existing drafts."
        footer={
          <>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#14171C]/75 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetTemplateToDefault();
                setAppliedNotice("Restored default template.");
                setResetConfirmOpen(false);
              }}
              className="px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold cursor-pointer"
            >
              Confirm Reset
            </button>
          </>
        }
      >
        <p className="text-xs text-[#14171C]/75 leading-relaxed">
          Your custom template edits will be replaced with the default concise template. Existing drafts remain untouched until you click Apply to Drafts.
        </p>
      </ModalDialog>
    </div>
  );
}
