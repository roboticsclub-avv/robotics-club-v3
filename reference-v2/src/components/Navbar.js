"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Navbar.module.css";
import { LiquidGlassCard } from "./ui/liquid-glass";
import ThemeSwitcher from "./ui/ThemeSwitcher";
import useAuth from "@/hooks/useAuth";
import { isStaffRole } from "@/utils/constants";
import ProfileDrawer from "@/components/profile/ProfileDrawer.jsx";

const NAV_ITEMS = [
  { label: "About", href: "/#about" },
  { label: "Team", href: "/#team" },
  { label: "Events", href: "/#events" },
  { label: "Requisition", href: "/#requisition" },
  { label: "Projects", href: "/#projects" },
  { label: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const pathname = usePathname();
  const { user, profile, isAuthenticated, isAdmin, logout } = useAuth();

  const isStaff = isAdmin || isStaffRole(profile?.role);

  const handleNavClick = (e, href) => {
    if (href.startsWith("/#") && pathname === "/") {
      e.preventDefault();
      const targetId = href.replace("/#", "");
      const elem = document.getElementById(targetId);
      if (elem) {
        if (window.lenis) {
          window.lenis.scrollTo(elem);
        } else {
          elem.scrollIntoView({ behavior: "smooth" });
        }
        if (window.history.pushState) {
          window.history.pushState(null, null, href.replace("/", ""));
        }
      }
    }
    setMobileOpen(false);
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <>
      <nav className={`${styles.navbar} ${scrolled ? styles.scrolled : ""}`} aria-label="Main navigation">
        <LiquidGlassCard
          className={styles.navbarBacking}
          blurIntensity="xl"
          borderRadius="20px"
          glowIntensity={scrolled ? "md" : "sm"}
          shadowIntensity="md"
          draggable={false}
        >
          <div className={styles.navContainer}>
            <Link href="/" className={styles.logo}>
              <div className={styles.logoIcon}>
                <Image
                  src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/media/logo.png`}
                  alt="Robotics Club Logo"
                  width={56}
                  height={56}
                  className={styles.logoImg}
                  priority
                />
              </div>
              <span>Robotics Club</span>
            </Link>

            <div className={styles.navLinks}>
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={styles.navLink}
                  onClick={(e) => handleNavClick(e, item.href)}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className={styles.navActions}>
              <ThemeSwitcher />

              {isAuthenticated ? (
                <div className="flex items-center gap-2.5">
                  {isStaff ? (
                    <Link href="/dashboard" className={styles.btnSecondary}>
                      Staff Portal
                    </Link>
                  ) : (
                    <Link href="/member" className={styles.btnSecondary}>
                      Member Hub
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowProfileModal(!showProfileModal)}
                    className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-card)] text-[var(--text-primary)] transition-all hover:scale-105 shadow-sm group"
                    title="View Profile, Settings, Logout & Hardware Status"
                  >
                    <div className="w-6 h-6 rounded-full overflow-hidden bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-[var(--accent-teal)] font-bold text-[10px] shrink-0">
                      {profile?.photoURL ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={profile.photoURL} alt={profile.name || "User"} className="w-full h-full object-cover" />
                      ) : (
                        <span>{profile?.name ? profile.name[0].toUpperCase() : "M"}</span>
                      )}
                    </div>

                    <span className="text-xs font-mono font-bold hidden md:inline truncate max-w-[90px]">
                      {profile?.name?.split(" ")[0] || "Profile"}
                    </span>

                    <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider bg-cyan-500/15 border border-cyan-500/35 text-[var(--accent-teal)]">
                      {profile?.role || (isAdmin ? "ADMIN" : "MEMBER")}
                    </span>
                  </button>
                </div>
              ) : (
                <>
                  <Link href="/login?mode=general" className={styles.btnSecondary}>
                    General Login
                  </Link>
                  <Link href="/join-us" className={styles.btnPrimary}>
                    Create Account
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              className={styles.hamburger}
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              <span className={styles.hamburgerLine} />
              <span className={styles.hamburgerLine} />
              <span className={styles.hamburgerLine} />
            </button>
          </div>
        </LiquidGlassCard>
      </nav>

      {/* Mobile menu overlay (z-index > navbar so close button is always reachable) */}
      <div
        className={`${styles.mobileMenu} ${mobileOpen ? styles.open : ""}`}
        role="dialog"
        aria-modal={mobileOpen ? "true" : undefined}
        aria-label="Mobile navigation"
      >
        <button
          type="button"
          className={styles.closeBtn}
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          ✕
        </button>

        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={styles.mobileLink}
            onClick={(e) => handleNavClick(e, item.href)}
          >
            {item.label}
          </Link>
        ))}

        <div className="pt-4 pb-2 flex items-center justify-between px-2">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">Appearance</span>
          <ThemeSwitcher />
        </div>

        {isAuthenticated ? (
          <div className="flex flex-col gap-3 pt-4 border-t border-[var(--border-card)] w-full">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setShowProfileModal(true);
              }}
              className="w-full min-h-[46px] px-4 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-card)] text-[var(--text-primary)] font-semibold text-sm transition-all flex items-center justify-between"
            >
              <span>Account &amp; Borrowed Hardware</span>
              <span className="text-xs font-mono uppercase text-[var(--accent-steel)]">
                {profile?.role || (isAdmin ? "ADMIN" : "MEMBER")}
              </span>
            </button>

            {isStaff ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="w-full min-h-[46px] rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-card)] text-[var(--text-primary)] font-semibold text-sm transition-all flex items-center justify-center"
              >
                Staff Portal
              </Link>
            ) : (
              <Link
                href="/member"
                onClick={() => setMobileOpen(false)}
                className="w-full min-h-[46px] rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-card)] text-[var(--text-primary)] font-semibold text-sm transition-all flex items-center justify-center"
              >
                Member Hub
              </Link>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                logout();
              }}
              className="w-full min-h-[44px] rounded-lg border border-red-500/25 text-xs text-red-400 font-mono font-semibold"
            >
              Sign Out ({profile?.name || user?.email?.split("@")[0]})
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 pt-4 border-t border-[var(--border-card)] w-full">
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/login?mode=general"
                onClick={() => setMobileOpen(false)}
                className="min-h-[46px] px-2 rounded-md bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-card)] text-[var(--text-primary)] font-orbitron font-semibold text-xs transition-all flex items-center justify-center text-center"
              >
                General Login
              </Link>
              <Link
                href="/login?mode=primary"
                onClick={() => setMobileOpen(false)}
                className="min-h-[46px] px-2 rounded-md bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-card)] text-[var(--text-secondary)] font-orbitron font-semibold text-xs transition-all flex items-center justify-center text-center"
              >
                Primary / Staff
              </Link>
            </div>
            <Link
              href="/join-us"
              onClick={() => setMobileOpen(false)}
              className={styles.btnPrimary}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              Create Account (General / Primary) →
            </Link>
          </div>
        )}
      </div>

      {/* Profile Drawer */}
      <ProfileDrawer
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
      />
    </>
  );
}
