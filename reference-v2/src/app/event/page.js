"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { isSafeExternalUrl } from "@/utils/constants";

function EventDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    const fetchEvent = async () => {
      if (!id) {
        if (active) {
          setError("No event ID provided.");
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const { data, error: dbErr } = await supabase
          .from("events")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (!active) return;

        if (dbErr) {
          setError("Event not found or invalid event identifier.");
        } else if (!data) {
          setError("Event not found.");
        } else {
          setEvent(data);
        }
      } catch (err) {
        console.error("Error fetching event:", err);
        if (active) setError("Failed to load event details.");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchEvent();

    return () => {
      active = false;
    };
  }, [id]);

  const formatEventDate = (dateString, comingSoon) => {
    if (comingSoon || !dateString) return "Coming Soon";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Date TBD";
      return date.toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "Date TBD";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[var(--accent-steel)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-[var(--text-secondary)] font-mono text-xs">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-primary)] p-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-500 mb-4">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold font-orbitron text-[var(--text-primary)] mb-2">Event Not Found</h1>
        <p className="text-[var(--text-secondary)] font-mono text-sm mb-8">{error || "Unable to locate event."}</p>
        <Link
          href="/#events"
          className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 bg-[var(--accent-orange)] hover:brightness-105 text-white font-orbitron font-semibold text-xs rounded-lg tracking-wider transition-all"
        >
          ← Back to Events
        </Link>
      </div>
    );
  }

  const formattedDate = formatEventDate(event.date, event.comingSoon);
  const validRegistrationUrl = isSafeExternalUrl(event.link) ? event.link.trim() : null;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Hero Banner */}
      <div className="relative w-full h-[42vh] sm:h-[48vh] min-h-[260px] bg-[var(--bg-secondary)] overflow-hidden">
        {event.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.image}
            alt={event.title}
            className="w-full h-full object-cover opacity-75"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[var(--bg-secondary)]">
            <svg className="w-20 h-20 text-[var(--text-muted)]/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}

        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(to top, var(--bg-primary) 0%, transparent 75%)",
          }}
        />

        <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-10">
          <Link
            href="/#events"
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 bg-[var(--bg-card)] border border-[var(--border-card)] text-[var(--text-primary)] text-xs font-orbitron font-semibold rounded-lg hover:bg-[var(--bg-card-hover)] transition-colors"
          >
            ← Events
          </Link>
        </div>

        {event.comingSoon && (
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10">
            <span className="px-3 py-1.5 bg-[var(--accent-orange)] text-white font-mono font-semibold text-[10px] rounded tracking-widest uppercase">
              Date TBD
            </span>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-20 -mt-12 sm:-mt-16 relative z-10 space-y-5">
        <div className="bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl p-5 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-orbitron font-bold text-[var(--text-primary)] leading-tight mb-4">
            {event.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-[var(--accent-steel)] font-mono">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className={event.comingSoon ? "text-[var(--accent-orange)] font-bold" : ""}>{formattedDate}</span>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-mono font-semibold uppercase tracking-wider border ${
                event.comingSoon
                  ? "bg-[var(--accent-orange-glow)] text-[var(--accent-orange)] border-[var(--border-card)]"
                  : "bg-emerald-500/10 text-emerald-500 border-emerald-500/25"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${event.comingSoon ? "bg-[var(--accent-orange)]" : "bg-emerald-500"}`} />
              {event.comingSoon ? "Upcoming" : "Open"}
            </div>
          </div>
        </div>

        <div className="bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl p-5 sm:p-8">
          <h2 className="text-xs font-mono font-semibold text-[var(--accent-orange)] tracking-widest uppercase mb-3">
            Event Overview
          </h2>
          <p className="text-[var(--text-secondary)] leading-relaxed text-sm sm:text-base whitespace-pre-line font-inter">
            {event.description || "No description available for this event."}
          </p>
        </div>

        <div className="bg-[var(--bg-card)] border border-[var(--border-card)] rounded-xl p-5 sm:p-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-5">
          <div>
            <h2 className="text-xs font-mono font-semibold text-[var(--text-muted)] tracking-widest uppercase mb-1">
              Registration
            </h2>
            {event.comingSoon ? (
              <p className="text-[var(--text-secondary)] text-sm font-inter">Registration opens when dates are finalized.</p>
            ) : validRegistrationUrl ? (
              <p className="text-[var(--text-secondary)] text-sm font-inter">Register externally to reserve a participant slot.</p>
            ) : (
              <p className="text-[var(--text-muted)] text-sm font-inter">No external registration link attached.</p>
            )}
          </div>

          {validRegistrationUrl && !event.comingSoon ? (
            <a
              href={validRegistrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto min-h-[46px] shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 bg-[var(--accent-orange)] hover:brightness-105 text-white font-orbitron font-semibold text-xs rounded-lg tracking-wider transition-all"
            >
              Register Now
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          ) : (
            <button
              disabled
              className="w-full sm:w-auto min-h-[46px] shrink-0 px-6 py-3 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-muted)] font-orbitron font-semibold text-xs rounded-lg tracking-wider cursor-not-allowed"
            >
              {event.comingSoon ? "Registration Pending" : "Closed"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EventPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
          <div className="w-8 h-8 border-2 border-[var(--accent-steel)] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <EventDetailContent />
    </Suspense>
  );
}
