export interface CandidatePattern {
  patternName: string;
  email: string;
  confidence: number;
  rationale: string;
}

export function generateFounderEmailPatterns(
  founderName: string,
  domain: string,
  teamSizeHint: "small" | "growth" = "small"
): CandidatePattern[] {
  const cleanDomain = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];

  const parts = founderName
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);

  const first = parts[0] || "founder";
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  const fInitial = first[0] || "f";

  const patterns: CandidatePattern[] = [
    {
      patternName: "first@domain",
      email: `${first}@${cleanDomain}`,
      confidence: teamSizeHint === "small" ? 0.62 : 0.42,
      rationale: "Most common pattern across early-stage Indian startups (Seed–Series A).",
    },
  ];

  if (last) {
    patterns.push(
      {
        patternName: "first.last@domain",
        email: `${first}.${last}@${cleanDomain}`,
        confidence: teamSizeHint === "growth" ? 0.46 : 0.24,
        rationale: "Standard Google Workspace convention once teams scale past ~40 employees.",
      },
      {
        patternName: "flast@domain",
        email: `${fInitial}${last}@${cleanDomain}`,
        confidence: 0.08,
        rationale: "Secondary pattern when first names collide.",
      },
      {
        patternName: "firstlast@domain",
        email: `${first}${last}@${cleanDomain}`,
        confidence: 0.04,
        rationale: "Occasional fallback pattern.",
      }
    );
  }

  patterns.push({
    patternName: "founders@domain",
    email: `founders@${cleanDomain}`,
    confidence: 0.02,
    rationale: "Shared alias often listed on YC / careers pages.",
  });

  return patterns.sort((a, b) => b.confidence - a.confidence);
}
