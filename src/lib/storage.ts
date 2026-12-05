import type {
  AppMode,
  EmailDraft,
  PersistedWorkspaceState,
  SendScheduleConfig,
  UserProfile,
} from "@/types";
import { getDefaultWeekStartDate } from "./schedule";

export const STORAGE_KEYS: Record<AppMode, string> = {
  real: "sutra_state_real_v2",
  demo: "sutra_state_demo_v2",
};

export const ACTIVE_MODE_KEY = "sutra_active_mode_v2";
export const LEGACY_V1_KEY = "sutra_outreach_state_v1";

export function createEmptyProfile(): UserProfile {
  return {
    name: "",
    email: "",
    headline: "",
    college: "",
    degree: "",
    graduationYear: "",
    city: "",
    hometown: "",
    pastCompanies: [],
    skills: [],
    interests: [],
    targetSectors: [],
    targetRoles: [],
    outsideWorkAnswer: "",
    whyStartupsAnswer: "",
    confirmedFactIds: [],
    extractedFacts: [],
  };
}

export function createDefaultSchedule(now?: Date): SendScheduleConfig {
  return {
    timezone: "Asia/Kolkata",
    weekStartDate: now ? getDefaultWeekStartDate(now) : "",
    windows: {
      Sun: { enabled: false, startMinutes: 600, endMinutes: 840 },
      Mon: { enabled: true, startMinutes: 615, endMinutes: 855 },
      Tue: { enabled: true, startMinutes: 615, endMinutes: 855 },
      Wed: { enabled: true, startMinutes: 615, endMinutes: 855 },
      Thu: { enabled: true, startMinutes: 615, endMinutes: 855 },
      Fri: { enabled: true, startMinutes: 615, endMinutes: 810 },
      Sat: { enabled: false, startMinutes: 600, endMinutes: 780 },
    },
  };
}

function sanitizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return Array.from(
    new Set(
      val
        .filter((x): x is string => typeof x === "string")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

export function sanitizeProfile(raw: unknown): UserProfile {
  const base = createEmptyProfile();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;

  const resumeMetaRaw =
    r.resumeMeta && typeof r.resumeMeta === "object"
      ? (r.resumeMeta as Record<string, unknown>)
      : null;

  return {
    name: typeof r.name === "string" ? r.name : "",
    email: typeof r.email === "string" ? r.email : "",
    headline: typeof r.headline === "string" ? r.headline : "",
    college: typeof r.college === "string" ? r.college : "",
    degree: typeof r.degree === "string" ? r.degree : "",
    graduationYear: typeof r.graduationYear === "string" ? r.graduationYear : "",
    city: typeof r.city === "string" ? r.city : "",
    hometown: typeof r.hometown === "string" ? r.hometown : "",
    pastCompanies: sanitizeStringArray(r.pastCompanies),
    skills: sanitizeStringArray(r.skills),
    interests: sanitizeStringArray(r.interests),
    targetSectors: sanitizeStringArray(r.targetSectors),
    targetRoles: sanitizeStringArray(r.targetRoles),
    outsideWorkAnswer:
      typeof r.outsideWorkAnswer === "string" ? r.outsideWorkAnswer : "",
    whyStartupsAnswer:
      typeof r.whyStartupsAnswer === "string" ? r.whyStartupsAnswer : "",
    resumeMeta:
      resumeMetaRaw && typeof resumeMetaRaw.fileName === "string"
        ? {
            fileName: resumeMetaRaw.fileName,
            sizeBytes:
              typeof resumeMetaRaw.sizeBytes === "number"
                ? resumeMetaRaw.sizeBytes
                : 0,
            mimeType:
              typeof resumeMetaRaw.mimeType === "string"
                ? resumeMetaRaw.mimeType
                : "application/pdf",
            uploadedAt:
              typeof resumeMetaRaw.uploadedAt === "string"
                ? resumeMetaRaw.uploadedAt
                : new Date().toISOString(),
          }
        : undefined,
    confirmedFactIds: sanitizeStringArray(r.confirmedFactIds),
    extractedFacts: [],
  };
}

const VALID_STATUSES = new Set([
  "draft",
  "scheduled",
  "contacted",
  "replied",
  "completed",
  "archived",
]);

const VALID_PREVIEW_STATUSES = new Set([
  "none",
  "preview_created",
  "sandbox_simulated",
  "preview_failed",
]);

export function sanitizeDrafts(raw: unknown): Record<string, EmailDraft> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, EmailDraft> = {};

  for (const [key, item] of Object.entries(raw as Record<string, unknown>)) {
    if (!item || typeof item !== "object") continue;
    const d = item as Record<string, unknown>;
    const founderId = typeof d.founderId === "string" ? d.founderId : key;
    if (!founderId || result[founderId]) continue;

    const status =
      typeof d.status === "string" && VALID_STATUSES.has(d.status)
        ? (d.status as EmailDraft["status"])
        : "draft";
    const previewStatus =
      typeof d.previewStatus === "string" && VALID_PREVIEW_STATUSES.has(d.previewStatus)
        ? (d.previewStatus as EmailDraft["previewStatus"])
        : d.etherealPreviewUrl
          ? "preview_created"
          : "none";

    const followUpsRaw = Array.isArray(d.followUps) ? d.followUps : [];
    const followUps = followUpsRaw
      .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === "object"))
      .map((f) => ({
        day: (f.day === 14 || f.day === 21 ? f.day : 7) as 7 | 14 | 21,
        subject: typeof f.subject === "string" ? f.subject : "",
        body: typeof f.body === "string" ? f.body : "",
        status: (f.status === "dismissed" || f.status === "completed"
          ? f.status
          : "queued") as "queued" | "dismissed" | "completed",
        dueAtIso: typeof f.dueAtIso === "string" ? f.dueAtIso : undefined,
      }));

    const versionsRaw = Array.isArray(d.versions) ? d.versions : [];
    const versions = versionsRaw
      .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object"))
      .slice(-10)
      .map((v) => ({
        subject: typeof v.subject === "string" ? v.subject : "",
        body: typeof v.body === "string" ? v.body : "",
        aiConnectionSentence:
          typeof v.aiConnectionSentence === "string" ? v.aiConnectionSentence : "",
        savedAt: typeof v.savedAt === "string" ? v.savedAt : new Date().toISOString(),
        reason: typeof v.reason === "string" ? v.reason : "Edit",
      }));

    const historyRaw = Array.isArray(d.activityHistory) ? d.activityHistory : [];
    const activityHistory = historyRaw
      .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === "object"))
      .slice(-25)
      .map((h, i) => ({
        id: typeof h.id === "string" ? h.id : `act-${i}`,
        timestamp:
          typeof h.timestamp === "string" ? h.timestamp : new Date().toISOString(),
        type: (typeof h.type === "string"
          ? h.type
          : "draft_edited") as EmailDraft["activityHistory"][number]["type"],
        detail: typeof h.detail === "string" ? h.detail : "",
      }));

    result[founderId] = {
      id: typeof d.id === "string" ? d.id : `draft-${founderId}`,
      founderId,
      subject: typeof d.subject === "string" ? d.subject : "",
      body: typeof d.body === "string" ? d.body : "",
      aiConnectionSentence:
        typeof d.aiConnectionSentence === "string" ? d.aiConnectionSentence : "",
      attachResume: Boolean(d.attachResume),
      manuallyEdited: Boolean(d.manuallyEdited),
      versions,
      status,
      previewStatus,
      lastPreviewAt: typeof d.lastPreviewAt === "string" ? d.lastPreviewAt : undefined,
      previewRecipient:
        typeof d.previewRecipient === "string"
          ? d.previewRecipient
          : typeof d.testRecipient === "string"
            ? d.testRecipient
            : undefined,
      etherealPreviewUrl:
        typeof d.etherealPreviewUrl === "string" ? d.etherealPreviewUrl : undefined,
      previewError: typeof d.previewError === "string" ? d.previewError : undefined,
      scheduledAt: typeof d.scheduledAt === "string" ? d.scheduledAt : undefined,
      scheduledForIso:
        typeof d.scheduledForIso === "string" ? d.scheduledForIso : undefined,
      contactedAt: typeof d.contactedAt === "string" ? d.contactedAt : undefined,
      repliedAt: typeof d.repliedAt === "string" ? d.repliedAt : undefined,
      completedAt: typeof d.completedAt === "string" ? d.completedAt : undefined,
      archivedAt: typeof d.archivedAt === "string" ? d.archivedAt : undefined,
      notes: typeof d.notes === "string" ? d.notes : "",
      followUps,
      activityHistory,
      updatedAt:
        typeof d.updatedAt === "string" ? d.updatedAt : new Date().toISOString(),
    };
  }

  return result;
}

export function sanitizeSchedule(raw: unknown): SendScheduleConfig {
  const fallback = createDefaultSchedule(new Date());
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  const tz =
    typeof r.timezone === "string" && r.timezone.trim()
      ? r.timezone === "IST (UTC+5:30)"
        ? "Asia/Kolkata"
        : r.timezone
      : "Asia/Kolkata";
  const rawWeekDate =
    typeof r.weekStartDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.weekStartDate)
      ? r.weekStartDate
      : fallback.weekStartDate;
  const weekStartDate =
    rawWeekDate < fallback.weekStartDate ? fallback.weekStartDate : rawWeekDate;

  const windowsRaw =
    r.windows && typeof r.windows === "object"
      ? (r.windows as Record<string, unknown>)
      : {};
  const windows = { ...fallback.windows };
  for (const day of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const) {
    const w = windowsRaw[day];
    if (w && typeof w === "object") {
      const wo = w as Record<string, unknown>;
      const start =
        typeof wo.startMinutes === "number" ? wo.startMinutes : windows[day].startMinutes;
      const end =
        typeof wo.endMinutes === "number" ? wo.endMinutes : windows[day].endMinutes;
      windows[day] = {
        enabled: typeof wo.enabled === "boolean" ? wo.enabled : windows[day].enabled,
        startMinutes: Math.max(0, Math.min(23 * 60, start)),
        endMinutes: Math.max(60, Math.min(24 * 60 - 1, Math.max(start + 30, end))),
      };
    }
  }
  return { timezone: tz, weekStartDate, windows };
}

export function parsePersistedState(
  rawJson: string | null,
  expectedMode: AppMode,
  defaultTemplate: { subject: string; body: string }
): {
  state: PersistedWorkspaceState | null;
  corrupted: boolean;
  migratedFromV1: boolean;
} {
  if (!rawJson) {
    return { state: null, corrupted: false, migratedFromV1: false };
  }
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { state: null, corrupted: true, migratedFromV1: false };
    }

    const version = parsed.version === 2 ? 2 : 1;
    const tplRaw =
      parsed.customTemplate && typeof parsed.customTemplate === "object"
        ? (parsed.customTemplate as Record<string, unknown>)
        : {};
    const customTemplate = {
      subject:
        typeof tplRaw.subject === "string" && tplRaw.subject.trim()
          ? tplRaw.subject
          : defaultTemplate.subject,
      body:
        typeof tplRaw.body === "string" && tplRaw.body.trim()
          ? tplRaw.body
          : defaultTemplate.body,
    };

    const tone =
      parsed.tone === "alumni" || parsed.tone === "curious"
        ? parsed.tone
        : "builder";

    return {
      state: {
        version: 2,
        mode: expectedMode,
        profile: sanitizeProfile(parsed.profile),
        drafts: sanitizeDrafts(parsed.drafts),
        customTemplate,
        scheduleConfig: sanitizeSchedule(parsed.scheduleConfig),
        tone,
        savedAt:
          typeof parsed.savedAt === "string"
            ? parsed.savedAt
            : new Date().toISOString(),
      },
      corrupted: false,
      migratedFromV1: version === 1,
    };
  } catch {
    return { state: null, corrupted: true, migratedFromV1: false };
  }
}
