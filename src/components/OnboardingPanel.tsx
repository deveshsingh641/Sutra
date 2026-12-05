"use client";

import React, { useMemo, useRef, useState } from "react";
import { ArrowRight, Check, CheckCircle2, FileUp, Loader2, Sparkles, Upload, X } from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import { extractProfileFromText } from "@/lib/extractor";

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

export function OnboardingPanel() {
  const {
    profile,
    updateProfile,
    applyParsedCv,
    loadSampleProfile,
    setActiveTab,
    rankedFounders,
    generateDrafts,
  } = useOutreach();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [newSkill, setNewSkill] = useState("");
  const [newCompany, setNewCompany] = useState("");

  const answerHighlights = useMemo(() => {
    const res = extractProfileFromText(
      "",
      `${profile.outsideWorkAnswer}\n${profile.whyStartupsAnswer}`
    );
    return res.highlightPhrases;
  }, [profile.outsideWorkAnswer, profile.whyStartupsAnswer]);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/parse-cv", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setUploadError(data.error || "Failed to parse CV.");
        return;
      }

      const ext = data.extracted as {
        colleges: string[];
        skills: string[];
        companies: string[];
        interests: string[];
        cities: string[];
        email?: string;
        nameGuess?: string;
      };

      const preDraftedCount = applyParsedCv({
        resumeFileName: data.fileName,
        resumeRawText: data.rawTextPreview,
        name: ext.nameGuess || profile.name,
        email: ext.email || profile.email,
        college: ext.colleges[0] || profile.college,
        city: ext.cities[0] || profile.city,
        skills: ext.skills.length > 0 ? Array.from(new Set([...ext.skills, ...profile.skills])).slice(0, 12) : profile.skills,
        pastCompanies: ext.companies.length > 0 ? ext.companies : profile.pastCompanies,
        interests: ext.interests.length > 0 ? Array.from(new Set([...ext.interests, ...profile.interests])).slice(0, 8) : profile.interests,
      });

      setUploadSuccess(
        `Parsed ${data.fileName} (${ext.skills.length} skills, ${ext.colleges[0] || "profile"} detected) and refreshed your top ${preDraftedCount} drafts.`
      );
    } catch {
      setUploadError("Could not upload file. Please try a standard PDF or TXT CV.");
    } finally {
      setUploading(false);
    }
  };

  const toggleSector = (sector: string) => {
    const exists = profile.targetSectors.includes(sector);
    updateProfile({
      targetSectors: exists
        ? profile.targetSectors.filter((s) => s !== sector)
        : [...profile.targetSectors, sector],
    });
  };

  const addSkill = () => {
    const clean = newSkill.trim();
    if (!clean) return;
    if (!profile.skills.includes(clean)) {
      updateProfile({ skills: [...profile.skills, clean] });
    }
    setNewSkill("");
  };

  const addCompany = () => {
    const clean = newCompany.trim();
    if (!clean) return;
    if (!profile.pastCompanies.includes(clean)) {
      updateProfile({ pastCompanies: [...profile.pastCompanies, clean] });
    }
    setNewCompany("");
  };

  const resumeFacts = profile.extractedFacts.filter((f) => f.source === "resume");
  const answerFacts = profile.extractedFacts.filter((f) => f.source === "answers");

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      {/* Header + Presets */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-1">
            Step 1 · Add Your Background
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#14171C]">
            Hey, upload your resume or tell Sutra what you&apos;ve built.
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#14171C]/50 mr-1">Quick sample:</span>
          <button
            onClick={() => loadSampleProfile("fullstack-ai")}
            className="text-xs px-3 py-1.5 rounded-lg bg-white border border-black/10 hover:border-[#0032FF]/40 text-[#14171C] font-medium transition cursor-pointer"
          >
            IIT Delhi · AI Builder
          </button>
          <button
            onClick={() => loadSampleProfile("fintech-builder")}
            className="text-xs px-3 py-1.5 rounded-lg bg-white border border-black/10 hover:border-[#0032FF]/40 text-[#14171C] font-medium transition cursor-pointer"
          >
            BITS Pilani · Fintech
          </button>
        </div>
      </div>

      {/* Compact Resume Dropzone */}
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
        className="rounded-2xl bg-white border border-dashed border-[#0032FF]/35 hover:border-[#0032FF] px-6 py-5 flex flex-wrap items-center justify-between gap-4 cursor-pointer transition shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF]"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFileUpload(f);
          }}
        />
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#E8EEFF] text-[#0032FF] flex items-center justify-center">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <FileUp className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="text-sm font-semibold text-[#14171C]">
              {profile.resumeFileName
                ? `Loaded: ${profile.resumeFileName}`
                : "Drag and drop your CV anywhere or click to upload"}
            </div>
            <div className="text-xs text-[#14171C]/55">
              PDF, TXT, or Markdown under 5 MB · Parsed locally in Node.js (no external LLM upload)
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-lg bg-[#F3F5F8] text-[#14171C] border border-black/5">
          <Upload className="w-3.5 h-3.5" /> {uploading ? "Parsing..." : "Choose CV"}
        </span>
      </div>

      {uploadError && (
        <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
          {uploadError}
        </div>
      )}

      {uploadSuccess && (
        <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{uploadSuccess}</span>
        </div>
      )}

      {/* Split-Screen Profile Form + Live Glass-Box Extraction */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: User Input Card */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-black/8 p-6 space-y-5 shadow-2xs">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
                Full Name
              </label>
              <input
                value={profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                placeholder="Aarav Mehta"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
                Your Email (for safe test sends)
              </label>
              <input
                value={profile.email}
                onChange={(e) => updateProfile({ email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
                placeholder="you@domain.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
              One-line Builder Headline
            </label>
            <input
              value={profile.headline}
              onChange={(e) => updateProfile({ headline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
                College / University
              </label>
              <input
                value={profile.college}
                onChange={(e) => updateProfile({ college: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
                Preferred Hub City
              </label>
              <input
                value={profile.city}
                onChange={(e) => updateProfile({ city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
                Hometown
              </label>
              <input
                value={profile.hometown}
                onChange={(e) => updateProfile({ hometown: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-[#0032FF]"
              />
            </div>
          </div>

          {/* Skills & Past Companies */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
                Technical Stack & Skills
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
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
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                  placeholder="Add skill (e.g. Go, PyTorch)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-black/10 text-xs focus:outline-none focus:border-[#0032FF]"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="px-3 py-1.5 rounded-lg bg-[#F3F5F8] text-xs font-medium hover:bg-black/5 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
                Past Internships / Companies
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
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
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCompany())}
                  placeholder="Add org (e.g. Flipkart)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-black/10 text-xs focus:outline-none focus:border-[#0032FF]"
                />
                <button
                  type="button"
                  onClick={addCompany}
                  className="px-3 py-1.5 rounded-lg bg-[#F3F5F8] text-xs font-medium hover:bg-black/5 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Target Sectors */}
          <div>
            <label className="block text-xs font-medium text-[#14171C]/65 mb-2">
              Target Startup Sectors
            </label>
            <div className="flex flex-wrap gap-2">
              {SECTOR_OPTIONS.map((sec) => {
                const active = profile.targetSectors.includes(sec);
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => toggleSector(sec)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                      active
                        ? "bg-[#0032FF] text-white border-[#0032FF]"
                        : "bg-white text-[#14171C]/70 border-black/10 hover:border-black/25"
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
            <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
              What do you spend real time building or doing outside class / work?
            </label>
            <textarea
              rows={3}
              value={profile.outsideWorkAnswer}
              onChange={(e) => updateProfile({ outsideWorkAnswer: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-black/10 text-sm leading-relaxed focus:outline-none focus:border-[#0032FF]"
              placeholder="Write naturally about side projects, open source, hackathons, or domains you nerd out on..."
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#14171C]/65 mb-1.5">
              Why Indian startups right now?
            </label>
            <textarea
              rows={2}
              value={profile.whyStartupsAnswer}
              onChange={(e) => updateProfile({ whyStartupsAnswer: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-black/10 text-sm leading-relaxed focus:outline-none focus:border-[#0032FF]"
            />
          </div>
        </div>

        {/* Right: Mapped-Style Live "What Sutra read" Glass-Box Card */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-6">
          <div className="rounded-2xl bg-white border border-black/8 p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between border-b border-black/5 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0032FF]" />
                <h2 className="text-sm font-semibold text-[#14171C]">What Sutra read</h2>
              </div>
              <span className="text-[11px] font-mono text-[#0032FF] bg-[#E8EEFF] px-2 py-0.5 rounded-md">
                {profile.extractedFacts.length} facts extracted
              </span>
            </div>

            {/* Live Highlighted Echo */}
            <div className="rounded-xl bg-[#FAFBFD] border border-black/5 p-3.5 text-xs leading-relaxed text-[#14171C]/80">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#14171C]/45 mb-1.5">
                Live Phrase Detection
              </div>
              <HighlightedText
                text={`${profile.outsideWorkAnswer} ${profile.whyStartupsAnswer}`.trim()}
                phrases={answerHighlights}
              />
            </div>

            {/* From Resume */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/45 mb-2">
                From your CV & Profile
              </div>
              <div className="flex flex-wrap gap-1.5">
                {resumeFacts.map((fact) => (
                  <span
                    key={fact.id}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-[#F3F5F8] border border-black/5"
                  >
                    <span className="text-[#14171C]/45">{fact.label}:</span>
                    <span className="font-medium text-[#14171C]">{fact.value}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* From Answers */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/45 mb-2">
                From your answers
              </div>
              <div className="flex flex-wrap gap-1.5">
                {answerFacts.map((fact) => (
                  <span
                    key={fact.id}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-[#E8EEFF]/70 border border-[#0032FF]/15"
                  >
                    <span className="text-[#0032FF]/70">{fact.label}:</span>
                    <span className="font-medium text-[#0b227a]">{fact.value}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Top preview + Continue CTA */}
            <div className="pt-3 border-t border-black/5 flex items-center justify-between gap-3">
              <div className="text-xs text-[#14171C]/60">
                Top match right now:{" "}
                <span className="font-semibold text-[#14171C]">
                  {rankedFounders[0]?.record.founderName}
                </span>{" "}
                ({rankedFounders[0]?.score}%)
              </div>
              <button
                type="button"
                onClick={() => {
                  generateDrafts(rankedFounders.slice(0, 5).map((r) => r.record.id));
                  setActiveTab("directory");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] transition cursor-pointer shrink-0"
              >
                Find matching founders <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
