"use client";

import React from "react";
import Link from "next/link";

export default function FormProgress({ currentStep, totalSteps }) {
  const percentage = ((currentStep - 1) / (totalSteps - 1)) * 100;

  return (
    <div
      className="w-full sticky top-0 z-20"
      style={{
        background: "var(--bg-secondary)",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      {/* Solid architectural progress bar */}
      <div className="w-full h-[2px] relative" style={{ background: "var(--border-subtle)" }}>
        <div
          className="h-full transition-all duration-500 ease-out"
          style={{
            width: `${percentage}%`,
            background: "var(--accent-orange)",
          }}
        />
      </div>

      {/* Step info row */}
      <div className="flex justify-between items-center px-4 sm:px-6 py-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="md:hidden text-xs font-orbitron font-bold tracking-wider hover:opacity-80 transition-opacity"
            style={{ color: "var(--text-primary)" }}
          >
            ← ROBOTICS CLUB
          </Link>
          <span
            className="hidden md:inline text-xs font-mono uppercase tracking-widest"
            style={{ color: "var(--text-muted)" }}
          >
            Primary Member Application
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
            Step
          </span>
          <span
            className="font-orbitron font-bold text-sm tabular-nums"
            style={{ color: "var(--accent-orange)" }}
          >
            {String(currentStep).padStart(2, "0")}
          </span>
          <span className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
            / {String(totalSteps).padStart(2, "0")}
          </span>
        </div>
      </div>
    </div>
  );
}
