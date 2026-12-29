"use client";

import React from "react";
import Link from "next/link";

export default function SuccessScreen() {
  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: "var(--bg-primary)" }}
    >
      <div className="relative z-10 flex flex-col items-center text-center p-10 max-w-md w-full mx-auto rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)]">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-8 h-8">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <div className="px-3 py-1 rounded mb-4 text-[11px] font-mono font-bold uppercase tracking-wider bg-[var(--accent-orange-glow)] border border-[var(--border-card)] text-[var(--accent-orange)]">
          Primary Member Application
        </div>

        <h2
          className="text-2xl md:text-3xl font-bold font-orbitron mb-3 leading-tight"
          style={{ color: "var(--text-primary)" }}
        >
          Under Review
        </h2>

        <p
          className="text-sm leading-relaxed mb-8 font-inter"
          style={{ color: "var(--text-secondary)" }}
        >
          Your Primary Member application has been recorded. Once reviewed and approved by club leads, sign in to access Primary Member privileges.
        </p>

        <div className="flex flex-col gap-3 w-full">
          <Link
            href="/login?mode=primary"
            className="w-full min-h-[46px] flex items-center justify-center font-semibold font-orbitron py-3 rounded-md text-center text-xs tracking-wider uppercase bg-[var(--accent-orange)] hover:brightness-105 text-white border border-[var(--text-primary)] shadow-[2px_2px_0px_var(--text-primary)] transition-all"
          >
            Go to Primary Member Login →
          </Link>
          <Link
            href="/"
            className="text-xs font-mono transition-colors hover:opacity-80 pt-1"
            style={{ color: "var(--text-muted)" }}
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
