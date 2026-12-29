"use client";

import React from "react";
import Link from "next/link";

export default function DashboardHeader({
  activeTab,
  adminEmail,
  onLogout,
  toggleSidebar,
  userRole = "staff",
  adminTheme = "white",
  setAdminTheme,
}) {
  const titles = {
    applicants: "Recruitment Applications",
    team: "Team Directory",
    projects: "Projects Archive",
    events: "Events & Attendance",
    media: "Media & Gallery",
    inventory: "Hardware Inventory",
    allocations: "Requisitions & Lending",
    meetings: "Meetings & Points",
    settings: "Site Configuration",
  };

  const isWhite = adminTheme === "white";

  return (
    <header
      className={`flex justify-between items-center backdrop-blur-md border-b px-4 sm:px-6 py-3.5 sticky top-0 z-40 transition-colors ${
        isWhite
          ? "bg-white/95 border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          : "bg-[#0d1117]/90 border-white/[0.06]"
      }`}
    >
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={toggleSidebar}
          className={`md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border transition-colors ${
            isWhite
              ? "text-slate-700 border-slate-200 bg-slate-50 hover:bg-slate-100"
              : "text-gray-400 border-white/10 hover:text-white"
          }`}
          aria-label="Toggle Sidebar"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div>
          <h1
            className={`text-base sm:text-xl font-bold font-orbitron tracking-wide ${
              isWhite ? "text-slate-900" : "text-slate-100"
            }`}
          >
            {titles[activeTab] || "Staff Dashboard"}
          </h1>
          <p
            className={`text-[11px] font-mono hidden sm:block ${
              isWhite ? "text-slate-500" : "text-slate-500"
            }`}
          >
            Robotics Club · AVV Amaravati
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-4">
        {/* White / Dark Admin Theme Switcher */}
        {setAdminTheme && (
          <div
            role="group"
            aria-label="Admin appearance"
            className={`inline-flex items-center p-0.5 rounded-lg border text-[11px] font-mono font-bold ${
              isWhite
                ? "bg-slate-100 border-slate-200"
                : "bg-slate-900 border-white/10"
            }`}
          >
            <button
              type="button"
              onClick={() => setAdminTheme("white")}
              className={`min-h-[32px] px-2.5 py-1 rounded-md transition-all ${
                isWhite
                  ? "bg-white text-slate-900 shadow-sm border border-slate-200/80"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              White
            </button>
            <button
              type="button"
              onClick={() => setAdminTheme("dark")}
              className={`min-h-[32px] px-2.5 py-1 rounded-md transition-all ${
                !isWhite
                  ? "bg-[#8DB8E3] text-[#06101E] shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Dark
            </button>
          </div>
        )}

        <div className="hidden lg:flex items-center gap-3">
          <Link
            href="/"
            className={`flex items-center gap-1.5 border px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
              isWhite
                ? "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900"
                : "bg-white/[0.04] hover:bg-white/[0.08] border-white/10 hover:border-white/20 text-slate-300 hover:text-white"
            }`}
          >
            <span>Public Site ↗</span>
          </Link>
        </div>

        <div className="hidden sm:flex items-center gap-3">
          <div className="text-right hidden md:block">
            <p
              className={`text-xs font-semibold font-inter ${
                isWhite ? "text-slate-800" : "text-slate-200"
              }`}
            >
              {adminEmail || "Staff"}
            </p>
            <p
              className={`text-[10px] font-mono uppercase tracking-wider font-semibold ${
                isWhite ? "text-[#4B7EB3]" : "text-[#8DB8E3]"
              }`}
            >
              {userRole}
            </p>
          </div>
          <div
            className={`w-8 h-8 rounded-lg border flex items-center justify-center font-orbitron font-bold text-xs ${
              isWhite
                ? "bg-[#8DB8E3]/25 border-[#8DB8E3]/60 text-[#163352]"
                : "bg-slate-800 border-slate-700 text-slate-200"
            }`}
          >
            {adminEmail ? adminEmail[0].toUpperCase() : "S"}
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className={`min-h-[36px] text-xs border transition-colors font-mono font-semibold px-3 py-1.5 rounded-lg ${
            isWhite
              ? "bg-red-50 border-red-200 hover:bg-red-600 hover:text-white text-red-600"
              : "bg-red-950/20 border-red-500/30 hover:bg-red-600 hover:text-white text-red-400"
          }`}
        >
          Sign Out
        </button>
      </div>
    </header>
  );
}
