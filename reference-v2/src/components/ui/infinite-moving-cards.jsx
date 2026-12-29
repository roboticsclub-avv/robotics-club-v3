"use client";

import React, { useEffect, useState, useRef } from "react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export const InfiniteMovingCards = ({
  items,
  direction = "left",
  speed = "slow",
  pauseOnHover = true,
  className = "",
}) => {
  const containerRef = useRef(null);
  const scrollerRef = useRef(null);
  const [start, setStart] = useState(false);

  useEffect(() => {
    if (containerRef.current && scrollerRef.current) {
      const scroller = scrollerRef.current;
      scroller.querySelectorAll('[data-cloned="true"]').forEach((node) => node.remove());

      const originalItems = Array.from(scroller.children);
      if (originalItems.length === 0) return;

      const containerWidth = containerRef.current.offsetWidth || 1200;
      let contentWidth = scroller.scrollWidth;
      let safety = 0;
      while (contentWidth < containerWidth && safety < 10) {
        originalItems.forEach((item) => {
          const clone = item.cloneNode(true);
          clone.setAttribute("data-cloned", "true");
          scroller.appendChild(clone);
        });
        contentWidth = scroller.scrollWidth;
        safety += 1;
      }

      const baseSet = Array.from(scroller.children);
      baseSet.forEach((item) => {
        const duplicatedItem = item.cloneNode(true);
        duplicatedItem.setAttribute("data-cloned", "true");
        scroller.appendChild(duplicatedItem);
      });

      containerRef.current.style.setProperty(
        "--animation-direction",
        direction === "left" ? "forwards" : "reverse"
      );
      containerRef.current.style.setProperty(
        "--animation-duration",
        speed === "fast" ? "20s" : speed === "normal" ? "40s" : "80s"
      );
      setStart(true);
    }
  }, [items, direction, speed]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "scroller relative z-20 w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_6%,white_94%,transparent)] sm:[mask-image:linear-gradient(to_right,transparent,white_15%,white_85%,transparent)]",
        className
      )}
    >
      <ul
        ref={scrollerRef}
        className={cn(
          "flex min-w-full shrink-0 gap-6 py-4 w-max flex-nowrap",
          start && "animate-scroll",
          pauseOnHover && "hover:[animation-play-state:paused]"
        )}
      >
        {items.map((project, idx) => (
          <li
            key={`${project.title}-${idx}`}
            className="w-[295px] sm:w-[380px] max-w-[85vw] relative rounded-xl flex-shrink-0 px-5 sm:px-6 py-6"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-card)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              transition: "transform 0.25s ease, border-color 0.25s ease",
            }}
          >
            <div className="flex flex-col h-full justify-between gap-4">
              <div>
                {(project.image_url || project.image) ? (
                  <div
                    className="w-full h-44 rounded-lg overflow-hidden mb-4"
                    style={{
                      background: "var(--bg-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={project.image_url || project.image}
                      alt={project.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div
                    className="w-full h-24 rounded-lg flex items-center justify-between px-4 mb-4"
                    style={{
                      background: "var(--bg-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <span className="font-mono text-xs font-bold tracking-widest uppercase" style={{ color: "var(--accent-orange)" }}>
                      BUILD // {String(idx + 1).padStart(2, "0")}
                    </span>
                    <svg className="w-5 h-5" style={{ color: "var(--text-muted)" }} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                    </svg>
                  </div>
                )}

                <h3 className="text-lg font-bold mb-2" style={{ color: "var(--text-primary)" }}>
                  {project.title}
                </h3>

                <p className="text-sm leading-relaxed mb-4" style={{ color: "var(--text-secondary)" }}>
                  {project.description}
                </p>
              </div>

              <div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {project.tags?.map((tag, tIdx) => {
                    if (!tag) return null;
                    const tagLabel = typeof tag === "string" ? tag : tag.label || "";
                    const tagStyle = typeof tag === "object" ? tag.style : "";
                    const tagStyles = {
                      tagSteel: "bg-sky-500/10 text-sky-500 border-sky-500/25",
                      ["tag" + "Purple"]: "bg-sky-500/10 text-sky-500 border-sky-500/25",
                      tagTeal: "bg-teal-500/10 text-teal-500 border-teal-500/25",
                      tagOrange: "bg-blue-500/10 text-blue-500 border-blue-500/25",
                      tagBlue: "bg-blue-500/10 text-blue-500 border-blue-500/25",
                    };
                    const activeClass =
                      tagStyles[tagStyle] ||
                      "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-[var(--border-card)]";
                    return (
                      <span
                        key={`${tagLabel}-${tIdx}`}
                        className={cn("text-xs font-semibold px-2 py-1 rounded border", activeClass)}
                      >
                        {tagLabel}
                      </span>
                    );
                  })}
                </div>

                {project.link && project.link !== "#" && /^https?:\/\//i.test(project.link) ? (
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-xs font-semibold transition-colors"
                    style={{ color: "var(--accent-orange)" }}
                  >
                    Technical Specs <span className="ml-1">→</span>
                  </a>
                ) : (
                  <span
                    className="inline-flex items-center text-[11px] font-mono uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    AVV Robotics Lab
                  </span>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};
