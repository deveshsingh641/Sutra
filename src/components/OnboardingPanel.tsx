"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileUp,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import { extractProfileFromText } from "@/lib/extractor";
import { MAX_PREVIEW_ATTACHMENT_BYTES } from "@/lib/safety";
import { createSampleCvText, SAMPLE_TEST_CV_FILENAME } from "@/lib/sampleCv";
import type { PendingCvExtraction } from "@/types";
import { ModalDialog } from "./ModalDialog";

const SECTOR_OPTIONS = [
  "Foundation AI",
  "Agentic & Voice AI",
  "Developer Tools",
  "B2B SaaS",
  "Fintech",
  "Consumer Tech",
];

function HighlightedText({ text, phrases }: { text: string; phrases: string[] }) {
  if (!text.trim() || phrases.length === 0) {
    return <span>{text || "Nothing typed yet..."}</span>;
  }

  const escaped = phrases
    .filter((p) => p.length > 1)
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

  if (escaped.length === 0) return <span>{text}</span>;

  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = phrases.some((p) => p.toLowerCase() === part.toLowerCase());
        return isMatch ? (
          <span key={idx} className="ai-highlight font-medium">
            {part}
          </span>
        ) : (
          <span key={idx}>{part}</span>
        );
      })}
    </>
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

export function OnboardingPanel() {
  const {
    appMode,
    switchMode,
    profile,
    updateProfile,
    applyReviewedCv,
    resetRealProfile,
    deleteAllLocalData,
    setActiveTab,
    rankedFounders,
    setSessionAttachment,
    showToast,
  } = useOutreach();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadSeqRef = useRef(0);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [pendingCv, setPendingCv] = useState<PendingCvExtraction | null>(null);
  const [stagedAttachmentBytes, setStagedAttachmentBytes] = useState<{
    fileName: string;
    sizeBytes: number;
    mimeType: string;
    contentBase64: string;
  } | null>(null);

  const [reviewChoices, setReviewChoices] = useState({
    applyName: true,
    applyEmail: true,
    applyCollege: true,
    applyCity: true,
    skills: [] as string[],
    companies: [] as string[],
    interests: [] as string[],
  });

  const [newSkill, setNewSkill] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newInterest, setNewInterest] = useState("");
  const [resetConfirmOpen, setResetConfirmOpen] = useState<"reset" | "delete" | null>(null);

  const answerHighlights = useMemo(() => {
    const res = extractProfileFromText(
      "",
      `${profile.outsideWorkAnswer}\n${profile.whyStartupsAnswer}`
    );
    return res.highlightPhrases;
  }, [profile.outsideWorkAnswer, profile.whyStartupsAnswer]);

  const handleFileUpload = async (file: File) => {
    const seq = ++uploadSeqRef.current;
    setUploading(true);
    setUploadError(null);
    setUploadNotice(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/parse-cv", { method: "POST", body: formData });
      const data = (await res.json()) as {
        error?: string;
        extraction?: PendingCvExtraction;
      };

      // Ignore stale responses if a newer upload started
      if (seq !== uploadSeqRef.current) return;

      if (!res.ok || !data.extraction) {
        setUploadError(data.error || "Failed to parse CV.");
        return;
      }

      const ext = data.extraction;
      if (file.size <= MAX_PREVIEW_ATTACHMENT_BYTES) {
        const buf = await file.arrayBuffer();
        if (seq !== uploadSeqRef.current) return;
        setStagedAttachmentBytes({
          fileName: file.name,
          sizeBytes: file.size,
          mimeType: file.type || "application/pdf",
          contentBase64: arrayBufferToBase64(buf),
        });
      } else {
        setStagedAttachmentBytes(null);
      }

      setPendingCv(ext);
      setReviewChoices({
        applyName: Boolean(ext.nameGuess && !profile.name.trim()),
        applyEmail: Boolean(ext.email && !profile.email.trim()),
        applyCollege: Boolean(ext.colleges[0]),
        applyCity: Boolean(ext.cities[0]),
        skills: ext.skills,
        companies: ext.companies,
        interests: ext.interests,
      });
    } catch {
      if (seq !== uploadSeqRef.current) return;
      setUploadError("Could not upload file. Please try a standard PDF, TXT, or Markdown CV.");
    } finally {
      if (seq === uploadSeqRef.current) {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    }
  };

  const handleApplyReviewedCv = () => {
    if (!pendingCv) return;
    if (appMode === "demo") {
      switchMode("real");
    }
    applyReviewedCv(pendingCv, reviewChoices);
    if (stagedAttachmentBytes) {
      setSessionAttachment(stagedAttachmentBytes);
    }
    setUploadNotice(
      `Applied confirmed CV facts from ${pendingCv.fileName}. Only confirmed fields are used in drafts.`
    );
    showToast(`Applied confirmed facts from ${pendingCv.fileName}.`);
    setPendingCv(null);
    setStagedAttachmentBytes(null);
  };

  const toggleSector = (sector: string) => {
    const exists = profile.targetSectors.includes(sector);
    updateProfile({
      targetSectors: exists
        ? profile.targetSectors.filter((s) => s !== sector)
        : [...profile.targetSectors, sector],
    });
  };

  const addItem = (
    raw: string,
    list: string[],
    field: "skills" | "pastCompanies" | "interests",
    clearFn: (v: string) => void
  ) => {
    const clean = raw.trim();
    if (!clean) return;
    if (!list.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      updateProfile({ [field]: [...list, clean] });
    }
    clearFn("");
  };

  const stepStatus = useMemo(() => {
    return [
      { label: "Identity", done: Boolean(profile.name.trim() || profile.college.trim()) },
      { label: "Skills & Exp", done: profile.skills.length > 0 },
      { label: "Goals & Q&A", done: profile.targetSectors.length > 0 || Boolean(profile.outsideWorkAnswer.trim()) },
    ];
  }, [profile]);

  const confirmedFacts = profile.extractedFacts.filter(
    (f) => f.provenance === "user_confirmed" || f.provenance === "resume_extracted"
  );
  const answerFacts = profile.extractedFacts.filter(
    (f) => f.provenance === "onboarding_answer"
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header + Step Progress */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0032FF]">
              Step 1 · Background & CV
            </span>
            <div className="flex items-center gap-1.5">
              {stepStatus.map((s) => (
                <span
                  key={s.label}
                  className={`text-[11px] px-2 py-0.5 rounded-full border ${
                    s.done
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-white text-[#14171C]/60 border-black/10"
                  }`}
                >
                  {s.done ? "✓ " : ""}
                  {s.label}
                </span>
              ))}
            </div>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#14171C]">
            Add your background and confirm extracted facts
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchMode("demo", "fullstack-ai")}
            className="text-xs px-3 py-1.5 rounded-lg bg-white border border-black/10 hover:border-[#0032FF]/40 text-[#14171C] font-medium transition cursor-pointer"
          >
            Load Demo (IIT Delhi · AI)
          </button>
          <button
            type="button"
            onClick={() => switchMode("demo", "fintech-builder")}
            className="text-xs px-3 py-1.5 rounded-lg bg-white border border-black/10 hover:border-[#0032FF]/40 text-[#14171C] font-medium transition cursor-pointer"
          >
            Load Demo (BITS · Fintech)
          </button>
          <button
            type="button"
            onClick={() => setResetConfirmOpen("reset")}
            className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-white border border-black/10 hover:border-red-300 text-[#14171C]/75 hover:text-red-700 font-medium transition cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
          <button
            type="button"
            onClick={() => setResetConfirmOpen("delete")}
            className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-white border border-black/10 hover:border-red-300 text-red-700 font-medium transition cursor-pointer"
          >
            <Trash2 className="w-3 h-3" /> Delete Data
          </button>
        </div>
      </div>

      {/* Resume Dropzone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload PDF, TXT, or Markdown CV"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) handleFileUpload(f);
        }}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className="rounded-2xl bg-white border border-dashed border-[#0032FF]/35 hover:border-[#0032FF] px-5 py-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF]"
      >
        <input
          id="cv-file-input"
          name="cvFile"
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFileUpload(f);
          }}
        />
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#E8EEFF] text-[#0032FF] flex items-center justify-center shrink-0">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <FileUp className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="text-sm font-semibold text-[#14171C]">
              {profile.resumeMeta
                ? `Uploaded: ${profile.resumeMeta.fileName} (${Math.max(1, Math.round(profile.resumeMeta.sizeBytes / 1024))} KB)`
                : "Drag and drop your CV anywhere or click to upload"}
            </div>
            <div className="text-xs text-[#14171C]/65">
              PDF, TXT, or Markdown up to 5 MB · Parsed locally on server; binary is never saved to LocalStorage.
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-lg bg-[#F3F5F8] text-[#14171C] border border-black/8">
          <Upload className="w-3.5 h-3.5" /> {uploading ? "Parsing..." : "Choose CV"}
        </span>
      </div>

      {/* 1-Click Evaluator Sample CV Trigger (outside dropzone role="button" for clean accessibility) */}
      <div className="rounded-xl bg-[#FAFBFD] border border-black/8 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#14171C]/70">
          Testing Sutra without a local PDF handy? Parse a sample text CV through the same server extractor &amp; review step.
        </span>
        <button
          type="button"
          disabled={uploading}
          onClick={() => {
            const sampleText = createSampleCvText();
            const sampleFile = new File([sampleText], SAMPLE_TEST_CV_FILENAME, {
              type: "text/plain",
            });
            handleFileUpload(sampleFile);
          }}
          className="px-3 py-1.5 rounded-lg bg-white border border-black/12 hover:border-[#0032FF]/45 text-xs font-semibold text-[#0032FF] transition cursor-pointer disabled:opacity-50 shrink-0"
        >
          {uploading ? "Parsing Sample..." : "Test with Sample CV (.txt)"}
        </button>
      </div>

      {uploadError && (
        <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
          {uploadError}
        </div>
      )}

      {uploadNotice && (
        <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{uploadNotice}</span>
        </div>
      )}

      {/* Staged CV Review Panel (Must confirm before overwriting profile) */}
      {pendingCv && (
        <div className="rounded-2xl bg-white border-2 border-[#0032FF]/40 p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/8 pb-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#0032FF]">
                Review Extracted Resume Facts Before Applying
              </div>
              <p className="text-xs text-[#14171C]/65 mt-0.5">
                File: <strong>{pendingCv.fileName}</strong> ({Math.max(1, Math.round(pendingCv.sizeBytes / 1024))} KB
                {pendingCv.pageCount ? `, ${pendingCv.pageCount} pages` : ""})
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPendingCv(null);
                setStagedAttachmentBytes(null);
              }}
              className="text-xs text-[#14171C]/65 hover:text-[#14171C] cursor-pointer"
            >
              Discard Extraction
            </button>
          </div>

          {pendingCv.isScannedWarning && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                This PDF appears to be scanned or image-only ({pendingCv.textLength} characters extracted). Please enter your college, skills, and background manually below.
              </span>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            {pendingCv.nameGuess && (
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAFBFD] border border-black/8 cursor-pointer">
                <input
                  id="cv-chk-name"
                  name="cvApplyName"
                  type="checkbox"
                  checked={reviewChoices.applyName}
                  onChange={(e) =>
                    setReviewChoices((c) => ({ ...c, applyName: e.target.checked }))
                  }
                />
                <span>
                  Name guess: <strong>{pendingCv.nameGuess}</strong>
                </span>
              </label>
            )}
            {pendingCv.email && (
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAFBFD] border border-black/8 cursor-pointer">
                <input
                  id="cv-chk-email"
                  name="cvApplyEmail"
                  type="checkbox"
                  checked={reviewChoices.applyEmail}
                  onChange={(e) =>
                    setReviewChoices((c) => ({ ...c, applyEmail: e.target.checked }))
                  }
                />
                <span>
                  Email: <strong>{pendingCv.email}</strong>
                </span>
              </label>
            )}
            {pendingCv.colleges[0] && (
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAFBFD] border border-black/8 cursor-pointer">
                <input
                  id="cv-chk-college"
                  name="cvApplyCollege"
                  type="checkbox"
                  checked={reviewChoices.applyCollege}
                  onChange={(e) =>
                    setReviewChoices((c) => ({ ...c, applyCollege: e.target.checked }))
                  }
                />
                <span>
                  Institution: <strong>{pendingCv.colleges[0]}</strong>
                </span>
              </label>
            )}
            {pendingCv.cities[0] && (
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAFBFD] border border-black/8 cursor-pointer">
                <input
                  id="cv-chk-city"
                  name="cvApplyCity"
                  type="checkbox"
                  checked={reviewChoices.applyCity}
                  onChange={(e) =>
                    setReviewChoices((c) => ({ ...c, applyCity: e.target.checked }))
                  }
                />
                <span>
                  City: <strong>{pendingCv.cities[0]}</strong>
                </span>
              </label>
            )}
          </div>

          {pendingCv.skills.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#14171C]/70">
                Extracted Skills (click to toggle before applying):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pendingCv.skills.map((skill) => {
                  const active = reviewChoices.skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() =>
                        setReviewChoices((c) => ({
                          ...c,
                          skills: active
                            ? c.skills.filter((s) => s !== skill)
                            : [...c.skills, skill],
                        }))
                      }
                      className={`text-xs px-2.5 py-1 rounded-full border cursor-pointer ${
                        active
                          ? "bg-[#E8EEFF] text-[#0032FF] border-[#0032FF]/30 font-medium"
                          : "bg-white text-[#14171C]/50 border-black/10 line-through"
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {pendingCv.companies.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#14171C]/70">
                Extracted Organizations:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pendingCv.companies.map((comp) => {
                  const active = reviewChoices.companies.includes(comp);
                  return (
                    <button
                      key={comp}
                      type="button"
                      onClick={() =>
                        setReviewChoices((c) => ({
                          ...c,
                          companies: active
                            ? c.companies.filter((x) => x !== comp)
                            : [...c.companies, comp],
                        }))
                      }
                      className={`text-xs px-2.5 py-1 rounded-full border cursor-pointer ${
                        active
                          ? "bg-[#E8EEFF] text-[#0032FF] border-[#0032FF]/30 font-medium"
                          : "bg-white text-[#14171C]/50 border-black/10 line-through"
                      }`}
                    >
                      {comp}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-black/8">
            <button
              type="button"
              onClick={() => {
                setPendingCv(null);
                setStagedAttachmentBytes(null);
              }}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#14171C]/70 hover:bg-[#F3F5F8] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyReviewedCv}
              className="px-4 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] cursor-pointer"
            >
              Confirm & Apply to Profile
            </button>
          </div>
        </div>
      )}

      {/* Split-Screen Profile Editor + Live Glass-Box Card */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 min-w-0 rounded-2xl bg-white border border-black/8 card-elevated p-5 sm:p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
                Full Name
              </label>
              <input
                id="prof-name"
                value={profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                placeholder="Your full name"
              />
            </div>
            <div>
              <label htmlFor="prof-email" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
                Your Personal Email (for test previews)
              </label>
              <input
                id="prof-email"
                type="email"
                value={profile.email}
                onChange={(e) => updateProfile({ email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                placeholder="you@gmail.com"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-headline" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
                One-line Builder Headline
              </label>
              <input
                id="prof-headline"
                value={profile.headline}
                onChange={(e) => updateProfile({ headline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                placeholder="e.g. Final-year CS student building full-stack tools"
              />
            </div>
            <div>
              <label htmlFor="prof-degree" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
                Degree / Program
              </label>
              <input
                id="prof-degree"
                value={profile.degree}
                onChange={(e) => updateProfile({ degree: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                placeholder="e.g. B.Tech Computer Science"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prof-college" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
                College / University
              </label>
              <input
                id="prof-college"
                value={profile.college}
                onChange={(e) => updateProfile({ college: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                placeholder="e.g. IIT Delhi"
              />
            </div>
            <div>
              <label htmlFor="prof-city" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
                Preferred Hub City
              </label>
              <input
                id="prof-city"
                value={profile.city}
                onChange={(e) => updateProfile({ city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                placeholder="e.g. Bengaluru"
              />
            </div>
            <div>
              <label htmlFor="prof-hometown" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
                Hometown
              </label>
              <input
                id="prof-hometown"
                value={profile.hometown}
                onChange={(e) => updateProfile({ hometown: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                placeholder="e.g. Jaipur"
              />
            </div>
          </div>

          {/* Skills & Past Companies */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="add-skill-input" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
                Confirmed Skills & Stack
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px]">
                {profile.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-[#E8EEFF] text-[#0032FF] font-medium"
                  >
                    {skill}
                    <button
                      type="button"
                      aria-label={`Remove skill ${skill}`}
                      onClick={() =>
                        updateProfile({
                          skills: profile.skills.filter((s) => s !== skill),
                        })
                      }
                      className="hover:text-[#14171C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  id="add-skill-input"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addItem(newSkill, profile.skills, "skills", setNewSkill);
                    }
                  }}
                  placeholder="Add skill (e.g. TypeScript)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-black/10 text-xs focus:outline-none focus:border-[#0032FF]"
                />
                <button
                  type="button"
                  onClick={() => addItem(newSkill, profile.skills, "skills", setNewSkill)}
                  className="px-3 py-1.5 rounded-lg bg-[#F3F5F8] text-xs font-medium hover:bg-black/5 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="add-company-input" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
                Past Internships / Organizations
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px]">
                {profile.pastCompanies.map((comp) => (
                  <span
                    key={comp}
                    className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-[#F3F5F8] text-[#14171C] border border-black/10 font-medium"
                  >
                    {comp}
                    <button
                      type="button"
                      aria-label={`Remove organization ${comp}`}
                      onClick={() =>
                        updateProfile({
                          pastCompanies: profile.pastCompanies.filter((c) => c !== comp),
                        })
                      }
                      className="hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  id="add-company-input"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addItem(newCompany, profile.pastCompanies, "pastCompanies", setNewCompany);
                    }
                  }}
                  placeholder="Add org (e.g. Flipkart)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-black/10 text-xs focus:outline-none focus:border-[#0032FF]"
                />
                <button
                  type="button"
                  onClick={() =>
                    addItem(newCompany, profile.pastCompanies, "pastCompanies", setNewCompany)
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#F3F5F8] text-xs font-medium hover:bg-black/5 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Interests */}
          <div>
            <label htmlFor="add-interest-input" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
              Confirmed Interests
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {profile.interests.map((interest) => (
                <span
                  key={interest}
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-white text-[#14171C] border border-black/10 font-medium"
                >
                  {interest}
                  <button
                    type="button"
                    aria-label={`Remove interest ${interest}`}
                    onClick={() =>
                      updateProfile({
                        interests: profile.interests.filter((i) => i !== interest),
                      })
                    }
                    className="hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                id="add-interest-input"
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addItem(newInterest, profile.interests, "interests", setNewInterest);
                  }
                }}
                placeholder="Add interest (e.g. Open Source, Developer Tools)"
                className="flex-1 px-3 py-1.5 rounded-lg border border-black/10 text-xs focus:outline-none focus:border-[#0032FF]"
              />
              <button
                type="button"
                onClick={() =>
                  addItem(newInterest, profile.interests, "interests", setNewInterest)
                }
                className="px-3 py-1.5 rounded-lg bg-[#F3F5F8] text-xs font-medium hover:bg-black/5 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          {/* Target Sectors */}
          <div>
            <span className="block text-xs font-medium text-[#14171C]/70 mb-2">
              Target Startup Sectors
            </span>
            <div className="flex flex-wrap gap-2">
              {SECTOR_OPTIONS.map((sec) => {
                const active = profile.targetSectors.includes(sec);
                return (
                  <button
                    key={sec}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSector(sec)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                      active
                        ? "bg-[#0032FF] text-white border-[#0032FF]"
                        : "bg-white text-[#14171C]/75 border-black/10 hover:border-black/25"
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {sec}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Open-ended Q&A */}
          <div>
            <label htmlFor="qa-outside" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
              What do you spend real time building or doing outside class / work?
            </label>
            <textarea
              id="qa-outside"
              rows={3}
              value={profile.outsideWorkAnswer}
              onChange={(e) => updateProfile({ outsideWorkAnswer: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-black/10 text-sm leading-relaxed focus:outline-none focus:border-[#0032FF]"
              placeholder="Write naturally about projects, open source, hackathons, or domains you explore..."
            />
          </div>

          <div>
            <label htmlFor="qa-why" className="block text-xs font-medium text-[#14171C]/70 mb-1.5">
              Why Indian startups right now?
            </label>
            <textarea
              id="qa-why"
              rows={2}
              value={profile.whyStartupsAnswer}
              onChange={(e) => updateProfile({ whyStartupsAnswer: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-black/10 text-sm leading-relaxed focus:outline-none focus:border-[#0032FF]"
              placeholder="Share what kind of team or stage you're looking for..."
            />
          </div>
        </div>

        {/* Right: Fact Provenance Card ("What Sutra read") */}
        <div className="lg:col-span-5 min-w-0 space-y-4 lg:sticky lg:top-6">
          <div className="rounded-2xl bg-white border border-black/8 card-elevated p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-black/8 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0032FF]" />
                <h2 className="text-sm font-semibold text-[#14171C]">
                  Fact Provenance (&ldquo;What Sutra read&rdquo;)
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#0032FF] bg-[#E8EEFF] px-2 py-0.5 rounded-md">
                {profile.extractedFacts.length} facts
              </span>
            </div>

            <div className="rounded-xl bg-[#FAFBFD] border border-black/8 p-3.5 text-xs leading-relaxed text-[#14171C]/80">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#14171C]/55 mb-1.5">
                Live Answer Detection
              </div>
              <HighlightedText
                text={`${profile.outsideWorkAnswer} ${profile.whyStartupsAnswer}`.trim()}
                phrases={answerHighlights}
              />
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 mb-2">
                Confirmed / Resume-Verified Facts
              </div>
              {confirmedFacts.length === 0 ? (
                <p className="text-xs text-[#14171C]/55">
                  No confirmed profile facts yet. Upload a CV or fill fields on the left.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {confirmedFacts.map((fact) => (
                    <span
                      key={fact.id}
                      className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-[#F3F5F8] border border-black/8"
                    >
                      <span className="text-[#14171C]/60">{fact.label}:</span>
                      <span className="font-medium text-[#14171C]">{fact.value}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60 mb-2">
                Inferred from Answers
              </div>
              {answerFacts.length === 0 ? (
                <p className="text-xs text-[#14171C]/55">
                  Type in your answers to highlight topics automatically.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {answerFacts.map((fact) => (
                    <span
                      key={fact.id}
                      className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-[#E8EEFF]/75 border border-[#0032FF]/15"
                    >
                      <span className="text-[#0032FF]">{fact.label}:</span>
                      <span className="font-medium text-[#0b227a]">{fact.value}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-black/8 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#14171C]/65">
                {rankedFounders[0]?.isProfileIncomplete
                  ? "Add profile facts to rank matches"
                  : `Top match: ${rankedFounders[0]?.record.founderName} (${rankedFounders[0]?.score} pts)`}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("directory")}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] transition cursor-pointer shrink-0"
              >
                Explore Founders <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Reset / Delete All */}
      <ModalDialog
        open={resetConfirmOpen !== null}
        onClose={() => setResetConfirmOpen(null)}
        titleId="confirm-reset-title"
        title={resetConfirmOpen === "delete" ? "Delete All Local Data?" : "Reset Current Profile?"}
        subtitle={
          resetConfirmOpen === "delete"
            ? "Removes both real and demo browser LocalStorage keys and clears your current session."
            : "Clears your current profile fields, drafts, and uploaded resume metadata."
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(null)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#14171C]/75 hover:bg-black/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (resetConfirmOpen === "delete") deleteAllLocalData();
                else resetRealProfile();
                setResetConfirmOpen(null);
                setUploadNotice("Profile data cleared.");
                showToast("Local profile data cleared.", "info");
              }}
              className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
            >
              {resetConfirmOpen === "delete" ? "Delete Everything" : "Confirm Reset"}
            </button>
          </>
        }
      >
        <p className="text-xs text-[#14171C]/75 leading-relaxed">
          This action only affects data stored locally in your browser. Nothing is stored on any external Sutra server.
        </p>
      </ModalDialog>
    </div>
  );
}
