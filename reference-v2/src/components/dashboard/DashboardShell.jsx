"use client";

import React, { useState, useEffect } from "react";
import DashboardSidebar from "./DashboardSidebar";
import DashboardHeader from "./DashboardHeader";

const ADMIN_THEME_KEY = "rc-admin-theme";

export default function DashboardShell({ activeTab, setActiveTab, adminEmail, onLogout, userRole = "admin", profile, children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [adminTheme, setAdminTheme] = useState("white");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ADMIN_THEME_KEY);
      if (saved === "white" || saved === "dark") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAdminTheme(saved);
      }
    } catch {
      // ignore storage restriction
    }
  }, []);

  const handleSetAdminTheme = (nextTheme) => {
    setAdminTheme(nextTheme);
    try {
      localStorage.setItem(ADMIN_THEME_KEY, nextTheme);
    } catch {
      // ignore storage restriction
    }
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const isSynthetic = profile?._synthetic && !bannerDismissed;
  const isWhite = adminTheme === "white";

  return (
    <div
      className={`min-h-screen flex flex-col font-inter transition-colors duration-200 ${
        isWhite
          ? "admin-theme-white bg-[#f8fafc] text-[#0f172a]"
          : "admin-theme-dark bg-[#0a0a0c] text-[#f5f5f5]"
      }`}
    >
      {/* Synthetic profile warning banner */}
      {isSynthetic && (
        <div
          className={`border-b px-4 py-2.5 flex items-center justify-between gap-4 text-xs font-mono ${
            isWhite
              ? "bg-amber-50 border-amber-300 text-amber-900"
              : "bg-amber-900/40 border-amber-500/30 text-amber-300"
          }`}
        >
          <span>
            <strong>No Supabase profile found</strong> for your account. You are using a temporary admin profile.
            Create a row in the <code className="px-1 py-0.5 rounded bg-black/10">users</code> table with <code className="px-1 py-0.5 rounded bg-black/10">uid = {profile?.uid}</code> and set your <code className="px-1 py-0.5 rounded bg-black/10">role</code> to persist access.
          </span>
          <button
            onClick={() => setBannerDismissed(true)}
            className="shrink-0 px-2 py-1 rounded hover:bg-amber-500/20 transition-colors font-semibold"
          >
            ✕ Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-1 relative overflow-hidden">
        {/* Responsive Sidebar */}
        <DashboardSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isOpen={isSidebarOpen}
          toggleSidebar={toggleSidebar}
          userRole={userRole}
          isWhite={isWhite}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <DashboardHeader
            activeTab={activeTab}
            adminEmail={adminEmail}
            onLogout={onLogout}
            toggleSidebar={toggleSidebar}
            userRole={userRole}
            adminTheme={adminTheme}
            setAdminTheme={handleSetAdminTheme}
          />
          
          <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

