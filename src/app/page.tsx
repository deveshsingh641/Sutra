"use client";

import React from "react";
import { OutreachProvider, useOutreach } from "@/context/OutreachContext";
import { LandingView } from "@/components/LandingView";
import { WorkspaceShell } from "@/components/WorkspaceShell";

function AppContent() {
  const { viewMode } = useOutreach();
  return viewMode === "landing" ? <LandingView /> : <WorkspaceShell />;
}

export default function HomePage() {
  return (
    <OutreachProvider>
      <AppContent />
    </OutreachProvider>
  );
}
