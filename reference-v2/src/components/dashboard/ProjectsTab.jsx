"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import useAuth from "@/hooks/useAuth";
import { showAlert, showConfirm } from "@/lib/alert-store";

const TAG_STYLES = ["tagSteel", "tagTeal", "tagOrange"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
const PROJECT_BUCKET = "project-images";
const ADMIN_ROLES = ["admin", "technical", "ops", "data", "secretary", "media", "it"];

export default function ProjectsTab() {
    const { user, profile } = useAuth();
    const fileInputRef = useRef(null);

    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        tagsString: "",
        link: "#"
    });
    const [editingId, setEditingId] = useState(null);

    // Photo upload state
    const [imageFile, setImageFile] = useState(null);
    const [currentImageUrl, setCurrentImageUrl] = useState("");
    const [previewUrl, setPreviewUrl] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadError, setUploadError] = useState("");

    const fetchProjects = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase.from('projects').select('*').order('createdAt', { ascending: false });
            if (error) throw error;
            setProjects(data || []);
        } catch (error) {
            console.error("Error fetching projects:", error);
            await showAlert("Error loading projects: " + error.message, "Load Error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    // Clean up object URLs on change/unmount
    useEffect(() => {
        return () => {
            if (previewUrl && previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const validateAndSelectFile = (file) => {
        setUploadError("");
        if (!file) return;

        const ext = file.name.split(".").pop()?.toLowerCase() || "";
        if (!ALLOWED_MIME_TYPES.includes(file.type) && !ALLOWED_EXTENSIONS.includes(ext)) {
            setUploadError("Invalid file type. Please upload a JPG, JPEG, PNG, or WebP image.");
            return;
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            setUploadError("File exceeds the 5 MB maximum size limit.");
            return;
        }

        if (previewUrl && previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(previewUrl);
        }

        setImageFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const handleFileInputChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            validateAndSelectFile(file);
        }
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

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            validateAndSelectFile(file);
        }
    };

    const handleRemoveImage = () => {
        if (previewUrl && previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(previewUrl);
        }
        setImageFile(null);
        setPreviewUrl("");
        setCurrentImageUrl("");
        setUploadError("");
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const uploadProjectPhoto = async (file) => {
        if (!user || !profile || !ADMIN_ROLES.includes(profile.role)) {
            throw new Error("Admin permissions are required to upload project photos.");
        }

        setUploadProgress(25);
        const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const fileName = `project_${Date.now()}_${Math.random().toString(36).slice(2, 9)}.${fileExt}`;

        setUploadProgress(55);
        const { error: uploadErr } = await supabase.storage
            .from(PROJECT_BUCKET)
            .upload(fileName, file, {
                cacheControl: "3600",
                upsert: false,
                contentType: file.type || undefined,
            });
        if (uploadErr) throw uploadErr;

        setUploadProgress(85);
        const { data: publicUrlData } = supabase.storage
            .from(PROJECT_BUCKET)
            .getPublicUrl(fileName);

        setUploadProgress(100);
        return publicUrlData.publicUrl;
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const resetForm = () => {
        setEditingId(null);
        setFormData({ title: "", description: "", tagsString: "", link: "#" });
        handleRemoveImage();
        setUploadProgress(0);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setUploadError("");
        setIsUploading(true);
        setUploadProgress(0);

        try {
            let finalImageUrl = currentImageUrl || null;
            if (imageFile) {
                finalImageUrl = await uploadProjectPhoto(imageFile);
            }

            // Parse tags from comma separated list
            const parsedTags = formData.tagsString
                .split(',')
                .map(t => t.trim())
                .filter(t => t.length > 0)
                .map((t, idx) => ({
                    label: t,
                    style: TAG_STYLES[idx % TAG_STYLES.length]
                }));

            const dataToSave = {
                title: formData.title,
                emoji: "",
                image_url: finalImageUrl,
                description: formData.description,
                tags: parsedTags,
                link: formData.link || "#"
            };

            if (editingId) {
                const { error } = await supabase
                    .from('projects')
                    .update(dataToSave)
                    .eq('id', editingId);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('projects')
                    .insert([dataToSave]);
                if (error) throw error;
            }

            resetForm();
            fetchProjects();
            await showAlert("Project saved successfully!", "Success");
        } catch (error) {
            const msg = error?.message || "Failed to save project.";
            setUploadError(msg);
            await showAlert("Error saving project: " + msg, "Save Error");
        } finally {
            setIsUploading(false);
            setUploadProgress(0);
        }
    };

    const handleEdit = (item) => {
        setEditingId(item.id);
        setFormData({
            title: item.title,
            description: item.description,
            tagsString: (item.tags || []).map(t => t.label).join(", "),
            link: item.link || "#"
        });
        setImageFile(null);
        const existingPhoto = item.image_url || item.image || "";
        setCurrentImageUrl(existingPhoto);
        setPreviewUrl(existingPhoto);
        setUploadError("");
    };

    const handleDelete = async (id) => {
        const isConfirmed = await showConfirm("Are you sure you want to delete this project?", "Delete Project");
        if (!isConfirmed) return;
        try {
            const { error } = await supabase
                .from('projects')
                .delete()
                .eq('id', id);
            if (error) throw error;
            fetchProjects();
            await showAlert("Project deleted successfully", "Deleted");
        } catch (error) {
            await showAlert("Error deleting project: " + error.message, "Delete Error");
        }
    };

    return (
        <div className="font-inter">
            {/* Form */}
            <div className="mb-10 bg-[#111115] border border-white/[0.04] p-6 rounded-xl shadow-lg">
                <h2 className="text-sm font-orbitron font-bold text-cyan-400 tracking-wider mb-4 uppercase">
                    {editingId ? "Edit Project" : "Add Project"}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-gray-500 text-xs font-mono uppercase mb-1">Project Title</label>
                            <input type="text" name="title" value={formData.title} onChange={handleChange} required
                                className="w-full bg-black/40 border border-white/[0.06] hover:border-cyan-500/40 focus:border-cyan-400 focus:outline-none rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 transition-colors font-inter" placeholder="e.g. Sumo Wrestling Bot" />
                        </div>
                        <div>
                            <label className="block text-gray-500 text-xs font-mono uppercase mb-1">Project Link</label>
                            <input type="text" name="link" value={formData.link} onChange={handleChange}
                                className="w-full bg-black/40 border border-white/[0.06] hover:border-cyan-500/40 focus:border-cyan-400 focus:outline-none rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 transition-colors font-inter" placeholder="e.g. # or github url" />
                        </div>
                    </div>

                    {/* Project Photo Upload (Drag & Drop + Browse + Preview) */}
                    <div>
                        <label className="block text-gray-500 text-xs font-mono uppercase mb-1">
                            Project Photo <span className="text-gray-600 normal-case">(JPG, JPEG, PNG, WebP • Max 5 MB)</span>
                        </label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            onChange={handleFileInputChange}
                            className="hidden"
                        />

                        {previewUrl ? (
                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-black/40 border border-white/[0.08]">
                                <div className="relative w-full sm:w-40 h-28 rounded-lg overflow-hidden border border-white/10 bg-black/60 shrink-0">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={previewUrl}
                                        alt="Project preview"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="flex-1 space-y-2">
                                    <p className="text-xs text-gray-300 font-mono truncate max-w-xs">
                                        {imageFile ? `${imageFile.name} (${(imageFile.size / (1024 * 1024)).toFixed(2)} MB)` : "Current uploaded project photo"}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            disabled={isUploading}
                                            onClick={() => fileInputRef.current?.click()}
                                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-orbitron font-bold rounded-lg transition-colors disabled:opacity-50"
                                        >
                                            REPLACE PHOTO
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isUploading}
                                            onClick={handleRemoveImage}
                                            className="px-3 py-1.5 bg-red-950/30 hover:bg-red-600 border border-red-500/30 text-red-400 hover:text-white text-xs font-orbitron font-bold rounded-lg transition-colors disabled:opacity-50"
                                        >
                                            REMOVE
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                onClick={() => fileInputRef.current?.click()}
                                className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                                    isDragging
                                        ? "border-cyan-400 bg-cyan-500/10"
                                        : "border-white/10 bg-black/30 hover:border-cyan-500/40 hover:bg-black/40"
                                }`}
                            >
                                <p className="text-sm text-gray-300 font-medium">
                                    Drag and drop a project photo here, or{" "}
                                    <span className="text-cyan-400 underline font-semibold">Browse Files</span>
                                </p>
                                <p className="text-xs text-gray-500 mt-1 font-mono">
                                    Supports JPG, JPEG, PNG, WebP up to 5 MB
                                </p>
                            </div>
                        )}

                        {isUploading && uploadProgress > 0 && (
                            <div className="mt-2 space-y-1">
                                <div className="flex justify-between text-[11px] font-mono text-cyan-400">
                                    <span>Uploading photo to Supabase Storage...</span>
                                    <span>{uploadProgress}%</span>
                                </div>
                                <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-cyan-500 transition-all duration-300"
                                        style={{ width: `${uploadProgress}%` }}
                                    />
                                </div>
                            </div>
                        )}

                        {uploadError && (
                            <p className="mt-2 text-xs text-red-400 font-medium">{uploadError}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-500 text-xs font-mono uppercase mb-1">Description</label>
                        <textarea name="description" value={formData.description} onChange={handleChange} required rows={3}
                            className="w-full bg-black/40 border border-white/[0.06] hover:border-cyan-500/40 focus:border-cyan-400 focus:outline-none rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 transition-colors font-inter resize-none" placeholder="Enter a brief project showcase description..." />
                    </div>

                    <div>
                        <label className="block text-gray-500 text-xs font-mono uppercase mb-1">Tags (Comma-separated)</label>
                        <input type="text" name="tagsString" value={formData.tagsString} onChange={handleChange} required
                            className="w-full bg-black/40 border border-white/[0.06] hover:border-cyan-500/40 focus:border-cyan-400 focus:outline-none rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 transition-colors font-inter" placeholder="e.g. Arduino, Robotics, Sensors" />
                    </div>

                    <div className="flex gap-2 justify-end">
                        {editingId && (
                            <button type="button" disabled={isUploading} onClick={resetForm}
                                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-gray-300 text-xs font-orbitron font-bold rounded-lg transition-colors disabled:opacity-50">
                                CANCEL
                            </button>
                        )}
                        <button type="submit" disabled={isUploading}
                            className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-orbitron font-bold rounded-lg transition-colors uppercase tracking-wider">
                            {isUploading ? "UPLOADING & SAVING..." : (editingId ? "UPDATE PROJECT" : "ADD PROJECT")}
                        </button>
                    </div>
                </form>
            </div>

            {/* List */}
            <div className="bg-[#111115] border border-white/[0.04] rounded-xl overflow-hidden shadow-lg">
                {loading ? (
                    <div className="p-12 text-center text-gray-500 font-mono text-sm">
                        &gt; Reading project registers...
                    </div>
                ) : projects.length === 0 ? (
                    <div className="p-12 text-center text-gray-500 italic text-sm">
                        No projects recorded. Add your first project above!
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead className="bg-black/30 border-b border-white/[0.04] text-slate-400 font-orbitron uppercase text-[10px] tracking-wider font-bold">
                                <tr>
                                    <th className="p-4 pl-6">Photo</th>
                                    <th className="p-4">Title</th>
                                    <th className="p-4">Description</th>
                                    <th className="p-4">Tags</th>
                                    <th className="p-4 pr-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.02]">
                                {projects.map((item) => {
                                    const photoSrc = item.image_url || item.image || "";
                                    return (
                                        <tr key={item.id} className="hover:bg-white/[0.01] transition-colors">
                                            <td className="p-4 pl-6">
                                                <div className="w-14 h-10 rounded-lg overflow-hidden border border-white/10 bg-black/40 flex items-center justify-center shrink-0">
                                                    {photoSrc ? (
                                                        /* eslint-disable-next-line @next/next/no-img-element */
                                                        <img
                                                            src={photoSrc}
                                                            alt={item.title}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <span className="text-base" title="No photo uploaded">
                                                            {item.emoji || "HW"}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="p-4 text-white font-medium">{item.title}</td>
                                            <td className="p-4 text-gray-400 max-w-xs truncate">{item.description}</td>
                                            <td className="p-4">
                                                <div className="flex flex-wrap gap-1">
                                                    {(item.tags || []).map((t, i) => {
                                                        if (!t) return null;
                                                        const label = typeof t === "string" ? t : t.label || "";
                                                        return (
                                                            <span key={i} className="px-1.5 py-0.5 bg-white/5 rounded text-[10px] text-gray-400 font-mono">
                                                                {label}
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            </td>
                                            <td className="p-4 pr-6 text-right flex justify-end gap-2 items-center">
                                                <button onClick={() => handleEdit(item)}
                                                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-gray-300 text-[10px] font-orbitron font-bold rounded tracking-wider transition-colors">
                                                    EDIT
                                                </button>
                                                <button onClick={() => handleDelete(item.id)}
                                                    className="px-2.5 py-1.5 bg-red-950/20 hover:bg-red-600 border border-red-500/30 text-red-400 hover:text-white text-[10px] font-orbitron font-bold rounded tracking-wider transition-colors">
                                                    DELETE
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
