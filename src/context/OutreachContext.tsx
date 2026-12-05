"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import startupsData from "@/data/startups.json";
import { buildGlassBoxFacts } from "@/lib/extractor";
import { rankFoundersForUser } from "@/lib/matcher";
import { buildEmailDraft, DEFAULT_EMAIL_TEMPLATE, type TonePreset } from "@/lib/emailComposer";
import type {
  EmailDraft,
  FounderRecord,
  OutreachStatus,
  RankedFounder,
  SendScheduleConfig,
  UserProfile,
} from "@/types";

export type WorkspaceTab =
  | "onboarding"
  | "directory"
  | "messages"
  | "pipeline"
  | "templates"
  | "email-lab";

export const SAMPLE_PROFILES: Record<string, UserProfile> = {
  "fullstack-ai": {
    name: "Aarav Mehta",
    email: "",
    headline: "Final-year CS builder shipping Next.js, TypeScript & Agentic AI tools",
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
      "I spend weekends building open-source TypeScript MCP servers, contributing to developer tools, and shipping small AI agents with Next.js and Python. Interned at BrowserStack working on test orchestration.",
    whyStartupsAnswer:
      "I want to work directly with technical founders in Bengaluru at a seed or Series A startup where I can own features end-to-end instead of sitting in layers of meetings.",
    resumeFileName: "aarav-mehta-cv.pdf",
    extractedFacts: [],
  },
  "fintech-builder": {
    name: "Diya Nair",
    email: "",
    headline: "Full-stack & fintech engineer building UPI workflows and TypeScript APIs",
    college: "BITS Pilani",
    degree: "B.E., Computer Science",
    graduationYear: "2026",
    city: "Bengaluru",
    hometown: "Mumbai",
    pastCompanies: ["Flipkart"],
    skills: ["TypeScript", "React", "Go", "Python", "APIs", "PostgreSQL", "Kafka"],
    interests: ["Fintech Infrastructure", "Consumer Fintech", "B2B SaaS", "Simple UX"],
    targetSectors: ["Fintech", "B2B SaaS", "Consumer Tech"],
    targetRoles: ["Founding Engineering Intern", "Product Engineer"],
    outsideWorkAnswer:
      "Previously interned on Flipkart's checkout reliability team. Outside classes I build personal finance automations on UPI, study clean consumer UX, and hack on Go microservices.",
    whyStartupsAnswer:
      "India's fintech and SaaS infrastructure wave is moving fast — I want high ownership alongside builders who care deeply about product craft.",
    resumeFileName: "diya-nair-cv.pdf",
    extractedFacts: [],
  },
};

const DEFAULT_SCHEDULE: SendScheduleConfig = {
  timezone: "IST (UTC+5:30)",
  weekStartIso: "current",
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

const STORAGE_KEY = "sutra_outreach_state_v1";

interface OutreachContextValue {
  viewMode: "landing" | "workspace";
  setViewMode: (mode: "landing" | "workspace") => void;
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  applyParsedCv: (patch: Partial<UserProfile>) => number;
  loadSampleProfile: (key: keyof typeof SAMPLE_PROFILES) => void;
  rankedFounders: RankedFounder[];
  selectedIds: string[];
  toggleSelectFounder: (id: string) => void;
  selectTopN: (n: number) => void;
  clearSelection: () => void;
  inspectedFounderId: string | null;
  setInspectedFounderId: (id: string | null) => void;
  drafts: Record<string, EmailDraft>;
  generateDrafts: (founderIds: string[], tone?: TonePreset, useCustomTemplate?: boolean) => void;
  updateDraft: (founderId: string, patch: Partial<EmailDraft>) => void;
  deleteDraft: (founderId: string) => void;
  scheduleDrafts: (founderIds: string[], config: SendScheduleConfig) => void;
  markDraftSentTest: (
    founderId: string,
    info: { testRecipient: string; etherealPreviewUrl?: string }
  ) => void;
  updateStatus: (founderId: string, status: OutreachStatus) => void;
  dismissFollowUp: (founderId: string, day: 7 | 14 | 21) => void;
  importPastChats: (rawText: string) => { matchedCount: number; names: string[] };
  customTemplate: { subject: string; body: string };
  setCustomTemplate: (tpl: { subject: string; body: string }) => void;
  resetTemplateToDefault: () => void;
  reapplyTemplateToDrafts: () => number;
  scheduleConfig: SendScheduleConfig;
  setScheduleConfig: (cfg: SendScheduleConfig) => void;
  activeDraftId: string | null;
  setActiveDraftId: (id: string | null) => void;
  tone: TonePreset;
  setTone: (t: TonePreset) => void;
}

const OutreachContext = createContext<OutreachContextValue | null>(null);

function withFacts(p: UserProfile): UserProfile {
  return { ...p, extractedFacts: buildGlassBoxFacts(p) };
}

export function OutreachProvider({ children }: { children: React.ReactNode }) {
  const records = startupsData as FounderRecord[];

  const [viewMode, setViewMode] = useState<"landing" | "workspace">("landing");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("onboarding");
  const [profile, setProfile] = useState<UserProfile>(() =>
    withFacts(SAMPLE_PROFILES["fullstack-ai"])
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedFounderId, setInspectedFounderId] = useState<string | null>(
    records[0]?.id ?? null
  );
  const [drafts, setDrafts] = useState<Record<string, EmailDraft>>({});
  const [customTemplate, setCustomTemplate] = useState(DEFAULT_EMAIL_TEMPLATE);
  const [scheduleConfig, setScheduleConfig] =
    useState<SendScheduleConfig>(DEFAULT_SCHEDULE);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [tone, setTone] = useState<TonePreset>("builder");
  const [hydrated, setHydrated] = useState(false);

  const rankedFounders = useMemo(
    () => rankFoundersForUser(profile, records),
    [profile, records]
  );

  // Hydrate persisted state from localStorage safely after initial mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as {
            profile?: UserProfile;
            drafts?: Record<string, EmailDraft>;
            customTemplate?: { subject: string; body: string };
            scheduleConfig?: SendScheduleConfig;
            tone?: TonePreset;
          };
          if (parsed.profile) setProfile(withFacts(parsed.profile));
          if (parsed.drafts) setDrafts(parsed.drafts);
          if (parsed.customTemplate) setCustomTemplate(parsed.customTemplate);
          if (parsed.scheduleConfig) setScheduleConfig(parsed.scheduleConfig);
          if (parsed.tone) setTone(parsed.tone);
        } else {
          // Pre-compute top 5 drafts automatically (Mapped-style zero cold-start)
          const initialRanked = rankFoundersForUser(
            withFacts(SAMPLE_PROFILES["fullstack-ai"]),
            records
          );
          const initialDrafts: Record<string, EmailDraft> = {};
          for (const match of initialRanked.slice(0, 5)) {
            initialDrafts[match.record.id] = buildEmailDraft(
              match,
              SAMPLE_PROFILES["fullstack-ai"],
              "builder"
            );
          }
          setDrafts(initialDrafts);
          setActiveDraftId(initialRanked[0]?.record.id ?? null);
        }
      } catch {
        // Ignore storage errors
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, [records]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ profile, drafts, customTemplate, scheduleConfig, tone })
      );
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, profile, drafts, customTemplate, scheduleConfig, tone]);

  const updateProfile = (patch: Partial<UserProfile>) => {
    setProfile((prev) => withFacts({ ...prev, ...patch }));
  };

  const applyParsedCv = (patch: Partial<UserProfile>) => {
    const nextProfile = withFacts({ ...profile, ...patch });
    setProfile(nextProfile);
    const nextRanked = rankFoundersForUser(nextProfile, records);
    const topFive = nextRanked.slice(0, 5);
    setDrafts((prev) => {
      const nextDrafts = { ...prev };
      for (const match of topFive) {
        if (!nextDrafts[match.record.id] || nextDrafts[match.record.id].status === "draft") {
          nextDrafts[match.record.id] = buildEmailDraft(match, nextProfile, tone);
        }
      }
      return nextDrafts;
    });
    if (topFive[0]) {
      setActiveDraftId(topFive[0].record.id);
    }
    return topFive.length;
  };

  const loadSampleProfile = (key: keyof typeof SAMPLE_PROFILES) => {
    const next = withFacts(SAMPLE_PROFILES[key]);
    setProfile(next);
    const ranked = rankFoundersForUser(next, records);
    const nextDrafts: Record<string, EmailDraft> = { ...drafts };
    for (const match of ranked.slice(0, 5)) {
      if (!nextDrafts[match.record.id] || nextDrafts[match.record.id].status === "draft") {
        nextDrafts[match.record.id] = buildEmailDraft(match, next, tone);
      }
    }
    setDrafts(nextDrafts);
    setActiveDraftId(ranked[0]?.record.id ?? null);
  };

  const toggleSelectFounder = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectTopN = (n: number) => {
    const contactedSet = new Set(
      Object.values(drafts)
        .filter((d) => d.status !== "draft")
        .map((d) => d.founderId)
    );
    const top = rankedFounders
      .filter((r) => !contactedSet.has(r.record.id))
      .slice(0, n)
      .map((r) => r.record.id);
    setSelectedIds(top);
  };

  const clearSelection = () => setSelectedIds([]);

  const generateDrafts = (
    founderIds: string[],
    overrideTone?: TonePreset,
    useCustomTemplate = false
  ) => {
    const activeTone = overrideTone ?? tone;
    const nextDrafts = { ...drafts };
    for (const id of founderIds) {
      const match = rankedFounders.find((r) => r.record.id === id);
      if (match) {
        nextDrafts[id] = buildEmailDraft(
          match,
          profile,
          activeTone,
          useCustomTemplate ? customTemplate : undefined
        );
      }
    }
    setDrafts(nextDrafts);
    if (founderIds[0]) setActiveDraftId(founderIds[0]);
  };

  const updateDraft = (founderId: string, patch: Partial<EmailDraft>) => {
    setDrafts((prev) => {
      const existing = prev[founderId];
      if (!existing) return prev;
      return {
        ...prev,
        [founderId]: {
          ...existing,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const deleteDraft = (founderId: string) => {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[founderId];
      return next;
    });
  };

  const scheduleDrafts = (founderIds: string[], config: SendScheduleConfig) => {
    setScheduleConfig(config);
    const enabledDays = Object.entries(config.windows).filter(([, w]) => w.enabled);
    const next = { ...drafts };

    founderIds.forEach((id, idx) => {
      const existing = next[id];
      if (!existing) return;
      if (
        existing.status === "contacted" ||
        existing.status === "replied" ||
        existing.status === "completed"
      ) {
        return;
      }
      const [dayName, window] =
        enabledDays[idx % Math.max(1, enabledDays.length)] ?? ["Mon", { startMinutes: 615, endMinutes: 855 }];
      const span = Math.max(15, window.endMinutes - window.startMinutes);
      const minuteOffset = window.startMinutes + ((idx * 37) % span);
      const hrs = Math.floor(minuteOffset / 60);
      const mins = minuteOffset % 60;
      const ampm = hrs >= 12 ? "PM" : "AM";
      const hr12 = hrs % 12 || 12;
      const formattedTime = `${dayName} · ${hr12}:${String(mins).padStart(2, "0")} ${ampm} (${config.timezone.split(" ")[0]})`;

      next[id] = {
        ...existing,
        status: "scheduled",
        scheduledAt: formattedTime,
        updatedAt: new Date().toISOString(),
      };
    });
    setDrafts(next);
  };

  const markDraftSentTest = (
    founderId: string,
    info: { testRecipient: string; etherealPreviewUrl?: string }
  ) => {
    setDrafts((prev) => {
      const existing = prev[founderId];
      if (!existing) return prev;
      return {
        ...prev,
        [founderId]: {
          ...existing,
          status: "contacted",
          sentAt: new Date().toISOString(),
          testRecipient: info.testRecipient,
          etherealPreviewUrl: info.etherealPreviewUrl,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const updateStatus = (founderId: string, status: OutreachStatus) => {
    setDrafts((prev) => {
      const existing = prev[founderId];
      if (!existing) return prev;
      return {
        ...prev,
        [founderId]: {
          ...existing,
          status,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const dismissFollowUp = (founderId: string, day: 7 | 14 | 21) => {
    setDrafts((prev) => {
      const existing = prev[founderId];
      if (!existing) return prev;
      return {
        ...prev,
        [founderId]: {
          ...existing,
          followUps: existing.followUps.map((f) =>
            f.day === day ? { ...f, status: "dismissed" } : f
          ),
        },
      };
    });
  };

  const importPastChats = (rawText: string) => {
    const tokens = rawText
      .split(/[\n,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 3);

    const matchedIds: string[] = [];
    const matchedNames: string[] = [];

    for (const match of rankedFounders) {
      const fLower = match.record.founderName.toLowerCase();
      const sLower = match.record.startupName.toLowerCase();
      const isMatch = tokens.some((t) => {
        if (t === sLower || t === fLower) return true;
        const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const wordRegex = new RegExp(`(^|\\s)${escaped}(\\s|$)`, "i");
        return wordRegex.test(sLower) || (t.length >= 4 && wordRegex.test(fLower));
      });
      if (isMatch) {
        matchedIds.push(match.record.id);
        matchedNames.push(`${match.record.founderName} (${match.record.startupName})`);
      }
    }

    if (matchedIds.length > 0) {
      setDrafts((prev) => {
        const next = { ...prev };
        for (const id of matchedIds) {
          const match = rankedFounders.find((r) => r.record.id === id);
          if (!match) continue;
          const base = next[id] ?? buildEmailDraft(match, profile, tone);
          next[id] = {
            ...base,
            status: "completed",
            scheduledAt: undefined,
            notes: "Imported via Add Past Chats — excluded from cold outreach.",
            updatedAt: new Date().toISOString(),
          };
        }
        return next;
      });
    }

    return { matchedCount: matchedIds.length, names: matchedNames };
  };

  const resetTemplateToDefault = () => {
    setCustomTemplate(DEFAULT_EMAIL_TEMPLATE);
  };

  const reapplyTemplateToDrafts = () => {
    const next = { ...drafts };
    let count = 0;
    for (const [id, existing] of Object.entries(drafts)) {
      if (existing.status === "draft") {
        const match = rankedFounders.find((r) => r.record.id === id);
        if (match) {
          next[id] = buildEmailDraft(match, profile, tone, customTemplate);
          count++;
        }
      }
    }
    setDrafts(next);
    return count;
  };

  return (
    <OutreachContext.Provider
      value={{
        viewMode,
        setViewMode,
        activeTab,
        setActiveTab,
        profile,
        updateProfile,
        applyParsedCv,
        loadSampleProfile,
        rankedFounders,
        selectedIds,
        toggleSelectFounder,
        selectTopN,
        clearSelection,
        inspectedFounderId,
        setInspectedFounderId,
        drafts,
        generateDrafts,
        updateDraft,
        deleteDraft,
        scheduleDrafts,
        markDraftSentTest,
        updateStatus,
        dismissFollowUp,
        importPastChats,
        customTemplate,
        setCustomTemplate,
        resetTemplateToDefault,
        reapplyTemplateToDrafts,
        scheduleConfig,
        setScheduleConfig,
        activeDraftId,
        setActiveDraftId,
        tone,
        setTone,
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
