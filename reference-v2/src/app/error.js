"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorBoundary({ error, reset }) {
  useEffect(() => {
    console.error("Application error captured:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[#090b10] text-slate-100">
      <p className="text-xs font-mono uppercase tracking-widest text-red-400 mb-3">
        Application Error
      </p>
      <h1 className="text-2xl sm:text-3xl font-bold font-orbitron mb-3">
        Unable to Render Page
      </h1>
      <p className="text-slate-400 text-sm mb-8 max-w-sm leading-relaxed">
        An unexpected client error occurred. Reload the view or return to the homepage.
      </p>
      <div className="flex gap-3 justify-center">
        <button
          type="button"
          onClick={reset}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold font-orbitron rounded-lg text-xs tracking-wider transition-colors"
        >
          RETRY
        </button>
        <Link
          href="/"
          className="px-5 py-2.5 bg-white/5 border border-white/10 text-slate-300 font-semibold font-orbitron rounded-lg text-xs tracking-wider hover:text-white transition-colors"
        >
          HOME
        </Link>
      </div>
    </div>
  );
}
