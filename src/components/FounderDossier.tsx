"use client";

import React from "react";
import { Building2, ExternalLink, GraduationCap, MapPin, Shield, Sparkles } from "lucide-react";
import type { RankedFounder } from "@/types";

interface FounderDossierProps {
  match: RankedFounder;
  onDraftClick?: () => void;
  onVerifyMxClick?: () => void;
  compact?: boolean;
}

export function FounderDossier({
  match,
  onDraftClick,
  onVerifyMxClick,
  compact = false,
}: FounderDossierProps) {
  const { record, score, connections, relevanceReason } = match;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className="w-12 h-12 rounded-2xl text-white font-semibold text-base flex items-center justify-center shrink-0 shadow-xs"
            style={{ backgroundColor: record.accentHue }}
          >
            {record.avatarInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-[#14171C] leading-tight">
                {record.founderName}
              </h3>
              {record.ycBatch && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200">
                  {record.ycBatch}
                </span>
              )}
            </div>
            <p className="text-sm text-[#14171C]/70 mt-0.5">
              {record.founderRole} at{" "}
              <a
                href={record.website}
                target="_blank"
                rel="noreferrer"
                className="text-[#0032FF] font-medium hover:underline inline-flex items-center gap-1"
              >
                {record.startupName}
                <ExternalLink className="w-3 h-3" />
              </a>
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#14171C]/55">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" /> {record.city}
              </span>
              <span>·</span>
              <span>{record.stage}</span>
              <span>·</span>
              <span>Founded {record.foundedYear}</span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="inline-flex flex-col items-end px-3 py-1.5 rounded-xl bg-[#E8EEFF] border border-[#0032FF]/15">
            <span className="font-mono text-base font-bold text-[#0032FF]">{score}%</span>
            <span className="text-[10px] uppercase tracking-wider text-[#0032FF]/75">
              Match
            </span>
          </div>
        </div>
      </div>

      {/* Shared Connection Pills */}
      <div className="rounded-xl bg-[#FAFBFD] border border-black/5 p-3.5 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0032FF]">
          <Sparkles className="w-3.5 h-3.5" /> Why this founder is relevant
        </div>
        <p className="text-xs text-[#14171C]/80 leading-relaxed">{relevanceReason}</p>
        {connections.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {connections.map((c) => (
              <span
                key={c.label}
                className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white border border-[#0032FF]/20 text-[#0b227a]"
              >
                • {c.label}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Startup Brief */}
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#14171C]/45">
          About {record.startupName}
        </div>
        <p className="text-sm text-[#14171C]/85 leading-relaxed">{record.tagline}</p>
        <p className="text-xs text-[#14171C]/65 leading-relaxed bg-[#F3F5F8] rounded-xl p-3">
          <strong className="text-[#14171C]">Why join:</strong> {record.whyWorkHere}
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {record.techStack.map((tech) => (
            <span
              key={tech}
              className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white border border-black/10 text-[#14171C]/75"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      {/* Experience Timeline */}
      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14171C]/45 mb-3">
          <Building2 className="w-3.5 h-3.5" /> Experience
        </div>
        <div className="relative pl-4 border-l border-black/10 space-y-3.5">
          {record.experience.map((exp, idx) => (
            <div key={idx} className="relative">
              <span className="w-2 h-2 rounded-full bg-[#0032FF] absolute -left-[20.5px] top-1.5 ring-4 ring-white" />
              <div className="text-sm font-medium text-[#14171C]">{exp.role}</div>
              <div className="text-xs text-[#14171C]/65">
                {exp.company} · {exp.period}
                {exp.location ? ` · ${exp.location}` : ""}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Education */}
      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14171C]/45 mb-2.5">
          <GraduationCap className="w-3.5 h-3.5" /> Education
        </div>
        <div className="space-y-2">
          {record.education.map((edu, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[#FAFBFD] border border-black/5 px-3.5 py-2.5"
            >
              <div className="text-sm font-medium text-[#14171C]">{edu.school}</div>
              <div className="text-xs text-[#14171C]/60">
                {edu.degree}
                {edu.year ? ` · Class of ${edu.year}` : ""}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      {!compact && (onDraftClick || onVerifyMxClick) && (
        <div className="pt-3 border-t border-black/5 flex flex-wrap items-center gap-2.5">
          {onDraftClick && (
            <button
              type="button"
              onClick={onDraftClick}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] transition cursor-pointer"
            >
              Draft Personalized Email →
            </button>
          )}
          {onVerifyMxClick && (
            <button
              type="button"
              onClick={onVerifyMxClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F3F5F8] text-[#14171C] text-xs font-medium hover:bg-black/5 transition cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-[#0032FF]" /> Check Domain MX
            </button>
          )}
        </div>
      )}
    </div>
  );
}
