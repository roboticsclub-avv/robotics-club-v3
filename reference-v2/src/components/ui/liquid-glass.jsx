"use client";

import React from "react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

/**
 * Clean architectural surface bar (replaces SVG fractal-noise displacement warp filter
 * for crisp typography rendering and 60fps mobile scrolling).
 */
export const LiquidGlassCard = ({
  children,
  className = "",
  borderRadius = "12px",
  // Swallow legacy decorative props cleanly without DOM bloat
  draggable: _draggable,
  expandable: _expandable,
  width,
  height,
  expandedWidth: _expandedWidth,
  expandedHeight: _expandedHeight,
  blurIntensity: _blurIntensity,
  glowIntensity: _glowIntensity,
  shadowIntensity: _shadowIntensity,
  style,
  ...props
}) => {
  return (
    <div
      className={cn(
        "relative backdrop-blur-md border border-[var(--border-card)] shadow-sm",
        className
      )}
      style={{
        borderRadius,
        ...(width ? { width } : {}),
        ...(height ? { height } : {}),
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
};
