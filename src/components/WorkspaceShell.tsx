"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Kanban,
  LayoutTemplate,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useOutreach, type WorkspaceTab } from "@/context/OutreachContext";
import { OnboardingPanel } from "./OnboardingPanel";
import { DirectoryView } from "./DirectoryView";
import { MessagesView } from "./MessagesView";
import { PipelineView } from "./PipelineView";
import { TemplateView } from "./TemplateView";
import { EmailLabView } from "./EmailLabView";

const NAV_ITEMS: {
  id: WorkspaceTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "onboarding", label: "Background & CV", shortLabel: "CV", icon: FileText },
  { id: "directory", label: "Founders Pool", shortLabel: "Founders", icon: Users },
  { id: "messages", label: "Messages", shortLabel: "Drafts", icon: Mail },
  { id: "pipeline", label: "Outreach Tracker", shortLabel: "Tracker", icon: Kanban },
  { id: "templates", label: "Templates", shortLabel: "Template", icon: LayoutTemplate },
  { id: "email-lab", label: "Email & MX Lab", shortLabel: "MX Lab", icon: Sparkles },
];

export function WorkspaceShell() {
  const { activeTab, setActiveTab, setViewMode, profile, drafts } = useOutreach();
  const [collapsed, setCollapsed] = useState(false);

  const draftCount = Object.values(drafts).filter((d) => d.status === "draft").length;
  const contactedCount = Object.values(drafts).filter(
    (d) => d.status === "contacted" || d.status === "replied" || d.status === "completed"
  ).length;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F3F5F8] text-[#14171C]">
      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-white border-b border-black/8 px-4 py-2.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setViewMode("landing")}
          className="flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF] rounded-lg"
          aria-label="Back to Sutra landing page"
        >
          <div className="w-7 h-7 rounded-lg bg-[#0032FF] text-white flex items-center justify-center font-editorial text-base font-medium">
            S
          </div>
          <span className="font-editorial text-xl text-[#14171C]">Sutra</span>
        </button>

        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
          <ShieldCheck className="w-3 h-3" /> Safe Sandbox
        </span>
      </header>

      {/* Desktop Left Rail */}
      <aside
        className={`hidden md:flex bg-white border-r border-black/8 flex-col justify-between transition-all duration-200 shrink-0 sticky top-0 h-screen ${
          collapsed ? "w-16" : "w-56"
        }`}
      >
        <div className="p-3 space-y-6">
          <div className="flex items-center justify-between px-1.5 pt-1">
            <button
              type="button"
              onClick={() => setViewMode("landing")}
              className="flex items-center gap-2 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF]"
              title="Back to overview"
              aria-label="Back to overview"
            >
              <div className="w-8 h-8 rounded-lg bg-[#0032FF] text-white flex items-center justify-center font-editorial text-lg font-medium shrink-0">
                S
              </div>
              {!collapsed && (
                <span className="font-editorial text-xl text-[#14171C]">Sutra</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="p-1 rounded-lg text-[#14171C]/65 hover:bg-[#F3F5F8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF]"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav aria-label="Workspace navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  title={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF] ${
                    active
                      ? "bg-[#E8EEFF] text-[#0032FF] font-semibold"
                      : "text-[#14171C]/75 hover:bg-[#F3F5F8] hover:text-[#14171C]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                  {!collapsed && item.id === "messages" && draftCount > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white text-[#0032FF]">
                      {draftCount}
                    </span>
                  )}
                  {!collapsed && item.id === "pipeline" && contactedCount > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                      {contactedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-black/5 space-y-2">
          {!collapsed && (
            <div className="rounded-xl bg-[#FAFBFD] border border-black/5 p-2.5 text-[11px] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" /> Safe Sandbox Active
              </div>
              <p className="text-[#14171C]/65 leading-snug">
                Real founders cannot be emailed. Test-sends go only to your inbox.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("onboarding")}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-[#F3F5F8] transition text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0032FF]"
            aria-label="Edit your background profile"
          >
            <div className="w-7 h-7 rounded-full bg-[#14171C] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
              {(profile.name || "U")[0].toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">
                  {profile.name || "Your Profile"}
                </div>
                <div className="text-[11px] text-[#14171C]/60 truncate">
                  {profile.college || "Setup profile"}
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-20 md:pb-6">
        {activeTab === "onboarding" && <OnboardingPanel />}
        {activeTab === "directory" && <DirectoryView />}
        {activeTab === "messages" && <MessagesView />}
        {activeTab === "pipeline" && <PipelineView />}
        {activeTab === "templates" && <TemplateView />}
        {activeTab === "email-lab" && <EmailLabView />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile workspace navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-black/10 px-1 py-1.5 grid grid-cols-6 gap-0.5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-medium transition cursor-pointer ${
                active ? "text-[#0032FF] bg-[#E8EEFF]" : "text-[#14171C]/65"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full px-0.5">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
