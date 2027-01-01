
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "./Hero.module.css";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import TextAnimation from "./ui/scroll-text";
import GlitchTypewriter from "./ui/GlitchTypewriter";
import Link from "next/link";
import useTheme from "@/hooks/useTheme";
import useAuth from "@/hooks/useAuth";
import { isStaffRole } from "@/utils/constants";

// 1. Spline Error Boundary to catch any WebGL/GPU compilation crashes on older devices
class SplineErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Spline 3D render crash caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Lazy load spline to improve performance on main thread
// When loading or when WebGL falls back, show the Static Robot Placeholder Image
const Spline = dynamic(() => import("@splinetool/react-spline"), {
  ssr: false,
  loading: () => <RobotPlaceholder />,
});

function RobotPlaceholder() {
  return (
    <div className={styles.placeholderContainer}>
      <div className={styles.placeholderGlow} />
    </div>
  );
}

function isWebGLSupported() {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch (e) {
    return false;
  }
}



export default function Hero({ isReady }) {
  const [isRecruiting, setIsRecruiting] = useState(true);
  const [inView, setInView] = useState(true);
  const [deviceType, setDeviceType] = useState("desktop"); // "desktop" | "tablet" | "mobile"
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [hasBeenViewed, setHasBeenViewed] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [splineApp, setSplineApp] = useState(null);
  const { currentTheme } = useTheme();
  const { isAuthenticated, isAdmin, profile } = useAuth();
  const isStaff = isAdmin || isStaffRole(profile?.role);
  const themeRef = useRef(currentTheme);

  const applySplineTheme = useCallback((app, themeName) => {
    if (!app) return;
    try {
      if (typeof app.setBackgroundColor === "function") {
        app.setBackgroundColor("transparent");
      }

      const welcomeText =
        app.findObjectById?.("228469a3-9b89-4fbe-8711-acb769933bc4") ||
        app.findObjectByName?.("Text 2");
      const clubText =
        app.findObjectById?.("408c0c85-9778-4379-8614-dc9f347bcacb") ||
        app.findObjectByName?.("Text");
      const keyLight =
        app.findObjectById?.("439da668-45ed-48c3-9283-4c42710b6a39") ||
        app.findObjectByName?.("Point Light");

      if (themeName === "theme-aurora") {
        if (welcomeText) welcomeText.color = "#3E78AA";
        if (clubText) clubText.color = "#1E293B";
        if (keyLight) {
          keyLight.color = "#FFFFFF";
          keyLight.intensity = 5.2;
        }
      } else if (themeName === "theme-deepspace") {
        if (welcomeText) welcomeText.color = "#8DB8E3";
        if (clubText) clubText.color = "#E2E8F0";
        if (keyLight) {
          keyLight.color = "#DCEBFA";
          keyLight.intensity = 8.2;
        }
      } else {
        if (welcomeText) welcomeText.color = "#8DB8E3";
        if (clubText) clubText.color = "#E6F0FA";
        if (keyLight) {
          keyLight.color = "#DCEBFA";
          keyLight.intensity = 8.0;
        }
      }

      if (typeof app.requestRender === "function") {
        app.requestRender();
      }
    } catch (err) {
      console.warn("Spline theme sync skipped:", err);
    }
  }, []);

  const applyFraming = (app) => {
    if (!app || !app._camera) return;
    const w = window.innerWidth;
    const targetZoom = w <= 480 ? 0.78 : w <= 768 ? 0.92 : w <= 1100 ? 1.2 : 1.32;
    app._camera.zoom = targetZoom;
    if (typeof app._camera.updateProjectionMatrix === "function") {
      app._camera.updateProjectionMatrix();
    }
  };

  const handleSplineLoad = (app) => {
    setSplineApp(app);
    if (typeof window !== "undefined") {
      window._spline = app;
    }
    applyFraming(app);
    applySplineTheme(app, themeRef.current);
    setTimeout(() => {
      applyFraming(app);
      applySplineTheme(app, themeRef.current);
    }, 150);
    setTimeout(() => applyFraming(app), 500);
    setTimeout(() => applyFraming(app), 1000);
  };

  useEffect(() => {
    themeRef.current = currentTheme;
    if (!splineApp) return;
    applySplineTheme(splineApp, currentTheme);
  }, [splineApp, currentTheme, applySplineTheme]);

  useEffect(() => {
    if (!splineApp) return;
    const onResize = () => applyFraming(splineApp);
    window.addEventListener("resize", onResize);

    const getCanvas = () =>
      document.querySelector(`.${styles.splineWrapper} canvas`);

    let canvas = getCanvas();

    const forwardPointerEvent = (type, clientX, clientY, buttons = 0) => {
      if (!canvas) canvas = getCanvas();
      if (!canvas) return;
      const pe = new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX,
        clientY,
        pointerId: 1,
        pointerType: "touch",
        isPrimary: true,
        button: buttons > 0 ? 0 : -1,
        buttons,
      });
      canvas.dispatchEvent(pe);
    };

    const handleTouchMove = (e) => {
      if (!e.touches || e.touches.length === 0) return;
      const t = e.touches[0];
      forwardPointerEvent("pointermove", t.clientX, t.clientY, 1);
    };

    const handleTouchStart = (e) => {
      if (!e.touches || e.touches.length === 0) return;
      const t = e.touches[0];
      forwardPointerEvent("pointerdown", t.clientX, t.clientY, 1);
      forwardPointerEvent("pointermove", t.clientX, t.clientY, 1);
    };

    const handleTouchEnd = (e) => {
      const changed = e.changedTouches?.[0];
      const clientX = changed ? changed.clientX : 0;
      const clientY = changed ? changed.clientY : 0;
      forwardPointerEvent("pointerup", clientX, clientY, 0);
    };

    // Gyroscope tracking for natural head movement when tilting mobile phone
    let lastOrientationTime = 0;
    const handleOrientation = (e) => {
      const now = performance.now();
      if (now - lastOrientationTime < 30) return; // ~30fps throttle
      lastOrientationTime = now;

      if (e.gamma === null || e.beta === null) return;
      if (!canvas) canvas = getCanvas();
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const normX = Math.max(-1, Math.min(1, e.gamma / 25));
      const normY = Math.max(-1, Math.min(1, (e.beta - 45) / 25));

      const clientX = rect.left + rect.width * (0.5 + normX * 0.45);
      const clientY = rect.top + rect.height * (0.5 + normY * 0.45);

      forwardPointerEvent("pointermove", clientX, clientY, 0);
    };

    const wrapperEl = document.querySelector(`.${styles.splineWrapper}`);
    const targetEl = wrapperEl || window;

    targetEl.addEventListener("touchstart", handleTouchStart, { passive: true });
    targetEl.addEventListener("touchmove", handleTouchMove, { passive: true });
    targetEl.addEventListener("touchend", handleTouchEnd, { passive: true });

    if (typeof window !== "undefined" && window.DeviceOrientationEvent) {
      window.addEventListener("deviceorientation", handleOrientation, { passive: true });
    }

    return () => {
      window.removeEventListener("resize", onResize);
      targetEl.removeEventListener("touchstart", handleTouchStart);
      targetEl.removeEventListener("touchmove", handleTouchMove);
      targetEl.removeEventListener("touchend", handleTouchEnd);
      if (typeof window !== "undefined" && window.DeviceOrientationEvent) {
        window.removeEventListener("deviceorientation", handleOrientation);
      }
    };
  }, [splineApp]);

  useEffect(() => {
    if (inView) {
      // eslint-disable-next-line
      setHasBeenViewed(true);
    }
  }, [inView]);

  // 1. Detect Viewport resizing & match device type
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setDeviceType("mobile");
      } else if (width < 1024) {
        setDeviceType("tablet");
      } else {
        setDeviceType("desktop");
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 2. Detect WebGL support
  useEffect(() => {
    setWebglSupported(isWebGLSupported());
  }, []);

  // 3. Detect prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    const handleMotionChange = (e) => {
      setPrefersReducedMotion(e.matches);
    };
    mediaQuery.addEventListener("change", handleMotionChange);
    return () => mediaQuery.removeEventListener("change", handleMotionChange);
  }, []);

  // 4. Monitor intersection of visual block to save CPU/GPU cycles
  useEffect(() => {
    const visualElement = document.querySelector(`.${styles.heroVisual}`);
    if (!visualElement) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setInView(entry.isIntersecting);
        });
      },
      { threshold: 0.0 }
    );

    observer.observe(visualElement);
    return () => observer.disconnect();
  }, []);

  // 5. Supabase recruitment status sync with safe storage writing
  useEffect(() => {
    let cached = null;
    try {
      cached = sessionStorage.getItem("is_recruiting");
    } catch (e) {
      console.warn("Session storage access disabled:", e);
    }
    if (cached !== null) {
      setIsRecruiting(cached === "true");
    }

    const fetchSettings = async () => {
      try {
        const { data, error } = await supabase
          .from("settings")
          .select("value")
          .eq("id", "is_recruiting")
          .maybeSingle();

        if (error) throw error;
        if (data) {
          const val = data.value === true;
          setIsRecruiting(val);
          try {
            sessionStorage.setItem("is_recruiting", String(val));
          } catch (e) {
            console.warn("Session storage write blocked:", e);
          }
        }
      } catch (err) {
        console.error("Error fetching recruitment setting:", err);
      }
    };
    fetchSettings();
  }, []);

  // Removed old manual typewriter logic

  // Static Fallback Image Node (uses verified local club emblem)
  const staticFallback = (
    <div className={styles.robotImageWrapper}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/media/logo.png`}
        alt="Robotics Club Emblem"
        className={styles.staticRobotImage}
      />
    </div>
  );

  return (
    <section className={styles.hero} id="home">
      <div className={styles.heroContainer}>
        <div className={styles.heroContent}>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div className={styles.badge} style={{ marginBottom: 0 }}>
              <span className={styles.badgeDot} />
              {isRecruiting ? "Now Recruiting Members" : "Welcome Club Members"}
            </div>
          </div>

          <GlitchTypewriter />

          <p className={styles.heroDescription}>
            Join our community of makers, engineers, and dreamers who are shaping the future of automation.
          </p>

          <div className={styles.heroCta}>
            {isAuthenticated ? (
              <>
                <Link href={isStaff ? "/dashboard" : "/member"} className={styles.ctaPrimary}>
                  {isStaff ? "Staff Portal" : "Member Hub"} <span>→</span>
                </Link>
                <Link href="/requisition" className={styles.ctaSecondary}>
                  Request Hardware
                </Link>
              </>
            ) : (
              <>
                <Link href="/join-us" className={styles.ctaPrimary}>
                  Create Account <span>→</span>
                </Link>
                <Link href="/login?mode=general" className={styles.ctaSecondary}>
                  General Login
                </Link>
              </>
            )}
          </div>

          <Link
            href={isAuthenticated ? (isStaff ? "/dashboard" : "/member") : "/join-us"}
            className={styles.heroShortcut}
          >
            {isAuthenticated ? (
              <>
                Tap <span className={styles.key}>J</span> to open {isStaff ? "Staff Portal" : "Member Hub"}
              </>
            ) : (
              <>
                Tap <span className={styles.key}>J</span> to open General / Primary signup
              </>
            )}
          </Link>
        </div>

        <div className={styles.heroVisual}>
          {!webglSupported ? (
            staticFallback
          ) : isReady && hasBeenViewed ? (
            // Desktop & Tablet & Mobile (with WebGL support): Spline 3D Scene wrapped in Error Boundary
            <SplineErrorBoundary fallback={staticFallback}>
              <div
                className={styles.splineWrapper}
                style={{
                  transform: deviceType === "tablet" ? "scale(0.92)" : "scale(1)",
                  pointerEvents: "auto",
                  transition:
                    "transform 0.3s ease, opacity 0.5s ease, background 0.35s ease, border-color 0.35s ease, box-shadow 0.35s ease",
                  opacity: inView ? 1 : 0,
                }}
              >
                <div className={styles.viewfinderHud} aria-hidden="true">
                  <span>3D UNIT // INTERACTIVE</span>
                  <span>A-609</span>
                </div>
                <Spline
                  scene={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/scene.splinecode`}
                  onLoad={handleSplineLoad}
                />
              </div>
            </SplineErrorBoundary>
          ) : (
            // Load state / WebGL off placeholder
            <RobotPlaceholder />
          )}
        </div>
      </div>

      {/* Discovery Scroll Cue */}
      <div className={styles.scrollCue}>
        <a href="#about" className={styles.scrollCueLink}>
          <span className={styles.scrollCueText}>Explore</span>
          <span
            className={styles.scrollCueArrow}
            style={{
              animation: prefersReducedMotion ? "none" : "bounceArrow 2s infinite",
            }}
          >
            ↓
          </span>
        </a>
      </div>
    </section>
  );
}
