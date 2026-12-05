export type AppMode = "real" | "demo";

export type ConnectionCategory =
  | "education"
  | "company"
  | "skill"
  | "interest"
  | "location"
  | "role";

export type FactProvenance =
  | "resume_extracted"
  | "user_confirmed"
  | "onboarding_answer";

export interface ExtractedFact {
  id: string;
  label: string;
  value: string;
  category: ConnectionCategory;
  source: "resume" | "answers" | "confirmed";
  provenance: FactProvenance;
}

export interface ResumeMetadata {
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  uploadedAt: string;
  pageCount?: number;
}

export interface PendingCvExtraction {
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  pageCount?: number;
  isScannedWarning: boolean;
  textLength: number;
  nameGuess?: string;
  email?: string;
  colleges: string[];
  skills: string[];
  companies: string[];
  interests: string[];
  cities: string[];
}

export interface UserProfile {
  name: string;
  email: string;
  headline: string;
  college: string;
  degree: string;
  graduationYear: string;
  city: string;
  hometown: string;
  pastCompanies: string[];
  skills: string[];
  interests: string[];
  targetSectors: string[];
  targetRoles: string[];
  outsideWorkAnswer: string;
  whyStartupsAnswer: string;
  resumeMeta?: ResumeMetadata;
  confirmedFactIds: string[];
  extractedFacts: ExtractedFact[];
}

export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  location?: string;
}

export interface EducationItem {
  school: string;
  degree: string;
  year?: string;
}

export interface FounderRecord {
  id: string;
  founderName: string;
  founderRole: string;
  startupName: string;
  domain: string;
  website: string;
  tagline: string;
  sector:
    | "Foundation AI"
    | "Agentic & Voice AI"
    | "Developer Tools"
    | "B2B SaaS"
    | "Fintech"
    | "Consumer Tech";
  stage: "Pre-Seed / Seed" | "Series A" | "Series B+" | "Unicorn / Growth";
  ycBatch?: string;
  city: string;
  foundedYear: number;
  whyWorkHere: string;
  techStack: string[];
  education: EducationItem[];
  experience: ExperienceItem[];
  interests: string[];
  sourceUrl: string;
  avatarInitials: string;
  accentHue: string;
  curatedAt?: string;
}

export interface SharedConnection {
  label: string;
  category: ConnectionCategory;
  detail: string;
  points: number;
  basis: "confirmed" | "inferred";
}

export interface ScoreBreakdownItem {
  axis: string;
  points: number;
  maxPoints: number;
  basis: "confirmed" | "inferred";
  detail: string;
}

export interface RankedFounder {
  record: FounderRecord;
  score: number;
  connections: SharedConnection[];
  scoreBreakdown: ScoreBreakdownItem[];
  primaryConnection: string;
  relevanceReason: string;
  isProfileIncomplete: boolean;
}

export type OutreachStatus =
  | "draft"
  | "scheduled"
  | "contacted"
  | "replied"
  | "completed"
  | "archived";

export type PreviewStatus =
  | "none"
  | "preview_created"
  | "sandbox_simulated"
  | "preview_failed";

export interface FollowUpDraft {
  day: 7 | 14 | 21;
  subject: string;
  body: string;
  status: "queued" | "dismissed" | "completed";
  dueAtIso?: string;
}

export interface DraftVersion {
  subject: string;
  body: string;
  aiConnectionSentence: string;
  savedAt: string;
  reason: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  type:
    | "draft_created"
    | "draft_edited"
    | "tone_changed"
    | "scheduled"
    | "schedule_cancelled"
    | "preview_created"
    | "sandbox_simulated"
    | "preview_failed"
    | "status_changed"
    | "followup_dismissed"
    | "past_chat_imported";
  detail: string;
}

export interface EmailDraft {
  id: string;
  founderId: string;
  subject: string;
  body: string;
  aiConnectionSentence: string;
  attachResume: boolean;
  manuallyEdited: boolean;
  versions: DraftVersion[];
  status: OutreachStatus;
  previewStatus: PreviewStatus;
  lastPreviewAt?: string;
  previewRecipient?: string;
  etherealPreviewUrl?: string;
  previewError?: string;
  scheduledAt?: string;
  scheduledForIso?: string;
  contactedAt?: string;
  repliedAt?: string;
  completedAt?: string;
  archivedAt?: string;
  notes: string;
  followUps: FollowUpDraft[];
  activityHistory: ActivityEvent[];
  updatedAt: string;
}

export type DayKey = "Sun" | "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";

export interface DayWindow {
  enabled: boolean;
  startMinutes: number;
  endMinutes: number;
}

export interface SendScheduleConfig {
  timezone: string;
  weekStartDate: string; // YYYY-MM-DD
  windows: Record<DayKey, DayWindow>;
}

export interface PersistedWorkspaceState {
  version: 2;
  mode: AppMode;
  profile: UserProfile;
  drafts: Record<string, EmailDraft>;
  customTemplate: { subject: string; body: string };
  scheduleConfig: SendScheduleConfig;
  tone: "builder" | "alumni" | "curious";
  savedAt: string;
}
