"use client";

import React, { useState } from "react";
import AdminRoute from "@/components/auth/AdminRoute";
import useAuth from "@/hooks/useAuth";
import DashboardShell from "@/components/dashboard/DashboardShell";
import ApplicantsTab from "@/components/dashboard/ApplicantsTab";
import TeamTab from "@/components/dashboard/TeamTab";
import EventsTab from "@/components/dashboard/EventsTab";
import InventoryTab from "@/components/dashboard/InventoryTab";
import AllocationsTab from "@/components/dashboard/AllocationsTab";
import MeetingsTab from "@/components/dashboard/MeetingsTab";
import SettingsTab from "@/components/dashboard/SettingsTab";
import MediaTab from "@/components/dashboard/MediaTab";
import ProjectsTab from "@/components/dashboard/ProjectsTab";

const DASHBOARD_TABS = [
  { id: "applicants", roles: ["admin"] },
  { id: "team", roles: ["admin", "technical"] },
  { id: "projects", roles: ["admin", "technical", "it"] },
  { id: "events", roles: ["admin", "ops"] },
  { id: "media", roles: ["admin", "media"] },
  { id: "inventory", roles: ["admin", "data"] },
  { id: "allocations", roles: ["admin", "data"] },
  { id: "meetings", roles: ["admin", "secretary"] },
  { id: "settings", roles: ["admin"] }
];

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState("applicants");
  const [hasOpened, setHasOpened] = useState({
    applicants: true,
    team: true,
    projects: true,
    events: true,
    media: true,
    inventory: true,
    allocations: true,
    meetings: true,
    settings: true,
  });
  const { user, profile, logout } = useAuth();

  const userRole = profile?.role || "member";
  const adminEmail = profile?.email || user?.email || "Staff";

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setHasOpened((prev) => ({ ...prev, [tabId]: true }));
  };

  // Compute effective active tab for non-admin staff without cascading effect renders
  const allowedTabs = DASHBOARD_TABS.filter((t) => t.roles.includes(userRole));
  const effectiveTab =
    allowedTabs.length > 0 && !allowedTabs.some((t) => t.id === activeTab)
      ? allowedTabs[0].id
      : activeTab;

  return (
    <AdminRoute>
      <DashboardShell
        activeTab={effectiveTab}
        setActiveTab={handleSelectTab}
        adminEmail={adminEmail}
        onLogout={logout}
        userRole={userRole}
        profile={profile}
      >
        <div className={effectiveTab === "applicants" ? "" : "hidden"}>
          {allowedTabs.some((t) => t.id === "applicants") && hasOpened.applicants && <ApplicantsTab />}
        </div>
        <div className={effectiveTab === "team" ? "" : "hidden"}>
          {allowedTabs.some((t) => t.id === "team") && hasOpened.team && <TeamTab />}
        </div>
        <div className={effectiveTab === "projects" ? "" : "hidden"}>
          {allowedTabs.some((t) => t.id === "projects") && hasOpened.projects && <ProjectsTab />}
        </div>
        <div className={effectiveTab === "events" ? "" : "hidden"}>
          {allowedTabs.some((t) => t.id === "events") && hasOpened.events && <EventsTab />}
        </div>
        <div className={effectiveTab === "media" ? "" : "hidden"}>
          {allowedTabs.some((t) => t.id === "media") && hasOpened.media && <MediaTab />}
        </div>
        <div className={effectiveTab === "inventory" ? "" : "hidden"}>
          {allowedTabs.some((t) => t.id === "inventory") && hasOpened.inventory && <InventoryTab />}
        </div>
        <div className={effectiveTab === "allocations" ? "" : "hidden"}>
          {allowedTabs.some((t) => t.id === "allocations") && hasOpened.allocations && <AllocationsTab />}
        </div>
        <div className={effectiveTab === "meetings" ? "" : "hidden"}>
          {allowedTabs.some((t) => t.id === "meetings") && hasOpened.meetings && <MeetingsTab />}
        </div>
        <div className={effectiveTab === "settings" ? "" : "hidden"}>
          {allowedTabs.some((t) => t.id === "settings") && hasOpened.settings && <SettingsTab adminEmail={adminEmail} />}
        </div>
      </DashboardShell>
    </AdminRoute>
  );
}

