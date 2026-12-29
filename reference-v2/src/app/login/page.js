"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import useAuth from "@/hooks/useAuth";
import { isStaffRole } from "@/utils/constants";
import ThemeSwitcher from "@/components/ui/ThemeSwitcher";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // View states: "login" | "forgot" | "reset"
  const [view, setView] = useState(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash || "";
      if (hash.includes("type=recovery") || hash.includes("recovery")) {
        return "reset";
      }
    }
    return "login";
  });
  const [resetEmail, setResetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Login Tier Mode: "general" (General Member Login) | "primary" (Primary Member & Staff Login)
  const [loginMode, setLoginMode] = useState("general");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const modeParam = params.get("mode");
      if (modeParam === "primary" || modeParam === "staff") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoginMode("primary");
      } else if (modeParam === "general") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoginMode("general");
      }
    }
  }, []);

  const { isAuthenticated, profile, loading, logout } = useAuth();
  const router = useRouter();

  // Redirect rules for authenticated users
  useEffect(() => {
    if (!loading && isAuthenticated && view === "login" && profile) {
      if (isStaffRole(profile.role)) {
        router.replace("/dashboard");
      } else if (profile.status === "accepted") {
        router.replace("/member");
      } else if (profile.status === "pending") {
        logout().then(() => {
          setIsSubmitting(false);
          setErrorMsg("Your Primary Member application is still PENDING review. For immediate lab access, use or register a General Member account.");
        });
      } else if (profile.status === "rejected") {
        logout().then(() => {
          setIsSubmitting(false);
          setErrorMsg("Access Denied: Your application was rejected.");
        });
      } else {
        router.replace("/");
      }
    }
  }, [isAuthenticated, profile, loading, router, logout, view]);

  // Listen for password recovery redirect
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setView("reset");
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setIsSubmitting(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
    } catch (err) {
      console.error("Login failure:", err);
      setErrorMsg(err.message || "Invalid email or password.");
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setIsSubmitting(true);

    try {
      const resetRedirectUrl = `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH || ""}/login`;
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail.trim(), {
        redirectTo: resetRedirectUrl,
      });
      if (error) throw error;
      setSuccessMsg("Password reset link sent! Check your email inbox.");
      setResetEmail("");
    } catch (err) {
      console.error("Forgot password failure:", err);
      setErrorMsg(err.message || "Failed to trigger recovery email.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    if (newPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }
    setIsSubmitting(true);

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setSuccessMsg("Password successfully reset! You can now log in.");
      setView("login");
      setNewPassword("");
    } catch (err) {
      console.error("Reset password failure:", err);
      setErrorMsg(err.message || "Failed to update password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-secondary)] font-mono text-sm">
        Checking session...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[var(--bg-primary)] text-[var(--text-primary)] font-inter relative">
      <div className="fixed top-4 right-4 z-30">
        <ThemeSwitcher />
      </div>
      <div className="w-full max-w-md p-6 sm:p-8 bg-[var(--bg-card)] border-[1.5px] border-[var(--border-card)] rounded-lg shadow-[4px_4px_0px_var(--border-card)]">
        {/* View: LOGIN */}
        {view === "login" && (
          <>
            {/* 2-Tab Member Mode Switcher: General Member Login vs Primary / Staff */}
            <div
              role="tablist"
              aria-label="Choose member login type"
              className="grid grid-cols-2 gap-1.5 p-1 mb-6 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-card)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={loginMode === "general"}
                onClick={() => {
                  setLoginMode("general");
                  setErrorMsg("");
                }}
                className={`min-h-[42px] px-2 py-2 rounded font-orbitron text-xs font-bold tracking-wide transition-all ${
                  loginMode === "general"
                    ? "bg-[var(--accent-orange)] text-white shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                General Member
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={loginMode === "primary"}
                onClick={() => {
                  setLoginMode("primary");
                  setErrorMsg("");
                }}
                className={`min-h-[42px] px-2 py-2 rounded font-orbitron text-xs font-bold tracking-wide transition-all ${
                  loginMode === "primary"
                    ? "bg-[var(--accent-orange)] text-white shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Primary &amp; Staff
              </button>
            </div>

            <div className="text-center mb-6">
              <span
                className="inline-block font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 rounded font-extrabold mb-3 border"
                style={
                  loginMode === "general"
                    ? {
                        background: "var(--accent-volt)",
                        color: "var(--accent-volt-ink)",
                        borderColor: "var(--accent-volt-ink)",
                      }
                    : {
                        background: "var(--accent-orange-glow)",
                        color: "var(--accent-orange)",
                        borderColor: "var(--border-card)",
                      }
                }
              >
                {loginMode === "general" ? "TIER 01 · CAMPUS ACCESS" : "TIER 02 · R&D ROSTER & STAFF"}
              </span>
              <h1 className="text-2xl font-bold font-orbitron text-[var(--text-primary)] tracking-tight">
                {loginMode === "general" ? "General Member Login" : "Primary & Staff Sign In"}
              </h1>
              <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                {loginMode === "general"
                  ? "Instant sign-in for registered AVV students — request lab hardware, track borrows & join workshops."
                  : "Portal access for approved Primary Members, technical leads, and club administrators."}
              </p>
            </div>

            {errorMsg && (
              <div role="alert" className="mb-6 p-3 bg-red-500/10 border border-red-500/25 rounded-lg text-red-500 text-xs sm:text-sm font-mono text-center">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div role="status" className="mb-6 p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-lg text-emerald-500 text-xs sm:text-sm font-mono text-center">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1.5 font-semibold">
                  Email Address <span className="text-[var(--accent-orange)]">*</span>
                </label>
                <input
                  type="email"
                  id="email"
                  required
                  autoComplete="email"
                  disabled={isSubmitting}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] transition-colors placeholder-[var(--text-muted)] text-base font-mono"
                  placeholder="av.sc.u4aie24001@av.students.amrita.edu"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label htmlFor="password" className="block text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] font-semibold">
                    Password <span className="text-[var(--accent-orange)]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setView("forgot");
                      setErrorMsg("");
                      setSuccessMsg("");
                    }}
                    className="min-h-[32px] text-xs text-[var(--accent-steel)] hover:underline focus:outline-none font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    required
                    minLength={6}
                    autoComplete="current-password"
                    disabled={isSubmitting}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 pr-12 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] transition-colors placeholder-[var(--text-muted)] text-base font-mono"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.046 10.046 0 012.122-.063c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] bg-[var(--accent-orange)] hover:brightness-105 disabled:opacity-50 text-white font-bold font-orbitron py-3 rounded-md border-[1.5px] border-[var(--text-primary)] shadow-[2px_2px_0px_var(--text-primary)] transition-all text-xs sm:text-sm uppercase tracking-wider"
              >
                {isSubmitting
                  ? "Signing In..."
                  : loginMode === "general"
                  ? "Sign In as General Member →"
                  : "Sign In to Lab Portal →"}
              </button>
            </form>
          </>
        )}

        {/* View: FORGOT PASSWORD */}
        {view === "forgot" && (
          <>
            <div className="text-center mb-7">
              <p className="text-[var(--accent-orange)] font-mono text-xs uppercase tracking-widest mb-2 font-semibold">
                Account Recovery
              </p>
              <h1 className="text-2xl font-bold font-orbitron text-[var(--text-primary)]">
                Reset Password
              </h1>
            </div>

            {errorMsg && (
              <div role="alert" className="mb-6 p-3 bg-red-500/10 border border-red-500/25 rounded-lg text-red-500 text-xs sm:text-sm font-mono text-center">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div role="status" className="mb-6 p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-lg text-emerald-500 text-xs sm:text-sm font-mono text-center">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleForgotPassword} className="space-y-5">
              <div>
                <label htmlFor="resetEmail" className="block text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1.5 font-semibold">
                  Email Address <span className="text-[var(--accent-orange)]">*</span>
                </label>
                <input
                  type="email"
                  id="resetEmail"
                  required
                  disabled={isSubmitting}
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] transition-colors placeholder-[var(--text-muted)] text-base font-mono"
                  placeholder="av.sc.u4aie24001@av.students.amrita.edu"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[46px] bg-[var(--accent-steel)] hover:brightness-105 disabled:opacity-50 text-white font-semibold font-orbitron py-3 rounded-lg transition-all text-xs sm:text-sm uppercase tracking-wider"
              >
                {isSubmitting ? "Sending Reset Link..." : "Send Reset Link"}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setView("login");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="min-h-[40px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs underline focus:outline-none font-mono"
                >
                  ← Back to Sign In
                </button>
              </div>
            </form>
          </>
        )}

        {/* View: RESET PASSWORD */}
        {view === "reset" && (
          <>
            <div className="text-center mb-7">
              <p className="text-[var(--accent-orange)] font-mono text-xs uppercase tracking-widest mb-2 font-semibold">
                Account Security
              </p>
              <h1 className="text-2xl font-bold font-orbitron text-[var(--text-primary)]">
                Set New Password
              </h1>
            </div>

            {errorMsg && (
              <div role="alert" className="mb-6 p-3 bg-red-500/10 border border-red-500/25 rounded-lg text-red-500 text-xs sm:text-sm font-mono text-center">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-5">
              <div>
                <label htmlFor="newPassword" className="block text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1.5 font-semibold">
                  New Password (min 6 characters) <span className="text-[var(--accent-orange)]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    id="newPassword"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    disabled={isSubmitting}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 pr-12 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] transition-colors placeholder-[var(--text-muted)] text-base font-mono"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors focus:outline-none"
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                    title={showNewPassword ? "Hide password" : "Show password"}
                  >
                    {showNewPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.046 10.046 0 012.122-.063c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[46px] bg-[var(--accent-steel)] hover:brightness-105 disabled:opacity-50 text-white font-semibold font-orbitron py-3 rounded-lg transition-all text-xs sm:text-sm uppercase tracking-wider"
              >
                {isSubmitting ? "Updating Password..." : "Update Password"}
              </button>
            </form>
          </>
        )}

        <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] text-center text-xs sm:text-sm text-[var(--text-secondary)] space-y-2.5">
          {view === "login" && (
            loginMode === "general" ? (
              <p>
                New student?{" "}
                <Link href="/join-us?tier=general" className="text-[var(--accent-orange)] hover:underline font-bold">
                  Create General Member Account →
                </Link>
              </p>
            ) : (
              <p>
                Joining the engineering roster?{" "}
                <Link href="/join-us?tier=primary" className="text-[var(--accent-orange)] hover:underline font-bold">
                  Apply as Primary Member →
                </Link>
              </p>
            )
          )}
          <p className="flex items-center justify-center gap-3 font-mono text-xs">
            <Link href="/" className="min-h-[36px] inline-flex items-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
              ← Back to Home
            </Link>
            <span className="text-[var(--text-muted)]">·</span>
            <Link href="/join-us" className="min-h-[36px] inline-flex items-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
              All Tiers
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
