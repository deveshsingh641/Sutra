"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  FileText,
  Home,
  Kanban,
  LayoutTemplate,
  Mail,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { useOutreach, type WorkspaceTab } from "@/context/OutreachContext";
import { ModalDialog } from "./ModalDialog";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const TAB_ACTIONS: { id: WorkspaceTab; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Go to Overview", hint: "Workspace KPIs & activity", icon: Home },
  { id: "onboarding", label: "Go to Background & CV", hint: "Upload CV or edit profile", icon: FileText },
  { id: "directory", label: "Go to Founders Pool", hint: "Filter & inspect startups", icon: Users },
  { id: "messages", label: "Go to Messages", hint: "Review, edit & preview emails", icon: Mail },
  { id: "pipeline", label: "Go to Outreach Tracker", hint: "Table, board & follow-ups", icon: Kanban },
  { id: "templates", label: "Go to Templates", hint: "Customize template variables", icon: LayoutTemplate },
  { id: "email-lab", label: "Go to Email & MX Lab", hint: "Inspect DNS MX, SPF & DMARC", icon: Sparkles },
];

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const {
    rankedFounders,
    appMode,
    switchMode,
    setActiveTab,
    setInspectedFounderId,
    generateDrafts,
    setActiveDraftId,
    drafts,
    showToast,
  } = useOutreach();
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const matchingTabs = useMemo(() => {
    if (!q) return TAB_ACTIONS;
    return TAB_ACTIONS.filter(
      (t) => t.label.toLowerCase().includes(q) || t.hint.toLowerCase().includes(q)
    );
  }, [q]);

  const matchingFounders = useMemo(() => {
    const list = !q
      ? rankedFounders.slice(0, 6)
      : rankedFounders
          .filter(
            ({ record }) =>
              record.founderName.toLowerCase().includes(q) ||
              record.startupName.toLowerCase().includes(q) ||
              record.city.toLowerCase().includes(q) ||
              record.sector.toLowerCase().includes(q)
          )
          .slice(0, 8);
    return list;
  }, [rankedFounders, q]);

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      titleId="command-palette-title"
      title="Quick Jump"
      subtitle="Navigate tabs, toggle workspace mode, or search any startup founder."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#14171C]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="cmd-palette-search"
            name="commandQuery"
            data-autofocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search founders, startups, cities, or navigation tabs..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F3F5F8] border border-black/10 text-sm focus:outline-none focus:bg-white focus:border-[#0032FF]"
          />
        </div>

        {/* Navigation Section */}
        {matchingTabs.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/50 px-1">
              Workspace Screens
            </div>
            <div className="grid sm:grid-cols-2 gap-1.5">
              {matchingTabs.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      handleClose();
                    }}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-black/8 hover:border-[#0032FF]/40 hover:bg-[#FAFBFD] text-left transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-3.5 h-3.5 text-[#0032FF] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#14171C] truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-[#14171C]/55 truncate">{item.hint}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3 h-3 text-[#14171C]/35 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Mode Switch Quick Action */}
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#FAFBFD] border border-black/8">
          <div className="text-xs">
            <span className="font-semibold text-[#14171C]">
              {appMode === "demo" ? "Demo Mode Active" : "Clean Real Profile Active"}
            </span>
            <span className="text-[#14171C]/60 ml-1.5">
              Switch workspaces cleanly without cross-contamination.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const nextMode = appMode === "demo" ? "real" : "demo";
              switchMode(nextMode, "fullstack-ai");
              showToast(
                nextMode === "demo"
                  ? "Loaded isolated Demo Workspace."
                  : "Switched to Clean Real Profile.",
                "info"
              );
              handleClose();
            }}
            className="px-3 py-1.5 rounded-lg bg-[#14171C] text-white text-[11px] font-semibold hover:bg-black cursor-pointer shrink-0"
          >
            {appMode === "demo" ? "Switch to Real" : "Try Demo"}
          </button>
        </div>

        {/* Founder Search Results */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#14171C]/50 px-1">
            Founders ({matchingFounders.length})
          </div>
          {matchingFounders.length === 0 ? (
            <p className="text-xs text-[#14171C]/55 px-2 py-3">
              No founders match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {matchingFounders.map((m) => (
                <div
                  key={m.record.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-black/8 hover:border-[#0032FF]/35 bg-white"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-7 h-7 rounded-lg text-white text-[10px] font-semibold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: m.record.accentHue }}
                    >
                      {m.record.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#14171C] truncate">
                        {m.record.founderName} ·{" "}
                        <span className="text-[#0032FF]">{m.record.startupName}</span>
                      </div>
                      <div className="text-[11px] text-[#14171C]/60 truncate">
                        {m.record.sector} · {m.record.city}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!m.isProfileIncomplete && (
                      <span className="font-mono text-[11px] text-[#0032FF] bg-[#E8EEFF] px-1.5 py-0.5 rounded">
                        {m.score} pts
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedFounderId(m.record.id);
                        setActiveTab("directory");
                        handleClose();
                      }}
                      className="px-2 py-1 rounded-lg border border-black/10 text-[11px] font-medium hover:bg-[#F3F5F8] cursor-pointer"
                    >
                      Dossier
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const existing = drafts[m.record.id];
                        if (!existing) {
                          generateDrafts([m.record.id]);
                        } else {
                          setActiveDraftId(
                            m.record.id,
                            existing.status === "scheduled"
                              ? "scheduled"
                              : existing.status === "draft"
                                ? "draft"
                                : "contacted"
                          );
                        }
                        setActiveTab("messages");
                        handleClose();
                      }}
                      className="px-2 py-1 rounded-lg bg-[#0032FF] text-white text-[11px] font-semibold hover:bg-[#0028cc] cursor-pointer"
                    >
                      {drafts[m.record.id] ? "Open Draft" : "Draft"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
