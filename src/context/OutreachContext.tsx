"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import startupsData from "@/data/startups.json";
import { DEFAULT_EMAIL_TEMPLATE, type TonePreset } from "@/lib/emailComposer";
import { isUserProfileEmpty, rankFoundersForUser } from "@/lib/matcher";
import {
  outreachReducer,
  previewPastChatMatches,
  withComputedFacts,
  type WorkspaceState,
} from "@/lib/outreachReducer";
import {
  buildWorkspaceSearch,
  parseWorkspaceRoute,
  type WorkspaceTab,
} from "@/lib/routing";
import {
  ACTIVE_MODE_KEY,
  createDefaultSchedule,
  createEmptyProfile,
  LEGACY_V1_KEY,
  parsePersistedState,
  STORAGE_KEYS,
} from "@/lib/storage";
import type {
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

export type { WorkspaceTab };

export interface SessionAttachment {
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  contentBase64: string;
}

interface OutreachContextValue {
  viewMode: "landing" | "workspace";
  setViewMode: (mode: "landing" | "workspace") => void;
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  appMode: AppMode;
  switchMode: (mode: AppMode, demoPreset?: "fullstack-ai" | "fintech-builder") => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  applyReviewedCv: (
    extraction: PendingCvExtraction,
    selected: {
      applyName: boolean;
      applyEmail: boolean;
      applyCollege: boolean;
      applyCity: boolean;
      skills: string[];
      companies: string[];
      interests: string[];
    }
  ) => void;
  resetRealProfile: () => void;
  deleteAllLocalData: () => void;
  rankedFounders: RankedFounder[];
  selectedIds: string[];
  toggleSelectFounder: (id: string) => void;
  setSelectedIds: (ids: string[]) => void;
  selectTopNFiltered: (n: number, filteredIds: string[]) => number;
  clearSelection: () => void;
  inspectedFounderId: string | null;
  setInspectedFounderId: (id: string | null) => void;
  drafts: Record<string, EmailDraft>;
  generateDrafts: (
    founderIds: string[],
    opts?: { tone?: TonePreset; useCustomTemplate?: boolean; forceOverwrite?: boolean }
  ) => void;
  updateDraftText: (
    founderId: string,
    patch: { subject?: string; body?: string; attachResume?: boolean; notes?: string }
  ) => void;
  switchTone: (tone: TonePreset, founderId?: string) => void;
  applyOllamaSentence: (founderId: string, sentence: string, model: string) => void;
  undoDraftVersion: (founderId: string) => void;
  deleteDraft: (founderId: string) => void;
  scheduleDrafts: (founderIds: string[], config: SendScheduleConfig) => { ok: boolean; error?: string };
  cancelSchedule: (founderId: string) => void;
  recordPreviewOutcome: (
    founderId: string,
    outcome: {
      previewStatus: PreviewStatus;
      recipient: string;
      previewUrl?: string;
      error?: string;
    }
  ) => void;
  updateStatus: (founderId: string, status: OutreachStatus) => void;
  dismissFollowUp: (founderId: string, day: 7 | 14 | 21) => void;
  previewPastChats: (rawText: string) => ReturnType<typeof previewPastChatMatches>;
  commitPastChats: (founderIds: string[]) => void;
  customTemplate: { subject: string; body: string };
  setCustomTemplate: (tpl: { subject: string; body: string }) => void;
  resetTemplateToDefault: () => void;
  reapplyTemplateToDrafts: (onlyUnedited: boolean) => number;
  scheduleConfig: SendScheduleConfig;
  setScheduleConfig: (cfg: SendScheduleConfig) => void;
  activeDraftId: string | null;
  setActiveDraftId: (id: string | null, bucket?: "draft" | "scheduled" | "contacted") => void;
  messagesBucket: "draft" | "scheduled" | "contacted";
  setMessagesBucket: (bucket: "draft" | "scheduled" | "contacted") => void;
  tone: TonePreset;
  sessionAttachment: SessionAttachment | null;
  setSessionAttachment: (att: SessionAttachment | null) => void;
  storageNotice: { type: "saved" | "error" | "recovered"; text: string } | null;
  dismissStorageNotice: () => void;
  toast: { id: number; text: string; tone: "info" | "success" | "warn" } | null;
  showToast: (text: string, tone?: "info" | "success" | "warn") => void;
  dismissToast: () => void;
  hasSavedProgress: boolean;
}

const OutreachContext = createContext<OutreachContextValue | null>(null);

function buildInitialState(records: FounderRecord[]): WorkspaceState {
  return {
    mode: "real",
    profile: withComputedFacts(createEmptyProfile()),
    drafts: {},
    customTemplate: DEFAULT_EMAIL_TEMPLATE,
    scheduleConfig: createDefaultSchedule(),
    tone: "builder",
    selectedIds: [],
    inspectedFounderId: records[0]?.id ?? null,
    activeDraftId: null,
    messagesBucket: "draft",
  };
}

export function OutreachProvider({ children }: { children: React.ReactNode }) {
  const records = startupsData as FounderRecord[];

  const [viewMode, setViewMode] = useState<"landing" | "workspace">("landing");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [state, dispatch] = useReducer(outreachReducer, records, buildInitialState);
  const [hydrated, setHydrated] = useState(false);
  const [sessionAttachment, setSessionAttachment] = useState<SessionAttachment | null>(null);
  const [storageNotice, setStorageNotice] = useState<{
    type: "saved" | "error" | "recovered";
    text: string;
  } | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    tone: "info" | "success" | "warn";
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastCounterRef = useRef(0);
  const isPopStateRef = useRef(false);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (text: string, tone: "info" | "success" | "warn" = "success") => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      const id = ++toastCounterRef.current;
      setToast({ id, text, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3200);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const rankedFounders = useMemo(
    () => rankFoundersForUser(state.profile, records),
    [state.profile, records]
  );

  // Hydrate persisted state safely without cross-contaminating demo & real profiles
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const initialRoute = parseWorkspaceRoute(window.location.search);
        if (initialRoute.viewMode === "workspace") {
          setViewMode(initialRoute.viewMode);
          setActiveTab(initialRoute.activeTab);
        }

        const storedMode = localStorage.getItem(ACTIVE_MODE_KEY);
        const targetMode: AppMode = storedMode === "demo" ? "demo" : "real";
        const primaryRaw = localStorage.getItem(STORAGE_KEYS[targetMode]);

        if (primaryRaw) {
          const parsed = parsePersistedState(
            primaryRaw,
            targetMode,
            DEFAULT_EMAIL_TEMPLATE
          );
          if (parsed.corrupted) {
            setStorageNotice({
              type: "recovered",
              text: "Corrupted local browser storage was detected and safely reset.",
            });
          } else if (parsed.state) {
            dispatch({
              type: "HYDRATE_STATE",
              state: {
                mode: targetMode,
                profile: parsed.state.profile,
                drafts: parsed.state.drafts,
                customTemplate: parsed.state.customTemplate,
                scheduleConfig: parsed.state.scheduleConfig,
                tone: parsed.state.tone,
              },
            });
          }
        } else if (targetMode === "real") {
          dispatch({
            type: "SET_SCHEDULE_CONFIG",
            config: createDefaultSchedule(new Date()),
          });
          // One-time v1 migration only if non-sample user edits existed
          const legacyRaw = localStorage.getItem(LEGACY_V1_KEY);
          if (legacyRaw) {
            const legacy = parsePersistedState(legacyRaw, "real", DEFAULT_EMAIL_TEMPLATE);
            if (
              legacy.state &&
              legacy.state.profile.name &&
              !legacy.state.profile.name.startsWith("Aarav Mehta") &&
              !legacy.state.profile.name.startsWith("Diya Nair")
            ) {
              dispatch({
                type: "HYDRATE_STATE",
                state: {
                  mode: "real",
                  profile: legacy.state.profile,
                  drafts: legacy.state.drafts,
                  customTemplate: legacy.state.customTemplate,
                  scheduleConfig: legacy.state.scheduleConfig,
                  tone: legacy.state.tone,
                },
              });
            }
          }
        } else {
          dispatch({
            type: "SWITCH_MODE",
            mode: "demo",
            demoPreset: "fullstack-ai",
            records,
            defaultTemplate: DEFAULT_EMAIL_TEMPLATE,
          });
        }
      } catch {
        setStorageNotice({
          type: "error",
          text: "Browser storage is unavailable; changes apply for this session only.",
        });
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, [records]);

  // Sync URL query params (?view=workspace&tab=...) and handle browser Back/Forward
  useEffect(() => {
    if (!hydrated) return;
    const onPopState = () => {
      const route = parseWorkspaceRoute(window.location.search);
      isPopStateRef.current = true;
      setViewMode(route.viewMode);
      setActiveTab(route.activeTab);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const targetSearch = buildWorkspaceSearch(viewMode, activeTab);
    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      return;
    }
    if (window.location.search !== targetSearch) {
      window.history.pushState(
        null,
        "",
        `${window.location.pathname}${targetSearch}`
      );
    }
  }, [hydrated, viewMode, activeTab]);

  const hasSavedProgress =
    hydrated &&
    (!isUserProfileEmpty(state.profile) || Object.keys(state.drafts).length > 0);

  // Persist current mode state separately (`sutra_state_real_v2` vs `sutra_state_demo_v2`)
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload = {
        version: 2,
        mode: state.mode,
        profile: {
          ...state.profile,
          extractedFacts: [], // recomputed deterministically on load
        },
        drafts: state.drafts,
        customTemplate: state.customTemplate,
        scheduleConfig: state.scheduleConfig,
        tone: state.tone,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(ACTIVE_MODE_KEY, state.mode);
      localStorage.setItem(STORAGE_KEYS[state.mode], JSON.stringify(payload));
    } catch {
      Promise.resolve().then(() => {
        setStorageNotice({
          type: "error",
          text: "Could not persist changes to LocalStorage (storage quota or privacy mode).",
        });
      });
    }
  }, [
    hydrated,
    state.mode,
    state.profile,
    state.drafts,
    state.customTemplate,
    state.scheduleConfig,
    state.tone,
  ]);

  const switchMode = (
    mode: AppMode,
    demoPreset?: "fullstack-ai" | "fintech-builder"
  ) => {
    setSessionAttachment(null);
    if (mode === "real") {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.real);
        if (raw) {
          const parsed = parsePersistedState(raw, "real", DEFAULT_EMAIL_TEMPLATE);
          if (parsed.state) {
            dispatch({
              type: "HYDRATE_STATE",
              state: {
                mode: "real",
                profile: parsed.state.profile,
                drafts: parsed.state.drafts,
                customTemplate: parsed.state.customTemplate,
                scheduleConfig: parsed.state.scheduleConfig,
                tone: parsed.state.tone,
              },
            });
            return;
          }
        }
      } catch {
        // Fallback to clean real state
      }
    }
    dispatch({
      type: "SWITCH_MODE",
      mode,
      demoPreset,
      records,
      defaultTemplate: DEFAULT_EMAIL_TEMPLATE,
    });
  };

  const deleteAllLocalData = () => {
    setSessionAttachment(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.real);
      localStorage.removeItem(STORAGE_KEYS.demo);
      localStorage.removeItem(LEGACY_V1_KEY);
      localStorage.setItem(ACTIVE_MODE_KEY, "real");
    } catch {
      // Ignore
    }
    dispatch({ type: "RESET_PROFILE" });
    setStorageNotice({ type: "saved", text: "All local Sutra data cleared." });
  };

  const selectTopNFiltered = (n: number, filteredIds: string[]) => {
    const contactedSet = new Set(
      Object.values(state.drafts)
        .filter((d) => d.status !== "draft")
        .map((d) => d.founderId)
    );
    const eligible = filteredIds.filter((id) => !contactedSet.has(id)).slice(0, n);
    dispatch({ type: "SET_SELECTED_IDS", ids: eligible });
    return eligible.length;
  };

  const scheduleDrafts = (founderIds: string[], config: SendScheduleConfig) => {
    const eligibleIds = founderIds.filter((id) => {
      const d = state.drafts[id];
      return d && (d.status === "draft" || d.status === "scheduled");
    });
    if (eligibleIds.length === 0) {
      return { ok: false, error: "No drafts in Draft or Scheduled status to schedule." };
    }
    dispatch({ type: "SCHEDULE_DRAFTS", founderIds: eligibleIds, config });
    return { ok: true };
  };

  const reapplyTemplateToDrafts = (onlyUnedited: boolean) => {
    let count = 0;
    for (const d of Object.values(state.drafts)) {
      if (d.status === "draft" && (!onlyUnedited || !d.manuallyEdited)) {
        count++;
      }
    }
    dispatch({ type: "REAPPLY_TEMPLATE", onlyUnedited, rankedFounders });
    return count;
  };

  return (
    <OutreachContext.Provider
      value={{
        viewMode,
        setViewMode,
        activeTab,
        setActiveTab,
        appMode: state.mode,
        switchMode,
        profile: state.profile,
        updateProfile: (patch) => dispatch({ type: "UPDATE_PROFILE", patch }),
        applyReviewedCv: (extraction, selected) =>
          dispatch({ type: "APPLY_REVIEWED_CV", extraction, selected }),
        resetRealProfile: () => {
          setSessionAttachment(null);
          dispatch({ type: "RESET_PROFILE" });
        },
        deleteAllLocalData,
        rankedFounders,
        selectedIds: state.selectedIds,
        toggleSelectFounder: (id) => dispatch({ type: "TOGGLE_SELECT_FOUNDER", id }),
        setSelectedIds: (ids) => dispatch({ type: "SET_SELECTED_IDS", ids }),
        selectTopNFiltered,
        clearSelection: () => dispatch({ type: "SET_SELECTED_IDS", ids: [] }),
        inspectedFounderId: state.inspectedFounderId,
        setInspectedFounderId: (id) => dispatch({ type: "SET_INSPECTED_FOUNDER", id }),
        drafts: state.drafts,
        generateDrafts: (founderIds, opts) =>
          dispatch({
            type: "GENERATE_DRAFTS",
            founderIds,
            rankedFounders,
            tone: opts?.tone,
            useCustomTemplate: opts?.useCustomTemplate,
            forceOverwrite: opts?.forceOverwrite,
          }),
        updateDraftText: (founderId, patch) =>
          dispatch({ type: "UPDATE_DRAFT_TEXT", founderId, ...patch }),
        switchTone: (tone, founderId) =>
          dispatch({ type: "SWITCH_TONE", tone, founderId, rankedFounders }),
        applyOllamaSentence: (founderId, sentence, model) =>
          dispatch({ type: "APPLY_OLLAMA_SENTENCE", founderId, sentence, model }),
        undoDraftVersion: (founderId) =>
          dispatch({ type: "UNDO_DRAFT_VERSION", founderId }),
        deleteDraft: (founderId) => dispatch({ type: "DELETE_DRAFT", founderId }),
        scheduleDrafts,
        cancelSchedule: (founderId) => dispatch({ type: "CANCEL_SCHEDULE", founderId }),
        recordPreviewOutcome: (founderId, outcome) =>
          dispatch({
            type: "RECORD_PREVIEW_OUTCOME",
            founderId,
            previewStatus: outcome.previewStatus,
            recipient: outcome.recipient,
            previewUrl: outcome.previewUrl,
            error: outcome.error,
          }),
        updateStatus: (founderId, status) =>
          dispatch({ type: "UPDATE_OUTREACH_STATUS", founderId, status }),
        dismissFollowUp: (founderId, day) =>
          dispatch({ type: "DISMISS_FOLLOW_UP", founderId, day }),
        previewPastChats: (rawText) => previewPastChatMatches(rawText, rankedFounders),
        commitPastChats: (founderIds) =>
          dispatch({ type: "COMMIT_PAST_CHATS", founderIds, rankedFounders }),
        customTemplate: state.customTemplate,
        setCustomTemplate: (template) => dispatch({ type: "SET_TEMPLATE", template }),
        resetTemplateToDefault: () =>
          dispatch({ type: "SET_TEMPLATE", template: DEFAULT_EMAIL_TEMPLATE }),
        reapplyTemplateToDrafts,
        scheduleConfig: state.scheduleConfig,
        setScheduleConfig: (config) => dispatch({ type: "SET_SCHEDULE_CONFIG", config }),
        activeDraftId: state.activeDraftId,
        setActiveDraftId: (id, bucket) =>
          dispatch({ type: "SET_ACTIVE_DRAFT", id, bucket }),
        messagesBucket: state.messagesBucket,
        setMessagesBucket: (bucket) => dispatch({ type: "SET_MESSAGES_BUCKET", bucket }),
        tone: state.tone,
        sessionAttachment,
        setSessionAttachment,
        storageNotice,
        dismissStorageNotice: () => setStorageNotice(null),
        toast,
        showToast,
        dismissToast,
        hasSavedProgress,
      }}
    >
      {children}
    </OutreachContext.Provider>
  );
}

export function useOutreach() {
  const ctx = useContext(OutreachContext);
  if (!ctx) throw new Error("useOutreach must be used inside OutreachProvider");
  return ctx;
}
