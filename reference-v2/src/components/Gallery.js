"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import styles from "./Gallery.module.css";
import TextAnimation from "./ui/scroll-text";
import { supabase } from "@/lib/supabase";

function getAlbumPhotos(item) {
  const seen = new Set();
  const result = [];
  const push = (entry) => {
    const url =
      typeof entry === "string"
        ? entry.trim()
        : entry && typeof entry === "object" && typeof entry.url === "string"
          ? entry.url.trim()
          : "";
    if (url && !seen.has(url)) {
      seen.add(url);
      result.push(url);
    }
  };
  if (item?.url) push(item.url);
  if (Array.isArray(item?.photos)) {
    item.photos.forEach(push);
  }
  return result;
}

export default function Gallery() {
  const [galleryItems, setGalleryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeAlbumIndex, setActiveAlbumIndex] = useState(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [viewMode, setViewMode] = useState("single"); // "single" | "grid"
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

  const openAlbum = (index) => {
    setActiveAlbumIndex(index);
    setActivePhotoIndex(0);
    setViewMode("single");
  };

  const closeLightbox = useCallback(() => {
    setActiveAlbumIndex(null);
    setActivePhotoIndex(0);
    setViewMode("single");
  }, []);

  const activeAlbum = activeAlbumIndex !== null ? galleryItems[activeAlbumIndex] : null;
  const activeAlbumPhotos = activeAlbum ? getAlbumPhotos(activeAlbum) : [];
  const hasMultiplePhotos = activeAlbumPhotos.length > 1;
  const activePhotoUrl = activeAlbumPhotos[activePhotoIndex] || activeAlbum?.url || "";

  const navigateLightbox = useCallback(
    (direction) => {
      if (activeAlbumIndex === null || galleryItems.length === 0) return;

      if (activeAlbumPhotos.length > 1) {
        setActivePhotoIndex((prev) => {
          let next = prev + direction;
          if (next < 0) next = activeAlbumPhotos.length - 1;
          if (next >= activeAlbumPhotos.length) next = 0;
          return next;
        });
      } else {
        setActiveAlbumIndex((prev) => {
          if (prev === null || galleryItems.length === 0) return null;
          let nextIndex = prev + direction;
          if (nextIndex < 0) nextIndex = galleryItems.length - 1;
          if (nextIndex >= galleryItems.length) nextIndex = 0;
          return nextIndex;
        });
        setActivePhotoIndex(0);
      }
    },
    [activeAlbumIndex, activeAlbumPhotos.length, galleryItems.length]
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeAlbumIndex === null) return;
      if (e.key === "Escape") closeLightbox();
      if (viewMode === "single") {
        if (e.key === "ArrowRight") navigateLightbox(1);
        if (e.key === "ArrowLeft") navigateLightbox(-1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeAlbumIndex, viewMode, closeLightbox, navigateLightbox]);

  useEffect(() => {
    document.body.style.overflow = activeAlbumIndex !== null ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [activeAlbumIndex]);

  const hasSafeExternalLink =
    activeAlbum?.hyperlink && /^https?:\/\//i.test(activeAlbum.hyperlink);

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
              const photos = getAlbumPhotos(item);
              const coverUrl = photos[0] || item.url;
              const photoCount = photos.length;
              const hasFailed = Boolean(failedImages[item.id]);
              const canOpen = !hasFailed || photoCount > 1;

              return (
                <div
                  key={item.id}
                  className={`glass-card ${styles.galleryCard}`}
                  onClick={() => {
                    if (canOpen) {
                      openAlbum(index);
                    }
                  }}
                  style={{ cursor: canOpen ? "pointer" : "default" }}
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
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        <span className={styles.categoryBadge}>{item.category}</span>
                        <h3 className={styles.cardTitle} style={{ color: "#f8fafc" }}>
                          {item.title}
                        </h3>
                        <span className={styles.cardDate}>
                          {item.date}
                          {photoCount > 1 ? ` • ${photoCount} photos` : ""}
                        </span>
                      </div>
                    ) : (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={coverUrl}
                          alt={item.title}
                          className={styles.image}
                          loading="lazy"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                        />
                        {photoCount > 1 && (
                          <div
                            className={styles.folderBadge}
                            aria-label={`${photoCount} photos in album`}
                          >
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                            </svg>
                            <span>{photoCount} PHOTOS</span>
                          </div>
                        )}
                        <div className={styles.cardOverlay}>
                          <span className={styles.categoryBadge}>{item.category}</span>
                          <h3 className={styles.cardTitle} style={{ color: "#ffffff" }}>
                            {item.title}
                          </h3>
                          <span className={styles.cardDate} style={{ color: "#cbd5e1" }}>
                            {item.date}
                            {photoCount > 1 ? ` • View all ${photoCount} photos` : ""}
                          </span>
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
        activeAlbum &&
        createPortal(
          <div
            className={styles.lightbox}
            role="dialog"
            aria-modal="true"
            aria-label={activeAlbum.title}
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

            {viewMode === "single" && (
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
            )}

            <div className={styles.lightboxContent} onClick={(e) => e.stopPropagation()}>
              {hasMultiplePhotos && (
                <div className={styles.lightboxToolbar}>
                  <span className={styles.lightboxCounter}>
                    {viewMode === "grid"
                      ? `${activeAlbumPhotos.length} PHOTOS`
                      : `${activePhotoIndex + 1} / ${activeAlbumPhotos.length}`}
                  </span>
                  <button
                    type="button"
                    className={styles.viewToggleBtn}
                    onClick={() =>
                      setViewMode((prev) => (prev === "single" ? "grid" : "single"))
                    }
                  >
                    {viewMode === "single" ? "View All Photos" : "Back to Viewer"}
                  </button>
                </div>
              )}

              {viewMode === "grid" && hasMultiplePhotos ? (
                <div className={styles.albumGrid}>
                  {activeAlbumPhotos.map((photoUrl, idx) => (
                    <button
                      key={`${photoUrl}-${idx}`}
                      type="button"
                      className={`${styles.albumGridItem} ${
                        idx === activePhotoIndex ? styles.thumbnailActive : ""
                      }`}
                      onClick={() => {
                        setActivePhotoIndex(idx);
                        setViewMode("single");
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoUrl}
                        alt={`${activeAlbum.title} ${idx + 1}`}
                        className={styles.albumGridImg}
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activePhotoUrl}
                    alt={activeAlbum.title}
                    className={styles.lightboxImage}
                  />

                  {hasMultiplePhotos && (
                    <div className={styles.thumbnailStrip}>
                      {activeAlbumPhotos.map((photoUrl, idx) => (
                        <button
                          key={`${photoUrl}-${idx}`}
                          type="button"
                          className={`${styles.thumbnailBtn} ${
                            idx === activePhotoIndex ? styles.thumbnailActive : ""
                          }`}
                          onClick={() => setActivePhotoIndex(idx)}
                          aria-label={`View photo ${idx + 1}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt={`${activeAlbum.title} thumbnail ${idx + 1}`}
                            className={styles.thumbnailImg}
                            loading="lazy"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              <div className={styles.lightboxCaption}>
                <span className={styles.lightboxCategory}>{activeAlbum.category}</span>
                <h4 className={styles.lightboxTitle} style={{ color: "#ffffff" }}>
                  {activeAlbum.title}
                </h4>
                <p className={styles.lightboxDate} style={{ color: "#cbd5e1" }}>
                  {activeAlbum.date}
                </p>
                {hasSafeExternalLink && (
                  <a
                    href={activeAlbum.hyperlink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.externalLinkBtn}
                  >
                    Open External Folder &#8599;
                  </a>
                )}
              </div>
            </div>

            {viewMode === "single" && (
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
            )}
          </div>,
          document.body
        )}
    </section>
  );
}
