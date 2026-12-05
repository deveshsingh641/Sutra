"use client";

import React, { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, ShieldCheck, X } from "lucide-react";
import type { DayKey, SendScheduleConfig } from "@/types";

const DAYS: DayKey[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatCompactMinutes(mins: number): string {
  const hrs = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = hrs >= 12 ? "p" : "a";
  const hr12 = hrs % 12 || 12;
  return `${hr12}:${String(m).padStart(2, "0")}${ampm}`;
}

function formatMinutes(mins: number): string {
  const hrs = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = hrs >= 12 ? "PM" : "AM";
  const hr12 = hrs % 12 || 12;
  return `${hr12}:${String(m).padStart(2, "0")} ${ampm}`;
}

interface SchedulerModalProps {
  open: boolean;
  draftCount: number;
  initialConfig: SendScheduleConfig;
  onClose: () => void;
  onConfirm: (config: SendScheduleConfig) => void;
}

export function SchedulerModal({
  open,
  draftCount,
  initialConfig,
  onClose,
  onConfirm,
}: SchedulerModalProps) {
  const [config, setConfig] = useState<SendScheduleConfig>(initialConfig);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const enabledDays = DAYS.filter((d) => config.windows[d].enabled);
  const minGrid = 6 * 60; // 6 AM
  const maxGrid = 21 * 60; // 9 PM
  const totalSpan = maxGrid - minGrid;

  const toggleDay = (day: DayKey) => {
    setConfig((prev) => ({
      ...prev,
      windows: {
        ...prev.windows,
        [day]: { ...prev.windows[day], enabled: !prev.windows[day].enabled },
      },
    }));
  };

  const shiftWindow = (day: DayKey, field: "startMinutes" | "endMinutes", val: number) => {
    setConfig((prev) => {
      const cur = prev.windows[day];
      const nextStart =
        field === "startMinutes" ? Math.min(val, cur.endMinutes - 60) : cur.startMinutes;
      const nextEnd =
        field === "endMinutes" ? Math.max(val, cur.startMinutes + 60) : cur.endMinutes;
      return {
        ...prev,
        windows: {
          ...prev.windows,
          [day]: { ...cur, startMinutes: nextStart, endMinutes: nextEnd },
        },
      };
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="scheduler-modal-title"
      className="fixed inset-0 z-50 bg-[#0A1542]/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-black/10 max-w-2xl w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
          <div>
            <h2 id="scheduler-modal-title" className="font-editorial text-2xl text-[#14171C]">
              When should these emails start?
            </h2>
            <p className="text-xs text-[#14171C]/60">
              Emails dispatch at randomized intervals inside your chosen windows to feel human.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close scheduler"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F3F5F8] text-[#14171C]/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Timezone & Summary */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg bg-[#F3F5F8] border border-black/5">
              <CalendarClock className="w-3.5 h-3.5 text-[#0032FF]" />
              <span>{config.timezone}</span>
            </div>
            <div className="text-xs text-[#14171C]/70">
              <strong className="font-mono text-[#0032FF]">{draftCount}</strong>{" "}
              {draftCount === 1 ? "email" : "emails"} across{" "}
              {enabledDays.length > 0 ? enabledDays.join(", ") : "no days selected"}
            </div>
          </div>

          {/* 7-Day Timeline Grid (6 AM - 9 PM) */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-12 text-[10px] font-mono text-[#14171C]/45 pl-20">
              <span className="col-span-3">6 AM</span>
              <span className="col-span-3 text-center">11 AM</span>
              <span className="col-span-3 text-center">4 PM</span>
              <span className="col-span-3 text-right">9 PM</span>
            </div>

            {DAYS.map((day, idx) => {
              const win = config.windows[day];
              const leftPct = ((win.startMinutes - minGrid) / totalSpan) * 100;
              const widthPct = ((win.endMinutes - win.startMinutes) / totalSpan) * 100;
              const isPastPlaceholder = idx === 0;

              return (
                <div key={day} className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-pressed={win.enabled}
                    aria-label={`Toggle ${day} send window`}
                    onClick={() => toggleDay(day)}
                    className={`w-16 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                      win.enabled
                        ? "bg-[#0032FF] text-white border-[#0032FF]"
                        : "bg-white text-[#14171C]/50 border-black/10"
                    }`}
                  >
                    {day}
                  </button>

                  <div className="flex-1 h-9 rounded-xl bg-[#F3F5F8] border border-black/5 relative overflow-hidden">
                    {isPastPlaceholder && (
                      <div className="absolute inset-y-0 left-0 w-1/3 hatched-past border-r border-black/10" />
                    )}
                    {win.enabled && (
                      <div
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className="absolute inset-y-1 rounded-lg bg-[#E8EEFF] border border-[#0032FF]/50 flex items-center justify-center px-2"
                      >
                        <span className="text-[10px] font-mono font-medium text-[#0032FF] whitespace-nowrap">
                          {formatCompactMinutes(win.startMinutes)}–{formatCompactMinutes(win.endMinutes)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="hidden sm:flex items-center gap-1 w-28">
                    <select
                      aria-label={`${day} window start time`}
                      disabled={!win.enabled}
                      value={win.startMinutes}
                      onChange={(e) => shiftWindow(day, "startMinutes", Number(e.target.value))}
                      className="text-[11px] font-mono bg-white border border-black/10 rounded px-1 py-1 disabled:opacity-40"
                    >
                      {[480, 540, 615, 660, 720, 780].map((m) => (
                        <option key={m} value={m}>
                          {formatMinutes(m)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#E8EEFF]/60 border border-[#0032FF]/15 p-3.5 flex items-start gap-2.5 text-xs text-[#0b227a]">
            <ShieldCheck className="w-4 h-4 text-[#0032FF] shrink-0 mt-0.5" />
            <span>
              <strong>Assignment Safety Mode:</strong> Scheduled emails enter your local Sandbox Outbox and never dispatch to real startup founders. Use &ldquo;Send Test Email to Myself&rdquo; inside Drafts to test live SMTP delivery.
            </span>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-black/5 bg-[#FAFBFD] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-[#14171C]/70 hover:bg-black/5 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={enabledDays.length === 0 || draftCount === 0}
            onClick={() => onConfirm(config)}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] disabled:opacity-40 transition cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Schedule ({draftCount})
          </button>
        </div>
      </div>
    </div>
  );
}
