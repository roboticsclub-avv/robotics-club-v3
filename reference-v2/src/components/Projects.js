"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import styles from "./Projects.module.css";
import TextAnimation from "./ui/scroll-text";
import { InfiniteMovingCards } from "./ui/infinite-moving-cards";

export default function Projects() {
  const [projectList, setProjectList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const { data, error } = await supabase
          .from("projects")
          .select("*")
          .order("createdAt", { ascending: false });
        if (error) throw error;
        setProjectList(data || []);
      } catch (err) {
        console.error("Error loading projects:", err);
        setProjectList([]);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  return (
    <section className={`section ${styles.projects}`} id="projects">
      <div className="container">
        <div className="section-header-editorial">
          <div className="section-index-row">
            <span className="section-index-num">05</span>
            <span className="section-index-rule" aria-hidden="true" />
            <span className="section-label">Lab Archive</span>
          </div>
          <TextAnimation
            as="h2"
            text="Builds & Prototypes"
            classname="section-title"
            direction="down"
          />
          <p className="section-description">
            Hardware platforms, control architectures, and field prototypes developed at the Amaravati campus lab.
          </p>
        </div>

        <div className="mt-12 w-full relative flex items-center justify-center">
          {loading ? (
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-64 rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] animate-pulse"
                />
              ))}
            </div>
          ) : projectList.length > 0 ? (
            <InfiniteMovingCards items={projectList} direction="right" speed="slow" />
          ) : (
            <div className="w-full max-w-2xl rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] px-8 py-10 text-center">
              <p className="text-xs font-mono uppercase tracking-widest text-[var(--accent-orange)] mb-2">
                Repository Status
              </p>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                No project builds have been published to the public archive yet. Completed hardware builds appear here once added in the staff portal.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
