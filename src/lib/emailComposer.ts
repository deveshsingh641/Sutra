import type {
  EmailDraft,
  FollowUpDraft,
  RankedFounder,
  UserProfile,
} from "@/types";

export type TonePreset = "builder" | "alumni" | "curious";

export const DEFAULT_EMAIL_TEMPLATE = {
  subject: "{{target_role}} — {{startup}} ({{user.college}})",
  body: `Hi {{first_name}},

{{ai.connection}}

I'm {{user.name}}, a {{user.headline}} at {{user.college}}. Recently I've been shipping end-to-end products with {{user.skills}}, and I'd love to bring that bias for shipping quickly to {{startup}}.

Would you be open to a brief 15-minute chat next week—or pointing me to the right engineer on your team? Happy to share links to things I've built.

Best,
{{user.name}}`,
};

function lowercaseLeadingWord(text: string): string {
  const trimmed = text.trim().replace(/\.$/, "");
  if (!trimmed) return trimmed;
  // Preserve leading acronyms or proper nouns like AI, B2B, SaaS, UPI, Indian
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
  const eduConn = connections.find((c) => c.category === "education");
  const companyConn = connections.find((c) => c.category === "company");
  const skillConn = connections.find((c) => c.category === "skill");
  const interestConn = connections.find((c) => c.category === "interest");
  const cityConn = connections.find((c) => c.category === "location");

  const stackSample = record.techStack
    .filter((t) =>
      profile.skills.some((s) => s.toLowerCase() === t.toLowerCase())
    )
    .slice(0, 2);

  if (tone === "alumni" && eduConn) {
    if (eduConn.points >= 25) {
      return `Fellow ${eduConn.label} student here — I've been following how you've grown ${record.startupName} since leaving campus, especially around ${record.interests[0] ?? record.sector}.`;
    }
    return `Coming from ${profile.college || "an engineering background"}, I really respect how your team at ${record.startupName} has tackled ${lowercaseLeadingWord(record.tagline)}.`;
  }

  if (companyConn) {
    return `Having crossed paths with the ${companyConn.label.replace(/^Ex-/, "")} ecosystem and built with ${stackSample.join(" & ") || record.techStack[0]}, what you're shipping at ${record.startupName} immediately stood out.`;
  }

  if (eduConn && eduConn.points >= 25) {
    return `I'm also from ${eduConn.label} and spend most of my time shipping ${stackSample.join(" & ") || profile.skills.slice(0, 2).join(" & ") || "full-stack AI products"} — seeing ${record.startupName}'s work on ${record.interests[0] ?? record.sector} really resonated.`;
  }

  if (skillConn && interestConn) {
    return `I've been building hands-on with ${stackSample.join(" and ") || record.techStack.slice(0, 2).join(" and ")} and care deeply about ${interestConn.label}, which is why ${record.startupName}'s approach to ${formatSectorForProse(record.sector)} caught my eye.`;
  }

  if (skillConn) {
    return `I've been shipping production apps in ${stackSample.join(" and ") || record.techStack.slice(0, 2).join(" and ")}, and ${record.startupName}'s engineering direction in ${record.city} feels like a natural fit for how I like to build.`;
  }

  if (cityConn) {
    return `Building out of ${cityConn.label} myself, I've been following ${record.startupName}'s momentum in ${record.sector} — ${firstName}, your focus on ${record.interests[0] ?? "product execution"} stood out right away.`;
  }

  return `I've been following ${record.startupName}'s work on ${lowercaseLeadingWord(record.tagline)} and would love to contribute on the engineering side.`;
}

export function generateFollowUpCadence(
  firstName: string,
  startupName: string,
  userName: string,
  originalSubject: string
): FollowUpDraft[] {
  const cleanName = userName || "me";
  return [
    {
      day: 7,
      subject: `Re: ${originalSubject}`,
      body: `Hi ${firstName},\n\nQuick bump on my note from last week — still excited about what you're building at ${startupName}. Happy to share a 2-minute Loom or repo link if helpful.\n\nBest,\n${cleanName}`,
      status: "queued",
    },
    {
      day: 14,
      subject: `Re: ${originalSubject}`,
      body: `Hi ${firstName},\n\nHope the week is going well at ${startupName}. If you're not currently looking for an engineering intern, totally understand — I'd still appreciate any quick pointer on what skills you value most for early hires.\n\nBest,\n${cleanName}`,
      status: "queued",
    },
    {
      day: 21,
      subject: `Re: ${originalSubject}`,
      body: `Hi ${firstName},\n\nLast follow-up from me so I don't crowd your inbox. Wishing you and the ${startupName} team a strong quarter ahead — feel free to keep my profile handy if a full-stack/AI role opens up.\n\nWarmly,\n${cleanName}`,
      status: "queued",
    },
  ];
}

export function buildEmailDraft(
  match: RankedFounder,
  profile: UserProfile,
  tone: TonePreset = "builder",
  customTemplate?: { subject: string; body: string }
): EmailDraft {
  const { record } = match;
  const firstName = record.founderName.split(" ")[0];
  const connectionSentence = buildConnectionSentence(match, profile, tone);
  const userName = profile.name || "Aarav Sharma";
  const userHeadline =
    profile.headline ||
    `${profile.degree || "B.Tech CS"} builder shipping full-stack & AI tools`;
  const topSkills = profile.skills.slice(0, 3).join(", ") || "TypeScript, Next.js, Python";
  const targetRole = profile.targetRoles[0] || "Founding Engineering Intern";

  const defaultSubject = `${targetRole} — ${record.startupName} (${match.primaryConnection})`;
  const defaultBody = `Hi ${firstName},\n\n${connectionSentence}\n\nI'm ${userName}, a ${userHeadline}${profile.college ? ` at ${profile.college}` : ""}. Recently I've been shipping end-to-end products with ${topSkills}, and I'd love to bring that bias for shipping quickly to ${record.startupName}.\n\nWould you be open to a brief 15-minute chat next week—or pointing me to the right engineer on your team? Happy to send over links to things I've built.\n\nBest,\n${userName}`;

  const subject = customTemplate
    ? applyTemplateVars(customTemplate.subject, match, profile, connectionSentence)
    : defaultSubject;
  const body = customTemplate
    ? applyTemplateVars(customTemplate.body, match, profile, connectionSentence)
    : defaultBody;

  return {
    id: `draft-${record.id}`,
    founderId: record.id,
    subject,
    body,
    aiConnectionSentence: connectionSentence,
    attachResume: true,
    status: "draft",
    followUps: generateFollowUpCadence(firstName, record.startupName, userName, subject),
    updatedAt: new Date().toISOString(),
  };
}

export function applyTemplateVars(
  template: string,
  match: RankedFounder,
  profile: UserProfile,
  connectionSentence: string
): string {
  const { record } = match;
  const firstName = record.founderName.split(" ")[0];
  const replacements: Record<string, string> = {
    "{{first_name}}": firstName,
    "{{founder_name}}": record.founderName,
    "{{startup}}": record.startupName,
    "{{sector}}": record.sector,
    "{{city}}": record.city,
    "{{ai.connection}}": connectionSentence,
    "{{user.name}}": profile.name || "Your Name",
    "{{user.college}}": profile.college || "your university",
    "{{user.headline}}": profile.headline || "full-stack builder",
    "{{user.skills}}": profile.skills.slice(0, 3).join(", ") || "TypeScript & Python",
    "{{target_role}}": profile.targetRoles[0] || "Engineering Intern",
  };

  let output = template;
  for (const [token, val] of Object.entries(replacements)) {
    output = output.split(token).join(val);
  }
  return output;
}
