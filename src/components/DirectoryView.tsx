"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  LayoutGrid,
  Mail,
  Search,
  Table2,
  X,
} from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import { FounderDossier } from "./FounderDossier";
import { ModalDialog } from "./ModalDialog";

type SortKey = "relevance" | "startup" | "city" | "stage" | "sector";

export function DirectoryView() {
  const {
    rankedFounders,
    selectedIds,
    toggleSelectFounder,
    setSelectedIds,
    selectTopNFiltered,
    clearSelection,
    inspectedFounderId,
    setInspectedFounderId,
    generateDrafts,
    setActiveTab,
    setActiveDraftId,
    drafts,
  } = useOutreach();

  const [mode, setMode] = useState<"table" | "dossier">("table");
  const [search, setSearch] = useState("");
  const [sectorFilter, setSectorFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  const [stageFilter, setStageFilter] = useState("All");
  const [sortBy, setSortBy] = useState<SortKey>("relevance");
  const [mobileDossierOpen, setMobileDossierOpen] = useState(false);

  const sectors = useMemo(
    () => ["All", ...Array.from(new Set(rankedFounders.map((r) => r.record.sector)))],
    [rankedFounders]
  );
  const cities = useMemo(
    () => ["All", ...Array.from(new Set(rankedFounders.map((r) => r.record.city)))],
    [rankedFounders]
  );
  const stages = useMemo(
    () => ["All", ...Array.from(new Set(rankedFounders.map((r) => r.record.stage)))],
    [rankedFounders]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rankedFounders.filter(({ record, connections }) => {
      if (sectorFilter !== "All" && record.sector !== sectorFilter) return false;
      if (cityFilter !== "All" && record.city !== cityFilter) return false;
      if (stageFilter !== "All" && record.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        record.founderName.toLowerCase().includes(q) ||
        record.startupName.toLowerCase().includes(q) ||
        record.founderRole.toLowerCase().includes(q) ||
        record.tagline.toLowerCase().includes(q) ||
        record.sector.toLowerCase().includes(q) ||
        record.city.toLowerCase().includes(q) ||
        record.techStack.some((t) => t.toLowerCase().includes(q)) ||
        record.education.some((e) => e.school.toLowerCase().includes(q)) ||
        connections.some((c) => c.label.toLowerCase().includes(q))
      );
    });

    if (sortBy === "relevance") return list;
    return [...list].sort((a, b) => {
      if (sortBy === "startup") {
        return a.record.startupName.localeCompare(b.record.startupName);
      }
      if (sortBy === "city") {
        return a.record.city.localeCompare(b.record.city) || b.score - a.score;
      }
      if (sortBy === "stage") {
        return a.record.stage.localeCompare(b.record.stage) || b.score - a.score;
      }
      return a.record.sector.localeCompare(b.record.sector) || b.score - a.score;
    });
  }, [rankedFounders, search, sectorFilter, cityFilter, stageFilter, sortBy]);

  const filteredIds = useMemo(() => filtered.map((r) => r.record.id), [filtered]);
  const eligibleFilteredIds = useMemo(
    () => filteredIds.filter((id) => !drafts[id] || drafts[id].status === "draft"),
    [filteredIds, drafts]
  );
  const filteredIdSet = useMemo(() => new Set(filteredIds), [filteredIds]);
  const selectedInFilteredCount = selectedIds.filter((id) => filteredIdSet.has(id)).length;

  // Keep inspected founder consistent after filtering
  const inspectedMatch =
    filtered.find((r) => r.record.id === inspectedFounderId) ?? filtered[0] ?? null;

  const activeFilterChips: { label: string; clear: () => void }[] = [];
  if (search.trim()) activeFilterChips.push({ label: `Search: "${search.trim()}"`, clear: () => setSearch("") });
  if (sectorFilter !== "All") activeFilterChips.push({ label: `Sector: ${sectorFilter}`, clear: () => setSectorFilter("All") });
  if (stageFilter !== "All") activeFilterChips.push({ label: `Stage: ${stageFilter}`, clear: () => setStageFilter("All") });
  if (cityFilter !== "All") activeFilterChips.push({ label: `City: ${cityFilter}`, clear: () => setCityFilter("All") });

  const resetAllFilters = () => {
    setSearch("");
    setSectorFilter("All");
    setCityFilter("All");
    setStageFilter("All");
  };

  const handleOpenOrGenerateDraft = (founderId: string) => {
    const existing = drafts[founderId];
    if (existing) {
      const bucket =
        existing.status === "scheduled"
          ? "scheduled"
          : existing.status === "draft"
            ? "draft"
            : "contacted";
      setActiveDraftId(founderId, bucket);
    } else {
      generateDrafts([founderId]);
    }
    setActiveTab("messages");
  };

  const handleBatchGenerate = () => {
    const eligibleTargets = selectedIds.filter((id) => filteredIdSet.has(id));
    const targets =
      eligibleTargets.length > 0 ? eligibleTargets : filteredIds.slice(0, 5);
    generateDrafts(targets);
    clearSelection();
    setActiveTab("messages");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
            Step 2 · Find The Right Founders
          </p>
          <h1 className="font-editorial text-3xl text-[#14171C]">
            {filtered.length} Indian startup founders
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => selectTopNFiltered(5, filteredIds)}
            className="text-xs px-3 py-2 rounded-xl bg-white border border-black/10 hover:border-[#0032FF]/40 font-medium text-[#14171C] transition cursor-pointer"
          >
            Select Top 5 Filtered
          </button>

          <button
            type="button"
            disabled={eligibleFilteredIds.length === 0}
            onClick={() => setSelectedIds(eligibleFilteredIds)}
            className="text-xs px-3 py-2 rounded-xl bg-white border border-black/10 hover:border-[#0032FF]/40 font-medium text-[#14171C] transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Select Eligible ({eligibleFilteredIds.length})
          </button>

          <div className="inline-flex rounded-xl bg-white border border-black/10 p-0.5">
            <button
              type="button"
              onClick={() => setMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                mode === "table" ? "bg-[#0032FF] text-white" : "text-[#14171C]/70"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setMode("dossier")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                mode === "dossier" ? "bg-[#0032FF] text-white" : "text-[#14171C]/70"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Dossier
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("messages")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8EEFF] text-[#0032FF] text-xs font-semibold hover:bg-[#dbe4ff] transition cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" /> Drafts ({Object.keys(drafts).length})
          </button>
        </div>
      </div>

      {/* Sticky Search, Filters & Sort */}
      <div className="sticky top-12 md:top-2 z-20 rounded-2xl bg-white/95 backdrop-blur border border-black/10 p-3.5 space-y-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#14171C]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="dir-search"
              name="dirSearch"
              aria-label="Search founders, startups, schools, stack, or connections"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search founder, startup, IIT/BITS, stack, or city..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#F3F5F8] text-sm focus:outline-none focus:ring-2 focus:ring-[#0032FF]/25"
            />
          </div>

          <select
            id="dir-sector"
            name="dirSector"
            aria-label="Filter by sector"
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-black/10 text-xs font-medium bg-white"
          >
            {sectors.map((s) => (
              <option key={s} value={s}>
                Sector: {s}
              </option>
            ))}
          </select>

          <select
            id="dir-stage"
            name="dirStage"
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-black/10 text-xs font-medium bg-white"
          >
            {stages.map((s) => (
              <option key={s} value={s}>
                Stage: {s}
              </option>
            ))}
          </select>

          <select
            id="dir-city"
            name="dirCity"
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-black/10 text-xs font-medium bg-white"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                City: {c}
              </option>
            ))}
          </select>

          <select
            id="dir-sort"
            name="dirSort"
            aria-label="Sort founders"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="px-3 py-2 rounded-xl border border-black/10 text-xs font-medium bg-white"
          >
            <option value="relevance">Sort: Overlap Score</option>
            <option value="startup">Sort: Startup A–Z</option>
            <option value="city">Sort: City</option>
            <option value="stage">Sort: Stage</option>
            <option value="sector">Sort: Sector</option>
          </select>
        </div>

        {/* Active Filter Chips */}
        {activeFilterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#E8EEFF] text-[#0032FF] cursor-pointer"
              >
                {chip.label} <X className="w-3 h-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-[11px] font-medium text-[#14171C]/65 hover:text-[#14171C] underline ml-1 cursor-pointer"
            >
              Reset all
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-black/8 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#14171C]">
            No startups or founders match those filters.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-4 py-2 rounded-xl bg-[#E8EEFF] text-[#0032FF] text-xs font-semibold hover:bg-[#dbe4ff] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : mode === "table" ? (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Desktop Table + Mobile Card Layout */}
          <div className="lg:col-span-8 min-w-0 space-y-3">
            {/* Mobile Cards (< md) */}
            <div className="md:hidden space-y-3">
              {filtered.map((item, idx) => {
                const isSelected = selectedIds.includes(item.record.id);
                const draftStatus = drafts[item.record.id]?.status;
                return (
                  <div
                    key={item.record.id}
                    className="rounded-2xl bg-white border border-black/10 card-elevated p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          aria-label={`Select ${item.record.founderName}`}
                          onClick={() => toggleSelectFounder(item.record.id)}
                          className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                            isSelected
                              ? "bg-[#0032FF] border-[#0032FF] text-white"
                              : "border-black/25 bg-white"
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#0032FF] truncate">
                            #{idx + 1} {item.record.founderName}
                          </div>
                          <div className="text-xs text-[#14171C]/70 truncate">
                            {item.record.founderRole} · {item.record.startupName}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <span className="inline-block font-mono text-xs font-semibold text-[#0032FF] bg-[#E8EEFF] px-2 py-0.5 rounded">
                          {item.isProfileIncomplete ? "—" : `${item.score} pts`}
                        </span>
                        {!item.isProfileIncomplete && (
                          <div className="w-12 h-1 rounded-full bg-[#F3F5F8] overflow-hidden ml-auto">
                            <div
                              className="h-full rounded-full bg-[#0032FF]"
                              style={{ width: `${Math.min(100, item.score)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-full bg-[#F3F5F8] text-[#14171C]/80">
                        {item.primaryConnection}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F3F5F8] text-[#14171C]/65">
                        {item.record.city}
                      </span>
                      {draftStatus && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-mono uppercase">
                          {draftStatus}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectedFounderId(item.record.id);
                          setMobileDossierOpen(true);
                        }}
                        className="flex-1 py-2 rounded-xl border border-black/10 text-xs font-medium cursor-pointer"
                      >
                        Inspect Dossier
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenOrGenerateDraft(item.record.id)}
                        className="flex-1 py-2 rounded-xl bg-[#0032FF] text-white text-xs font-semibold cursor-pointer"
                      >
                        {draftStatus ? "Open Draft" : "Draft Email"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block rounded-2xl bg-white border border-black/8 card-elevated overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-black/8 bg-[#FAFBFD] text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/60">
                      <th className="py-3 pl-4 pr-2 w-8"></th>
                      <th className="py-3 px-2 w-10">#</th>
                      <th className="py-3 px-3">Founder</th>
                      <th className="py-3 px-3">Startup</th>
                      <th className="py-3 px-3">City</th>
                      <th className="py-3 px-3">Connection</th>
                      <th className="py-3 pr-4 pl-2 text-right">Overlap</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 text-sm">
                    {filtered.map((item, idx) => {
                      const isSelected = selectedIds.includes(item.record.id);
                      const isActive = inspectedMatch?.record.id === item.record.id;
                      const draftStatus = drafts[item.record.id]?.status;

                      return (
                        <tr
                          key={item.record.id}
                          tabIndex={0}
                          onClick={() => setInspectedFounderId(item.record.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setInspectedFounderId(item.record.id);
                            }
                          }}
                          className={`transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0032FF] ${
                            isActive
                              ? "bg-[#E8EEFF]/45 border-l-2 border-l-[#0032FF]"
                              : "hover:bg-[#FAFBFD]"
                          }`}
                        >
                          <td
                            className="py-3 pl-4 pr-2"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSelectFounder(item.record.id);
                            }}
                          >
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              aria-label={`Select ${item.record.founderName} from ${item.record.startupName}`}
                              className={`w-4 h-4 rounded border flex items-center justify-center transition cursor-pointer ${
                                isSelected
                                  ? "bg-[#0032FF] border-[#0032FF] text-white"
                                  : "border-black/25 bg-white"
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                            </button>
                          </td>
                          <td className="py-3 px-2 font-mono text-xs text-[#14171C]/55">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2.5">
                              <div
                                className="w-7 h-7 rounded-full text-white text-[11px] font-semibold flex items-center justify-center shrink-0"
                                style={{ backgroundColor: item.record.accentHue }}
                              >
                                {item.record.avatarInitials}
                              </div>
                              <div>
                                <div className="font-semibold text-[#0032FF] text-sm leading-tight">
                                  {item.record.founderName}
                                </div>
                                <div className="text-[11px] text-[#14171C]/60">
                                  {item.record.founderRole}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-[#14171C] text-sm">
                              {item.record.startupName}
                            </div>
                            <div className="text-[11px] text-[#14171C]/60">
                              {item.record.sector} · {item.record.ycBatch || item.record.stage}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs text-[#14171C]/75">
                            {item.record.city}
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F3F5F8] text-[#14171C]/80 border border-black/5">
                              {item.primaryConnection}
                            </span>
                            {draftStatus && (
                              <span className="ml-1.5 text-[10px] font-mono uppercase text-[#0032FF]">
                                · {draftStatus}
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-4 pl-2 text-right">
                            <div className="inline-flex flex-col items-end gap-1">
                              <span className="font-mono text-xs font-semibold text-[#0032FF] bg-[#E8EEFF] px-2 py-0.5 rounded-md">
                                {item.isProfileIncomplete ? "—" : `${item.score} pts`}
                              </span>
                              {!item.isProfileIncomplete && (
                                <div className="w-12 h-1 rounded-full bg-[#F3F5F8] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#0032FF]"
                                    style={{ width: `${Math.min(100, item.score)}%` }}
                                  />
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Desktop Right Slide-Over Dossier */}
          <div className="hidden lg:block lg:col-span-4 min-w-0 rounded-2xl bg-white border border-black/8 card-elevated p-5 lg:sticky lg:top-24 max-h-[80vh] overflow-y-auto">
            {inspectedMatch && (
              <FounderDossier
                match={inspectedMatch}
                outreachStatus={drafts[inspectedMatch.record.id]?.status}
                onDraftClick={() => handleOpenOrGenerateDraft(inspectedMatch.record.id)}
                onVerifyMxClick={() => {
                  setInspectedFounderId(inspectedMatch.record.id);
                  setActiveTab("email-lab");
                }}
              />
            )}
          </div>
        </div>
      ) : (
        /* Dossier Grid Mode */
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <div
              key={item.record.id}
              className="rounded-2xl bg-white border border-black/8 p-5 sm:p-6"
            >
              <FounderDossier
                match={item}
                outreachStatus={drafts[item.record.id]?.status}
                onDraftClick={() => handleOpenOrGenerateDraft(item.record.id)}
                onVerifyMxClick={() => {
                  setInspectedFounderId(item.record.id);
                  setActiveTab("email-lab");
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Mobile Dossier Modal */}
      <ModalDialog
        open={mobileDossierOpen && Boolean(inspectedMatch)}
        onClose={() => setMobileDossierOpen(false)}
        titleId="mobile-dossier-title"
        title={inspectedMatch?.record.founderName ?? "Founder Dossier"}
        subtitle={
          inspectedMatch
            ? `${inspectedMatch.record.founderRole} · ${inspectedMatch.record.startupName}`
            : undefined
        }
      >
        {inspectedMatch && (
          <FounderDossier
            match={inspectedMatch}
            outreachStatus={drafts[inspectedMatch.record.id]?.status}
            onDraftClick={() => {
              setMobileDossierOpen(false);
              handleOpenOrGenerateDraft(inspectedMatch.record.id);
            }}
            onVerifyMxClick={() => {
              setMobileDossierOpen(false);
              setInspectedFounderId(inspectedMatch.record.id);
              setActiveTab("email-lab");
            }}
          />
        )}
      </ModalDialog>

      {/* Floating Batch Action Bar */}
      {selectedInFilteredCount > 0 && (
        <div className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-2xl bg-[#14171C] text-white px-4 sm:px-5 py-3 shadow-xl flex items-center gap-3 sm:gap-5 border border-white/10 max-w-[94vw]">
          <span className="text-xs sm:text-sm font-medium whitespace-nowrap">
            <span className="font-mono text-[#7aa2ff]">{selectedInFilteredCount}</span> selected
          </span>
          <button
            type="button"
            onClick={clearSelection}
            className="inline-flex items-center gap-1 text-xs text-white/75 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Clear
          </button>
          <button
            type="button"
            onClick={handleBatchGenerate}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#0032FF] hover:bg-[#1a47ff] text-xs font-semibold transition cursor-pointer whitespace-nowrap"
          >
            Generate drafts <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
