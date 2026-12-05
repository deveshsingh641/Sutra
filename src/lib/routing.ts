export const VALID_WORKSPACE_TABS = [
  "overview",
  "onboarding",
  "directory",
  "messages",
  "pipeline",
  "templates",
  "email-lab",
] as const;

export type WorkspaceTab = (typeof VALID_WORKSPACE_TABS)[number];
export type RootViewMode = "landing" | "workspace";

const TAB_SET = new Set<string>(VALID_WORKSPACE_TABS);

export function parseWorkspaceRoute(search: string): {
  viewMode: RootViewMode;
  activeTab: WorkspaceTab;
} {
  const clean = search.startsWith("?") ? search.slice(1) : search;
  const params = new URLSearchParams(clean);
  const rawView = params.get("view");
  const rawTab = params.get("tab");

  const viewMode: RootViewMode = rawView === "workspace" ? "workspace" : "landing";
  const activeTab: WorkspaceTab =
    rawTab && TAB_SET.has(rawTab) ? (rawTab as WorkspaceTab) : "overview";

  return { viewMode, activeTab };
}

export function buildWorkspaceSearch(
  viewMode: RootViewMode,
  activeTab: WorkspaceTab
): string {
  if (viewMode === "landing") return "";
  const params = new URLSearchParams();
  params.set("view", "workspace");
  params.set("tab", TAB_SET.has(activeTab) ? activeTab : "overview");
  return `?${params.toString()}`;
}
