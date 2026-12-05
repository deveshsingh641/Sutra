"use client";

import React, { useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GraduationCap,
  MapPin,
  Shield,
  Sparkles,
} from "lucide-react";
import type { OutreachStatus, RankedFounder } from "@/types";

interface FounderDossierProps {
  match: RankedFounder;
  outreachStatus?: OutreachStatus;
  onDraftClick?: () => void;
  onVerifyMxClick?: () => void;
  compact?: boolean;
}

export function FounderDossier({
  match,
  outreachStatus,
  onDraftClick,
  onVerifyMxClick,
  compact = false,
}: FounderDossierProps) {
  const { record, score, connections, scoreBreakdown, relevanceReason, isProfileIncomplete } =
    match;
  const [showBreakdown, setShowBreakdown] = useState(!compact);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div
        className="flex items-start justify-between gap-3 rounded-xl p-3 border border-black/8"
        style={{
          background: `linear-gradient(135deg, ${record.accentHue}12 0%, #FAFBFD 65%)`,
        }}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div
            className="w-11 h-11 rounded-xl text-white font-semibold text-sm flex items-center justify-center shrink-0 shadow-xs"
            style={{ backgroundColor: record.accentHue }}
          >
            {record.avatarInitials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-base font-semibold text-[#14171C] leading-tight">
                {record.founderName}
              </h3>
              {record.ycBatch && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200">
                  {record.ycBatch}
                </span>
              )}
              {outreachStatus && (
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-[#E8EEFF] text-[#0032FF]">
                  {outreachStatus}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#14171C]/75 mt-0.5">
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
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#14171C]/60">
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
          <div className="inline-flex flex-col items-end px-2.5 py-1.5 rounded-xl bg-[#E8EEFF] border border-[#0032FF]/15">
            <span className="font-mono text-sm font-bold text-[#0032FF]">
              {isProfileIncomplete ? "—" : `${score} pts`}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[#0032FF]/80">
              Overlap
            </span>
          </div>
        </div>
      </div>

      {/* Relevance & Breakdown */}
      <div className="rounded-xl bg-[#FAFBFD] border border-black/8 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0032FF]">
            <Sparkles className="w-3.5 h-3.5" /> Match Evidence
          </div>
          <button
            type="button"
            aria-expanded={showBreakdown}
            onClick={() => setShowBreakdown(!showBreakdown)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#14171C]/70 hover:text-[#0032FF] cursor-pointer"
          >
            Score breakdown
            {showBreakdown ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>

        <p className="text-xs text-[#14171C]/80 leading-relaxed">{relevanceReason}</p>

        {connections.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {connections.map((c) => (
              <span
                key={`${c.category}-${c.label}`}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white border border-[#0032FF]/20 text-[#0b227a]"
              >
                • {c.label}
                <span className="text-[10px] text-[#14171C]/50">
                  ({c.basis})
                </span>
              </span>
            ))}
          </div>
        )}

        {showBreakdown && (
          <div className="pt-2.5 border-t border-black/8 space-y-2.5">
            {scoreBreakdown.map((item) => {
              const pct =
                item.maxPoints > 0
                  ? Math.round((item.points / item.maxPoints) * 100)
                  : 0;
              return (
                <div key={item.axis} className="space-y-1 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-medium text-[#14171C]">{item.axis}</span>{" "}
                      <span className="text-[#14171C]/50">({item.basis})</span>
                    </div>
                    <span className="font-mono font-semibold text-[#0032FF] shrink-0">
                      {item.points}/{item.maxPoints}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white border border-black/5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.points > 0 ? "bg-[#0032FF]" : "bg-transparent"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[#14171C]/60 truncate">{item.detail}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Startup Brief */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wider text-[#14171C]/60">
            About {record.startupName}
          </span>
          <a
            href={record.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[11px] text-[#0032FF] hover:underline inline-flex items-center gap-1"
          >
            Source · Curated {record.curatedAt ?? "Dec 2026"}
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
        <p className="text-sm text-[#14171C]/85 leading-relaxed">{record.tagline}</p>
        <p className="text-xs text-[#14171C]/70 leading-relaxed bg-[#F3F5F8] rounded-xl p-3">
          <strong className="text-[#14171C]">Why join:</strong> {record.whyWorkHere}
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {record.techStack.map((tech) => (
            <span
              key={tech}
              className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white border border-black/10 text-[#14171C]/80"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      {/* Experience */}
      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14171C]/60 mb-2.5">
          <Building2 className="w-3.5 h-3.5" /> Experience
        </div>
        <div className="relative pl-4 border-l border-black/10 space-y-3">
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
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14171C]/60 mb-2.5">
          <GraduationCap className="w-3.5 h-3.5" /> Education
        </div>
        <div className="relative pl-4 border-l border-black/10 space-y-2.5">
          {record.education.map((edu, idx) => (
            <div key={idx} className="relative">
              <span className="w-2 h-2 rounded-full bg-white border-2 border-[#0032FF] absolute -left-[20.5px] top-1.5" />
              <div className="text-sm font-medium text-[#14171C]">{edu.school}</div>
              <div className="text-xs text-[#14171C]/65">
                {edu.degree}
                {edu.year ? ` · Class of ${edu.year}` : ""}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      {!compact && (onDraftClick || onVerifyMxClick) && (
        <div className="pt-3 border-t border-black/8 flex flex-wrap items-center gap-2">
          {onDraftClick && (
            <button
              type="button"
              onClick={onDraftClick}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] transition cursor-pointer"
            >
              {outreachStatus ? "Open Existing Draft →" : "Draft Personalized Email →"}
            </button>
          )}
          {onVerifyMxClick && (
            <button
              type="button"
              onClick={onVerifyMxClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F3F5F8] text-[#14171C] text-xs font-medium hover:bg-black/5 transition cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-[#0032FF]" /> Check DNS
            </button>
          )}
        </div>
      )}
    </div>
  );
}
