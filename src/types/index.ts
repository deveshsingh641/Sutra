export type ConnectionCategory =
  | "education"
  | "company"
  | "skill"
  | "interest"
  | "location"
  | "role";

export interface ExtractedFact {
  id: string;
  label: string;
  value: string;
  category: ConnectionCategory;
  source: "resume" | "answers";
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
  resumeFileName?: string;
  resumeRawText?: string;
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
}

export interface SharedConnection {
  label: string;
  category: ConnectionCategory;
  detail: string;
  points: number;
}

export interface RankedFounder {
  record: FounderRecord;
  score: number;
  connections: SharedConnection[];
  primaryConnection: string;
  relevanceReason: string;
}

export type OutreachStatus =
  | "draft"
  | "scheduled"
  | "contacted"
  | "replied"
  | "completed"
  | "archived";

export interface FollowUpDraft {
  day: 7 | 14 | 21;
  subject: string;
  body: string;
  status: "queued" | "dismissed" | "sent";
}

export interface EmailDraft {
  id: string;
  founderId: string;
  subject: string;
  body: string;
  aiConnectionSentence: string;
  attachResume: boolean;
  status: OutreachStatus;
  scheduledAt?: string;
  sentAt?: string;
  testRecipient?: string;
  etherealPreviewUrl?: string;
  notes?: string;
  followUps: FollowUpDraft[];
  updatedAt: string;
}

export type DayKey = "Sun" | "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";

export interface DayWindow {
  enabled: boolean;
  startMinutes: number; // minutes from midnight, e.g. 615 = 10:15 AM
  endMinutes: number;   // e.g. 855 = 2:15 PM
}

export interface SendScheduleConfig {
  timezone: string;
  weekStartIso: string;
  windows: Record<DayKey, DayWindow>;
}
