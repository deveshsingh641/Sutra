export interface CandidatePattern {
  patternName: string;
  email: string;
  conventionTier: "Common early-stage" | "Standard corporate" | "Secondary" | "Role alias";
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
    .split("/")[0]
    .split(":")[0];

  const parts = founderName
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);

  const first = parts[0] || "founder";
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  const fInitial = first[0] || "f";

  const firstPattern: CandidatePattern = {
    patternName: "first@domain",
    email: `${first}@${cleanDomain}`,
    conventionTier: teamSizeHint === "small" ? "Common early-stage" : "Secondary",
    rationale: "Frequently seen at early-stage Indian startups (unverified syntax guess).",
  };

  const patterns: CandidatePattern[] = [];

  if (teamSizeHint === "growth" && last) {
    patterns.push(
      {
        patternName: "first.last@domain",
        email: `${first}.${last}@${cleanDomain}`,
        conventionTier: "Standard corporate",
        rationale: "Common workspace naming convention as teams grow (unverified syntax guess).",
      },
      firstPattern
    );
  } else {
    patterns.push(firstPattern);
    if (last) {
      patterns.push({
        patternName: "first.last@domain",
        email: `${first}.${last}@${cleanDomain}`,
        conventionTier: "Standard corporate",
        rationale: "Standard workspace convention when first names overlap (unverified syntax guess).",
      });
    }
  }

  if (last) {
    patterns.push(
      {
        patternName: "flast@domain",
        email: `${fInitial}${last}@${cleanDomain}`,
        conventionTier: "Secondary",
        rationale: "Alternative short-initial format (unverified syntax guess).",
      },
      {
        patternName: "firstlast@domain",
        email: `${first}${last}@${cleanDomain}`,
        conventionTier: "Secondary",
        rationale: "Fallback concatenated format (unverified syntax guess).",
      }
    );
  }

  patterns.push({
    patternName: "founders@domain",
    email: `founders@${cleanDomain}`,
    conventionTier: "Role alias",
    rationale: "Shared team alias sometimes listed on careers or YC pages (unverified syntax guess).",
  });

  return patterns;
}
