"use client";

import React from "react";
import { REQUISITION_LIMITS, PROJECT_TYPES } from "@/schemas/requisition.schema";

export default function ProjectDetailsSection({ formData, setFormData, errors }) {
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-7 space-y-5 font-inter">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
        <h3 className="font-orbitron text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
          Project &amp; Research Details
        </h3>
        <span className="text-xs text-[var(--text-secondary)] font-mono">Step 1 of 3</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Project Title */}
        <div className="md:col-span-2 space-y-2">
          <div className="flex justify-between items-center text-xs sm:text-sm">
            <label className="text-[var(--text-primary)] font-semibold font-inter">
              Project Title <span className="text-red-400">*</span>
            </label>
            <span className="text-[var(--text-secondary)] font-mono text-xs">
              {(formData.project_title || "").length} / {REQUISITION_LIMITS.PROJECT_TITLE_MAX}
            </span>
          </div>
          <input
            type="text"
            maxLength={REQUISITION_LIMITS.PROJECT_TITLE_MAX}
            placeholder="e.g. Autonomous Micromouse Robot"
            value={formData.project_title || ""}
            onChange={(e) => handleChange("project_title", e.target.value)}
            className="w-full min-h-[46px] bg-[var(--bg-card)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-steel)] transition duration-200"
          />
          {errors?.project_title && (
            <p className="text-xs sm:text-sm text-red-400 font-medium">{errors.project_title}</p>
          )}
        </div>

        {/* Project Type Dropdown */}
        <div className="space-y-2">
          <label className="text-xs sm:text-sm text-[var(--text-primary)] font-semibold block font-inter">
            Project Type <span className="text-red-400">*</span>
          </label>
          <select
            value={formData.project_type || ""}
            onChange={(e) => handleChange("project_type", e.target.value)}
            className="w-full min-h-[46px] bg-[var(--bg-card)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-base text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] transition duration-200"
          >
            <option value="" disabled className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
              Select category
            </option>
            {PROJECT_TYPES.map((type) => (
              <option key={type} value={type} className="bg-[var(--bg-secondary)] text-[var(--text-primary)]">
                {type}
              </option>
            ))}
          </select>
          {errors?.project_type && (
            <p className="text-xs sm:text-sm text-red-400 font-medium">{errors.project_type}</p>
          )}
        </div>

        {/* Faculty Mentor */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs sm:text-sm">
            <label className="text-[var(--text-primary)] font-semibold font-inter">
              Faculty Mentor <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
            </label>
            <span className="text-[var(--text-secondary)] font-mono text-xs">
              {(formData.faculty_mentor || "").length} / {REQUISITION_LIMITS.FACULTY_MENTOR_MAX}
            </span>
          </div>
          <input
            type="text"
            maxLength={REQUISITION_LIMITS.FACULTY_MENTOR_MAX}
            placeholder="e.g. Dr. Ravishankar P Desai"
            value={formData.faculty_mentor || ""}
            onChange={(e) => handleChange("faculty_mentor", e.target.value)}
            className="w-full min-h-[46px] bg-[var(--bg-card)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-steel)] transition duration-200"
          />
        </div>

        {/* Project Description */}
        <div className="md:col-span-2 space-y-2">
          <div className="flex justify-between items-center text-xs sm:text-sm">
            <label className="text-[var(--text-primary)] font-semibold font-inter">
              Project Description <span className="text-red-400">*</span>
            </label>
            <span className="text-[var(--text-secondary)] font-mono text-xs">
              {(formData.project_desc || "").length} / {REQUISITION_LIMITS.PROJECT_DESC_MAX}
            </span>
          </div>
          <textarea
            rows={3}
            maxLength={REQUISITION_LIMITS.PROJECT_DESC_MAX}
            placeholder="Summary of project scope, architecture, and milestones..."
            value={formData.project_desc || ""}
            onChange={(e) => handleChange("project_desc", e.target.value)}
            className="w-full bg-[var(--bg-card)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-steel)] transition duration-200 resize-none"
          />
          {errors?.project_desc && (
            <p className="text-xs sm:text-sm text-red-400 font-medium">{errors.project_desc}</p>
          )}
        </div>

        {/* Purpose of Hardware */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs sm:text-sm">
            <label className="text-[var(--text-primary)] font-semibold font-inter">
              Purpose of Hardware <span className="text-red-400">*</span>
            </label>
            <span className="text-[var(--text-secondary)] font-mono text-xs">
              {(formData.purpose || "").length} / {REQUISITION_LIMITS.PURPOSE_MAX}
            </span>
          </div>
          <textarea
            rows={2}
            maxLength={REQUISITION_LIMITS.PURPOSE_MAX}
            placeholder="How these components will be used in the build..."
            value={formData.purpose || ""}
            onChange={(e) => handleChange("purpose", e.target.value)}
            className="w-full bg-[var(--bg-card)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-steel)] transition duration-200 resize-none"
          />
          {errors?.purpose && (
            <p className="text-xs sm:text-sm text-red-400 font-medium">{errors.purpose}</p>
          )}
        </div>

        {/* Expected Outcome */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs sm:text-sm">
            <label className="text-[var(--text-primary)] font-semibold font-inter">
              Expected Outcome <span className="text-red-400">*</span>
            </label>
            <span className="text-[var(--text-secondary)] font-mono text-xs">
              {(formData.expected_outcome || "").length} / {REQUISITION_LIMITS.EXPECTED_OUTCOME_MAX}
            </span>
          </div>
          <textarea
            rows={2}
            maxLength={REQUISITION_LIMITS.EXPECTED_OUTCOME_MAX}
            placeholder="Working prototype, benchmark, or test deliverable..."
            value={formData.expected_outcome || ""}
            onChange={(e) => handleChange("expected_outcome", e.target.value)}
            className="w-full bg-[var(--bg-card)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-steel)] transition duration-200 resize-none"
          />
          {errors?.expected_outcome && (
            <p className="text-xs sm:text-sm text-red-400 font-medium">{errors.expected_outcome}</p>
          )}
        </div>
      </div>
    </div>
  );
}
