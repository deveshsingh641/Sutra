"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, Check, LayoutGrid, Mail, Search, Table2, X } from "lucide-react";
import { useOutreach } from "@/context/OutreachContext";
import { FounderDossier } from "./FounderDossier";

export function DirectoryView() {
  const {
    rankedFounders,
    selectedIds,
    toggleSelectFounder,
    selectTopN,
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
    return rankedFounders.filter(({ record, connections }) => {
      if (sectorFilter !== "All" && record.sector !== sectorFilter) return false;
      if (cityFilter !== "All" && record.city !== cityFilter) return false;
      if (stageFilter !== "All" && record.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        record.founderName.toLowerCase().includes(q) ||
        record.startupName.toLowerCase().includes(q) ||
        record.tagline.toLowerCase().includes(q) ||
        record.techStack.some((t) => t.toLowerCase().includes(q)) ||
        record.education.some((e) => e.school.toLowerCase().includes(q)) ||
        connections.some((c) => c.label.toLowerCase().includes(q))
      );
    });
  }, [rankedFounders, search, sectorFilter, cityFilter, stageFilter]);

  const inspectedMatch =
    rankedFounders.find((r) => r.record.id === inspectedFounderId) ?? filtered[0] ?? null;

  const handleBatchGenerate = () => {
    const targets = selectedIds.length > 0 ? selectedIds : filtered.slice(0, 5).map((r) => r.record.id);
    generateDrafts(targets);
    clearSelection();
    setActiveTab("messages");
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 pb-24 space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0032FF] mb-0.5">
            Step 2 · Find The Right Founders
          </p>
          <h1 className="font-editorial text-3xl text-[#14171C]">
            {filtered.length} Indian startup founders ranked for you
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => selectTopN(5)}
            className="text-xs px-3 py-2 rounded-xl bg-white border border-black/10 hover:border-[#0032FF]/40 font-medium text-[#14171C] transition cursor-pointer"
          >
            Select Top 5 Uncontacted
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
            <Mail className="w-3.5 h-3.5" /> View Drafts ({Object.keys(drafts).length})
          </button>
        </div>
      </div>

      {/* Centered Search + Filters */}
      <div className="rounded-2xl bg-white border border-black/8 p-3.5 flex flex-wrap items-center gap-3 shadow-2xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#14171C]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            aria-label="Search founders, startups, alma mater, or stack"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search founder, startup, IIT/BITS, tech stack, or connection..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#F3F5F8] text-sm focus:outline-none focus:ring-2 focus:ring-[#0032FF]/20"
          />
        </div>

        <select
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
      </div>

      {/* Main Content Area */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-black/8 p-10 text-center space-y-3 shadow-2xs">
          <p className="text-sm font-medium text-[#14171C]">
            No startups or founders match those filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSectorFilter("All");
              setCityFilter("All");
              setStageFilter("All");
            }}
            className="px-4 py-2 rounded-xl bg-[#E8EEFF] text-[#0032FF] text-xs font-semibold hover:bg-[#dbe4ff] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : mode === "table" ? (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 rounded-2xl bg-white border border-black/8 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/5 bg-[#FAFBFD] text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/50">
                    <th className="py-3 pl-4 pr-2 w-8"></th>
                    <th className="py-3 px-2 w-10">#</th>
                    <th className="py-3 px-3">Founder</th>
                    <th className="py-3 px-3">Startup</th>
                    <th className="py-3 px-3">City</th>
                    <th className="py-3 px-3">Connection</th>
                    <th className="py-3 pr-4 pl-2 text-right">Match</th>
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
                        <td className="py-3 px-2 font-mono text-xs text-[#14171C]/45">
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
                              <div className="text-[11px] text-[#14171C]/55">
                                {item.record.founderRole}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-[#14171C] text-sm">
                            {item.record.startupName}
                          </div>
                          <div className="text-[11px] text-[#14171C]/55">
                            {item.record.sector} · {item.record.ycBatch || item.record.stage}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#14171C]/70">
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
                          <span className="font-mono text-xs font-semibold text-[#0032FF] bg-[#E8EEFF] px-2 py-0.5 rounded-md">
                            {item.score}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Slide-Over Dossier */}
          <div className="lg:col-span-4 rounded-2xl bg-white border border-black/8 p-5 shadow-2xs lg:sticky lg:top-6 max-h-[82vh] overflow-y-auto">
            {inspectedMatch ? (
              <FounderDossier
                match={inspectedMatch}
                onDraftClick={() => {
                  generateDrafts([inspectedMatch.record.id]);
                  setActiveDraftId(inspectedMatch.record.id);
                  setActiveTab("messages");
                }}
                onVerifyMxClick={() => {
                  setInspectedFounderId(inspectedMatch.record.id);
                  setActiveTab("email-lab");
                }}
              />
            ) : (
              <div className="text-sm text-[#14171C]/55 py-12 text-center">
                Select a founder row to inspect their dossier.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Dossier Grid Mode */
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <div
              key={item.record.id}
              className="rounded-2xl bg-white border border-black/8 p-6 shadow-2xs"
            >
              <FounderDossier
                match={item}
                onDraftClick={() => {
                  generateDrafts([item.record.id]);
                  setActiveDraftId(item.record.id);
                  setActiveTab("messages");
                }}
                onVerifyMxClick={() => {
                  setInspectedFounderId(item.record.id);
                  setActiveTab("email-lab");
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Floating Batch Action Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-2xl bg-[#14171C] text-white px-4 sm:px-5 py-3 shadow-xl flex items-center gap-3 sm:gap-5 border border-white/10 max-w-[94vw]">
          <span className="text-sm font-medium">
            <span className="font-mono text-[#7aa2ff]">{selectedIds.length}</span> selected
          </span>
          <button
            type="button"
            onClick={clearSelection}
            className="inline-flex items-center gap-1 text-xs text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Clear selection
          </button>
          <button
            type="button"
            onClick={handleBatchGenerate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0032FF] hover:bg-[#1a47ff] text-xs font-semibold transition cursor-pointer"
          >
            Generate emails <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
