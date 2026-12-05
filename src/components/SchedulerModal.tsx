"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import {
  addDaysToYmd,
  buildCalendarWeekSlots,
  getDefaultWeekStartDate,
  SUPPORTED_TIMEZONES,
  validateScheduleConfig,
} from "@/lib/schedule";
import type { DayKey, SendScheduleConfig } from "@/types";
import { ModalDialog } from "./ModalDialog";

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

const TIME_OPTIONS = Array.from({ length: 31 }, (_, i) => 6 * 60 + i * 30); // 6:00 AM - 9:00 PM

interface SchedulerModalProps {
  open: boolean;
  draftCount: number;
  initialConfig: SendScheduleConfig;
  isRescheduling?: boolean;
  onClose: () => void;
  onConfirm: (config: SendScheduleConfig) => void;
  onCancelSchedule?: () => void;
}

function SchedulerModalInner({
  draftCount,
  initialConfig,
  isRescheduling,
  onClose,
  onConfirm,
  onCancelSchedule,
}: Omit<SchedulerModalProps, "open">) {
  // Mounted fresh whenever `open` becomes true, clamping any stale past weekStartDate to today
  const [config, setConfig] = useState<SendScheduleConfig>(() => {
    const todayYmd = getDefaultWeekStartDate();
    const rawDate = initialConfig.weekStartDate;
    const safeDate =
      rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) && rawDate >= todayYmd
        ? rawDate
        : todayYmd;
    return {
      ...initialConfig,
      weekStartDate: safeDate,
      windows: { ...initialConfig.windows },
    };
  });

  const weekSlots = useMemo(() => buildCalendarWeekSlots(config), [config]);
  const validation = useMemo(() => validateScheduleConfig(config), [config]);

  const toggleDay = (dayKey: DayKey) => {
    setConfig((prev) => ({
      ...prev,
      windows: {
        ...prev.windows,
        [dayKey]: { ...prev.windows[dayKey], enabled: !prev.windows[dayKey].enabled },
      },
    }));
  };

  const updateTime = (
    dayKey: DayKey,
    field: "startMinutes" | "endMinutes",
    value: number
  ) => {
    setConfig((prev) => ({
      ...prev,
      windows: {
        ...prev.windows,
        [dayKey]: {
          ...prev.windows[dayKey],
          [field]: value,
        },
      },
    }));
  };

  const minGrid = 6 * 60;
  const maxGrid = 21 * 60;
  const totalSpan = maxGrid - minGrid;

  return (
    <ModalDialog
      open={true}
      onClose={onClose}
      titleId="scheduler-modal-title"
      title={isRescheduling ? "Reschedule Simulated Dispatch" : "Simulated Outreach Schedule"}
      subtitle="Plans calendar timestamps in your timezone. Never sends real emails automatically."
      maxWidthClass="max-w-3xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <div>
            {isRescheduling && onCancelSchedule && (
              <button
                type="button"
                onClick={onCancelSchedule}
                className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-medium hover:bg-red-100 cursor-pointer"
              >
                Cancel Scheduled Plan
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#14171C]/75 hover:bg-black/5 cursor-pointer"
            >
              Discard & Close
            </button>
            <button
              type="button"
              disabled={!validation.valid || draftCount === 0}
              onClick={() => onConfirm(config)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold hover:bg-[#0028cc] disabled:opacity-40 transition cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Confirm Schedule ({draftCount})
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Controls Row: Timezone + Calendar Week Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#0032FF]" />
            <label htmlFor="sched-tz" className="sr-only">
              Timezone
            </label>
            <select
              id="sched-tz"
              name="scheduleTimezone"
              value={config.timezone}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, timezone: e.target.value }))
              }
              className="px-3 py-1.5 rounded-lg border border-black/10 bg-white text-xs font-medium"
            >
              {SUPPORTED_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  weekStartDate: getDefaultWeekStartDate(),
                }))
              }
              className="px-2.5 py-1 rounded-lg border border-black/10 bg-[#FAFBFD] hover:border-[#0032FF]/40 text-[11px] font-medium text-[#14171C]/80 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              aria-label="Previous week"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  weekStartDate: addDaysToYmd(prev.weekStartDate, -7),
                }))
              }
              className="p-1.5 rounded-lg border border-black/10 hover:bg-[#F3F5F8] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              id="sched-week-start"
              name="weekStartDate"
              type="date"
              aria-label="Week start date"
              value={config.weekStartDate}
              onChange={(e) =>
                e.target.value &&
                setConfig((prev) => ({ ...prev, weekStartDate: e.target.value }))
              }
              className="px-2.5 py-1 rounded-lg border border-black/10 text-xs font-mono"
            />
            <button
              type="button"
              aria-label="Next week"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  weekStartDate: addDaysToYmd(prev.weekStartDate, 7),
                }))
              }
              className="p-1.5 rounded-lg border border-black/10 hover:bg-[#F3F5F8] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 7-Day Real Calendar Slots */}
        <div className="space-y-3">
          <div className="hidden sm:grid grid-cols-12 text-[10px] font-mono text-[#14171C]/55 pl-32 pr-44">
            <span className="col-span-3">6 AM</span>
            <span className="col-span-3 text-center">11 AM</span>
            <span className="col-span-3 text-center">4 PM</span>
            <span className="col-span-3 text-right">9 PM</span>
          </div>

          {weekSlots.map((slot) => {
            const clampedStart = Math.max(minGrid, Math.min(maxGrid - 30, slot.startMinutes));
            const clampedEnd = Math.max(clampedStart + 30, Math.min(maxGrid, slot.endMinutes));
            const leftPct = ((clampedStart - minGrid) / totalSpan) * 100;
            const widthPct = ((clampedEnd - clampedStart) / totalSpan) * 100;
            const invalidRange = slot.enabled && slot.endMinutes - slot.startMinutes < 30;

            return (
              <div
                key={slot.ymd}
                className="rounded-xl border border-black/8 p-2.5 sm:border-0 sm:p-0 flex flex-col sm:flex-row sm:items-center gap-2.5"
              >
                <button
                  type="button"
                  aria-pressed={slot.enabled}
                  onClick={() => toggleDay(slot.dayKey)}
                  className={`sm:w-28 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer text-left shrink-0 ${
                    slot.enabled
                      ? "bg-[#0032FF] text-white border-[#0032FF]"
                      : "bg-white text-[#14171C]/65 border-black/10"
                  }`}
                >
                  <div>{slot.label}</div>
                </button>

                {/* Timeline Bar */}
                <div className="flex-1 h-9 rounded-xl bg-[#F3F5F8] border border-black/5 relative overflow-hidden">
                  {slot.pastFraction > 0 && (
                    <div
                      style={{ width: `${slot.pastFraction * 100}%` }}
                      className="absolute inset-y-0 left-0 hatched-past border-r border-black/10"
                    />
                  )}
                  {slot.enabled && (
                    <div
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className={`absolute inset-y-1 rounded-lg border flex items-center justify-center px-1.5 ${
                        invalidRange
                          ? "bg-red-50 border-red-400 text-red-700"
                          : slot.isPastDay
                            ? "bg-gray-200/70 border-gray-300 text-gray-600"
                            : "bg-[#E8EEFF] border-[#0032FF]/45 text-[#0032FF]"
                      }`}
                    >
                      <span className="text-[10px] font-mono font-medium whitespace-nowrap">
                        {formatCompactMinutes(slot.startMinutes)}–
                        {formatCompactMinutes(slot.endMinutes)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Editable Start & End Times */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    id={`sched-start-${slot.dayKey}`}
                    name={`start-${slot.dayKey}`}
                    aria-label={`${slot.label} start time`}
                    disabled={!slot.enabled}
                    value={slot.startMinutes}
                    onChange={(e) =>
                      updateTime(slot.dayKey, "startMinutes", Number(e.target.value))
                    }
                    className="text-[11px] font-mono bg-white border border-black/10 rounded-lg px-1.5 py-1.5 disabled:opacity-40"
                  >
                    {TIME_OPTIONS.slice(0, -1).map((m) => (
                      <option key={m} value={m}>
                        {formatMinutes(m)}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-[#14171C]/45">–</span>
                  <select
                    id={`sched-end-${slot.dayKey}`}
                    name={`end-${slot.dayKey}`}
                    aria-label={`${slot.label} end time`}
                    disabled={!slot.enabled}
                    value={slot.endMinutes}
                    onChange={(e) =>
                      updateTime(slot.dayKey, "endMinutes", Number(e.target.value))
                    }
                    className="text-[11px] font-mono bg-white border border-black/10 rounded-lg px-1.5 py-1.5 disabled:opacity-40"
                  >
                    {TIME_OPTIONS.slice(1).map((m) => (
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

        {/* Validation or Summary */}
        {!validation.valid ? (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{validation.error}</span>
          </div>
        ) : (
          <div className="rounded-xl bg-[#FAFBFD] border border-black/8 p-3.5 text-xs space-y-1">
            <div className="font-semibold text-[#14171C]">
              Scheduling Summary ({config.timezone})
            </div>
            <p className="text-[#14171C]/70">
              Assigning <strong>{draftCount}</strong>{" "}
              {draftCount === 1 ? "draft" : "drafts"} across{" "}
              <strong>{validation.eligibleSlots.length}</strong> upcoming{" "}
              {validation.eligibleSlots.length === 1 ? "window" : "windows"}:{" "}
              {validation.eligibleSlots.map((s) => s.label).join(", ")}.
            </p>
          </div>
        )}

        <div className="rounded-xl bg-[#E8EEFF]/60 border border-[#0032FF]/15 p-3 flex items-start gap-2 text-xs text-[#0b227a]">
          <ShieldCheck className="w-4 h-4 text-[#0032FF] shrink-0 mt-0.5" />
          <span>
            <strong>Simulated Planning Only:</strong> Real startup founders are never emailed automatically. Scheduled timestamps record your outreach plan in the Pipeline.
          </span>
        </div>
      </div>
    </ModalDialog>
  );
}

export function SchedulerModal(props: SchedulerModalProps) {
  if (!props.open) return null;
  return <SchedulerModalInner {...props} />;
}
