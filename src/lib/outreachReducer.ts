import {
  buildEmailDraft,
  generateFollowUpCadence,
  syncFollowUpSubjects,
  type TonePreset,
  updateDraftTonePreservingEdits,
} from "./emailComposer";
import { buildGlassBoxFacts } from "./extractor";
import { rankFoundersForUser } from "./matcher";
import { assignScheduleTimestamps } from "./schedule";
import {
  createDefaultSchedule,
  createEmptyProfile,
} from "./storage";
import type {
  ActivityEvent,
  AppMode,
  EmailDraft,
  FounderRecord,
  OutreachStatus,
  PendingCvExtraction,
  PreviewStatus,
  RankedFounder,
  SendScheduleConfig,
  UserProfile,
} from "@/types";

export interface WorkspaceState {
  mode: AppMode;
  profile: UserProfile;
  drafts: Record<string, EmailDraft>;
  customTemplate: { subject: string; body: string };
  scheduleConfig: SendScheduleConfig;
  tone: TonePreset;
  selectedIds: string[];
  inspectedFounderId: string | null;
  activeDraftId: string | null;
  messagesBucket: "draft" | "scheduled" | "contacted";
}

export const SAMPLE_PROFILES: Record<"fullstack-ai" | "fintech-builder", UserProfile> = {
  "fullstack-ai": {
    name: "Aarav Mehta (Demo)",
    email: "",
    headline: "Final-year CS student building Next.js, TypeScript & Agentic AI tools",
    college: "IIT Delhi",
    degree: "B.Tech, Computer Science & Engineering",
    graduationYear: "2027",
    city: "Bengaluru",
    hometown: "New Delhi",
    pastCompanies: ["BrowserStack"],
    skills: ["TypeScript", "Next.js", "React", "Python", "AI Agents", "Node.js", "PostgreSQL"],
    interests: ["Agentic AI", "Developer Tools", "Open Source", "Product Craft"],
    targetSectors: ["Developer Tools", "Agentic & Voice AI", "Foundation AI"],
    targetRoles: ["Founding Engineering Intern", "Full-Stack AI Intern"],
    outsideWorkAnswer:
      "I spend weekends building open-source TypeScript MCP servers, contributing to developer tools, and building small AI agents with Next.js and Python. Previously interned at BrowserStack.",
    whyStartupsAnswer:
      "I want to work directly with technical founders in Bengaluru at a seed or Series A startup where I can own features end-to-end.",
    confirmedFactIds: [],
    extractedFacts: [],
  },
  "fintech-builder": {
    name: "Diya Nair (Demo)",
    email: "",
    headline: "Full-stack & fintech student building UPI workflows and TypeScript APIs",
    college: "BITS Pilani",
    degree: "B.E., Computer Science",
    graduationYear: "2026",
    city: "Bengaluru",
    hometown: "Mumbai",
    pastCompanies: ["Flipkart"],
    skills: ["TypeScript", "React", "Go", "Python", "APIs", "PostgreSQL", "Kafka"],
    interests: ["Fintech Infrastructure", "Consumer Fintech", "B2B SaaS", "Product Craft"],
    targetSectors: ["Fintech", "B2B SaaS", "Consumer Tech"],
    targetRoles: ["Founding Engineering Intern", "Product Engineer"],
    outsideWorkAnswer:
      "Previously interned on Flipkart's checkout reliability team. Outside classes I build personal finance automations on UPI and Go microservices.",
    whyStartupsAnswer:
      "India's fintech and SaaS infrastructure wave is moving fast — I want high ownership alongside builders who care about product craft.",
    confirmedFactIds: [],
    extractedFacts: [],
  },
};

export function withComputedFacts(profile: UserProfile): UserProfile {
  return {
    ...profile,
    extractedFacts: buildGlassBoxFacts(profile),
  };
}

function makeActivity(type: ActivityEvent["type"], detail: string, nowIso = new Date().toISOString()): ActivityEvent {
  return {
    id: `act-${nowIso}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: nowIso,
    type,
    detail,
  };
}

export function previewPastChatMatches(
  rawText: string,
  rankedFounders: RankedFounder[]
): {
  exact: { founderId: string; founderName: string; startupName: string; matchedToken: string }[];
  ambiguous: { founderId: string; founderName: string; startupName: string; matchedToken: string }[];
} {
  const tokens = rawText
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  const exact: { founderId: string; founderName: string; startupName: string; matchedToken: string }[] = [];
  const ambiguous: { founderId: string; founderName: string; startupName: string; matchedToken: string }[] = [];
  const seen = new Set<string>();

  for (const token of tokens) {
    const tLower = token.toLowerCase();
    const candidatesForToken: {
      founderId: string;
      founderName: string;
      startupName: string;
      isExact: boolean;
    }[] = [];

    for (const { record } of rankedFounders) {
      const fLower = record.founderName.toLowerCase();
      const sLower = record.startupName.toLowerCase();
      const exactMatch = tLower === fLower || tLower === sLower;
      const escaped = tLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const wordMatch =
        tLower.length >= 3 &&
        (new RegExp(`(^|\\s)${escaped}(\\s|$)`, "i").test(sLower) ||
          new RegExp(`(^|\\s)${escaped}(\\s|$)`, "i").test(fLower));

      if (exactMatch || wordMatch) {
        candidatesForToken.push({
          founderId: record.id,
          founderName: record.founderName,
          startupName: record.startupName,
          isExact: exactMatch,
        });
      }
    }

    if (candidatesForToken.length === 1 && candidatesForToken[0].isExact) {
      const c = candidatesForToken[0];
      if (!seen.has(c.founderId)) {
        seen.add(c.founderId);
        exact.push({
          founderId: c.founderId,
          founderName: c.founderName,
          startupName: c.startupName,
          matchedToken: token,
        });
      }
    } else {
      for (const c of candidatesForToken) {
        if (!seen.has(c.founderId)) {
          seen.add(c.founderId);
          ambiguous.push({
            founderId: c.founderId,
            founderName: c.founderName,
            startupName: c.startupName,
            matchedToken: token,
          });
        }
      }
    }
  }

  return { exact, ambiguous };
}

export type OutreachAction =
  | { type: "HYDRATE_STATE"; state: Partial<WorkspaceState> }
  | { type: "SWITCH_MODE"; mode: AppMode; demoPreset?: keyof typeof SAMPLE_PROFILES; records: FounderRecord[]; defaultTemplate: { subject: string; body: string } }
  | { type: "UPDATE_PROFILE"; patch: Partial<UserProfile> }
  | { type: "APPLY_REVIEWED_CV"; extraction: PendingCvExtraction; selected: { applyName: boolean; applyEmail: boolean; applyCollege: boolean; applyCity: boolean; skills: string[]; companies: string[]; interests: string[] } }
  | { type: "RESET_PROFILE" }
  | { type: "TOGGLE_SELECT_FOUNDER"; id: string }
  | { type: "SET_SELECTED_IDS"; ids: string[] }
  | { type: "SET_INSPECTED_FOUNDER"; id: string | null }
  | { type: "SET_ACTIVE_DRAFT"; id: string | null; bucket?: "draft" | "scheduled" | "contacted" }
  | { type: "SET_MESSAGES_BUCKET"; bucket: "draft" | "scheduled" | "contacted" }
  | { type: "GENERATE_DRAFTS"; founderIds: string[]; rankedFounders: RankedFounder[]; tone?: TonePreset; useCustomTemplate?: boolean; forceOverwrite?: boolean }
  | { type: "UPDATE_DRAFT_TEXT"; founderId: string; subject?: string; body?: string; attachResume?: boolean; notes?: string }
  | { type: "SWITCH_TONE"; tone: TonePreset; founderId?: string; rankedFounders: RankedFounder[] }
  | { type: "APPLY_OLLAMA_SENTENCE"; founderId: string; sentence: string; model: string }
  | { type: "UNDO_DRAFT_VERSION"; founderId: string }
  | { type: "DELETE_DRAFT"; founderId: string }
  | { type: "SCHEDULE_DRAFTS"; founderIds: string[]; config: SendScheduleConfig; now?: Date }
  | { type: "CANCEL_SCHEDULE"; founderId: string }
  | { type: "RECORD_PREVIEW_OUTCOME"; founderId: string; previewStatus: PreviewStatus; recipient: string; previewUrl?: string; error?: string; nowIso?: string }
  | { type: "UPDATE_OUTREACH_STATUS"; founderId: string; status: OutreachStatus; nowIso?: string }
  | { type: "DISMISS_FOLLOW_UP"; founderId: string; day: 7 | 14 | 21 }
  | { type: "COMMIT_PAST_CHATS"; founderIds: string[]; rankedFounders: RankedFounder[]; nowIso?: string }
  | { type: "SET_TEMPLATE"; template: { subject: string; body: string } }
  | { type: "REAPPLY_TEMPLATE"; onlyUnedited: boolean; rankedFounders: RankedFounder[] }
  | { type: "SET_SCHEDULE_CONFIG"; config: SendScheduleConfig };

export function outreachReducer(
  state: WorkspaceState,
  action: OutreachAction
): WorkspaceState {
  switch (action.type) {
    case "HYDRATE_STATE": {
      const nextProfile = action.state.profile
        ? withComputedFacts(action.state.profile)
        : state.profile;
      const nextDrafts = action.state.drafts ?? state.drafts;
      const firstDraftKey = Object.keys(nextDrafts)[0] ?? null;
      return {
        ...state,
        ...action.state,
        profile: nextProfile,
        selectedIds: [],
        activeDraftId: firstDraftKey,
        messagesBucket: "draft",
      };
    }

    case "SWITCH_MODE": {
      if (action.mode === "demo") {
        const presetKey = action.demoPreset ?? "fullstack-ai";
        const demoProfile = withComputedFacts(SAMPLE_PROFILES[presetKey]);
        const ranked = rankFoundersForUser(demoProfile, action.records);
        const demoDrafts: Record<string, EmailDraft> = {};
        for (const match of ranked.slice(0, 5)) {
          demoDrafts[match.record.id] = buildEmailDraft(match, demoProfile, "builder");
        }
        return {
          ...state,
          mode: "demo",
          profile: demoProfile,
          drafts: demoDrafts,
          customTemplate: action.defaultTemplate,
          scheduleConfig: createDefaultSchedule(),
          tone: "builder",
          selectedIds: [],
          inspectedFounderId: ranked[0]?.record.id ?? null,
          activeDraftId: ranked[0]?.record.id ?? null,
          messagesBucket: "draft",
        };
      }

      const empty = withComputedFacts(createEmptyProfile());
      return {
        ...state,
        mode: "real",
        profile: empty,
        drafts: {},
        customTemplate: action.defaultTemplate,
        scheduleConfig: createDefaultSchedule(new Date()),
        tone: "builder",
        selectedIds: [],
        inspectedFounderId: action.records[0]?.id ?? null,
        activeDraftId: null,
        messagesBucket: "draft",
      };
    }

    case "UPDATE_PROFILE": {
      return {
        ...state,
        profile: withComputedFacts({ ...state.profile, ...action.patch }),
      };
    }

    case "APPLY_REVIEWED_CV": {
      const { extraction, selected } = action;
      const confirmedIds = new Set(state.profile.confirmedFactIds);
      const nextSkills = Array.from(
        new Set([...state.profile.skills, ...selected.skills])
      ).slice(0, 15);
      const nextCompanies = Array.from(
        new Set([...state.profile.pastCompanies, ...selected.companies])
      ).slice(0, 10);
      const nextInterests = Array.from(
        new Set([...state.profile.interests, ...selected.interests])
      ).slice(0, 10);

      nextSkills.forEach((s) => confirmedIds.add(`skill-${s}`));
      nextCompanies.forEach((c) => confirmedIds.add(`company-${c}`));
      nextInterests.forEach((i) => confirmedIds.add(`interest-${i}`));
      if (selected.applyCollege && extraction.colleges[0]) {
        confirmedIds.add(`education-${extraction.colleges[0]}`);
      }

      const nextProfile = withComputedFacts({
        ...state.profile,
        name:
          selected.applyName && extraction.nameGuess
            ? extraction.nameGuess
            : state.profile.name,
        email:
          selected.applyEmail && extraction.email
            ? extraction.email
            : state.profile.email,
        college:
          selected.applyCollege && extraction.colleges[0]
            ? extraction.colleges[0]
            : state.profile.college,
        city:
          selected.applyCity && extraction.cities[0]
            ? extraction.cities[0]
            : state.profile.city,
        skills: nextSkills,
        pastCompanies: nextCompanies,
        interests: nextInterests,
        confirmedFactIds: Array.from(confirmedIds),
        resumeMeta: {
          fileName: extraction.fileName,
          sizeBytes: extraction.sizeBytes,
          mimeType: extraction.mimeType,
          pageCount: extraction.pageCount,
          uploadedAt: new Date().toISOString(),
        },
      });

      return {
        ...state,
        profile: nextProfile,
      };
    }

    case "RESET_PROFILE": {
      return {
        ...state,
        profile: withComputedFacts(createEmptyProfile()),
        drafts: {},
        selectedIds: [],
        activeDraftId: null,
        messagesBucket: "draft",
      };
    }

    case "TOGGLE_SELECT_FOUNDER": {
      const exists = state.selectedIds.includes(action.id);
      return {
        ...state,
        selectedIds: exists
          ? state.selectedIds.filter((x) => x !== action.id)
          : [...state.selectedIds, action.id],
      };
    }

    case "SET_SELECTED_IDS":
      return { ...state, selectedIds: Array.from(new Set(action.ids)) };

    case "SET_INSPECTED_FOUNDER":
      return { ...state, inspectedFounderId: action.id };

    case "SET_ACTIVE_DRAFT":
      return {
        ...state,
        activeDraftId: action.id,
        messagesBucket: action.bucket ?? state.messagesBucket,
      };

    case "SET_MESSAGES_BUCKET":
      return { ...state, messagesBucket: action.bucket };

    case "GENERATE_DRAFTS": {
      const activeTone = action.tone ?? state.tone;
      const nextDrafts = { ...state.drafts };
      const nowIso = new Date().toISOString();
      let firstDraftBucketId: string | null = null;

      for (const id of action.founderIds) {
        const match = action.rankedFounders.find((r) => r.record.id === id);
        if (!match) continue;
        const existing = nextDrafts[id];
        if (
          existing &&
          (existing.status !== "draft" || existing.manuallyEdited) &&
          !action.forceOverwrite
        ) {
          if (!firstDraftBucketId && existing.status === "draft") {
            firstDraftBucketId = id;
          }
          continue;
        }
        const fresh = buildEmailDraft(
          match,
          state.profile,
          activeTone,
          action.useCustomTemplate ? state.customTemplate : undefined
        );

        if (existing) {
          if (!firstDraftBucketId && existing.status === "draft") {
            firstDraftBucketId = id;
          }
          nextDrafts[id] = {
            ...fresh,
            status: existing.status,
            previewStatus: existing.previewStatus,
            lastPreviewAt: existing.lastPreviewAt,
            previewRecipient: existing.previewRecipient,
            etherealPreviewUrl: existing.etherealPreviewUrl,
            previewError: existing.previewError,
            scheduledAt: existing.scheduledAt,
            scheduledForIso: existing.scheduledForIso,
            contactedAt: existing.contactedAt,
            repliedAt: existing.repliedAt,
            completedAt: existing.completedAt,
            archivedAt: existing.archivedAt,
            notes: existing.notes,
            followUps: existing.followUps,
            versions: [
              ...existing.versions.slice(-9),
              {
                subject: existing.subject,
                body: existing.body,
                aiConnectionSentence: existing.aiConnectionSentence,
                savedAt: nowIso,
                reason: "Regenerated draft",
              },
            ],
            activityHistory: [
              ...existing.activityHistory.slice(-24),
              makeActivity("draft_created", "Regenerated draft text while preserving metadata.", nowIso),
            ],
          };
        } else {
          if (!firstDraftBucketId) {
            firstDraftBucketId = id;
          }
          nextDrafts[id] = fresh;
        }
      }

      return {
        ...state,
        drafts: nextDrafts,
        activeDraftId: firstDraftBucketId ?? state.activeDraftId,
        messagesBucket: firstDraftBucketId ? "draft" : state.messagesBucket,
      };
    }

    case "UPDATE_DRAFT_TEXT": {
      const existing = state.drafts[action.founderId];
      if (!existing) return state;
      const nowIso = new Date().toISOString();
      const nextSubject = action.subject ?? existing.subject;
      const nextBody = action.body ?? existing.body;
      const textChanged = nextSubject !== existing.subject || nextBody !== existing.body;

      const shouldSnapshot =
        textChanged &&
        (existing.versions.length === 0 ||
          Date.now() - new Date(existing.updatedAt).getTime() > 12_000);

      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.founderId]: {
            ...existing,
            subject: nextSubject,
            body: nextBody,
            attachResume: action.attachResume ?? existing.attachResume,
            notes: action.notes ?? existing.notes,
            manuallyEdited: existing.manuallyEdited || textChanged,
            followUps:
              action.subject !== undefined && action.subject !== existing.subject
                ? syncFollowUpSubjects(existing.followUps, nextSubject)
                : existing.followUps,
            versions: shouldSnapshot
              ? [
                  ...existing.versions.slice(-9),
                  {
                    subject: existing.subject,
                    body: existing.body,
                    aiConnectionSentence: existing.aiConnectionSentence,
                    savedAt: nowIso,
                    reason: "Before manual edit",
                  },
                ]
              : existing.versions,
            updatedAt: nowIso,
          },
        },
      };
    }

    case "SWITCH_TONE": {
      if (!action.founderId) return { ...state, tone: action.tone };
      const existing = state.drafts[action.founderId];
      const match = action.rankedFounders.find((r) => r.record.id === action.founderId);
      if (!existing || !match) return { ...state, tone: action.tone };

      return {
        ...state,
        tone: action.tone,
        drafts: {
          ...state.drafts,
          [action.founderId]: updateDraftTonePreservingEdits(
            existing,
            match,
            state.profile,
            action.tone
          ),
        },
      };
    }

    case "APPLY_OLLAMA_SENTENCE": {
      const existing = state.drafts[action.founderId];
      if (!existing) return state;
      const nowIso = new Date().toISOString();
      const nextBody =
        existing.aiConnectionSentence && existing.body.includes(existing.aiConnectionSentence)
          ? existing.body.replace(existing.aiConnectionSentence, action.sentence)
          : `${action.sentence}\n\n${existing.body}`;

      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.founderId]: {
            ...existing,
            body: nextBody,
            aiConnectionSentence: action.sentence,
            versions: [
              ...existing.versions.slice(-9),
              {
                subject: existing.subject,
                body: existing.body,
                aiConnectionSentence: existing.aiConnectionSentence,
                savedAt: nowIso,
                reason: `Before Ollama polish (${action.model})`,
              },
            ],
            activityHistory: [
              ...existing.activityHistory.slice(-24),
              makeActivity(
                "tone_changed",
                `Polished connection sentence using local Ollama (${action.model}).`,
                nowIso
              ),
            ],
            updatedAt: nowIso,
          },
        },
      };
    }

    case "UNDO_DRAFT_VERSION": {
      const existing = state.drafts[action.founderId];
      if (!existing || existing.versions.length === 0) return state;
      const prev = existing.versions[existing.versions.length - 1];
      const nowIso = new Date().toISOString();
      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.founderId]: {
            ...existing,
            subject: prev.subject,
            body: prev.body,
            aiConnectionSentence: prev.aiConnectionSentence,
            versions: existing.versions.slice(0, -1),
            activityHistory: [
              ...existing.activityHistory.slice(-24),
              makeActivity("draft_edited", `Restored previous draft (${prev.reason}).`, nowIso),
            ],
            updatedAt: nowIso,
          },
        },
      };
    }

    case "DELETE_DRAFT": {
      const next = { ...state.drafts };
      delete next[action.founderId];
      return {
        ...state,
        drafts: next,
        activeDraftId: state.activeDraftId === action.founderId ? null : state.activeDraftId,
      };
    }

    case "SCHEDULE_DRAFTS": {
      const eligibleIds = action.founderIds.filter((id) => {
        const d = state.drafts[id];
        return d && (d.status === "draft" || d.status === "scheduled");
      });
      if (eligibleIds.length === 0) {
        return { ...state, scheduleConfig: action.config };
      }

      const { assignments, error } = assignScheduleTimestamps(
        eligibleIds,
        action.config,
        action.now ?? new Date()
      );
      if (error) return state;

      const nextDrafts = { ...state.drafts };
      const nowIso = (action.now ?? new Date()).toISOString();

      for (const id of eligibleIds) {
        const existing = nextDrafts[id];
        const slot = assignments[id];
        if (!existing || !slot) continue;
        nextDrafts[id] = {
          ...existing,
          status: "scheduled",
          scheduledForIso: slot.scheduledForIso,
          scheduledAt: slot.scheduledAt,
          activityHistory: [
            ...existing.activityHistory.slice(-24),
            makeActivity("scheduled", `Simulated schedule set for ${slot.scheduledAt}.`, nowIso),
          ],
          updatedAt: nowIso,
        };
      }

      return {
        ...state,
        scheduleConfig: action.config,
        drafts: nextDrafts,
      };
    }

    case "CANCEL_SCHEDULE": {
      const existing = state.drafts[action.founderId];
      if (!existing || existing.status !== "scheduled") return state;
      const nowIso = new Date().toISOString();
      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.founderId]: {
            ...existing,
            status: "draft",
            scheduledAt: undefined,
            scheduledForIso: undefined,
            activityHistory: [
              ...existing.activityHistory.slice(-24),
              makeActivity("schedule_cancelled", "Cancelled simulated schedule; moved back to Drafts.", nowIso),
            ],
            updatedAt: nowIso,
          },
        },
      };
    }

    case "RECORD_PREVIEW_OUTCOME": {
      const existing = state.drafts[action.founderId];
      if (!existing) return state;
      const nowIso = action.nowIso ?? new Date().toISOString();
      const actType: ActivityEvent["type"] =
        action.previewStatus === "none" ? "sandbox_simulated" : action.previewStatus;
      const detail =
        action.previewStatus === "preview_created"
          ? `Ethereal test preview created for ${action.recipient}.`
          : action.previewStatus === "sandbox_simulated"
            ? `Local sandbox preview simulated for ${action.recipient}.`
            : `Preview failed: ${action.error ?? "Unknown error"}`;

      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.founderId]: {
            ...existing,
            // Notice: outreach status is NEVER mutated by preview actions
            previewStatus: action.previewStatus,
            lastPreviewAt: nowIso,
            previewRecipient: action.recipient,
            etherealPreviewUrl: action.previewUrl ?? existing.etherealPreviewUrl,
            previewError: action.previewStatus === "preview_failed" ? action.error : undefined,
            activityHistory: [
              ...existing.activityHistory.slice(-24),
              makeActivity(actType, detail, nowIso),
            ],
            updatedAt: nowIso,
          },
        },
      };
    }

    case "UPDATE_OUTREACH_STATUS": {
      const existing = state.drafts[action.founderId];
      if (!existing) return state;
      const nowIso = action.nowIso ?? new Date().toISOString();
      const nowMs = new Date(nowIso).getTime();

      const nextContactedAt =
        action.status === "contacted"
          ? existing.contactedAt ?? nowIso
          : existing.contactedAt;
      const contactedMs = nextContactedAt ? new Date(nextContactedAt).getTime() : nowMs;

      const suppressFollowUps =
        action.status === "replied" ||
        action.status === "completed" ||
        action.status === "archived";

      const nextFollowUps = existing.followUps.map((f) => {
        if (suppressFollowUps && f.status === "queued") {
          return { ...f, status: "completed" as const };
        }
        if (action.status === "contacted" && f.status === "queued") {
          return {
            ...f,
            dueAtIso: new Date(contactedMs + f.day * 86_400_000).toISOString(),
          };
        }
        return f;
      });

      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.founderId]: {
            ...existing,
            status: action.status,
            scheduledAt: action.status === "scheduled" ? existing.scheduledAt : undefined,
            scheduledForIso:
              action.status === "scheduled" ? existing.scheduledForIso : undefined,
            contactedAt: nextContactedAt,
            repliedAt: action.status === "replied" ? existing.repliedAt ?? nowIso : existing.repliedAt,
            completedAt:
              action.status === "completed" ? existing.completedAt ?? nowIso : existing.completedAt,
            archivedAt:
              action.status === "archived" ? existing.archivedAt ?? nowIso : existing.archivedAt,
            followUps: nextFollowUps,
            activityHistory: [
              ...existing.activityHistory.slice(-24),
              makeActivity("status_changed", `Outreach status changed to ${action.status}.`, nowIso),
            ],
            updatedAt: nowIso,
          },
        },
      };
    }

    case "DISMISS_FOLLOW_UP": {
      const existing = state.drafts[action.founderId];
      if (!existing) return state;
      const nowIso = new Date().toISOString();
      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.founderId]: {
            ...existing,
            followUps: existing.followUps.map((f) =>
              f.day === action.day ? { ...f, status: "dismissed" } : f
            ),
            activityHistory: [
              ...existing.activityHistory.slice(-24),
              makeActivity("followup_dismissed", `Dismissed Day +${action.day} reminder.`, nowIso),
            ],
            updatedAt: nowIso,
          },
        },
      };
    }

    case "COMMIT_PAST_CHATS": {
      const nowIso = action.nowIso ?? new Date().toISOString();
      const nextDrafts = { ...state.drafts };

      for (const id of action.founderIds) {
        const match = action.rankedFounders.find((r) => r.record.id === id);
        if (!match) continue;
        const existing =
          nextDrafts[id] ?? buildEmailDraft(match, state.profile, state.tone);

        nextDrafts[id] = {
          ...existing,
          status: "completed",
          scheduledAt: undefined,
          scheduledForIso: undefined,
          completedAt: existing.completedAt ?? nowIso,
          followUps: existing.followUps.map((f) =>
            f.status === "queued" ? { ...f, status: "completed" } : f
          ),
          notes: existing.notes
            ? `${existing.notes}\nImported as past chat.`
            : "Imported via Past Chats — excluded from outreach.",
          activityHistory: [
            ...existing.activityHistory.slice(-24),
            makeActivity("past_chat_imported", "Marked completed via Past Chats import.", nowIso),
          ],
          updatedAt: nowIso,
        };
      }

      return { ...state, drafts: nextDrafts };
    }

    case "SET_TEMPLATE":
      return { ...state, customTemplate: action.template };

    case "REAPPLY_TEMPLATE": {
      const nextDrafts = { ...state.drafts };
      const nowIso = new Date().toISOString();

      for (const [id, existing] of Object.entries(state.drafts)) {
        if (existing.status !== "draft") continue;
        if (action.onlyUnedited && existing.manuallyEdited) continue;
        const match = action.rankedFounders.find((r) => r.record.id === id);
        if (!match) continue;

        const rebuilt = buildEmailDraft(
          match,
          state.profile,
          state.tone,
          state.customTemplate
        );
        nextDrafts[id] = {
          ...existing,
          subject: rebuilt.subject,
          body: rebuilt.body,
          aiConnectionSentence: rebuilt.aiConnectionSentence,
          manuallyEdited: false,
          followUps: syncFollowUpSubjects(existing.followUps, rebuilt.subject),
          versions: [
            ...existing.versions.slice(-9),
            {
              subject: existing.subject,
              body: existing.body,
              aiConnectionSentence: existing.aiConnectionSentence,
              savedAt: nowIso,
              reason: "Before template re-apply",
            },
          ],
          activityHistory: [
            ...existing.activityHistory.slice(-24),
            makeActivity("draft_edited", "Applied updated email template.", nowIso),
          ],
          updatedAt: nowIso,
        };
      }

      return { ...state, drafts: nextDrafts };
    }

    case "SET_SCHEDULE_CONFIG":
      return { ...state, scheduleConfig: action.config };

    default:
      return state;
  }
}

export function ensureFollowUpSchedule(
  draft: EmailDraft,
  firstName: string,
  startupName: string,
  userName: string
) {
  if (draft.followUps.length > 0) return draft.followUps;
  return generateFollowUpCadence(firstName, startupName, userName, draft.subject);
}
