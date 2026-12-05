import type {
  EmailDraft,
  FollowUpDraft,
  RankedFounder,
  UserProfile,
} from "@/types";
import { KNOWN_COLLEGES, KNOWN_COMPANIES } from "./extractor";

export type TonePreset = "builder" | "alumni" | "curious";

export const SUPPORTED_TEMPLATE_TOKENS = [
  "{{first_name}}",
  "{{founder_name}}",
  "{{startup}}",
  "{{sector}}",
  "{{city}}",
  "{{ai.connection}}",
  "{{user.name}}",
  "{{user.college}}",
  "{{user.headline}}",
  "{{user.skills}}",
  "{{target_role}}",
] as const;

export const DEFAULT_EMAIL_TEMPLATE = {
  subject: "{{target_role}} — {{startup}}",
  body: `Hi {{first_name}},

{{ai.connection}}

I'm {{user.name}}, {{user.headline}}. Recently I've been working with {{user.skills}}, and I'd love to explore how I could contribute to {{startup}}.

Would you be open to a brief 15-minute chat next week, or pointing me to the right person on your team? Happy to share links to my work.

Best,
{{user.name}}`,
};

function lowercaseLeadingWord(text: string): string {
  const trimmed = text.trim().replace(/\.$/, "");
  if (!trimmed) return trimmed;
  if (/^(AI|B2B|SaaS|LLM|API|UPI|Indian|MLOps|OpenTelemetry|Kubernetes|GraphQL)/.test(trimmed)) {
    return trimmed;
  }
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

function formatSectorForProse(sector: string): string {
  const map: Record<string, string> = {
    "Foundation AI": "foundation AI",
    "Agentic & Voice AI": "agentic & voice AI",
    "Developer Tools": "developer tools",
    "B2B SaaS": "B2B SaaS",
    Fintech: "fintech",
    "Consumer Tech": "consumer tech",
  };
  return map[sector] ?? sector;
}

export function buildConnectionSentence(
  match: RankedFounder,
  profile: UserProfile,
  tone: TonePreset = "builder"
): string {
  const { record, connections } = match;
  const firstName = record.founderName.split(" ")[0];
  const exactEdu = connections.find(
    (c) => c.category === "education" && c.points >= 25
  );
  const networkEdu = connections.find((c) => c.category === "education");
  const companyConn = connections.find((c) => c.category === "company");
  const skillConn = connections.find((c) => c.category === "skill");
  const interestConn = connections.find((c) => c.category === "interest");
  const cityConn = connections.find((c) => c.category === "location");

  const stackSample = record.techStack
    .filter((t) =>
      profile.skills.some((s) => s.toLowerCase() === t.toLowerCase())
    )
    .slice(0, 2);

  if (tone === "alumni" && exactEdu) {
    return `As a fellow ${exactEdu.label} student, I came across how you've built ${record.startupName} in ${formatSectorForProse(record.sector)} and wanted to reach out.`;
  }

  if (tone === "alumni" && networkEdu && profile.college.trim()) {
    return `Coming from ${profile.college.trim()}, I was drawn to how your team at ${record.startupName} is tackling ${lowercaseLeadingWord(record.tagline)}.`;
  }

  if (tone === "curious") {
    const focus = record.interests[0] ?? formatSectorForProse(record.sector);
    return `I've been exploring ${focus} and came across ${record.startupName}'s approach to ${lowercaseLeadingWord(record.tagline)}.`;
  }

  if (companyConn) {
    const cleanOrg = companyConn.label.replace(/^Ex-/, "");
    return stackSample.length > 0
      ? `Having spent time at ${cleanOrg} and worked with ${stackSample.join(" & ")}, what you're building at ${record.startupName} caught my attention.`
      : `Having also spent time at ${cleanOrg}, I was interested to see what you're building at ${record.startupName}.`;
  }

  if (exactEdu) {
    return stackSample.length > 0
      ? `I'm also at ${exactEdu.label} and spend my time building with ${stackSample.join(" & ")}, so ${record.startupName}'s work in ${formatSectorForProse(record.sector)} stood out.`
      : `I'm also at ${exactEdu.label} and wanted to reach out after seeing ${record.startupName}'s work on ${lowercaseLeadingWord(record.tagline)}.`;
  }

  if (skillConn && interestConn && stackSample.length > 0) {
    return `I've been building hands-on with ${stackSample.join(" and ")} and am interested in ${interestConn.label}, which is why ${record.startupName}'s approach to ${formatSectorForProse(record.sector)} caught my eye.`;
  }

  if (skillConn && stackSample.length > 0) {
    return `I've been working with ${stackSample.join(" and ")}, and ${record.startupName}'s engineering work in ${record.city} feels closely aligned with my background.`;
  }

  if (cityConn) {
    return `Based in ${cityConn.label} myself, I came across ${record.startupName}'s work in ${formatSectorForProse(record.sector)} — ${firstName}, your focus on ${record.interests[0] ?? "product execution"} stood out.`;
  }

  return `I came across ${record.startupName}'s work on ${lowercaseLeadingWord(record.tagline)} and wanted to reach out about potential engineering opportunities.`;
}

export function generateFollowUpCadence(
  firstName: string,
  startupName: string,
  userName: string,
  originalSubject: string
): FollowUpDraft[] {
  const signOff = userName.trim() ? `\n\nBest,\n${userName.trim()}` : "";
  return [
    {
      day: 7,
      subject: `Re: ${originalSubject}`,
      body: `Hi ${firstName},\n\nQuick follow-up on my note from last week — still interested in what you're building at ${startupName}. Happy to share a brief walkthrough or code links if helpful.${signOff}`,
      status: "queued",
    },
    {
      day: 14,
      subject: `Re: ${originalSubject}`,
      body: `Hi ${firstName},\n\nHope your week is going well at ${startupName}. If you're not currently looking for an engineering intern, completely understand — appreciate any quick pointer on what you look for in early hires.${signOff}`,
      status: "queued",
    },
    {
      day: 21,
      subject: `Re: ${originalSubject}`,
      body: `Hi ${firstName},\n\nLast follow-up from me so I don't crowd your inbox. Wishing you and the ${startupName} team a great quarter ahead.${signOff}`,
      status: "queued",
    },
  ];
}

export function syncFollowUpSubjects(
  followUps: FollowUpDraft[],
  newSubject: string
): FollowUpDraft[] {
  const clean = newSubject.trim();
  return followUps.map((f) => ({
    ...f,
    subject: clean ? `Re: ${clean}` : f.subject,
  }));
}

export function applyTemplateVars(
  template: string,
  match: RankedFounder,
  profile: UserProfile,
  connectionSentence: string
): string {
  const { record } = match;
  const firstName = record.founderName.split(" ")[0];
  const cleanName = profile.name.trim();
  const cleanHeadline = profile.headline.trim();
  const cleanCollege = profile.college.trim();
  const cleanSkills = profile.skills.slice(0, 3).join(", ");
  const cleanRole = profile.targetRoles[0]?.trim() || "Engineering Intern";

  const replacements: Record<string, string> = {
    "{{first_name}}": firstName,
    "{{founder_name}}": record.founderName,
    "{{startup}}": record.startupName,
    "{{sector}}": record.sector,
    "{{city}}": record.city,
    "{{ai.connection}}": connectionSentence,
    "{{user.name}}": cleanName || "[Your Name]",
    "{{user.college}}": cleanCollege || "[Your College]",
    "{{user.headline}}":
      cleanHeadline || (cleanCollege ? `a student at ${cleanCollege}` : "a builder"),
    "{{user.skills}}": cleanSkills || "software engineering",
    "{{target_role}}": cleanRole,
  };

  let output = template;
  for (const [token, val] of Object.entries(replacements)) {
    output = output.split(token).join(val);
  }
  return output;
}

export function validateTemplate(
  subject: string,
  body: string
): {
  valid: boolean;
  unsupportedTokens: string[];
} {
  const supported = new Set<string>(SUPPORTED_TEMPLATE_TOKENS);
  const found = `${subject}\n${body}`.match(/\{\{[^}]+\}\}/g) ?? [];
  const unsupportedTokens = Array.from(
    new Set(found.filter((token) => !supported.has(token)))
  );
  return {
    valid: unsupportedTokens.length === 0,
    unsupportedTokens,
  };
}

export function composeEmailCopy(
  match: RankedFounder,
  profile: UserProfile,
  tone: TonePreset = "builder",
  customTemplate?: { subject: string; body: string }
): { subject: string; body: string; aiConnectionSentence: string } {
  const { record } = match;
  const firstName = record.founderName.split(" ")[0];
  const connectionSentence = buildConnectionSentence(match, profile, tone);
  const cleanName = profile.name.trim();
  const cleanHeadline = profile.headline.trim();
  const cleanCollege = profile.college.trim();
  const cleanSkills = profile.skills.slice(0, 3).join(", ");
  const targetRole = profile.targetRoles[0]?.trim() || "Engineering Intern";

  const introParts: string[] = [];
  if (cleanName) introParts.push(`I'm ${cleanName}`);
  if (cleanHeadline) {
    introParts.push(cleanName ? `, ${cleanHeadline}` : `I'm ${cleanHeadline}`);
  } else if (cleanCollege) {
    introParts.push(
      cleanName ? `, studying at ${cleanCollege}` : `I'm a student at ${cleanCollege}`
    );
  }

  let introSentence = "";
  if (introParts.length > 0) {
    introSentence = `${introParts.join("")}.`;
  }
  if (cleanSkills) {
    introSentence += `${introSentence ? " " : ""}Recently I've been working with ${cleanSkills}, and I'd love to explore how I could contribute to ${record.startupName}.`;
  } else {
    introSentence += `${introSentence ? " " : ""}I'd love to explore how I could contribute to ${record.startupName}.`;
  }

  const signOff = cleanName ? `\n\nBest,\n${cleanName}` : "\n\nBest,";
  const defaultSubject = `${targetRole} — ${record.startupName}`;
  const defaultBody = `Hi ${firstName},\n\n${connectionSentence}\n\n${introSentence}\n\nWould you be open to a brief 15-minute chat next week, or pointing me to the right person on your team? Happy to share links to my work.${signOff}`;

  const subject = customTemplate
    ? applyTemplateVars(customTemplate.subject, match, profile, connectionSentence)
    : defaultSubject;
  const body = customTemplate
    ? applyTemplateVars(customTemplate.body, match, profile, connectionSentence)
    : defaultBody;

  return { subject, body, aiConnectionSentence: connectionSentence };
}

export function buildEmailDraft(
  match: RankedFounder,
  profile: UserProfile,
  tone: TonePreset = "builder",
  customTemplate?: { subject: string; body: string }
): EmailDraft {
  const { record } = match;
  const firstName = record.founderName.split(" ")[0];
  const cleanName = profile.name.trim();
  const { subject, body, aiConnectionSentence } = composeEmailCopy(
    match,
    profile,
    tone,
    customTemplate
  );

  const nowIso = new Date().toISOString();

  return {
    id: `draft-${record.id}`,
    founderId: record.id,
    subject,
    body,
    aiConnectionSentence,
    attachResume: Boolean(profile.resumeMeta),
    manuallyEdited: false,
    versions: [],
    status: "draft",
    previewStatus: "none",
    notes: "",
    followUps: generateFollowUpCadence(firstName, record.startupName, cleanName, subject),
    activityHistory: [
      {
        id: `act-${Date.now()}`,
        timestamp: nowIso,
        type: "draft_created",
        detail: `Generated ${tone} draft for ${record.founderName} (${record.startupName}).`,
      },
    ],
    updatedAt: nowIso,
  };
}

export function updateDraftTonePreservingEdits(
  existing: EmailDraft,
  match: RankedFounder,
  profile: UserProfile,
  nextTone: TonePreset
): EmailDraft {
  const nextSentence = buildConnectionSentence(match, profile, nextTone);
  const nowIso = new Date().toISOString();

  const updatedBody =
    existing.aiConnectionSentence && existing.body.includes(existing.aiConnectionSentence)
      ? existing.body.replace(existing.aiConnectionSentence, nextSentence)
      : `${nextSentence}\n\n${existing.body}`;

  return {
    ...existing,
    body: updatedBody,
    aiConnectionSentence: nextSentence,
    versions: [
      ...existing.versions.slice(-9),
      {
        subject: existing.subject,
        body: existing.body,
        aiConnectionSentence: existing.aiConnectionSentence,
        savedAt: nowIso,
        reason: `Before tone switch (${nextTone})`,
      },
    ],
    activityHistory: [
      ...existing.activityHistory.slice(-24),
      {
        id: `act-${Date.now()}`,
        timestamp: nowIso,
        type: "tone_changed",
        detail: `Updated connection sentence (${nextTone} tone) while preserving manual edits.`,
      },
    ],
    updatedAt: nowIso,
  };
}

export function validateOllamaSentence(
  candidate: string | undefined,
  match: RankedFounder,
  profile: UserProfile
): { valid: boolean; reason?: string } {
  const clean = (candidate ?? "").trim();
  if (!clean || clean.length < 12) {
    return { valid: false, reason: "Ollama returned an empty or too-short response." };
  }
  if (clean.length > 260) {
    return { valid: false, reason: "Ollama response exceeded single-sentence length cap." };
  }
  if (/\{\{|\}\}/.test(clean)) {
    return { valid: false, reason: "Ollama response contained unresolved template brackets." };
  }

  // Reject unconfirmed well-known institutions or companies injected by LLM hallucination
  const allowedText = [
    profile.college,
    ...profile.pastCompanies,
    profile.outsideWorkAnswer,
    profile.whyStartupsAnswer,
    match.record.startupName,
    ...match.record.education.map((e) => e.school),
    ...match.record.experience.map((e) => e.company),
  ]
    .join(" ")
    .toLowerCase();

  for (const entry of [...KNOWN_COLLEGES, ...KNOWN_COMPANIES]) {
    const mentioned = entry.aliases.some((alias) =>
      new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(clean)
    );
    if (mentioned) {
      const inAllowed =
        allowedText.includes(entry.canonical.toLowerCase()) ||
        entry.aliases.some((a) => allowedText.includes(a.toLowerCase()));
      if (!inAllowed) {
        return {
          valid: false,
          reason: `Rejected unsupported entity "${entry.canonical}" generated by Ollama.`,
        };
      }
    }
  }

  return { valid: true };
}
