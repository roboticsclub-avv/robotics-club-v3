"use client";

import React from "react";
import useTheme from "@/hooks/useTheme";

export default function ThemeSwitcher() {
  const { currentTheme, setTheme, themes } = useTheme();

  const toggleTheme = () => {
    const currentIndex = themes.indexOf(currentTheme);
    const nextIndex = (currentIndex + 1) % themes.length;
    setTheme(themes[nextIndex]);
  };

  const getThemeSwatchColor = () => {
    switch (currentTheme) {
      case "theme-aurora":
        return "#8DB8E3";
      case "theme-deepspace":
        return "#8DB8E3";
      case "theme-cosmic":
      default:
        return "#8DB8E3";
    }
  };

  const getThemeName = () => {
    switch (currentTheme) {
      case "theme-aurora":
        return "Aurora";
      case "theme-deepspace":
        return "Dark";
      case "theme-cosmic":
      default:
        return "Cosmic";
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={`Theme: ${getThemeName()} (tap to switch)`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "7px",
        minHeight: "40px",
        padding: "7px 12px",
        borderRadius: "6px",
        border: "1.5px solid var(--border-card)",
        background: "var(--bg-card)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-mono), ui-monospace, monospace",
        fontSize: "0.7rem",
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.08em",
        cursor: "pointer",
        boxShadow: "2px 2px 0px var(--border-card)",
        transition: "transform 0.12s ease, border-color 0.15s ease",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: "8px",
          height: "8px",
          borderRadius: "2px",
          background: getThemeSwatchColor(),
          display: "inline-block",
        }}
      />
      <span>{getThemeName()}</span>
    </button>
  );
}
