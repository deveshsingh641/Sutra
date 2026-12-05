import type {
  FounderRecord,
  RankedFounder,
  ScoreBreakdownItem,
  SharedConnection,
  UserProfile,
} from "@/types";
import {
  canonicalizeCollege,
  canonicalizeCompany,
  canonicalizeSkill,
  normalizeCity,
} from "./extractor";

const NCR_CITIES = new Set(["New Delhi", "Gurugram", "Noida", "Delhi-NCR"]);

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "about", "have",
  "been", "want", "work", "working", "team", "teams", "build", "building",
  "built", "love", "like", "make", "making", "more", "most", "very", "also",
  "just", "only", "real", "time", "outside", "class", "classes", "right",
  "now", "where", "they", "their", "them", "what", "when", "your", "our",
  "startup", "startups", "india", "indian", "company", "companies", "product",
  "products", "role", "roles", "intern", "internship", "engineer", "engineering",
  "using", "used", "across", "fast", "early", "stage", "high", "help", "helping",
]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9+.#\s-]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP_WORDS.has(t))
  );
}

function sameCityOrHub(userCity: string, founderCity: string): boolean {
  const a = normalizeCity(userCity);
  const b = normalizeCity(founderCity);
  if (!a || !b) return false;
  if (a.toLowerCase() === b.toLowerCase()) return true;
  if (NCR_CITIES.has(a) && NCR_CITIES.has(b)) return true;
  return false;
}

function isIitInstitution(school: string): boolean {
  return /^iit\b|\biit\s+(bombay|delhi|madras|kanpur|kharagpur|roorkee|ropar|guwahati|bhu|hyderabad|indore|patna)/i.test(
    school.trim()
  );
}

function isPremierEngineeringSchool(school: string): boolean {
  return /\b(iit|bits|nit|iiit|dtu|nsut|anna university|pes university|stanford|berkeley|cmu|carnegie mellon|eth zurich)\b/i.test(
    school
  );
}

function hasWordMatch(haystack: string, needle: string): boolean {
  const cleanNeedle = needle.trim().toLowerCase();
  if (!cleanNeedle || cleanNeedle.length < 2) return false;
  const escaped = cleanNeedle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(haystack);
}

export function isUserProfileEmpty(profile: UserProfile): boolean {
  return (
    !profile.college.trim() &&
    profile.skills.length === 0 &&
    profile.pastCompanies.length === 0 &&
    profile.interests.length === 0 &&
    profile.targetSectors.length === 0 &&
    !profile.city.trim() &&
    !profile.hometown.trim() &&
    !profile.outsideWorkAnswer.trim() &&
    !profile.whyStartupsAnswer.trim()
  );
}

export function rankFoundersForUser(
  profile: UserProfile,
  records: FounderRecord[]
): RankedFounder[] {
  const incomplete = isUserProfileEmpty(profile);
  const userCollegeCanon = canonicalizeCollege(profile.college);
  const userCollegeLower = userCollegeCanon.toLowerCase();
  const userSkillsCanon = new Set(profile.skills.map((s) => canonicalizeSkill(s).toLowerCase()));
  const userInterestsLower = new Set(profile.interests.map((i) => i.toLowerCase()));
  const userCompaniesCanon = new Set(
    profile.pastCompanies.map((c) => canonicalizeCompany(c).toLowerCase()).filter(Boolean)
  );
  const userSectorsLower = new Set(profile.targetSectors.map((s) => s.toLowerCase()));
  const userAnswerTokens = tokenize(
    `${profile.headline} ${profile.outsideWorkAnswer} ${profile.whyStartupsAnswer}`
  );

  const ranked = records.map((record) => {
    if (incomplete) {
      return {
        record,
        score: 0,
        connections: [],
        scoreBreakdown: [
          {
            axis: "Profile Incomplete",
            points: 0,
            maxPoints: 100,
            basis: "inferred" as const,
            detail: "Add your college, skills, or target sectors in Background & CV to rank founders.",
          },
        ],
        primaryConnection: `${record.sector} · ${record.city}`,
        relevanceReason: "Complete your profile to see personalized shared connections.",
        isProfileIncomplete: true,
      };
    }

    const connections: SharedConnection[] = [];
    const scoreBreakdown: ScoreBreakdownItem[] = [];
    const seenEvidence = new Set<string>();
    let totalPoints = 0;

    const addConnection = (conn: SharedConnection) => {
      const key = `${conn.category}:${conn.label.toLowerCase()}`;
      if (seenEvidence.has(key)) return;
      seenEvidence.add(key);
      connections.push(conn);
    };

    // 1. Alma mater & education network overlap (max 28 pts)
    let eduPoints = 0;
    let eduDetail = "No institution overlap";
    let eduBasis: "confirmed" | "inferred" = "confirmed";

    if (userCollegeLower) {
      for (const edu of record.education) {
        const schoolCanon = canonicalizeCollege(edu.school);
        const schoolLower = schoolCanon.toLowerCase();
        if (schoolLower === userCollegeLower) {
          eduPoints = 28;
          eduDetail = `Exact alma mater match: ${schoolCanon}`;
          eduBasis = "confirmed";
          addConnection({
            label: schoolCanon,
            category: "education",
            detail: `Both studied at ${schoolCanon}`,
            points: 28,
            basis: "confirmed",
          });
          break;
        }
      }

      if (eduPoints === 0 && isIitInstitution(userCollegeCanon)) {
        const iitEdu = record.education.find((e) => isIitInstitution(e.school));
        if (iitEdu) {
          eduPoints = 12;
          eduBasis = "inferred";
          eduDetail = `Broader IIT network (${userCollegeCanon} & ${iitEdu.school})`;
          addConnection({
            label: `IIT Network (${iitEdu.school})`,
            category: "education",
            detail: `Broader IIT engineering network (${userCollegeCanon} & ${iitEdu.school})`,
            points: 12,
            basis: "inferred",
          });
        }
      }

      if (
        eduPoints === 0 &&
        /\b(b\.?tech|b\.?e\.?|computer|engineering|m\.?tech|b\.?sc)\b/i.test(
          profile.degree || profile.college
        )
      ) {
        const engEdu = record.education.find((e) => isPremierEngineeringSchool(e.school));
        if (engEdu) {
          eduPoints = 5;
          eduBasis = "inferred";
          eduDetail = `Shared engineering degree background (${engEdu.school})`;
          addConnection({
            label: "Engineering Background",
            category: "education",
            detail: `Both come from engineering programs (${engEdu.school})`,
            points: 5,
            basis: "inferred",
          });
        }
      }
    }
    totalPoints += eduPoints;
    scoreBreakdown.push({
      axis: "Education / Network",
      points: eduPoints,
      maxPoints: 28,
      basis: eduBasis,
      detail: eduDetail,
    });

    // 2. Past company / ecosystem overlap (max 22 pts)
    let companyPoints = 0;
    let companyDetail = "No shared past employer";
    for (const exp of record.experience) {
      const expCompanies = exp.company
        .split(/[/,]/)
        .map((part) => canonicalizeCompany(part.replace(/\(.*?\)/g, "").trim()).toLowerCase())
        .filter(Boolean);

      for (const userComp of userCompaniesCanon) {
        if (
          expCompanies.some((ec) => ec === userComp) ||
          hasWordMatch(exp.company, userComp)
        ) {
          companyPoints = 22;
          companyDetail = `Shared prior company: ${exp.company}`;
          addConnection({
            label: `Ex-${exp.company.split("/")[0].trim()}`,
            category: "company",
            detail: `Shared experience at ${exp.company}`,
            points: 22,
            basis: "confirmed",
          });
          break;
        }
      }
      if (companyPoints > 0) break;
    }
    totalPoints += companyPoints;
    scoreBreakdown.push({
      axis: "Past Companies",
      points: companyPoints,
      maxPoints: 22,
      basis: "confirmed",
      detail: companyDetail,
    });

    // 3. Tech stack overlap (max 24 pts)
    const confirmedMatchedSkills: string[] = [];
    const inferredMatchedSkills: string[] = [];
    for (const tech of record.techStack) {
      const canonTech = canonicalizeSkill(tech);
      const tLower = canonTech.toLowerCase();
      if (userSkillsCanon.has(tLower)) {
        confirmedMatchedSkills.push(canonTech);
      } else if (userAnswerTokens.has(tLower)) {
        inferredMatchedSkills.push(canonTech);
      }
    }
    const uniqueMatchedSkills = Array.from(
      new Set([...confirmedMatchedSkills, ...inferredMatchedSkills])
    );
    const skillPoints = Math.min(
      24,
      confirmedMatchedSkills.length * 7 + inferredMatchedSkills.length * 4
    );
    if (uniqueMatchedSkills.length > 0) {
      const basis: "confirmed" | "inferred" =
        confirmedMatchedSkills.length > 0 ? "confirmed" : "inferred";
      addConnection({
        label: uniqueMatchedSkills.slice(0, 2).join(" · "),
        category: "skill",
        detail: `Overlapping stack: ${uniqueMatchedSkills.join(", ")}`,
        points: skillPoints,
        basis,
      });
    }
    totalPoints += skillPoints;
    scoreBreakdown.push({
      axis: "Tech Stack",
      points: skillPoints,
      maxPoints: 24,
      basis: confirmedMatchedSkills.length > 0 ? "confirmed" : "inferred",
      detail:
        uniqueMatchedSkills.length > 0
          ? `Matched: ${uniqueMatchedSkills.join(", ")}`
          : "No stack overlap listed",
    });

    // 4. Sector & Interest affinity (max 20 pts)
    let domainPoints = 0;
    const domainNotes: string[] = [];
    if (userSectorsLower.has(record.sector.toLowerCase())) {
      domainPoints += 12;
      domainNotes.push(`Sector (${record.sector})`);
      addConnection({
        label: record.sector,
        category: "interest",
        detail: `Matches target sector: ${record.sector}`,
        points: 12,
        basis: "confirmed",
      });
    }

    const matchedInterests = record.interests.filter((interest) => {
      const iLower = interest.toLowerCase();
      if (userInterestsLower.has(iLower)) return true;
      for (const ui of userInterestsLower) {
        if (ui.length >= 4 && (hasWordMatch(iLower, ui) || hasWordMatch(ui, iLower))) {
          return true;
        }
      }
      return false;
    });

    if (matchedInterests.length > 0) {
      const intPts = Math.min(8, matchedInterests.length * 4);
      domainPoints += intPts;
      domainNotes.push(matchedInterests.join(", "));
      addConnection({
        label: matchedInterests[0],
        category: "interest",
        detail: `Shared focus on ${matchedInterests.join(", ")}`,
        points: intPts,
        basis: "confirmed",
      });
    }
    domainPoints = Math.min(20, domainPoints);
    totalPoints += domainPoints;
    scoreBreakdown.push({
      axis: "Sector & Interests",
      points: domainPoints,
      maxPoints: 20,
      basis: "confirmed",
      detail: domainNotes.length > 0 ? domainNotes.join(" · ") : "Outside selected target sectors",
    });

    // 5. Location & Stage & Lexical context (max 16 pts)
    let contextPoints = 0;
    const contextNotes: string[] = [];
    if (sameCityOrHub(profile.city, record.city) || sameCityOrHub(profile.hometown, record.city)) {
      contextPoints += 8;
      contextNotes.push(`Same hub (${record.city})`);
      addConnection({
        label: record.city,
        category: "location",
        detail: `Same startup hub (${record.city})`,
        points: 8,
        basis: "confirmed",
      });
    }

    if (
      profile.targetRoles.some((r) => /founding|early/i.test(r)) &&
      (record.stage === "Pre-Seed / Seed" || record.stage === "Series A")
    ) {
      contextPoints += 4;
      contextNotes.push(`Early stage (${record.ycBatch || record.stage})`);
      addConnection({
        label: record.ycBatch ? record.ycBatch : record.stage,
        category: "role",
        detail: `${record.stage} team aligned with target role`,
        points: 4,
        basis: "inferred",
      });
    }

    const startupTokens = tokenize(
      `${record.tagline} ${record.whyWorkHere} ${record.interests.join(" ")}`
    );
    let lexicalHits = 0;
    for (const token of userAnswerTokens) {
      if (startupTokens.has(token)) lexicalHits++;
    }
    if (lexicalHits > 0) {
      const lexPts = Math.min(4, lexicalHits * 2);
      contextPoints += lexPts;
      contextNotes.push(`${lexicalHits} bio keyword ${lexicalHits === 1 ? "match" : "matches"}`);
    }

    totalPoints += contextPoints;
    scoreBreakdown.push({
      axis: "Hub, Stage & Bio",
      points: contextPoints,
      maxPoints: 16,
      basis: sameCityOrHub(profile.city, record.city) ? "confirmed" : "inferred",
      detail: contextNotes.length > 0 ? contextNotes.join(" · ") : "Different city / no bio hits",
    });

    connections.sort((a, b) => b.points - a.points || a.label.localeCompare(b.label));
    const boundedScore = Math.max(0, Math.min(100, totalPoints));
    const primaryConnection =
      connections[0]?.label ?? `${record.sector} · ${record.city}`;

    const relevanceReason =
      connections.length > 0
        ? connections
            .slice(0, 2)
            .map((c) => c.detail)
            .join(" • ")
        : `No direct profile overlap yet — ${record.startupName} operates in ${record.sector} (${record.city}).`;

    return {
      record,
      score: boundedScore,
      connections,
      scoreBreakdown,
      primaryConnection,
      relevanceReason,
      isProfileIncomplete: false,
    };
  });

  // Deterministic tie-breaking
  return ranked.sort(
    (a, b) =>
      b.score - a.score ||
      a.record.startupName.localeCompare(b.record.startupName) ||
      a.record.founderName.localeCompare(b.record.founderName)
  );
}
