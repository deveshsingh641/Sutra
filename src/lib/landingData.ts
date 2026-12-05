import type { FounderRecord } from "@/types";

export interface LandingShowcaseItem {
  founderId: string;
  startupName: string;
  founderName: string;
  founderRole: string;
  city: string;
  stageLabel: string;
  sector: string;
  accentHue: string;
  avatarInitials: string;
}

/**
 * Deterministically picks unique startups across diverse sectors/hubs
 * from the curated snapshot for the Landing Page showcase.
 */
export function buildLandingShowcase(
  records: FounderRecord[],
  limit = 12
): {
  uniqueStartupCount: number;
  totalFounderCount: number;
  showcase: LandingShowcaseItem[];
} {
  const uniqueMap = new Map<string, FounderRecord>();
  for (const rec of records) {
    if (!uniqueMap.has(rec.startupName)) {
      uniqueMap.set(rec.startupName, rec);
    }
  }

  const allUnique = Array.from(uniqueMap.values());
  const bySector = new Map<string, FounderRecord[]>();
  for (const rec of allUnique) {
    const list = bySector.get(rec.sector) ?? [];
    list.push(rec);
    bySector.set(rec.sector, list);
  }

  // Round-robin across sectors so the landing showcase spans AI, DevTools, Fintech & SaaS cleanly
  const picked: FounderRecord[] = [];
  const pickedNames = new Set<string>();
  const sectorLists = Array.from(bySector.values());
  let round = 0;

  while (picked.length < limit) {
    let addedInRound = false;
    for (const list of sectorLists) {
      if (round < list.length && picked.length < limit) {
        const candidate = list[round];
        if (!pickedNames.has(candidate.startupName)) {
          picked.push(candidate);
          pickedNames.add(candidate.startupName);
          addedInRound = true;
        }
      }
    }
    if (!addedInRound) break;
    round++;
  }

  return {
    uniqueStartupCount: allUnique.length,
    totalFounderCount: records.length,
    showcase: picked.map((rec) => ({
      founderId: rec.id,
      startupName: rec.startupName,
      founderName: rec.founderName,
      founderRole: rec.founderRole,
      city: rec.city,
      stageLabel: rec.ycBatch || rec.stage,
      sector: rec.sector,
      accentHue: rec.accentHue,
      avatarInitials: rec.avatarInitials,
    })),
  };
}
