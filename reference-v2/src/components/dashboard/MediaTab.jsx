"use client";

import React, { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { showAlert, showConfirm } from "@/lib/alert-store";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif"
];
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "avif"];
const UPLOAD_CONCURRENCY = 3;

function extractPhotoUrl(entry) {
  if (typeof entry === "string") return entry.trim();
  if (entry && typeof entry === "object" && typeof entry.url === "string") {
    return entry.url.trim();
  }
  return "";
}

function getAlbumPhotos(item) {
  const seen = new Set();
  const result = [];
  const push = (val) => {
    const u = extractPhotoUrl(val);
    if (u && !seen.has(u)) {
      seen.add(u);
      result.push(u);
    }
  };
  if (item?.url) push(item.url);
  if (Array.isArray(item?.photos)) {
    item.photos.forEach(push);
  }
  return result;
}

function isSupportedImageFile(file) {
  if (!file) return false;
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  return ALLOWED_MIME_TYPES.includes(file.type) || ALLOWED_EXTENSIONS.includes(ext);
}

function slugifyFolderName(text) {
  const cleaned = (text || "album")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || "album";
}

function readEntryFiles(entry) {
  if (!entry) return Promise.resolve([]);
  if (entry.isFile) {
    return new Promise((resolve) => {
      entry.file(
        (file) => resolve([file]),
        () => resolve([])
      );
    });
  }
  if (entry.isDirectory) {
    const reader = entry.createReader();
    const collectedEntries = [];
    const readAllEntries = () =>
      new Promise((resolve) => {
        reader.readEntries(
          async (batch) => {
            if (!batch || batch.length === 0) {
              resolve(collectedEntries);
            } else {
              collectedEntries.push(...batch);
              resolve(await readAllEntries());
            }
          },
          () => resolve(collectedEntries)
        );
      });
    return readAllEntries().then(async (entries) => {
      const nested = await Promise.all(entries.map(readEntryFiles));
      return nested.flat();
    });
  }
  return Promise.resolve([]);
}

export default function MediaTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ done: 0, total: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [selectionNotice, setSelectionNotice] = useState("");

  // Form states
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Workshop");
  const [date, setDate] = useState("");
  const [aspect, setAspect] = useState("square");
  const [hyperlink, setHyperlink] = useState("");

  // Album photos: existing saved URLs + newly queued local files
  const [existingPhotos, setExistingPhotos] = useState([]);
  const [pendingPhotos, setPendingPhotos] = useState([]); // { id, file, previewUrl }
  const [coverSelection, setCoverSelection] = useState(null); // { type: 'existing', url } | { type: 'pending', id }

  const filesInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const pendingPhotosRef = useRef([]);

  useEffect(() => {
    pendingPhotosRef.current = pendingPhotos;
  }, [pendingPhotos]);

  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute("webkitdirectory", "");
      folderInputRef.current.setAttribute("directory", "");
    }
  }, []);

  useEffect(() => {
    return () => {
      pendingPhotosRef.current.forEach((p) => {
        if (p.previewUrl?.startsWith("blob:")) {
          URL.revokeObjectURL(p.previewUrl);
        }
      });
    };
  }, []);

  const fetchItems = async () => {
    try {
      const { data, error } = await supabase.from("gallery").select("*");
      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      console.error("Error loading gallery:", err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const clearPendingPhotos = () => {
    pendingPhotosRef.current.forEach((p) => {
      if (p.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(p.previewUrl);
      }
    });
    setPendingPhotos([]);
  };

  const handleResetForm = () => {
    setTitle("");
    setCategory("Workshop");
    setDate("");
    setAspect("square");
    setHyperlink("");
    setExistingPhotos([]);
    clearPendingPhotos();
    setCoverSelection(null);
    setSelectionNotice("");
    setUploadStatus({ done: 0, total: 0 });
    setEditingItem(null);
    if (filesInputRef.current) filesInputRef.current.value = "";
    if (folderInputRef.current) folderInputRef.current.value = "";
  };

  const handleEditClick = (item) => {
    clearPendingPhotos();
    const albumUrls = getAlbumPhotos(item);
    setEditingItem(item);
    setTitle(item.title || "");
    setCategory(item.category || "Workshop");
    setDate(item.date || "");
    setAspect(item.aspect || "square");
    setHyperlink(item.hyperlink || "");
    setExistingPhotos(albumUrls);
    setCoverSelection(albumUrls.length > 0 ? { type: "existing", url: albumUrls[0] } : null);
    setSelectionNotice("");
    if (filesInputRef.current) filesInputRef.current.value = "";
    if (folderInputRef.current) folderInputRef.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addSelectedFiles = (rawFiles) => {
    const fileList = Array.from(rawFiles || []);
    if (fileList.length === 0) return;

    const valid = [];
    let skippedType = 0;
    let skippedSize = 0;

    fileList.forEach((file) => {
      if (!isSupportedImageFile(file)) {
        skippedType += 1;
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        skippedSize += 1;
        return;
      }
      valid.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        file,
        previewUrl: URL.createObjectURL(file)
      });
    });

    if (valid.length > 0) {
      setPendingPhotos((prev) => [...prev, ...valid]);
      setCoverSelection((prev) => {
        if (prev) return prev;
        if (existingPhotos.length > 0) {
          return { type: "existing", url: existingPhotos[0] };
        }
        return { type: "pending", id: valid[0].id };
      });
    }

    const parts = [];
    if (valid.length > 0) parts.push(`Added ${valid.length} photo${valid.length === 1 ? "" : "s"}.`);
    if (skippedType > 0) parts.push(`Skipped ${skippedType} non-image file${skippedType === 1 ? "" : "s"}.`);
    if (skippedSize > 0) parts.push(`Skipped ${skippedSize} file${skippedSize === 1 ? "" : "s"} over 10 MB.`);
    setSelectionNotice(parts.join(" "));
  };

  const handleFilesChange = (e) => {
    addSelectedFiles(e.target.files);
    e.target.value = "";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const dtItems = e.dataTransfer?.items;
    if (dtItems && dtItems.length > 0 && typeof dtItems[0].webkitGetAsEntry === "function") {
      const entries = [];
      for (let i = 0; i < dtItems.length; i += 1) {
        const entry = dtItems[i].webkitGetAsEntry();
        if (entry) entries.push(entry);
      }
      const nested = await Promise.all(entries.map(readEntryFiles));
      addSelectedFiles(nested.flat());
    } else if (e.dataTransfer?.files?.length) {
      addSelectedFiles(e.dataTransfer.files);
    }
  };

  const removeExistingPhoto = (urlToRemove) => {
    const remaining = existingPhotos.filter((u) => u !== urlToRemove);
    setExistingPhotos(remaining);
    if (coverSelection?.type === "existing" && coverSelection.url === urlToRemove) {
      if (remaining.length > 0) {
        setCoverSelection({ type: "existing", url: remaining[0] });
      } else if (pendingPhotos.length > 0) {
        setCoverSelection({ type: "pending", id: pendingPhotos[0].id });
      } else {
        setCoverSelection(null);
      }
    }
  };

  const removePendingPhoto = (idToRemove) => {
    const target = pendingPhotos.find((p) => p.id === idToRemove);
    if (target?.previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(target.previewUrl);
    }
    const remaining = pendingPhotos.filter((p) => p.id !== idToRemove);
    setPendingPhotos(remaining);
    if (coverSelection?.type === "pending" && coverSelection.id === idToRemove) {
      if (existingPhotos.length > 0) {
        setCoverSelection({ type: "existing", url: existingPhotos[0] });
      } else if (remaining.length > 0) {
        setCoverSelection({ type: "pending", id: remaining[0].id });
      } else {
        setCoverSelection(null);
      }
    }
  };

  const uploadBatchToSupabase = async (photosToUpload, folderSlug) => {
    const total = photosToUpload.length;
    setUploadStatus({ done: 0, total });

    const uploadedMap = new Map();
    let completed = 0;
    let nextIndex = 0;
    const folderPath = `folders/${folderSlug}_${Date.now()}`;

    const worker = async () => {
      while (nextIndex < total) {
        const currentIdx = nextIndex;
        nextIndex += 1;
        const item = photosToUpload[currentIdx];
        const fileExt = item.file.name.split(".").pop()?.toLowerCase() || "jpg";
        const fileName = `${folderPath}/${String(currentIdx + 1).padStart(3, "0")}_${Math.random().toString(36).slice(2, 8)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("gallery")
          .upload(fileName, item.file, {
            cacheControl: "3600",
            upsert: false,
            contentType: item.file.type || undefined
          });
        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("gallery")
          .getPublicUrl(fileName);

        uploadedMap.set(item.id, publicUrlData.publicUrl);
        completed += 1;
        setUploadStatus({ done: completed, total });
      }
    };

    const workers = Array.from(
      { length: Math.min(UPLOAD_CONCURRENCY, total) },
      () => worker()
    );
    await Promise.all(workers);
    return uploadedMap;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !date) {
      await showAlert("Please fill in the title and date.", "Missing Details");
      return;
    }

    const totalSelected = existingPhotos.length + pendingPhotos.length;
    if (totalSelected === 0) {
      await showAlert(
        "Please upload at least one photo or select a photos folder.",
        "No Photos Selected"
      );
      return;
    }

    setUploading(true);
    setSelectionNotice("");

    try {
      let uploadedMap = new Map();
      if (pendingPhotos.length > 0) {
        uploadedMap = await uploadBatchToSupabase(pendingPhotos, slugifyFolderName(title));
      }

      const newlyUploadedUrls = pendingPhotos
        .map((p) => uploadedMap.get(p.id))
        .filter(Boolean);

      const allUrls = [...existingPhotos, ...newlyUploadedUrls];

      let coverUrl = allUrls[0];
      if (coverSelection?.type === "existing" && existingPhotos.includes(coverSelection.url)) {
        coverUrl = coverSelection.url;
      } else if (coverSelection?.type === "pending" && uploadedMap.has(coverSelection.id)) {
        coverUrl = uploadedMap.get(coverSelection.id);
      }

      const orderedPhotos = [coverUrl, ...allUrls.filter((u) => u !== coverUrl)];

      const itemPayload = {
        title: title.trim().toUpperCase(),
        category,
        date,
        aspect,
        url: coverUrl,
        photos: orderedPhotos,
        hyperlink: hyperlink.trim() || null
      };

      if (editingItem) {
        const { error } = await supabase
          .from("gallery")
          .update(itemPayload)
          .eq("id", editingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("gallery").insert([itemPayload]);
        if (error) throw error;
      }

      handleResetForm();
      await fetchItems();
      await showAlert(
        `Saved album with ${orderedPhotos.length} photo${orderedPhotos.length === 1 ? "" : "s"}.`,
        "Success"
      );
    } catch (err) {
      console.error("Error saving gallery album:", err);
      const msg = err?.message || "Unknown error.";
      if (msg.toLowerCase().includes("photos") && msg.toLowerCase().includes("column")) {
        await showAlert(
          "The 'photos' column has not been added to your Supabase 'gallery' table yet. Please run sql/gallery_folders_migration.sql in the Supabase SQL Editor, then try again.",
          "Database Migration Required"
        );
      } else {
        await showAlert("Failed to save gallery album: " + msg, "Save Error");
      }
    } finally {
      setUploading(false);
      setUploadStatus({ done: 0, total: 0 });
    }
  };

  const handleDelete = async (id) => {
    const isConfirmed = await showConfirm(
      "Are you sure you want to delete this gallery album and remove it from the website?",
      "Delete Album"
    );
    if (!isConfirmed) return;

    try {
      const { error } = await supabase.from("gallery").delete().eq("id", id);
      if (error) throw error;
      await fetchItems();
      await showAlert("Gallery album deleted successfully.", "Deleted");
    } catch (err) {
      console.error("Error deleting item:", err);
      await showAlert("Failed to delete album: " + err.message, "Delete Error");
    }
  };

  const totalDraftPhotos = existingPhotos.length + pendingPhotos.length;
  const uploadPct =
    uploadStatus.total > 0
      ? Math.round((uploadStatus.done / uploadStatus.total) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Tab Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.05]">
        <div>
          <h1 className="text-xl font-bold font-orbitron text-white tracking-wider">
            GALLERY &amp; MEDIA MANAGER
          </h1>
          <p className="text-xs text-gray-400 mt-1 font-inter">
            Create photo albums/folders for workshops, testing, and events directly on the website.
          </p>
        </div>
      </div>

      {/* Management UI */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* List of current albums */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-bold font-orbitron text-gray-400 tracking-wider">
            ALBUMS &amp; PHOTO FOLDERS
          </h2>

          {loading ? (
            <div className="text-center py-12 text-cyan-400 font-orbitron animate-pulse">
              LOADING ALBUMS...
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 bg-black/20 border border-white/5 rounded-2xl text-gray-500 font-mono">
              No albums published yet. Create one on the right.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map((item) => {
                const albumPhotos = getAlbumPhotos(item);
                const photoCount = albumPhotos.length;
                return (
                  <div
                    key={item.id}
                    className="glass-card p-4 rounded-xl border border-white/[0.05] hover:border-cyan-500/30 transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="flex gap-4">
                      {/* Cover Thumbnail */}
                      <div className="w-20 h-20 bg-slate-900 border border-white/10 rounded-lg overflow-hidden shrink-0 relative">
                        <img
                          src={albumPhotos[0] || item.url}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        {photoCount > 1 && (
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/80 text-cyan-300 border border-cyan-500/40 rounded text-[9px] font-mono font-bold">
                            {photoCount}
                          </span>
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider bg-cyan-500/5 px-2 py-0.5 rounded border border-cyan-500/10">
                            {item.category}
                          </span>
                          <span className="text-[10px] font-mono text-sky-300 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                            {photoCount} photo{photoCount === 1 ? "" : "s"}
                          </span>
                        </div>
                        <h3 className="font-orbitron font-bold text-white text-sm mt-2 truncate">
                          {item.title}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1 font-mono">{item.date}</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.03]">
                      <button
                        onClick={() => handleEditClick(item)}
                        className="px-3 py-1 bg-white/[0.03] hover:bg-cyan-500/20 text-cyan-300 font-orbitron text-[10px] rounded transition-all border border-cyan-500/20"
                      >
                        EDIT / ADD PHOTOS
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="px-3 py-1 bg-red-950/20 hover:bg-red-900/30 text-red-400 font-orbitron text-[10px] rounded transition-all border border-red-500/10"
                      >
                        DELETE
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Form container */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold font-orbitron text-gray-400 tracking-wider">
            {editingItem ? "EDIT ALBUM / ADD PHOTOS" : "CREATE NEW ALBUM"}
          </h2>

          <form
            onSubmit={handleSubmit}
            className="bg-[#0c0c0e] border border-white/[0.05] p-6 rounded-2xl space-y-4"
          >
            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1.5">
                Event / Workshop Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. DRONE TESTING"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-orbitron"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="Workshop">Workshop</option>
                  <option value="Competition">Competition</option>
                  <option value="R&D">R&amp;D</option>
                  <option value="Seminar">Seminar</option>
                  <option value="Lab">Lab</option>
                  <option value="Training">Training</option>
                  <option value="Exhibition">Exhibition</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1.5">
                  Aspect Ratio
                </label>
                <select
                  value={aspect}
                  onChange={(e) => setAspect(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="square">Square (1:1)</option>
                  <option value="wide">Wide (16:9)</option>
                  <option value="tall">Tall (4:5)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1.5">
                Event Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            {/* Folder & Multiple Photos Uploader */}
            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1.5">
                Photos Folder ({totalDraftPhotos} selected)
              </label>

              <input
                type="file"
                ref={filesInputRef}
                multiple
                accept="image/*"
                onChange={handleFilesChange}
                className="hidden"
              />
              <input
                type="file"
                ref={folderInputRef}
                multiple
                onChange={handleFilesChange}
                className="hidden"
              />

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
                  isDragging
                    ? "border-cyan-400 bg-cyan-500/10"
                    : "border-white/10 bg-black/30 hover:border-cyan-500/40"
                }`}
              >
                <p className="text-xs text-gray-300 font-medium">
                  Drag &amp; drop photos or a whole folder here
                </p>
                <p className="text-[10px] text-gray-500 mt-1 font-mono">
                  JPG, PNG, WebP, GIF, AVIF • Max 10 MB per photo
                </p>

                <div className="flex flex-wrap justify-center gap-2 mt-3">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => folderInputRef.current?.click()}
                    className="px-3 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-orbitron font-bold text-[10px] rounded-lg transition-colors disabled:opacity-50"
                  >
                    UPLOAD FOLDER
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => filesInputRef.current?.click()}
                    className="px-3 py-1.5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-gray-200 font-orbitron font-bold text-[10px] rounded-lg transition-colors disabled:opacity-50"
                  >
                    + SELECT PHOTOS
                  </button>
                </div>
              </div>

              {selectionNotice && (
                <p className="text-[10px] text-cyan-300/90 mt-2 font-mono">{selectionNotice}</p>
              )}

              {totalDraftPhotos > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-[10px] text-gray-500 font-mono">
                    Click a photo to set it as the album cover.
                  </p>
                  <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                    {existingPhotos.map((url) => {
                      const isCover =
                        coverSelection?.type === "existing" && coverSelection.url === url;
                      return (
                        <div
                          key={url}
                          onClick={() => setCoverSelection({ type: "existing", url })}
                          className={`relative aspect-square rounded-lg overflow-hidden border cursor-pointer group ${
                            isCover
                              ? "border-cyan-400 ring-2 ring-cyan-400/40"
                              : "border-white/10 hover:border-white/30"
                          }`}
                        >
                          <img src={url} alt="Album photo" className="w-full h-full object-cover" />
                          {isCover && (
                            <span className="absolute top-1 left-1 px-1 py-0.5 bg-cyan-500 text-black text-[8px] font-orbitron font-bold rounded">
                              COVER
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeExistingPhoto(url);
                            }}
                            title="Remove from album"
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 hover:bg-red-600 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            &times;
                          </button>
                        </div>
                      );
                    })}

                    {pendingPhotos.map((p) => {
                      const isCover =
                        coverSelection?.type === "pending" && coverSelection.id === p.id;
                      return (
                        <div
                          key={p.id}
                          onClick={() => setCoverSelection({ type: "pending", id: p.id })}
                          className={`relative aspect-square rounded-lg overflow-hidden border cursor-pointer group ${
                            isCover
                              ? "border-cyan-400 ring-2 ring-cyan-400/40"
                              : "border-sky-500/40 hover:border-sky-400"
                          }`}
                        >
                          <img
                            src={p.previewUrl}
                            alt={p.file.name}
                            className="w-full h-full object-cover"
                          />
                          <span
                            className={`absolute top-1 left-1 px-1 py-0.5 text-[8px] font-orbitron font-bold rounded ${
                              isCover ? "bg-cyan-500 text-black" : "bg-sky-600 text-white"
                            }`}
                          >
                            {isCover ? "COVER" : "NEW"}
                          </span>
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={(e) => {
                              e.stopPropagation();
                              removePendingPhoto(p.id);
                            }}
                            title="Remove photo"
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 hover:bg-red-600 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            &times;
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {uploading && uploadStatus.total > 0 && (
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-cyan-400">
                    <span>
                      Uploading {uploadStatus.done} / {uploadStatus.total} photos...
                    </span>
                    <span>{uploadPct}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-500 transition-all duration-200"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1.5">
                External Folder Link (Optional — Google Photos / Drive)
              </label>
              <input
                type="url"
                placeholder="https://photos.app.goo.gl/..."
                value={hyperlink}
                onChange={(e) => setHyperlink(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={uploading}
                className="flex-1 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-orbitron font-bold text-xs rounded-xl tracking-wider transition-colors shadow-[0_0_15px_rgba(6,182,212,0.2)] disabled:opacity-50"
              >
                {uploading
                  ? uploadStatus.total > 0
                    ? `UPLOADING (${uploadStatus.done}/${uploadStatus.total})...`
                    : "SAVING..."
                  : editingItem
                    ? "SAVE ALBUM"
                    : "PUBLISH ALBUM"}
              </button>

              {editingItem && (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleResetForm}
                  className="px-4 py-3 bg-white/[0.04] border border-white/10 text-gray-400 font-orbitron font-semibold text-xs rounded-xl hover:bg-white/[0.08] transition-colors disabled:opacity-50"
                >
                  CANCEL
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
