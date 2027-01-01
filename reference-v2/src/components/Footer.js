"use client";

import Image from "next/image";
import Link from "next/link";
import styles from "./Footer.module.css";
import useAuth from "@/hooks/useAuth";
import { isStaffRole } from "@/utils/constants";

export default function Footer() {
  const { isAuthenticated, isAdmin, profile } = useAuth();
  const isStaff = isAdmin || isStaffRole(profile?.role);
  return (
    <footer className={styles.footer} id="contact">
      <div className="container">
        <div className={styles.footerGrid}>
          <div className={styles.footerBrand}>
            <div className={styles.footerLogo}>
              <Image
                src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/media/logo.png`}
                alt="Robotics Club Logo"
                width={32}
                height={32}
                className={styles.footerLogoIcon}
              />
              Robotics Club · AVV
            </div>
            <p className={styles.footerDescription}>
              Robotics and Autonomous Systems Lab at Amrita Vishwa Vidyapeetham, Amaravati Campus.
            </p>
            <div className={styles.socialLinks}>
              <a
                href="mailto:roboticsclub@av.amrita.edu"
                className={styles.socialIcon}
                aria-label="Email Robotics Club"
                title="roboticsclub@av.amrita.edu"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </a>
              <a
                href="https://www.amrita.edu/campus/amaravati/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialIcon}
                aria-label="Amrita Amaravati Campus"
                title="Amrita Amaravati Campus"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </a>
            </div>
          </div>

          <div className={styles.footerColumn}>
            <div className={styles.footerColumnTitle}>Navigation</div>
            <Link href="/#about" className={styles.footerLink}>Research Tracks</Link>
            <Link href="/#team" className={styles.footerLink}>Faculty &amp; Team</Link>
            <Link href="/#events" className={styles.footerLink}>Workshops &amp; Events</Link>
            <Link href="/#requisition" className={styles.footerLink}>Lab Requisition</Link>
            <Link href="/#projects" className={styles.footerLink}>Builds &amp; Prototypes</Link>
          </div>

          <div className={styles.footerColumn}>
            <div className={styles.footerColumnTitle}>Lab &amp; Portals</div>
            <a href="mailto:roboticsclub@av.amrita.edu" className={styles.footerLink}>
              roboticsclub@av.amrita.edu
            </a>
            <span className={styles.footerLink} style={{ cursor: "default" }}>
              Room 609, A-Block — Amaravati Campus
            </span>
            {isAuthenticated ? (
              <>
                <Link href={isStaff ? "/dashboard" : "/member"} className={styles.footerLink}>
                  {isStaff ? "Staff Portal" : "Member Hub"}
                </Link>
                <Link href="/requisition" className={styles.footerLink}>
                  Hardware Requisition
                </Link>
              </>
            ) : (
              <>
                <Link href="/login?mode=general" className={styles.footerLink}>General Member Login</Link>
                <Link href="/login?mode=primary" className={styles.footerLink}>Primary &amp; Staff Login</Link>
                <Link href="/join-us" className={styles.footerLink}>Create Account (General / Primary)</Link>
              </>
            )}
          </div>
        </div>

        <div className={styles.footerBottom}>
          <div className={styles.copyright}>
            &copy; {new Date().getFullYear()} Robotics Club, Amrita Vishwa Vidyapeetham (Amaravati).
          </div>
          <div className={styles.footerBottomLinks}>
            <Link href="/#about" className={styles.footerBottomLink}>Disciplines</Link>
            <Link href="/#requisition" className={styles.footerBottomLink}>Equipment Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
