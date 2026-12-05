import type {
  FounderRecord,
  RankedFounder,
  SharedConnection,
  UserProfile,
} from "@/types";
import { normalizeCity } from "./extractor";

const NCR_CITIES = new Set(["New Delhi", "Gurugram", "Noida", "Delhi-NCR"]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9+.#\s-]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2)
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

export function rankFoundersForUser(
  profile: UserProfile,
  records: FounderRecord[]
): RankedFounder[] {
  const userCollegeLower = profile.college.toLowerCase();
  const userSkillsLower = new Set(profile.skills.map((s) => s.toLowerCase()));
  const userInterestsLower = new Set(profile.interests.map((i) => i.toLowerCase()));
  const userCompaniesLower = new Set(profile.pastCompanies.map((c) => c.toLowerCase()));
  const userSectorsLower = new Set(profile.targetSectors.map((s) => s.toLowerCase()));
  const userAnswerTokens = tokenize(
    `${profile.headline} ${profile.outsideWorkAnswer} ${profile.whyStartupsAnswer} ${profile.skills.join(" ")} ${profile.interests.join(" ")}`
  );

  const ranked = records.map((record) => {
    const connections: SharedConnection[] = [];
    let score = 20; // baseline relevance for curated Indian startup pool

    // 1. Alma mater & education network overlap
    for (const edu of record.education) {
      const schoolLower = edu.school.toLowerCase();
      if (
        userCollegeLower &&
        (schoolLower.includes(userCollegeLower) || userCollegeLower.includes(schoolLower))
      ) {
        score += 28;
        connections.push({
          label: edu.school,
          category: "education",
          detail: `Both studied at ${edu.school}`,
          points: 28,
        });
        break;
      } else if (
        userCollegeLower.includes("iit") &&
        schoolLower.includes("iit")
      ) {
        score += 14;
        connections.push({
          label: `IIT Network (${edu.school})`,
          category: "education",
          detail: `Shared IIT engineering background (${profile.college} & ${edu.school})`,
          points: 14,
        });
        break;
      } else if (
        userCollegeLower &&
        (schoolLower.includes("bits") ||
          schoolLower.includes("nit") ||
          schoolLower.includes("iiit") ||
          schoolLower.includes("engineering")) &&
        (profile.degree.toLowerCase().includes("b.tech") ||
          profile.degree.toLowerCase().includes("computer") ||
          profile.degree.toLowerCase().includes("engineering"))
      ) {
        score += 7;
        connections.push({
          label: "Engineering Builder",
          category: "education",
          detail: `${edu.school} CS/Engineering roots`,
          points: 7,
        });
        break;
      }
    }

    // 2. Past company / ecosystem overlap
    for (const exp of record.experience) {
      const compLower = exp.company.toLowerCase();
      for (const userComp of userCompaniesLower) {
        if (userComp && compLower.includes(userComp)) {
          score += 22;
          connections.push({
            label: `Ex-${exp.company}`,
            category: "company",
            detail: `Shared experience at ${exp.company}`,
            points: 22,
          });
          break;
        }
      }
    }

    // 3. Tech stack overlap
    const matchedSkills: string[] = [];
    for (const tech of record.techStack) {
      const tLower = tech.toLowerCase();
      if (userSkillsLower.has(tLower) || userAnswerTokens.has(tLower)) {
        matchedSkills.push(tech);
      }
    }
    if (matchedSkills.length > 0) {
      const skillPts = Math.min(24, matchedSkills.length * 7);
      score += skillPts;
      connections.push({
        label: matchedSkills.slice(0, 2).join(" · "),
        category: "skill",
        detail: `Shared stack: ${matchedSkills.join(", ")}`,
        points: skillPts,
      });
    }

    // 4. Sector + Interest overlap
    if (userSectorsLower.has(record.sector.toLowerCase())) {
      score += 12;
      connections.push({
        label: record.sector,
        category: "interest",
        detail: `Target sector match: ${record.sector}`,
        points: 12,
      });
    }

    const matchedInterests = record.interests.filter(
      (interest) =>
        userInterestsLower.has(interest.toLowerCase()) ||
        Array.from(userInterestsLower).some(
          (ui) =>
            interest.toLowerCase().includes(ui) || ui.includes(interest.toLowerCase())
        )
    );
    if (matchedInterests.length > 0) {
      const intPts = Math.min(14, matchedInterests.length * 7);
      score += intPts;
      connections.push({
        label: matchedInterests[0],
        category: "interest",
        detail: `Shared focus on ${matchedInterests.join(", ")}`,
        points: intPts,
      });
    }

    // 5. Location / Startup hub match
    if (sameCityOrHub(profile.city, record.city) || sameCityOrHub(profile.hometown, record.city)) {
      score += 8;
      connections.push({
        label: record.city,
        category: "location",
        detail: `Same startup hub (${record.city})`,
        points: 8,
      });
    }

    // 6. Early-stage / Founding-engineer fit boost for Pre-Seed/Seed/Series A
    if (
      profile.targetRoles.some((r) => r.toLowerCase().includes("founding")) &&
      (record.stage === "Pre-Seed / Seed" || record.stage === "Series A")
    ) {
      score += 6;
      connections.push({
        label: record.ycBatch ? record.ycBatch : record.stage,
        category: "role",
        detail: `High-ownership ${record.stage} team ideal for founding engineers`,
        points: 6,
      });
    }

    // 7. Lexical overlap on free-text bio vs startup narrative
    const startupTokens = tokenize(
      `${record.tagline} ${record.whyWorkHere} ${record.interests.join(" ")}`
    );
    let lexicalHits = 0;
    for (const token of userAnswerTokens) {
      if (startupTokens.has(token)) lexicalHits++;
    }
    score += Math.min(8, lexicalHits * 2);

    connections.sort((a, b) => b.points - a.points);
    const clampedScore = Math.max(25, Math.min(98, score));
    const primaryConnection =
      connections[0]?.label ?? `${record.sector} · ${record.city}`;

    const relevanceReason =
      connections.length > 0
        ? connections
            .slice(0, 2)
            .map((c) => c.detail)
            .join(" • ")
        : `Building ${record.tagline.toLowerCase()} in ${record.city}.`;

    return {
      record,
      score: clampedScore,
      connections,
      primaryConnection,
      relevanceReason,
    };
  });

  return ranked.sort((a, b) => b.score - a.score);
}
