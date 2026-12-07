import type {
  ConnectionCategory,
  ExtractedFact,
  FactProvenance,
  UserProfile,
} from "@/types";

interface PatternEntry {
  canonical: string;
  aliases: string[];
  category: ConnectionCategory;
}

export const KNOWN_COLLEGES: PatternEntry[] = [
  { canonical: "IIT Bombay", aliases: ["iit bombay", "iitb", "iit-b"], category: "education" },
  { canonical: "IIT Delhi", aliases: ["iit delhi", "iitd", "iit-d"], category: "education" },
  { canonical: "IIT Madras", aliases: ["iit madras", "iitm", "iit-m"], category: "education" },
  { canonical: "IIT Kanpur", aliases: ["iit kanpur", "iitk", "iit-k"], category: "education" },
  { canonical: "IIT Kharagpur", aliases: ["iit kharagpur", "iitkgp", "iit-kgp"], category: "education" },
  { canonical: "IIT Roorkee", aliases: ["iit roorkee", "iitr", "iit-r"], category: "education" },
  { canonical: "IIT Ropar", aliases: ["iit ropar"], category: "education" },
  {
    canonical: "BITS Pilani",
    aliases: ["bits pilani", "bits goa", "bits hyderabad", "birla institute of technology"],
    category: "education",
  },
  { canonical: "IIIT Hyderabad", aliases: ["iiit hyderabad", "iiith", "iiit-h"], category: "education" },
  { canonical: "NIT Surathkal", aliases: ["nit surathkal", "nitk"], category: "education" },
  { canonical: "PES University", aliases: ["pes university", "pesit"], category: "education" },
  {
    canonical: "Delhi University",
    aliases: ["delhi university", "lady shri ram", "srcc", "st. stephen", "hansraj"],
    category: "education",
  },
  { canonical: "IIM Bangalore", aliases: ["iim bangalore", "iimb"], category: "education" },
  { canonical: "IIM Ahmedabad", aliases: ["iim ahmedabad", "iima"], category: "education" },
  { canonical: "ISB", aliases: ["isb", "indian school of business"], category: "education" },
  { canonical: "DTU", aliases: ["dtu", "delhi technological university"], category: "education" },
  { canonical: "NSUT", aliases: ["nsut", "nsit"], category: "education" },
  { canonical: "VIT", aliases: ["vit vellore", "vellore institute of technology"], category: "education" },
  { canonical: "ABES Engineering College", aliases: ["abes", "abes engineering college"], category: "education" },
  { canonical: "JSS Academy Noida", aliases: ["jss academy", "jssaten"], category: "education" },
  { canonical: "Anna University", aliases: ["anna university", "ceg guindy"], category: "education" },
  { canonical: "Stanford University", aliases: ["stanford", "stanford university"], category: "education" },
  { canonical: "UC Berkeley", aliases: ["uc berkeley", "berkeley"], category: "education" },
  { canonical: "Carnegie Mellon University", aliases: ["carnegie mellon", "cmu"], category: "education" },
  { canonical: "ETH Zurich", aliases: ["eth zurich"], category: "education" },
];

export const KNOWN_SKILLS: PatternEntry[] = [
  { canonical: "TypeScript", aliases: ["typescript", "ts"], category: "skill" },
  { canonical: "JavaScript", aliases: ["javascript", "js", "es6"], category: "skill" },
  { canonical: "Next.js", aliases: ["next.js", "nextjs"], category: "skill" },
  { canonical: "React", aliases: ["react", "reactjs", "react.js"], category: "skill" },
  { canonical: "React Native", aliases: ["react native"], category: "skill" },
  { canonical: "Node.js", aliases: ["node.js", "nodejs", "express"], category: "skill" },
  { canonical: "Python", aliases: ["python", "django", "flask"], category: "skill" },
  { canonical: "FastAPI", aliases: ["fastapi"], category: "skill" },
  { canonical: "Go", aliases: ["golang", "go"], category: "skill" },
  { canonical: "Rust", aliases: ["rust"], category: "skill" },
  { canonical: "Java", aliases: ["java", "spring boot"], category: "skill" },
  { canonical: "PyTorch", aliases: ["pytorch"], category: "skill" },
  {
    canonical: "AI Agents",
    aliases: ["ai agents", "agentic", "tool calling", "mcp", "langchain", "langgraph"],
    category: "skill",
  },
  {
    canonical: "LLMs",
    aliases: ["llm", "llms", "gpt", "ollama", "llama", "fine-tuning", "rag"],
    category: "skill",
  },
  {
    canonical: "Voice AI",
    aliases: ["voice ai", "speech-to-text", "tts", "webrtc", "whisper"],
    category: "skill",
  },
  { canonical: "PostgreSQL", aliases: ["postgresql", "postgres", "sql"], category: "skill" },
  { canonical: "GraphQL", aliases: ["graphql", "hasura"], category: "skill" },
  { canonical: "Docker", aliases: ["docker"], category: "skill" },
  { canonical: "Kubernetes", aliases: ["kubernetes", "k8s"], category: "skill" },
  { canonical: "AWS", aliases: ["aws", "ec2", "s3", "lambda"], category: "skill" },
  { canonical: "Kafka", aliases: ["kafka", "redpanda"], category: "skill" },
  { canonical: "ClickHouse", aliases: ["clickhouse"], category: "skill" },
  { canonical: "Tailwind CSS", aliases: ["tailwind", "tailwindcss"], category: "skill" },
  { canonical: "Playwright", aliases: ["playwright", "puppeteer"], category: "skill" },
  { canonical: "Open Source", aliases: ["open source", "open-source", "oss", "github stars"], category: "skill" },
  { canonical: "APIs", aliases: ["rest api", "apis", "sdk", "webhooks"], category: "skill" },
  { canonical: "MLOps", aliases: ["mlops", "vllm", "inference"], category: "skill" },
];

export const KNOWN_COMPANIES: PatternEntry[] = [
  { canonical: "Razorpay", aliases: ["razorpay"], category: "company" },
  { canonical: "Flipkart", aliases: ["flipkart"], category: "company" },
  { canonical: "BrowserStack", aliases: ["browserstack"], category: "company" },
  { canonical: "Freshworks", aliases: ["freshworks"], category: "company" },
  { canonical: "Zomato", aliases: ["zomato"], category: "company" },
  { canonical: "Swiggy", aliases: ["swiggy"], category: "company" },
  { canonical: "Postman", aliases: ["postman"], category: "company" },
  { canonical: "Microsoft", aliases: ["microsoft"], category: "company" },
  { canonical: "Google", aliases: ["google"], category: "company" },
  { canonical: "Meta", aliases: ["meta", "facebook"], category: "company" },
  { canonical: "HackerRank", aliases: ["hackerrank"], category: "company" },
  { canonical: "Coinbase", aliases: ["coinbase"], category: "company" },
  { canonical: "Groww", aliases: ["groww"], category: "company" },
  { canonical: "CRED", aliases: ["cred"], category: "company" },
  { canonical: "Atlassian", aliases: ["atlassian"], category: "company" },
  { canonical: "Goldman Sachs", aliases: ["goldman sachs"], category: "company" },
];

const KNOWN_INTERESTS: PatternEntry[] = [
  { canonical: "Agentic AI", aliases: ["agentic ai", "autonomous agents", "ai agents"], category: "interest" },
  { canonical: "Developer Tools", aliases: ["developer tools", "devtools", "dev tools", "cli"], category: "interest" },
  { canonical: "Open Source", aliases: ["open source", "open-source", "oss"], category: "interest" },
  { canonical: "Consumer AI", aliases: ["consumer ai", "b2c ai"], category: "interest" },
  { canonical: "Fintech Infrastructure", aliases: ["fintech", "payments", "upi", "wealthtech"], category: "interest" },
  { canonical: "Voice AI", aliases: ["voice ai", "speech", "audio"], category: "interest" },
  { canonical: "B2B SaaS", aliases: ["b2b saas", "saas", "enterprise software", "workflow automation"], category: "interest" },
  { canonical: "Product Craft", aliases: ["product craft", "design engineering", "ui/ux"], category: "interest" },
  { canonical: "Indian Languages AI", aliases: ["indian languages", "vernacular", "indic", "multilingual"], category: "interest" },
  { canonical: "Hackathons", aliases: ["hackathon", "hackathons", "sdslabs"], category: "interest" },
  { canonical: "Distributed Systems", aliases: ["distributed systems", "low latency", "high availability"], category: "interest" },
  { canonical: "Career Tech", aliases: ["career tech", "hiring", "mentorship", "recruiting"], category: "interest" },
];

const CITY_MAP: Record<string, string> = {
  bengaluru: "Bengaluru",
  bangalore: "Bengaluru",
  mumbai: "Mumbai",
  bombay: "Mumbai",
  gurugram: "Gurugram",
  gurgaon: "Gurugram",
  "new delhi": "New Delhi",
  delhi: "New Delhi",
  noida: "Noida",
  hyderabad: "Hyderabad",
  chennai: "Chennai",
  pune: "Pune",
  ghaziabad: "Delhi-NCR",
};

function canonicalizeFromDictionary(input: string, dictionary: PatternEntry[]): string {
  const clean = input.trim().toLowerCase();
  if (!clean) return "";
  for (const entry of dictionary) {
    if (entry.canonical.toLowerCase() === clean) return entry.canonical;
    if (entry.aliases.some((a) => a.toLowerCase() === clean)) return entry.canonical;
  }
  return input.trim();
}

export function canonicalizeCollege(input: string): string {
  return canonicalizeFromDictionary(input, KNOWN_COLLEGES);
}

export function canonicalizeSkill(input: string): string {
  return canonicalizeFromDictionary(input, KNOWN_SKILLS);
}

export function canonicalizeCompany(input: string): string {
  return canonicalizeFromDictionary(input, KNOWN_COMPANIES);
}

function findMatches(
  text: string,
  dictionary: PatternEntry[]
): { canonical: string; matchedPhrase: string; category: ConnectionCategory }[] {
  const lower = ` ${text.toLowerCase()} `;
  const found: { canonical: string; matchedPhrase: string; category: ConnectionCategory }[] = [];
  const seen = new Set<string>();

  for (const entry of dictionary) {
    for (const alias of entry.aliases) {
      const trimmedAlias = alias.trim();
      if (!trimmedAlias) continue;
      // Avoid matching generic short "go" unless capitalized Go or word-bound with tech context
      const escaped = trimmedAlias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
      const match = lower.match(regex);
      if (match && !seen.has(entry.canonical)) {
        if (trimmedAlias === "go" && !/\b(Go|Golang|golang)\b/.test(text)) {
          continue;
        }
        if (trimmedAlias === "ts" && !/\bTS\b/.test(text)) {
          continue;
        }
        if (trimmedAlias === "js" && !/\bJS\b/.test(text)) {
          continue;
        }
        seen.add(entry.canonical);
        found.push({
          canonical: entry.canonical,
          matchedPhrase: trimmedAlias,
          category: entry.category,
        });
        break;
      }
    }
  }
  return found;
}

export function normalizeCity(input: string): string {
  const clean = input.trim().toLowerCase();
  if (!clean) return "";
  for (const [key, value] of Object.entries(CITY_MAP)) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, "i").test(clean)) {
      return value;
    }
  }
  return input.trim();
}

export function extractProfileFromText(
  resumeText: string,
  answersText = ""
): {
  colleges: string[];
  skills: string[];
  companies: string[];
  interests: string[];
  cities: string[];
  email?: string;
  nameGuess?: string;
  facts: ExtractedFact[];
  highlightPhrases: string[];
} {
  const combined = `${resumeText}\n${answersText}`;
  const collegeMatches = findMatches(combined, KNOWN_COLLEGES);
  const skillMatches = findMatches(combined, KNOWN_SKILLS);
  const companyMatches = findMatches(combined, KNOWN_COMPANIES);
  const interestMatches = findMatches(combined, KNOWN_INTERESTS);

  const cities: string[] = [];
  for (const [alias, canonical] of Object.entries(CITY_MAP)) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (
      new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, "i").test(combined) &&
      !cities.includes(canonical)
    ) {
      cities.push(canonical);
    }
  }

  const emailMatch = resumeText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const firstLine = resumeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find(
      (l) =>
        l.length > 2 &&
        l.length < 48 &&
        !l.includes("@") &&
        !/\d{4}/.test(l) &&
        !/^(resume|curriculum vitae|cv)$/i.test(l)
    );

  const facts: ExtractedFact[] = [];
  const highlightPhrases: string[] = [];

  const pushFacts = (
    items: { canonical: string; matchedPhrase: string; category: ConnectionCategory }[],
    label: string,
    source: "resume" | "answers",
    provenance: FactProvenance
  ) => {
    for (const item of items) {
      facts.push({
        id: `${item.category}-${item.canonical}`,
        label,
        value: item.canonical,
        category: item.category,
        source,
        provenance,
      });
      highlightPhrases.push(item.matchedPhrase);
    }
  };

  const defaultSource = resumeText ? "resume" : "answers";
  const defaultProv: FactProvenance = resumeText ? "resume_extracted" : "onboarding_answer";

  pushFacts(collegeMatches, "School", defaultSource, defaultProv);
  pushFacts(companyMatches, "Organization", defaultSource, defaultProv);
  pushFacts(skillMatches.slice(0, 12), "Skill", defaultSource, defaultProv);
  pushFacts(
    interestMatches.slice(0, 6),
    "Interest",
    answersText ? "answers" : "resume",
    answersText ? "onboarding_answer" : "resume_extracted"
  );

  for (const city of cities.slice(0, 2)) {
    facts.push({
      id: `location-${city}`,
      label: "City",
      value: city,
      category: "location",
      source: defaultSource,
      provenance: defaultProv,
    });
    highlightPhrases.push(city);
  }

  return {
    colleges: collegeMatches.map((m) => m.canonical),
    skills: skillMatches.map((m) => m.canonical),
    companies: companyMatches.map((m) => m.canonical),
    interests: interestMatches.map((m) => m.canonical),
    cities,
    email: emailMatch?.[0],
    nameGuess: firstLine,
    facts,
    highlightPhrases: Array.from(new Set(highlightPhrases)),
  };
}

export function buildGlassBoxFacts(profile: UserProfile): ExtractedFact[] {
  const facts: ExtractedFact[] = [];
  const seen = new Set<string>();
  const confirmedSet = new Set(profile.confirmedFactIds ?? []);

  const add = (
    label: string,
    value: string,
    category: ConnectionCategory,
    source: "resume" | "answers" | "confirmed",
    provenance: FactProvenance
  ) => {
    const clean = value.trim();
    if (!clean || seen.has(`${category}:${clean.toLowerCase()}`)) return;
    seen.add(`${category}:${clean.toLowerCase()}`);
    const id = `${category}-${clean}`;
    facts.push({
      id,
      label,
      value: clean,
      category,
      source,
      provenance: confirmedSet.has(id) ? "user_confirmed" : provenance,
    });
  };

  if (profile.college) {
    add("School", canonicalizeCollege(profile.college), "education", "confirmed", "user_confirmed");
  }
  if (profile.degree) {
    add("Degree", profile.degree, "education", "confirmed", "user_confirmed");
  }
  profile.pastCompanies.forEach((c) =>
    add("Past Org", canonicalizeCompany(c), "company", "confirmed", "user_confirmed")
  );
  profile.skills.forEach((s) =>
    add("Skill", canonicalizeSkill(s), "skill", "confirmed", "user_confirmed")
  );
  if (profile.city) {
    add("Preferred City", normalizeCity(profile.city), "location", "confirmed", "user_confirmed");
  }
  if (profile.hometown) {
    add("Hometown", normalizeCity(profile.hometown), "location", "confirmed", "user_confirmed");
  }
  profile.interests.forEach((i) =>
    add("Interest", i, "interest", "confirmed", "user_confirmed")
  );

  const fromAnswers = extractProfileFromText(
    "",
    `${profile.outsideWorkAnswer}\n${profile.whyStartupsAnswer}`
  );
  fromAnswers.facts.forEach((f) =>
    add(f.label, f.value, f.category, "answers", "onboarding_answer")
  );

  return facts;
}
