"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import useAuth from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import ProjectDetailsSection from "./ProjectDetailsSection";
import CascadingComponentSelector from "./CascadingComponentSelector";
import SelectedComponentsTable from "./SelectedComponentsTable";
import BorrowDurationPicker from "./BorrowDurationPicker";
import TermsAndSubmitSection from "./TermsAndSubmitSection";
import { validateRequisitionForm, generateTempRequestId } from "@/schemas/requisition.schema";
import { generateRequisitionPDF } from "@/lib/pdf/generateRequisitionPDF";
import Link from "next/link";

const stepVariants = {
  initial: { opacity: 0, x: 25, scale: 0.98 },
  animate: { opacity: 1, x: 0, scale: 1, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, x: -25, scale: 0.98, transition: { duration: 0.25 } },
};

export default function RequisitionForm({ isEmbedded = false }) {
  const router = useRouter();
  const { user, profile, isAuthenticated, loading: authLoading } = useAuth();
  const wizardRef = useRef(null);

  const [currentStep, setCurrentStep] = useState(1);
  const [existingPendingRequest, setExistingPendingRequest] = useState(null);
  const [checkingPending, setCheckingPending] = useState(true);

  const [formData, setFormData] = useState({
    project_title: "",
    project_desc: "",
    faculty_mentor: "",
    project_type: "",
    expected_outcome: "",
    purpose: "",
    takeaway_date: "",
    return_date: "",
    total_days: 0,
    agreedToPolicies: false,
  });

  const [selectedItems, setSelectedItems] = useState([]);
  const [activeComponent, setActiveComponent] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successPayload, setSuccessPayload] = useState(null);

  // Check Duplicate Request Protection on mount
  useEffect(() => {
    const checkPendingRequests = async () => {
      if (!user?.id) {
        setCheckingPending(false);
        return;
      }

      try {
        const { data } = await supabase
          .from("hardware_requests")
          .select("*")
          .eq("user_id", user.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(1);

        if (data && data.length > 0) {
          setExistingPendingRequest(data[0]);
        }
      } catch (err) {
        console.error("Error checking pending hardware requests:", err);
      } finally {
        setCheckingPending(false);
      }
    };

    checkPendingRequests();
  }, [user]);

  // Handle Add Component to selected items array (pure immutable state update)
  const handleAddComponent = (newItem) => {
    setSelectedItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.id === newItem.id);
      if (existingIdx >= 0) {
        return prev.map((item, idx) =>
          idx === existingIdx ? { ...item, qty: item.qty + newItem.qty } : item
        );
      }
      return [...prev, { ...newItem }];
    });
    setErrors((prev) => ({ ...prev, items: null }));
  };

  // Smooth scroll to wizard container without sending browser to top of page
  const scrollToWizardContainer = () => {
    if (wizardRef.current) {
      const rect = wizardRef.current.getBoundingClientRect();
      if (rect.top < 0 || rect.top > window.innerHeight * 0.4) {
        wizardRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  // Step Validation & Navigation Logic
  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.project_title?.trim()) newErrors.project_title = "Project Title is required.";
    if (!formData.project_type) newErrors.project_type = "Project Type is required.";
    if (!formData.project_desc?.trim()) newErrors.project_desc = "Project Description is required.";
    if (!formData.purpose?.trim()) newErrors.purpose = "Purpose of Hardware is required.";
    if (!formData.expected_outcome?.trim()) newErrors.expected_outcome = "Expected Outcome is required.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    if (selectedItems.length === 0) {
      setErrors({ items: "Please add at least one hardware component to your requisition list." });
      return false;
    }
    setErrors({});
    return true;
  };

  const handleNextStep = () => {
    if (currentStep === 1) {
      if (validateStep1()) {
        setCurrentStep(2);
        scrollToWizardContainer();
      }
    } else if (currentStep === 2) {
      if (validateStep2()) {
        setCurrentStep(3);
        scrollToWizardContainer();
      }
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      scrollToWizardContainer();
    }
  };

  const handleStepClick = (targetStep) => {
    if (targetStep === 1) {
      setCurrentStep(1);
      scrollToWizardContainer();
    } else if (targetStep === 2) {
      if (validateStep1()) {
        setCurrentStep(2);
        scrollToWizardContainer();
      }
    } else if (targetStep === 3) {
      if (validateStep1() && validateStep2()) {
        setCurrentStep(3);
        scrollToWizardContainer();
      }
    }
  };

  // Handle Form Submission
  const handleSubmit = async () => {
    if (!user?.id) {
      setErrors({ agreedToPolicies: "Please sign in to submit a hardware requisition." });
      return;
    }
    if (profile?.status !== "accepted") {
      setErrors({ agreedToPolicies: "Only approved club members or verified college student accounts can submit hardware requisitions." });
      return;
    }

    const validation = validateRequisitionForm(formData, selectedItems);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const tempId = generateTempRequestId();

      const requestPayload = {
        temp_request_id: tempId,
        user_id: user.id,
        user_name: profile?.name || user.email?.split("@")[0] || "Member",
        member_id: profile?.member_id || profile?.memberId || "Not Assigned",
        roll_number: profile?.roll_number || profile?.rollNumber || "Not Provided",
        department: profile?.branch || profile?.department || "N/A",
        section: profile?.section || "A",
        year: profile?.year || "1",
        email: profile?.email || user.email,
        phone: profile?.phone || "N/A",
        photo_url: profile?.photoURL || "",
        project_title: formData.project_title,
        project_desc: formData.project_desc,
        faculty_mentor: formData.faculty_mentor || null,
        project_type: formData.project_type,
        expected_outcome: formData.expected_outcome,
        purpose: formData.purpose,
        takeaway_date: formData.takeaway_date,
        return_date: formData.return_date,
        total_days: formData.total_days,
        status: "pending",
      };

      const { data: requestData, error: reqError } = await supabase
        .from("hardware_requests")
        .insert(requestPayload)
        .select()
        .single();

      if (reqError) throw reqError;

      const itemsPayload = selectedItems.map((item) => ({
        request_id: requestData.id,
        hardware_id: item.hardware_id || item.id,
        hardware_name: item.name,
        qty: item.qty,
        available_at_request_time: item.available_at_request_time || item.availableQuantity || 0,
        remarks: item.remarks || "",
      }));

      const { error: itemsError } = await supabase
        .from("hardware_request_items")
        .insert(itemsPayload);

      if (itemsError) throw itemsError;

      setSuccessPayload(requestPayload);

      try {
        await generateRequisitionPDF(requestPayload, selectedItems);
      } catch (pdfErr) {
        console.warn("Requisition saved, but automatic PDF download failed:", pdfErr);
      }
    } catch (err) {
      console.error("Requisition submission error:", err);
      alert("Failed to submit requisition: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || checkingPending) {
    return (
      <div className="py-12 text-center space-y-3 font-inter">
        <div className="w-7 h-7 rounded-full border-2 border-[var(--accent-steel)]/30 border-t-[var(--accent-steel)] animate-spin mx-auto" />
        <p className="text-xs sm:text-sm font-mono text-[var(--text-secondary)]">Checking inventory session...</p>
      </div>
    );
  }

  // Compact architectural overview for logged-out visitors on the homepage
  if (isEmbedded && !isAuthenticated) {
    return (
      <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)] p-5 sm:p-8 space-y-6 font-inter">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {[
            {
              step: "01",
              title: "Authenticate Account",
              desc: "Sign in or register using your institutional @*.amrita.edu student email address.",
            },
            {
              step: "02",
              title: "Select Components",
              desc: "Choose microcontrollers, sensors, or actuators from live stock and set borrow dates.",
            },
            {
              step: "03",
              title: "Collect at Lab A-609",
              desc: "Download the generated PDF requisition slip for faculty/admin approval and hardware issue.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="p-4 sm:p-5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-2"
            >
              <span className="text-xs font-mono font-semibold text-[var(--accent-orange)] tracking-wider block">
                STEP {item.step}
              </span>
              <h3 className="text-base font-bold font-orbitron text-[var(--text-primary)]">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs font-mono text-[var(--text-muted)]">
            ISSUE DESK: LAB A-609 · AVV AMARAVATI CAMPUS
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link
              href="/join-us?tier=general"
              className="min-h-[46px] px-5 py-3 rounded-md bg-[var(--bg-secondary)] hover:bg-[var(--bg-card-hover)] border-[1.5px] border-[var(--border-card)] text-[var(--text-primary)] font-orbitron font-bold text-xs tracking-wider transition-colors flex items-center justify-center text-center"
            >
              Create General Account
            </Link>
            <Link
              href="/login?mode=general"
              className="min-h-[46px] px-6 py-3 rounded-md bg-[var(--accent-orange)] hover:brightness-105 text-white font-orbitron font-bold text-xs tracking-wider border-[1.5px] border-[var(--text-primary)] shadow-[2px_2px_0px_var(--text-primary)] transition-all flex items-center justify-center gap-2 text-center"
            >
              <span>General Member Login</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Duplicate Request Protection Display
  if (existingPendingRequest) {
    return (
      <div className="max-w-3xl mx-auto py-6 space-y-6 font-inter">
        <div className="bg-[var(--bg-card)] p-6 sm:p-8 rounded-xl space-y-4 text-center border border-[var(--border-card)]">
          <div className="w-12 h-12 rounded-lg bg-[var(--accent-orange-glow)] text-[var(--accent-orange)] flex items-center justify-center mx-auto border border-[var(--border-card)]">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-lg sm:text-xl font-bold font-orbitron text-[var(--text-primary)]">
            Active Pending Requisition
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed">
            You currently have an active hardware request{" "}
            <span className="font-mono requisition-accent font-bold">
              {existingPendingRequest.temp_request_id}
            </span>{" "}
            submitted on {new Date(existingPendingRequest.created_at).toLocaleDateString("en-IN")}{" "}
            which is pending administrator approval.
          </p>
          <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-card)] text-xs sm:text-sm text-[var(--text-primary)] font-mono text-left max-w-md mx-auto space-y-1.5">
            <div><span className="text-[var(--text-muted)]">Project:</span> {existingPendingRequest.project_title}</div>
            <div><span className="text-[var(--text-muted)]">Takeaway Date:</span> {existingPendingRequest.takeaway_date}</div>
            <div><span className="text-[var(--text-muted)]">Status:</span> Pending Admin Review</div>
          </div>
          <div className="pt-2 flex justify-center gap-4">
            <Link
              href="/member"
              className="px-6 py-3 rounded-xl bg-[var(--accent-steel)] hover:brightness-110 text-white font-bold text-xs sm:text-sm font-orbitron transition shadow-lg shadow-[var(--accent-steel-glow)]"
            >
              GO TO MEMBER HUB
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Success Screen After Submission
  if (successPayload) {
    return (
      <div className="max-w-3xl mx-auto py-8 space-y-6 font-inter text-center">
        <div className="glass-card p-8 rounded-2xl shadow-2xl space-y-6 border-[var(--border-card)]">
          <div className="w-16 h-16 rounded-full bg-[var(--accent-teal-glow)] text-[var(--accent-teal)] flex items-center justify-center mx-auto border border-[var(--accent-teal)]/30">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold font-orbitron text-[var(--text-primary)]">
              HARDWARE REQUEST SUBMITTED SUCCESSFULLY!
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-lg mx-auto">
              Your temporary requisition ID is{" "}
              <span className="font-mono requisition-accent font-bold text-base">
                {successPayload.temp_request_id}
              </span>
              . The official PDF requisition form has been generated and downloaded to your device.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-card)] text-xs sm:text-sm text-[var(--text-primary)] font-mono text-left max-w-md mx-auto space-y-2">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Temporary ID:</span>
              <span className="requisition-accent font-bold">{successPayload.temp_request_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Final Requisition ID:</span>
              <span className="text-[var(--accent-orange)] font-bold">Assigned Upon Approval</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Status:</span>
              <span className="text-[var(--accent-teal)] font-bold">Pending Admin Approval</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              onClick={() => generateRequisitionPDF(successPayload, selectedItems)}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] font-medium text-xs sm:text-sm font-mono transition border border-[var(--border-card)]"
            >
              Download PDF Again
            </button>

            <Link
              href="/member"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[var(--accent-steel)] hover:brightness-110 text-white font-bold text-xs sm:text-sm font-orbitron transition shadow-lg shadow-[var(--accent-steel-glow)]"
            >
              TRACK IN MEMBER HUB →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Active component manual calculation
  const displayManualComponent = activeComponent || (selectedItems.length > 0 ? selectedItems[selectedItems.length - 1] : null);
  const totalHardwareQty = selectedItems.reduce((acc, i) => acc + (i.qty || 1), 0);

  return (
    <div ref={wizardRef} className="space-y-6 max-w-6xl mx-auto font-inter scroll-mt-24">
      {/* Page Title Header (rendered when standalone / non-embedded) */}
      {!isEmbedded && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
            <Link
              href="/member"
              className="min-h-[40px] inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
            >
              ← Back to Member Hub
            </Link>
            <Link
              href="/"
              className="min-h-[40px] inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
            >
              Main Site ↗
            </Link>
          </div>
          <div className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
            <span className="section-label">Lab A-609 · Inventory</span>
            <h1 className="text-2xl sm:text-4xl font-bold font-orbitron text-[var(--text-primary)] tracking-tight">
              Hardware Requisition
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl font-inter">
              Reserve components, sensors, and microcontrollers for robotics builds. Generated PDF requests require administrator sign-off before physical issue.
            </p>
          </div>
        </div>
      )}

      {/* Multi-Step Wizard Architectural Container */}
      <div className="bg-[var(--bg-card)] rounded-xl p-4 sm:p-8 relative overflow-hidden space-y-6 border border-[var(--border-card)]">
        {/* Compact Architectural 3-Step Bar */}
        <div className="grid grid-cols-3 gap-2 relative z-10" role="tablist" aria-label="Requisition steps">
          {[
            { num: 1, code: "01", label: "Project" },
            { num: 2, code: "02", label: "Components" },
            { num: 3, code: "03", label: "Schedule" },
          ].map((step) => {
            const isActive = currentStep === step.num;
            const isDone = currentStep > step.num;
            return (
              <button
                key={step.num}
                type="button"
                onClick={() => handleStepClick(step.num)}
                className={`min-h-[44px] px-2.5 sm:px-4 py-2.5 rounded-lg border text-left transition-colors flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? "bg-[var(--accent-steel-glow)] border-[var(--accent-steel)] text-[var(--text-primary)]"
                    : isDone
                    ? "bg-[var(--bg-secondary)] border-[var(--accent-teal)]/40 text-[var(--accent-teal)]"
                    : "bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-muted)]"
                }`}
              >
                <span className="font-mono text-xs font-bold shrink-0">
                  {isDone ? "✓" : step.code}
                </span>
                <span className="font-orbitron text-xs sm:text-sm font-semibold truncate">
                  {step.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Animated Step Wizard Content */}
        <AnimatePresence mode="wait">
          {/* STEP 1: Project Information */}
          {currentStep === 1 && (
            <motion.div
              key="step-1"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-6 relative z-10"
            >
              <ProjectDetailsSection
                formData={formData}
                setFormData={setFormData}
                errors={errors}
              />

              {/* Step 1 Bottom Action Bar */}
              <div className="flex justify-end pt-5 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-lg bg-[var(--accent-steel)] hover:brightness-110 text-white font-semibold text-xs sm:text-sm font-orbitron tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue to Components</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Component Selection & Inventory */}
          {currentStep === 2 && (
            <motion.div
              key="step-2"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-6 relative z-10"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                {/* Left: Component Catalog & Table */}
                <div className="lg:col-span-2 space-y-6">
                  <CascadingComponentSelector
                    onAddComponent={handleAddComponent}
                    selectedItems={selectedItems}
                    onActiveComponentChange={setActiveComponent}
                    isAuthenticated={isAuthenticated}
                  />

                  <SelectedComponentsTable
                    selectedItems={selectedItems}
                    setSelectedItems={setSelectedItems}
                    errorMsg={errors.items}
                  />
                </div>

                {/* Right: Request Summary Card for Step 2 */}
                <div className="lg:col-span-1 space-y-5 bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-xl p-5">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                    <h3 className="font-orbitron text-xs sm:text-sm font-bold text-[var(--text-primary)] tracking-wider">
                      Request Summary
                    </h3>
                  </div>

                  <div className="p-3 rounded-xl bg-[var(--accent-steel-glow)] border border-[var(--border-card)] text-xs sm:text-sm flex items-center justify-between font-mono">
                    <span className="text-[var(--text-secondary)]">Status:</span>
                    <span className="requisition-accent font-bold">Pending Approval</span>
                  </div>

                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="flex justify-between items-center text-[var(--text-secondary)] font-mono">
                      <span>Unique Components:</span>
                      <span className="text-[var(--text-primary)] font-bold">{selectedItems.length}</span>
                    </div>
                    <div className="flex justify-between items-center text-[var(--text-secondary)] font-mono">
                      <span>Total Units Requested:</span>
                      <span className="text-[var(--accent-teal)] font-bold">{totalHardwareQty}</span>
                    </div>

                    {selectedItems.length > 0 ? (
                      <div className="max-h-48 overflow-y-auto space-y-1.5 pt-2 pr-1 text-xs sm:text-sm">
                        {selectedItems.map((item, idx) => (
                          <div
                            key={idx}
                            onClick={() => setActiveComponent(item)}
                            className={`flex justify-between items-center bg-[var(--bg-secondary)] p-2.5 rounded-xl border transition cursor-pointer ${
                              displayManualComponent?.id === item.id
                                ? "border-[var(--accent-steel)] bg-[var(--accent-steel-glow)]"
                                : "border-[var(--border-card)] hover:border-[var(--text-secondary)]"
                            }`}
                          >
                            <span className="text-[var(--text-primary)] font-medium truncate max-w-[130px]" title={item.name}>
                              {item.name}
                            </span>
                            <span className="requisition-accent font-mono font-bold">×{item.qty}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 rounded-xl border border-dashed border-[var(--border-card)] text-center space-y-2 bg-[var(--bg-secondary)] my-2">
                        <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] font-orbitron">No hardware selected</p>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          Select components from the inventory to build your requisition.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 2 Bottom Navigation Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-5 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="w-full sm:w-auto min-h-[46px] px-5 py-3 rounded-lg bg-[var(--bg-secondary)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] font-medium text-xs sm:text-sm font-orbitron transition border border-[var(--border-card)] flex items-center justify-center gap-2 cursor-pointer"
                >
                  ← Project Details
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={selectedItems.length === 0}
                  className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-lg bg-[var(--accent-steel)] hover:brightness-110 text-white font-semibold text-xs sm:text-sm font-orbitron tracking-wider transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue to Schedule</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Borrow Duration, Policies & Final Submit */}
          {currentStep === 3 && (
            <motion.div
              key="step-3"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-6 relative z-10"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                {/* Left: Schedule & Regulations */}
                <div className="lg:col-span-2 space-y-6">
                  <BorrowDurationPicker
                    formData={formData}
                    setFormData={setFormData}
                    errors={errors}
                  />

                  <TermsAndSubmitSection
                    formData={formData}
                    setFormData={setFormData}
                    submitting={submitting}
                    onSubmit={handleSubmit}
                    errors={errors}
                  />
                </div>

                {/* Right: Final Request Summary Card */}
                <div className="lg:col-span-1 space-y-5 bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-xl p-5">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                    <h3 className="font-orbitron text-xs sm:text-sm font-bold text-[var(--text-primary)] tracking-wider">
                      Request Summary
                    </h3>
                  </div>

                  <div className="p-3 rounded-xl bg-[var(--accent-steel-glow)] border border-[var(--border-card)] text-xs sm:text-sm flex items-center justify-between font-mono">
                    <span className="text-[var(--text-secondary)]">Current Status:</span>
                    <span className="requisition-accent font-bold">Pending Approval</span>
                  </div>

                  {/* Project Name Summary */}
                  {formData.project_title && (
                    <div className="bg-[var(--bg-secondary)] p-3 rounded-xl border border-[var(--border-card)] space-y-0.5 text-xs sm:text-sm">
                      <span className="text-xs text-[var(--text-muted)] font-mono block">Project:</span>
                      <p className="text-[var(--text-primary)] font-semibold truncate" title={formData.project_title}>
                        {formData.project_title}
                      </p>
                    </div>
                  )}

                  {/* Selected Components List */}
                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="flex justify-between items-center text-[var(--text-secondary)] font-mono">
                      <span>Selected Items:</span>
                      <span className="text-[var(--text-primary)] font-bold">{selectedItems.length} ({totalHardwareQty} units)</span>
                    </div>

                    <div className="max-h-36 overflow-y-auto space-y-1.5 pt-1 pr-1">
                      {selectedItems.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => setActiveComponent(item)}
                          className={`flex justify-between items-center bg-[var(--bg-secondary)] p-2.5 rounded-xl border transition cursor-pointer ${
                            displayManualComponent?.id === item.id
                              ? "border-[var(--accent-steel)] bg-[var(--accent-steel-glow)]"
                              : "border-[var(--border-card)] hover:border-[var(--text-secondary)]"
                          }`}
                        >
                          <span className="text-[var(--text-primary)] font-medium truncate max-w-[120px]" title={item.name}>
                            {item.name}
                          </span>
                          <span className="requisition-accent font-mono font-bold">×{item.qty}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Borrow Duration Summary */}
                  <div className="pt-3 border-t border-[var(--border-card)] space-y-2 text-xs sm:text-sm">
                    <span className="text-[var(--text-secondary)] font-mono block">Borrow Schedule:</span>
                    <div className="bg-[var(--bg-secondary)] p-3 rounded-xl border border-[var(--border-card)] space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Takeaway:</span>
                        <span className="text-[var(--text-primary)] font-mono">{formData.takeaway_date || "Not Set"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Return:</span>
                        <span className="text-[var(--text-primary)] font-mono">{formData.return_date || "Not Set"}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-[var(--border-card)] font-orbitron font-bold">
                        <span className="text-[var(--text-secondary)]">Total Duration:</span>
                        <span className={formData.total_days > 0 ? "requisition-accent" : "text-[var(--text-muted)]"}>
                          {formData.total_days > 0 ? `${formData.total_days} Days` : "--"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Active Component Manual Card */}
                  <div className="pt-3 border-t border-[var(--border-card)] space-y-2 text-xs sm:text-sm">
                    <span className="text-[var(--text-secondary)] font-mono block">Current Component Manual:</span>
                    {displayManualComponent ? (
                      <div className="bg-[var(--bg-secondary)] p-3 rounded-xl border border-[var(--border-card)] space-y-2">
                        <div className="font-semibold text-[var(--text-primary)] truncate" title={displayManualComponent.name}>
                          {displayManualComponent.name}
                        </div>
                        {displayManualComponent.manual_url ? (
                          <div className="flex flex-col gap-1.5">
                            <a
                              href={displayManualComponent.manual_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full text-center px-3 py-2 rounded-lg bg-[var(--accent-steel-glow)] hover:opacity-90 requisition-accent border border-[var(--border-card)] font-medium transition flex items-center justify-center gap-1 text-xs"
                            >
                              View Datasheet
                            </a>
                            <a
                              href={displayManualComponent.manual_url}
                              download
                              className="w-full text-center px-3 py-2 rounded-lg bg-[var(--accent-teal-glow)] hover:opacity-90 text-[var(--accent-teal)] border border-[var(--border-card)] font-medium transition flex items-center justify-center gap-1 text-xs"
                            >
                              Download Datasheet
                            </a>
                          </div>
                        ) : (
                          <span className="font-mono text-[var(--text-muted)] block text-xs">
                            No datasheet attached
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-card)] text-xs text-[var(--text-muted)] font-mono">
                        Select a component to view datasheet
                      </div>
                    )}
                  </div>

                  {/* Registered Profile Notice */}
                  <div className="p-3 rounded-xl bg-[var(--accent-steel-glow)] border border-[var(--border-card)] text-xs requisition-accent leading-normal font-mono">
                    Registered profile details are populated automatically on the generated requisition form.
                  </div>

                  {/* Single Primary Submit Action Button */}
                  <div className="pt-3 border-t border-[var(--border-card)] space-y-2">
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={!formData.agreedToPolicies || selectedItems.length === 0 || submitting}
                      className="w-full py-4 px-4 rounded-xl bg-[var(--accent-steel)] hover:brightness-110 text-white font-bold text-xs sm:text-sm font-orbitron tracking-wider transition-all shadow-lg shadow-[var(--accent-steel-glow)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                    >
                      {submitting ? (
                        <>
                          <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                          GENERATING...
                        </>
                      ) : (
                        <>
                          GENERATE HARDWARE REQUEST
                        </>
                      )}
                    </button>

                    {!formData.agreedToPolicies && (
                      <p className="text-xs text-[var(--accent-orange)] text-center font-mono">
                        * Must accept hardware policies to generate request
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 3 Bottom Navigation Bar */}
              <div className="flex items-center justify-between pt-5 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="w-full sm:w-auto min-h-[46px] px-5 py-3 rounded-lg bg-[var(--bg-secondary)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] font-medium text-xs sm:text-sm font-orbitron transition border border-[var(--border-card)] flex items-center justify-center gap-2 cursor-pointer"
                >
                  ← Back to Components
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
