"use client";

import { useState, useEffect } from "react";
import styles from "./LoadingScreen.module.css";

export default function LoadingScreen({ onFinish }) {
  const [isExiting, setIsExiting] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const exitTimer = setTimeout(() => {
      setIsExiting(true);
      if (onFinish) onFinish();
    }, 450);

    const hideTimer = setTimeout(() => {
      setIsVisible(false);
    }, 850);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, [onFinish]);

  if (!isVisible) return null;

  return (
    <div
      className={`${styles.loadingOverlay} ${isExiting ? styles.loadingOverlayHidden : ""}`}
      style={{ backgroundColor: "#090b10" }}
    >
      <div className="flex flex-col items-center gap-2 text-center px-6">
        <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8DB8E3] font-semibold">
          Amrita Vishwa Vidyapeetham · Amaravati
        </span>
        <span className="font-orbitron text-xl sm:text-2xl font-bold tracking-wider text-slate-100">
          ROBOTICS CLUB
        </span>
      </div>
    </div>
  );
}
