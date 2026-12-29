"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import styles from "./Gallery.module.css";
import TextAnimation from "./ui/scroll-text";
import { supabase } from "@/lib/supabase";

export default function Gallery() {
  const [galleryItems, setGalleryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [failedImages, setFailedImages] = useState({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const fetchGallery = async () => {
      try {
        const { data, error } = await supabase.from("gallery").select("*");
        if (error) throw error;
        setGalleryItems(data || []);
      } catch (error) {
        console.error("Error loading gallery from Supabase:", error.message || error);
        setGalleryItems([]);
      } finally {
        setLoading(false);
      }
    };
    fetchGallery();
  }, []);

  const openLightbox = (index) => {
    setLightboxIndex(index);
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const navigateLightbox = useCallback(
    (direction) => {
      setLightboxIndex((prev) => {
        if (prev === null || galleryItems.length === 0) return null;
        let nextIndex = prev + direction;
        if (nextIndex < 0) nextIndex = galleryItems.length - 1;
        if (nextIndex >= galleryItems.length) nextIndex = 0;
        return nextIndex;
      });
    },
    [galleryItems.length]
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (lightboxIndex === null) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") navigateLightbox(1);
      if (e.key === "ArrowLeft") navigateLightbox(-1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, closeLightbox, navigateLightbox]);

  useEffect(() => {
    document.body.style.overflow = lightboxIndex !== null ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [lightboxIndex]);

  const activeItem = lightboxIndex !== null ? galleryItems[lightboxIndex] : null;

  return (
    <section className={`section ${styles.gallery}`} id="gallery">
      <div className="container">
        <div className="section-header-editorial">
          <div className="section-index-row">
            <span className="section-index-num">06</span>
            <span className="section-index-rule" aria-hidden="true" />
            <span className="section-label">Field Log</span>
          </div>
          <TextAnimation
            as="h2"
            text="Workshops & Testing"
            classname="section-title"
            direction="down"
          />
          <p className="section-description">
            Documentation from lab builds, hardware trials, and campus technical workshops.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-56 rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] animate-pulse"
              />
            ))}
          </div>
        ) : galleryItems.length === 0 ? (
          <div className="max-w-xl mx-auto rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] px-8 py-10 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              No media entries uploaded yet.
            </p>
          </div>
        ) : (
          <div className={styles.masonryGrid}>
            {galleryItems.map((item, index) => {
              const hasFailed = Boolean(failedImages[item.id]);
              return (
                <div
                  key={item.id}
                  className={`glass-card ${styles.galleryCard}`}
                  onClick={() => {
                    if (item.hyperlink && /^https?:\/\//i.test(item.hyperlink)) {
                      window.open(item.hyperlink, "_blank", "noopener,noreferrer");
                    } else if (!hasFailed) {
                      openLightbox(index);
                    }
                  }}
                  style={{ cursor: hasFailed ? "default" : "pointer" }}
                >
                  <div className={styles.imageContainer}>
                    {hasFailed ? (
                      <div className="w-full min-h-[220px] flex flex-col items-center justify-center p-6 text-center bg-slate-900">
                        <svg
                          className="w-8 h-8 text-slate-500 mb-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className={styles.categoryBadge}>{item.category}</span>
                        <h3 className={styles.cardTitle} style={{ color: "#f8fafc" }}>{item.title}</h3>
                        <span className={styles.cardDate}>{item.date}</span>
                      </div>
                    ) : (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt={item.title}
                          className={styles.image}
                          loading="lazy"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                        />
                        <div className={styles.cardOverlay}>
                          <span className={styles.categoryBadge}>{item.category}</span>
                          <h3 className={styles.cardTitle} style={{ color: "#ffffff" }}>{item.title}</h3>
                          <span className={styles.cardDate} style={{ color: "#cbd5e1" }}>{item.date}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {mounted &&
        activeItem &&
        createPortal(
          <div
            className={styles.lightbox}
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
            onClick={closeLightbox}
          >
            <button
              type="button"
              className={styles.lightboxClose}
              onClick={closeLightbox}
              aria-label="Close image preview"
            >
              &times;
            </button>

            <button
              type="button"
              className={`${styles.lightboxArrow} ${styles.arrowLeft}`}
              onClick={(e) => {
                e.stopPropagation();
                navigateLightbox(-1);
              }}
              aria-label="Previous photo"
            >
              &#10094;
            </button>

            <div className={styles.lightboxContent} onClick={(e) => e.stopPropagation()}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeItem.url}
                alt={activeItem.title}
                className={styles.lightboxImage}
              />
              <div className={styles.lightboxCaption}>
                <span className={styles.lightboxCategory}>{activeItem.category}</span>
                <h4 className={styles.lightboxTitle} style={{ color: "#ffffff" }}>{activeItem.title}</h4>
                <p className={styles.lightboxDate} style={{ color: "#cbd5e1" }}>{activeItem.date}</p>
              </div>
            </div>

            <button
              type="button"
              className={`${styles.lightboxArrow} ${styles.arrowRight}`}
              onClick={(e) => {
                e.stopPropagation();
                navigateLightbox(1);
              }}
              aria-label="Next photo"
            >
              &#10095;
            </button>
          </div>,
          document.body
        )}
    </section>
  );
}
