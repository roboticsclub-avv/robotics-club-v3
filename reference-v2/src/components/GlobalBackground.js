"use client";

import useTheme from "@/hooks/useTheme";

export default function GlobalBackground() {
  const { currentTheme } = useTheme();

  if (currentTheme !== "theme-cosmic") return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: -1,
        pointerEvents: "none",
        overflow: "hidden",
        backgroundColor: "#040712",
      }}
    >
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/cosmic-background.mp4`}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />
      {/* Subtle dark vignette + cosmic blue horizon tint for high text legibility */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 82% 16%, rgba(141, 184, 227, 0.15) 0%, transparent 48%), linear-gradient(180deg, rgba(4, 7, 18, 0.25) 0%, rgba(4, 7, 18, 0.52) 100%)",
        }}
      />
    </div>
  );
}
