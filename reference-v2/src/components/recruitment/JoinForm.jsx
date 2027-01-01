"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { validateRecruitmentField } from "@/schemas/user.schema";
import FormProgress from "./FormProgress";
import SuccessScreen from "./SuccessScreen";
import Link from "next/link";
import ThemeSwitcher from "@/components/ui/ThemeSwitcher";
import useAuth from "@/hooks/useAuth";
import { isStaffRole } from "@/utils/constants";

const DRAFT_KEY = "robotics_recruitment_draft";
const TOTAL_STEPS = 9;

export default function JoinForm() {
  const router = useRouter();
  const { user, profile, isAuthenticated, isAdmin, loading: authLoading, logout } = useAuth();
  const isStaff = isAdmin || isStaffRole(profile?.role);

  // Flow Mode selection (null: Selection Screen, 'requisition': Hardware Requisition, 'recruitment': Core Team recruitment)
  const [flowMode, setFlowMode] = useState(null);

  // Hardware Requisition Form States
  const [reqFormData, setReqFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqSuccess, setReqSuccess] = useState(false);

  // OTP Verification States
  const [showOtpVerify, setShowOtpVerify] = useState(false);
  const [otpToken, setOtpToken] = useState("");
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [targetEmail, setTargetEmail] = useState("");
  const [signupPendingPayload, setSignupPendingPayload] = useState(null);

  // Form Field States (Core Team Recruitment)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    year: "",
    branch: "",
    section: "",
    interests: "",
    reason: "",
    photoURL: "",
  });

  // Password Visibility Toggle States
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showReqPassword, setShowReqPassword] = useState(false);
  const [showReqConfirmPassword, setShowReqConfirmPassword] = useState(false);

  // UI Flow States
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);
  const [submittingMsg, setSubmittingMsg] = useState("");

  const inputRef = useRef(null);

  // 1. Load Draft from LocalStorage + check ?tier=general|primary URL query on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tier = params.get("tier");
      if (tier === "general") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFlowMode("requisition");
      } else if (tier === "primary") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFlowMode("recruitment");
      }
    }
    const savedDraft = localStorage.getItem(DRAFT_KEY);
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFormData((prev) => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error("Error loading form draft:", e);
      }
    }
  }, []);

  // 2. Autosave Draft on state change
  useEffect(() => {
    // Exclude password from localStorage draft autosave for security
    const { password, photoURL, ...safeData } = formData;
    localStorage.setItem(DRAFT_KEY, JSON.stringify(safeData));
  }, [formData]);

  // 3. Auto-focus inputs on slide change
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setErrorMsg("");
  }, [currentStep]);

  // 4. Keyboard Navigation Handler (Enter Key)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (flowMode !== 'recruitment') return;
      if (e.key === "Enter") {
        e.preventDefault();
        // If textarea is focused, let Enter insert newline unless Ctrl/Cmd is held
        if (document.activeElement?.tagName === "TEXTAREA" && !e.ctrlKey) {
          return;
        }
        
        if (currentStep === TOTAL_STEPS) {
          handleSubmit();
        } else {
          handleNext();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentStep, formData, selectedPhoto, flowMode]);

  // 5. Image Compression Utility (Handles high-res photos > 5MB, PNGs, and HEIC files)
  const compressImage = async (file) => {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.src = objectUrl;

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 600;
        const MAX_HEIGHT = 600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        
        // Draw white background so transparent PNGs don't turn black on JPEG conversion
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Always force image/jpeg at 0.75 quality to guarantee compression down to ~30-80KB
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const cleanName = file.name.replace(/\.[^/.]+$/, "") + ".jpg";
              resolve(new File([blob], cleanName, { type: "image/jpeg" }));
            } else {
              // Fallback for browsers where toBlob canvas output fails
              try {
                const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
                const arr = dataUrl.split(",");
                const bstr = atob(arr[1]);
                let n = bstr.length;
                const u8arr = new Uint8Array(n);
                while (n--) {
                  u8arr[n] = bstr.charCodeAt(n);
                }
                const fallbackBlob = new Blob([u8arr], { type: "image/jpeg" });
                const cleanName = file.name.replace(/\.[^/.]+$/, "") + ".jpg";
                resolve(new File([fallbackBlob], cleanName, { type: "image/jpeg" }));
              } catch (e) {
                reject(new Error("Image processing failed"));
              }
            }
          },
          "image/jpeg",
          0.75
        );
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Unable to read image file. Please select a valid JPEG or PNG file."));
      };
    });
  };

  // File Selector Callback
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/") && !/\.(jpg|jpeg|png|webp|heic|heif)$/i.test(file.name)) {
      setErrorMsg("Please upload an image file only.");
      return;
    }

    try {
      setErrorMsg("");
      setIsUploading(true);
      
      // Dynamic Client-side Compression (handles > 5MB files)
      const compressed = await compressImage(file);
      setSelectedPhoto(compressed);
      
      // Preview rendering
      const previewUrl = URL.createObjectURL(compressed);
      setPhotoPreview(previewUrl);
    } catch (err) {
      console.error("Compression error:", err);
      setErrorMsg(err.message || "Failed to process image. Try selecting a smaller JPG or PNG image.");
    } finally {
      setIsUploading(false);
    }
  };

  // Checks for registered duplicate emails (uses SECURITY DEFINER RPC when available)
  const checkDuplicateEmail = async (emailToCheck) => {
    const normalized = emailToCheck.trim().toLowerCase();
    try {
      const { data: rpcExists, error: rpcErr } = await supabase.rpc("check_email_registered", {
        p_email: normalized,
      });
      if (!rpcErr && typeof rpcExists === "boolean") {
        return rpcExists;
      }

      const { data, error } = await supabase
        .from("users")
        .select("uid")
        .eq("email", normalized)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    } catch (e) {
      console.error("Duplicate check error:", e);
      return false;
    }
  };

  async function handleNext() {
    setErrorMsg("");

    // Identify field for validation
    let validationField = "";
    let validationValue = "";

    switch (currentStep) {
      case 1:
        validationField = "name";
        validationValue = formData.name;
        break;
      case 2:
        validationField = "email";
        validationValue = formData.email;
        if (formData.email && !/@(?:[a-z0-9-]+\.)*amrita\.edu$/i.test(formData.email.trim())) {
          setErrorMsg("Please enter your official Amrita college email address (@*.amrita.edu).");
          return;
        }
        break;
      case 3:
        validationField = "password";
        validationValue = formData.password;
        if (formData.password !== formData.confirmPassword) {
          setErrorMsg("Passwords do not match. Please re-enter your password.");
          return;
        }
        break;
      case 4:
        validationField = "year";
        validationValue = formData.year;
        break;
      case 5:
        validationField = "branch";
        validationValue = formData.branch;
        break;
      case 6:
        validationField = "section";
        validationValue = formData.section;
        break;
      case 7:
        validationField = "interests";
        validationValue = formData.interests;
        break;
      case 8:
        validationField = "reason";
        validationValue = formData.reason;
        break;
      default:
        break;
    }

    // Run Schema Validations
    const error = validateRecruitmentField(validationField, validationValue);
    if (error) {
      setErrorMsg(error);
      return;
    }

    if (currentStep < TOTAL_STEPS) {
      setCurrentStep((prev) => prev + 1);
    }
  }

  const handlePrev = () => {
    setErrorMsg("");
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleRadioSelect = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setTimeout(() => {
      setCurrentStep((prev) => Math.min(prev + 1, TOTAL_STEPS));
    }, 350);
  };

  async function handleSubmit() {
    setErrorMsg("");

    // Validate photo attachment step
    if (!selectedPhoto) {
      setErrorMsg("Please upload a profile photograph to complete registration.");
      return;
    }

    setSubmittingMsg("Creating member account credentials...");
    let uploadedPhotoUrl = "";

    try {
      // Check if email already exists
      const alreadyExists = await checkDuplicateEmail(formData.email);
      if (alreadyExists) {
        throw new Error("This email is already registered. Please log in directly.");
      }

      // 1. Create Auth Credentials
      let user = null;
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (signUpError) {
        // If user already exists in auth.users (e.g. from an earlier attempt before RLS fix), try signing in
        if (signUpError.message?.toLowerCase().includes("already registered") || signUpError.message?.toLowerCase().includes("already in use")) {
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email: formData.email.trim(),
            password: formData.password,
          });

          if (signInError) {
            throw new Error("This email is already registered with a different password. Please log in directly or reset your password.");
          }
          user = signInData?.user;
        } else {
          throw signUpError;
        }
      } else {
        user = signUpData?.user;
      }

      if (!user) throw new Error("Could not retrieve user registration metadata");

      // 2. Upload photograph to Supabase Storage (applicants bucket) if user & selectedPhoto exist
      if (user && selectedPhoto) {
        setSubmittingMsg("Uploading profile photo...");
        try {
          const fileExt = (selectedPhoto && selectedPhoto.name) ? selectedPhoto.name.split('.').pop() : 'jpg';
          const fileName = `${user.id}_${Date.now()}.${fileExt}`;
          
          const { error: uploadError } = await supabase.storage
            .from('applicants')
            .upload(fileName, selectedPhoto, { upsert: true });

          if (uploadError) {
            console.error("Photo upload warning:", uploadError);
          } else {
            const { data: publicUrlData } = supabase.storage
              .from('applicants')
              .getPublicUrl(fileName);
            uploadedPhotoUrl = publicUrlData.publicUrl;
          }
        } catch (photoErr) {
          console.error("Photo processing warning:", photoErr);
        }
      }

      setSubmittingMsg("Registering profile details...");

      // 3. Directly insert/upsert user profile details into 'users' table
      const finalPayload = {
        uid: user.id,
        email: formData.email.trim().toLowerCase(),
        name: formData.name.trim(),
        phone: formData.phone ? formData.phone.trim() : "",
        branch: formData.branch,
        year: formData.year,
        section: formData.section.trim(),
        interests: formData.interests,
        reason: formData.reason.trim(),
        photoURL: uploadedPhotoUrl,
        role: "member",
        status: "pending",
        memberId: "PENDING",
        createdAt: new Date().toISOString(),
      };

      const { error: dbError } = await supabase
        .from('users')
        .upsert([finalPayload], { onConflict: 'uid' });

      if (dbError) {
        if (dbError.message?.includes("photoURL") || dbError.message?.includes("schema cache")) {
          console.warn("photoURL column missing in users table schema, falling back to standard fields insertion...");
          const { photoURL, ...fallbackPayload } = finalPayload;
          const { error: fallbackError } = await supabase
            .from('users')
            .upsert([fallbackPayload], { onConflict: 'uid' });
          if (fallbackError && !fallbackError.message?.toLowerCase().includes("duplicate")) {
            throw fallbackError;
          }
        } else if (!dbError.message?.toLowerCase().includes("duplicate")) {
          throw dbError;
        }
      }

      // Clear draft & set completed
      localStorage.removeItem(DRAFT_KEY);
      setIsCompleted(true);
    } catch (err) {
      const errMsg = err?.message || err?.error_description || (typeof err === "string" ? err : JSON.stringify(err)) || "Registration failed.";
      console.error("Submission failed:", errMsg, err);
      const msg = errMsg.toLowerCase();

      if (
        msg.includes("already registered") ||
        msg.includes("already in use") ||
        msg.includes("users_uid_fkey") ||
        msg.includes("foreign key")
      ) {
        setErrorMsg("This email is already registered. Please log in directly or reset your password.");
      } else if (msg.includes("weak-password")) {
        setErrorMsg("Password is too weak. Please use at least 6 characters.");
      } else {
        setErrorMsg(errMsg);
      }
    } finally {
      setSubmittingMsg("");
    }
  };

  const validateCollegeEmail = (emailStr) => {
    const trimmed = emailStr.trim().toLowerCase();
    // Accept any official Amrita institutional domain (@*.amrita.edu)
    return /@(?:[a-z0-9-]+\.)*amrita\.edu$/i.test(trimmed);
  };

  const handleReqSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!reqFormData.name.trim()) {
      setErrorMsg("Full Name is required.");
      return;
    }

    if (!validateCollegeEmail(reqFormData.email)) {
      setErrorMsg(
        "Please enter your official Amrita college email address (@*.amrita.edu)."
      );
      return;
    }

    if (reqFormData.password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    if (reqFormData.password !== reqFormData.confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setReqSubmitting(true);
    try {
      // Check if email already exists
      const reqAlreadyExists = await checkDuplicateEmail(reqFormData.email);
      if (reqAlreadyExists) {
        throw new Error("This email is already registered. Please log in directly.");
      }

      // 1. Create Auth Credentials
      let user = null;
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: reqFormData.email.trim(),
        password: reqFormData.password,
      });

      if (signUpError) {
        if (signUpError.message?.toLowerCase().includes("already registered") || signUpError.message?.toLowerCase().includes("already in use")) {
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email: reqFormData.email.trim(),
            password: reqFormData.password,
          });

          if (signInError) {
            throw new Error("This email is already registered with a different password. Please log in directly or reset your password.");
          }
          user = signInData?.user;
        } else {
          throw signUpError;
        }
      } else {
        user = signUpData?.user;
      }

      if (!user) throw new Error("Could not retrieve user registration metadata");

      // Extract branch and year from email local part
      const localPart = reqFormData.email.split('@')[0];
      const parts = localPart.split('.');
      const rollPart = parts[2] || ""; // e.g. u4aie23002
      let branchName = "GEN";
      let joiningYear = "2023";

      if (rollPart.startsWith("u4")) {
        branchName = rollPart.substring(2, 5).toUpperCase(); // e.g. AIE
        joiningYear = "20" + rollPart.substring(5, 7); // e.g. 23 -> 2023
      }

      // Save General Member payload to database directly
      const finalPayload = {
        uid: user.id,
        email: reqFormData.email.trim().toLowerCase(),
        name: reqFormData.name.trim(),
        phone: reqFormData.phone ? reqFormData.phone.trim() : "",
        branch: branchName,
        year: joiningYear,
        section: "A",
        interests: "General Member",
        reason: "General Member registration for lab & club access.",
        role: "member",
        status: "accepted", // Auto-accepted for General Members!
        memberId: "GENERAL",
        createdAt: new Date().toISOString()
      };

      const { error: dbError } = await supabase
        .from('users')
        .upsert([finalPayload], { onConflict: 'uid' });

      if (dbError && !dbError.message?.toLowerCase().includes("duplicate")) {
        throw dbError;
      }

      setReqSuccess(true);
    } catch (err) {
      console.error("Hardware Requisition signup failed:", err);
      const errMsg = err?.message || err?.error_description || (typeof err === "string" ? err : JSON.stringify(err)) || "Sign up failed.";
      const msg = errMsg.toLowerCase();
      if (
        msg.includes("already registered") ||
        msg.includes("already in use") ||
        msg.includes("users_uid_fkey") ||
        msg.includes("foreign key")
      ) {
        setErrorMsg("This email is already registered. Please log in directly or reset your password.");
      } else {
        setErrorMsg(errMsg);
      }
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleOtpVerify = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setOtpVerifying(true);

    try {
      if (otpToken.trim().length !== 8) {
        throw new Error("Please enter a valid 8-digit verification code.");
      }

      // 1. Verify OTP with Supabase
      const { data: verifyData, error: verifyError } = await supabase.auth.verifyOtp({
        email: targetEmail,
        token: otpToken.trim(),
        type: 'signup'
      });

      if (verifyError) throw verifyError;

      const verifiedUser = verifyData?.user || verifyData?.session?.user;

      // 2. Insert user profile details
      if (signupPendingPayload) {
        const finalPayload = {
          ...signupPendingPayload,
          uid: signupPendingPayload.uid || (verifiedUser ? verifiedUser.id : "")
        };

        if (finalPayload.uid) {
          const { error: dbError } = await supabase
            .from('users')
            .insert([finalPayload]);

          if (dbError && !dbError.message?.toLowerCase().includes("duplicate")) {
            console.error("Profile insertion warning:", dbError);
          }
        }
      }

      // 3. Clear auth session to log out
      await supabase.auth.signOut();

      // 4. Trigger correct success screen depending on signup flow path
      if (flowMode === 'recruitment') {
        localStorage.removeItem(DRAFT_KEY);
        setIsCompleted(true);
      } else {
        setReqSuccess(true);
      }

      setShowOtpVerify(false);
      setOtpToken("");
    } catch (err) {
      console.error("Verification failed:", err);
      setErrorMsg(err.message || "Invalid or expired verification code.");
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    setErrorMsg("");
    setSubmittingMsg("Resending verification code...");
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
      });
      if (error) throw error;
      alert("A new verification code has been sent to your email!");
    } catch (err) {
      console.error("Resending OTP failed:", err);
      const msg = err.message?.toLowerCase() || "";
      if (msg.includes("rate limit") || msg.includes("rate_limit") || msg.includes("once every") || err.status === 429) {
        setErrorMsg("Rate limit reached. Please check your inbox for the code already sent, or wait 60 seconds.");
      } else {
        setErrorMsg(err.message || "Failed to resend code. Please try again.");
      }
    } finally {
      setSubmittingMsg("");
    }
  };

  const selectionScreenJSX = (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center p-4 sm:p-6 py-10 relative overflow-hidden font-inter">
      <div className="fixed top-4 right-4 z-30">
        <ThemeSwitcher />
      </div>
      <div className="max-w-4xl w-full relative z-10 space-y-7 sm:space-y-9">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 flex-wrap justify-center">
            <span className="text-[11px] font-mono text-[var(--text-primary)] uppercase tracking-widest bg-[var(--bg-card)] border-[1.5px] border-[var(--border-card)] px-3 py-1 rounded font-bold">
              AVV · LAB A-609
            </span>
            <span
              className="text-[11px] font-mono uppercase tracking-widest px-3 py-1 rounded font-extrabold border-[1.5px]"
              style={{
                background: "var(--accent-volt)",
                color: "var(--accent-volt-ink)",
                borderColor: "var(--accent-volt-ink)",
              }}
            >
              CREATE ACCOUNT
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-orbitron tracking-tight text-[var(--text-primary)]">
            Choose Membership Tier
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed">
            Register as a <strong className="text-[var(--text-primary)]">General Member</strong> for instant login and lab equipment access, or apply as a <strong className="text-[var(--text-primary)]">Primary Member</strong> to join the R&amp;D roster.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {/* TIER 01: GENERAL MEMBER */}
          <div
            onClick={() => { setErrorMsg(""); setFlowMode("requisition"); }}
            className="p-6 sm:p-8 rounded-lg bg-[var(--bg-card)] border-[1.5px] border-[var(--border-card)] hover:border-[var(--accent-orange)] transition-all text-left flex flex-col justify-between cursor-pointer group shadow-[4px_4px_0px_var(--border-card)] hover:shadow-[4px_4px_0px_var(--accent-orange)]"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-card)] text-[var(--text-primary)]">
                  TIER 01 · INSTANT ACCESS
                </span>
                <span className="text-xs font-mono font-bold text-[var(--accent-teal)]">
                  AUTO-ACTIVE
                </span>
              </div>

              <h2 className="text-2xl font-bold font-orbitron text-[var(--text-primary)] tracking-tight">
                General Member
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1 font-mono uppercase tracking-wider font-semibold">
                Campus Student Account
              </p>

              <ul className="text-sm text-[var(--text-secondary)] mt-5 space-y-2.5 font-inter">
                <li className="flex items-start gap-2.5">
                  <span className="text-[var(--accent-teal)] font-mono font-bold">01</span>
                  <span>Instant General Member Login with official <code className="font-mono text-xs">@*.amrita.edu</code> email</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-[var(--accent-teal)] font-mono font-bold">02</span>
                  <span>Borrow microcontrollers, sensors &amp; hardware from Lab A-609</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-[var(--accent-teal)] font-mono font-bold">03</span>
                  <span>Access open workshops, events &amp; requisition PDF tracking</span>
                </li>
              </ul>
            </div>

            <div className="mt-7 space-y-3">
              <button
                type="button"
                className="w-full min-h-[48px] py-3 px-4 bg-[var(--bg-secondary)] group-hover:bg-[var(--accent-orange)] text-[var(--text-primary)] group-hover:text-white font-orbitron font-bold text-xs rounded-md tracking-wider transition-colors border-[1.5px] border-[var(--border-card)]"
              >
                Create General Member Account →
              </button>
              <div
                onClick={(e) => e.stopPropagation()}
                className="text-center pt-1"
              >
                <Link
                  href="/login?mode=general"
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[var(--accent-orange)] hover:underline"
                >
                  Already registered? General Member Login ↗
                </Link>
              </div>
            </div>
          </div>

          {/* TIER 02: PRIMARY MEMBER (Replaces Join the Core) */}
          <div
            onClick={() => { setErrorMsg(""); setFlowMode("recruitment"); }}
            className="p-6 sm:p-8 rounded-lg bg-[var(--bg-card)] border-[1.5px] border-[var(--border-card)] hover:border-[var(--accent-orange)] transition-all text-left flex flex-col justify-between cursor-pointer group shadow-[4px_4px_0px_var(--border-card)] hover:shadow-[4px_4px_0px_var(--accent-orange)]"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded bg-[var(--accent-orange)] text-white">
                  TIER 02 · R&amp;D ROSTER
                </span>
                <span className="text-xs font-mono font-bold text-[var(--accent-orange)]">
                  LEAD REVIEW
                </span>
              </div>

              <h2 className="text-2xl font-bold font-orbitron text-[var(--text-primary)] tracking-tight">
                Primary Member
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1 font-mono uppercase tracking-wider font-semibold">
                Active Lab Engineering Roster
              </p>

              <ul className="text-sm text-[var(--text-secondary)] mt-5 space-y-2.5 font-inter">
                <li className="flex items-start gap-2.5">
                  <span className="text-[var(--accent-orange)] font-mono font-bold">01</span>
                  <span>Build on aerial, ground, marine, and prosthetic R&amp;D tracks</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-[var(--accent-orange)] font-mono font-bold">02</span>
                  <span>Represent AVV Amaravati in national robotics competitions</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-[var(--accent-orange)] font-mono font-bold">03</span>
                  <span>Profile &amp; track application reviewed by faculty &amp; team leads</span>
                </li>
              </ul>
            </div>

            <div className="mt-7 space-y-3">
              <button
                type="button"
                className="w-full min-h-[48px] py-3 px-4 bg-[var(--accent-orange)] hover:brightness-105 text-white font-orbitron font-bold text-xs rounded-md tracking-wider transition-all border-[1.5px] border-[var(--text-primary)] shadow-[2px_2px_0px_var(--text-primary)]"
              >
                Apply as Primary Member →
              </button>
              <div
                onClick={(e) => e.stopPropagation()}
                className="text-center pt-1"
              >
                <Link
                  href="/login?mode=primary"
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                >
                  Approved Primary Member? Sign In ↗
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Dedicated Quick Login Bar */}
        <div className="p-4 rounded-lg bg-[var(--bg-secondary)] border-[1.5px] border-[var(--border-card)] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs font-mono text-[var(--text-secondary)]">
            <Link href="/" className="min-h-[36px] inline-flex items-center font-bold text-[var(--text-primary)] hover:text-[var(--accent-orange)] transition-colors">
              ← Home
            </Link>
            <span className="text-[var(--text-muted)]">|</span>
            <span>Existing member? Choose login portal:</span>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Link
              href="/login?mode=general"
              className="flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-md bg-[var(--bg-card)] hover:border-[var(--accent-orange)] border-[1.5px] border-[var(--border-card)] text-[var(--text-primary)] font-orbitron font-bold text-xs flex items-center justify-center transition-colors"
            >
              General Member Login
            </Link>
            <Link
              href="/login?mode=primary"
              className="flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-md bg-[var(--bg-card)] hover:border-[var(--accent-orange)] border-[1.5px] border-[var(--border-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-orbitron font-semibold text-xs flex items-center justify-center transition-colors"
            >
              Primary / Staff
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  const otpVerifyJSX = (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center p-6 relative overflow-hidden font-inter">
      <div className="max-w-md w-full relative z-10 bg-[var(--bg-card)] border border-[var(--border-card)] p-8 rounded-2xl space-y-6 shadow-xl">
        <div className="text-center">
          <span className="text-[10px] font-mono text-[var(--accent-steel)] uppercase tracking-widest bg-[var(--accent-steel-glow)] border border-[var(--border-card)] px-3 py-1 rounded-md">
            Email Verification
          </span>
          <h2 className="text-2xl font-bold font-orbitron text-[var(--text-primary)] mt-4 tracking-wide">
            Enter Verification Code
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Enter the 8-digit code sent to <strong className="text-[var(--text-primary)] font-mono">{targetEmail}</strong>.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-500/10 border border-red-500/25 rounded-lg text-red-500 text-xs font-mono text-center">
            {errorMsg}
          </div>
        )}

        {submittingMsg && (
          <div className="p-3 bg-[var(--accent-steel-glow)] border border-[var(--border-card)] rounded-lg text-[var(--accent-steel)] text-xs font-mono text-center">
            {submittingMsg}
          </div>
        )}

        <form onSubmit={handleOtpVerify} className="space-y-6">
          <div>
            <label className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mb-2 text-center">
              8-Digit Code
            </label>
            <input
              type="text"
              maxLength={8}
              required
              placeholder="00000000"
              value={otpToken}
              onChange={(e) => setOtpToken(e.target.value.replace(/\D/g, ""))}
              className="w-full bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-3 text-xl font-mono text-center tracking-[0.6em] pl-[0.8em] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)]"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => { setErrorMsg(""); setShowOtpVerify(false); }}
              className="flex-1 py-2.5 bg-[var(--bg-secondary)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-card)] text-[var(--text-secondary)] font-orbitron text-xs rounded-lg transition-all"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={otpVerifying}
              className="flex-1 py-2.5 bg-[var(--accent-orange)] hover:brightness-105 text-white font-orbitron font-semibold text-xs rounded-lg tracking-wider transition-all disabled:opacity-50"
            >
              {otpVerifying ? "VERIFYING..." : "VERIFY CODE"}
            </button>
          </div>
          <div className="text-center pt-2 text-xs font-mono text-[var(--text-secondary)]">
            Already registered?{" "}
            <Link href="/login?mode=general" className="text-[var(--accent-orange)] hover:underline font-bold">
              General Member Login
            </Link>
            {" · "}
            <Link href="/" className="hover:text-[var(--text-primary)] transition-colors">
              Home
            </Link>
          </div>
        </form>

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={handleResendOtp}
            className="text-xs text-[var(--accent-steel)] hover:underline font-mono transition-colors"
          >
            Didn&apos;t receive code? Resend OTP
          </button>
        </div>
      </div>
    </div>
  );

  if (showOtpVerify) {
    return otpVerifyJSX;
  }

  // If the user is already signed in (and not completing a fresh signup flow),
  // guide them to their portal instead of showing "Create Account" again.
  if (!authLoading && isAuthenticated && !reqSuccess && !isCompleted && !submittingMsg && !reqSubmitting) {
    const portalHref = isStaff ? "/dashboard" : "/member";
    const portalLabel = isStaff ? "Open Staff Portal →" : "Open Member Hub →";
    const displayName = profile?.name || user?.email?.split("@")[0] || "Member";

    return (
      <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden font-inter">
        <div className="fixed top-4 right-4 z-30">
          <ThemeSwitcher />
        </div>
        <div className="relative z-10 max-w-md w-full p-7 sm:p-8 rounded-xl bg-[var(--bg-card)] border-[1.5px] border-[var(--border-card)] shadow-[4px_4px_0px_var(--border-card)] text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="space-y-2">
            <span className="inline-block text-[10px] font-mono text-emerald-500 uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded font-bold">
              Already Signed In
            </span>
            <h1 className="text-2xl font-bold font-orbitron text-[var(--text-primary)]">
              Welcome back, {displayName.split(" ")[0]}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Your account ({user?.email}) is already active. You don&apos;t need to create a new account.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-1">
            <Link
              href={portalHref}
              className="w-full py-3 rounded-lg bg-[var(--accent-orange)] text-white font-orbitron font-bold text-xs tracking-wider hover:brightness-105 transition-all"
            >
              {portalLabel}
            </Link>
            <Link
              href="/requisition"
              className="w-full py-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-card)] text-[var(--text-primary)] font-orbitron font-semibold text-xs tracking-wider hover:border-[var(--accent-steel)] transition-all"
            >
              Hardware Requisition
            </Link>
            <Link
              href="/"
              className="w-full py-2 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              ← Back to Home
            </Link>
          </div>
          <div className="pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => logout()}
              className="text-xs font-mono text-red-400 hover:underline"
            >
              Sign out to create a different account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const reqSuccessScreenJSX = (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden font-inter">
      <div className="relative z-10 flex flex-col items-center text-center p-7 sm:p-8 max-w-md w-full mx-auto bg-[var(--bg-card)] border-[1.5px] border-[var(--border-card)] rounded-lg shadow-[4px_4px_0px_var(--border-card)]">
        <div className="w-14 h-14 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-500 mb-5">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-7 h-7">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <span className="text-[10px] font-mono text-emerald-500 uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded mb-4 font-bold">
          General Member Active
        </span>
        <h2 className="text-2xl font-bold font-orbitron text-[var(--text-primary)] tracking-tight mb-3">
          General Account Ready
        </h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-7 max-w-xs font-inter">
          Your General Member account is active. Sign in now via General Member Login to reserve lab components and access the Member Hub.
        </p>
        <button
          type="button"
          onClick={() => router.push("/login?mode=general")}
          className="w-full max-w-xs min-h-[46px] py-3 bg-[var(--accent-orange)] hover:brightness-105 text-white font-orbitron font-bold text-xs rounded-md tracking-wider transition-all border-[1.5px] border-[var(--text-primary)] shadow-[2px_2px_0px_var(--text-primary)]"
        >
          General Member Login →
        </button>
      </div>
    </div>
  );

  const requisitionFormJSX = (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden font-inter">
      <div className="fixed top-4 right-4 z-30">
        <ThemeSwitcher />
      </div>
      <div className="max-w-md w-full relative z-10 bg-[var(--bg-card)] border-[1.5px] border-[var(--border-card)] p-6 sm:p-8 rounded-lg space-y-6 shadow-[4px_4px_0px_var(--border-card)]">
        <div className="text-center">
          <span className="text-[10px] font-mono text-[var(--accent-orange)] uppercase tracking-widest bg-[var(--accent-orange-glow)] border border-[var(--border-card)] px-3 py-1 rounded font-bold">
            Tier 01 · General Membership
          </span>
          <h2 className="text-2xl font-bold font-orbitron text-[var(--text-primary)] mt-4 tracking-tight">
            Create General Account
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
            Register with your institutional <code className="font-mono">@*.amrita.edu</code> email for instant General Member login and lab access.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-500/10 border border-red-500/25 rounded-lg text-red-500 text-xs font-mono text-center">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleReqSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mb-1.5 font-semibold">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="Your Full Name"
              value={reqFormData.name}
              onChange={(e) => setReqFormData({ ...reqFormData, name: e.target.value })}
              className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-base text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] font-inter"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mb-1.5 font-semibold">
              College Email *
            </label>
            <input
              type="email"
              required
              placeholder="av.sc.u4aie24001@av.students.amrita.edu"
              value={reqFormData.email}
              onChange={(e) => setReqFormData({ ...reqFormData, email: e.target.value })}
              className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-base text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mb-1.5 font-semibold">
              Phone / WhatsApp Number *
            </label>
            <input
              type="tel"
              required
              placeholder="9876543210"
              value={reqFormData.phone}
              onChange={(e) => setReqFormData({ ...reqFormData, phone: e.target.value })}
              className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 text-base text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] font-mono"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mb-1.5 font-semibold">
              Password *
            </label>
            <div className="relative">
              <input
                type={showReqPassword ? "text" : "password"}
                required
                minLength={6}
                placeholder="Min 6 characters"
                value={reqFormData.password}
                onChange={(e) => setReqFormData({ ...reqFormData, password: e.target.value })}
                className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 pr-12 text-base text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] font-mono"
              />
              <button
                type="button"
                onClick={() => setShowReqPassword(!showReqPassword)}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors focus:outline-none"
                title={showReqPassword ? "Hide password" : "Show password"}
              >
                {showReqPassword ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.046 10.046 0 012.122-.063c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21M3 3l18 18" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mb-1.5 font-semibold">
              Confirm Password *
            </label>
            <div className="relative">
              <input
                type={showReqConfirmPassword ? "text" : "password"}
                required
                minLength={6}
                placeholder="Re-enter password"
                value={reqFormData.confirmPassword}
                onChange={(e) => setReqFormData({ ...reqFormData, confirmPassword: e.target.value })}
                className="w-full min-h-[46px] bg-[var(--bg-secondary)] border border-[var(--border-card)] rounded-lg px-4 py-2.5 pr-12 text-base text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-steel)] font-mono"
              />
              <button
                type="button"
                onClick={() => setShowReqConfirmPassword(!showReqConfirmPassword)}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors focus:outline-none"
                title={showReqConfirmPassword ? "Hide password" : "Show password"}
              >
                {showReqConfirmPassword ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.046 10.046 0 012.122-.063c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21M3 3l18 18" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={() => { setErrorMsg(""); setFlowMode(null); }}
              className="flex-1 min-h-[46px] py-3 bg-[var(--bg-secondary)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-card)] text-[var(--text-secondary)] font-orbitron text-xs rounded-lg transition-all"
            >
              ← Back
            </button>
            <button
              type="submit"
              disabled={reqSubmitting}
              className="flex-1 min-h-[46px] py-3 bg-[var(--accent-orange)] hover:brightness-105 text-white font-orbitron font-semibold text-xs rounded-lg tracking-wider transition-all disabled:opacity-50"
            >
              {reqSubmitting ? "Creating..." : "Register"}
            </button>
          </div>
          <div className="text-center pt-2 text-xs font-mono text-[var(--text-secondary)]">
            Already registered?{" "}
            <Link href="/login?mode=general" className="text-[var(--accent-orange)] hover:underline font-bold">
              General Member Login
            </Link>
            {" · "}
            <Link href="/" className="hover:text-[var(--text-primary)] transition-colors">
              Home
            </Link>
          </div>
        </form>
      </div>
    </div>
  );

  if (reqSuccess) {
    return reqSuccessScreenJSX;
  }

  if (flowMode === null) {
    return selectionScreenJSX;
  }

  if (flowMode === 'requisition') {
    return requisitionFormJSX;
  }

  if (isCompleted) {
    return <SuccessScreen />;
  }

  // Shared input class
  const inputCls = `w-full py-4 px-0 text-xl outline-none font-inter transition-all duration-300 placeholder:opacity-40`;
  const inputStyle = {
    background: "transparent",
    borderBottom: "2px solid var(--border-card)",
    color: "var(--text-primary)",
  };

  // Option card shared class
  const optionCard = (selected) => ({
    padding: "16px 20px",
    borderRadius: "var(--radius-md)",
    border: selected
      ? "1.5px solid var(--accent-steel)"
      : "1.5px solid var(--border-card)",
    background: selected
      ? "var(--accent-steel-glow)"
      : "var(--bg-card)",
    color: selected ? "var(--text-primary)" : "var(--text-secondary)",
    cursor: "pointer",
    transition: "all 0.2s ease",
    textAlign: "left",
    fontFamily: "var(--font-inter, Inter, sans-serif)",
    fontWeight: 600,
    fontSize: "0.95rem",
  });

  return (
    <div
      className="min-h-screen flex relative"
      style={{ background: "var(--bg-primary)", color: "var(--text-primary)" }}
    >
      <div className="fixed top-4 right-4 z-30">
        <ThemeSwitcher />
      </div>
      <div className="w-full flex flex-col md:flex-row min-h-screen relative z-10">

        {/* ══════════════════════════════
            LEFT PANEL — Desktop Branding (hidden on mobile to keep inputs above keyboard)
        ══════════════════════════════ */}
        <div
          className="hidden md:flex md:w-5/12 flex-col justify-between p-14 relative overflow-hidden min-h-screen"
          style={{
            background: "var(--bg-secondary)",
            borderRight: "1px solid var(--border-subtle)",
          }}
        >
          {/* Grid texture overlay */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.03]"
            style={{
              backgroundImage:
                "linear-gradient(var(--border-card) 1px, transparent 1px), linear-gradient(90deg, var(--border-card) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />

          {/* Logo */}
          <div className="relative z-10">
            <Link
              href="/"
              className="font-black font-orbitron text-lg tracking-wider hover:opacity-80 transition-opacity"
              style={{ color: "var(--accent-teal)" }}
            >
              ROBOTICS<span style={{ color: "var(--text-primary)", fontWeight: 300 }}>.CLUB</span>
            </Link>
          </div>

          {/* Hero text */}
          <div className="relative z-10 my-auto py-10">
            {/* Chip */}
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded mb-8 text-xs font-mono font-bold"
              style={{
                background: "var(--accent-volt)",
                border: "1.5px solid var(--accent-volt-ink)",
                color: "var(--accent-volt-ink)",
              }}
            >
              AVV AMARAVATI · TIER 02
            </div>

            <h1
              className="font-bold font-orbitron leading-[1.02] mb-6 tracking-tight"
              style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.2rem)", color: "var(--text-primary)" }}
            >
              BECOME A{" "}
              <span style={{ color: "var(--accent-orange)" }}>
                PRIMARY
              </span>
              <br />
              MEMBER
            </h1>

            <p
              className="font-inter text-sm leading-relaxed max-w-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Join the active engineering roster building aerial, ground, marine, and assistive robotic systems at Lab A-609. Applications are reviewed by faculty and team leads.
            </p>

            {/* Institutional facts row */}
            <div className="flex gap-8 mt-10">
              {[
                { val: "05", label: "Research Tracks" },
                { val: "A-609", label: "Hardware Lab" },
                { val: "AVV", label: "Amaravati" },
              ].map(({ val, label }) => (
                <div key={label}>
                  <div
                    className="font-orbitron font-black text-2xl"
                    style={{ color: "var(--accent-teal)" }}
                  >
                    {val}
                  </div>
                  <div
                    className="font-mono text-[10px] uppercase tracking-widest mt-0.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div
            className="relative z-10 font-mono text-[10px] uppercase tracking-widest"
            style={{ color: "var(--text-muted)" }}
          >
            Robotics Club · Amrita Vishwa Vidyapeetham
          </div>
        </div>

        {/* ══════════════════════════════
            RIGHT PANEL — Form Wizard
        ══════════════════════════════ */}
        <div className="w-full md:w-7/12 flex flex-col">
          <FormProgress currentStep={currentStep} totalSteps={TOTAL_STEPS} />

          <div className="flex-1 flex flex-col justify-center px-5 sm:px-8 md:px-16 py-8 md:py-14 max-w-2xl w-full mx-auto">
            <form onSubmit={(e) => e.preventDefault()} className="space-y-8 md:space-y-10">

              {/* Step label */}
              <div
                className="font-mono text-xs uppercase tracking-widest"
                style={{ color: "var(--accent-orange)" }}
              >
                Question {currentStep} of{" "}
                <span style={{ color: "var(--text-muted)" }}>{TOTAL_STEPS}</span>
              </div>

              {/* ── Step 1: Name ── */}
              {currentStep === 1 && (
                <div className="space-y-5">
                  <h2
                    className="font-bold font-orbitron leading-tight"
                    style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", color: "var(--text-primary)" }}
                  >
                    What is your full name?
                  </h2>
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={inputCls}
                    style={{
                      ...inputStyle,
                      borderBottomColor: formData.name ? "var(--accent-steel)" : undefined,
                    }}
                  />
                  <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                    Use your full name as listed on university records.
                  </p>
                </div>
              )}

              {/* ── Step 2: Email & Phone ── */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2
                      className="font-bold font-orbitron leading-tight mb-2"
                      style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", color: "var(--text-primary)" }}
                    >
                      Your contact details
                    </h2>
                    <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                      Used for application status &amp; official correspondence.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[10px] font-mono uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
                      College Email Address
                    </label>
                    <input
                      ref={inputRef}
                      type="email"
                      placeholder="av.sc.u4aie24001@av.students.amrita.edu"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className={inputCls}
                      style={{
                        ...inputStyle,
                        borderBottomColor: formData.email ? "var(--accent-steel)" : undefined,
                      }}
                    />
                  </div>

                  <div className="space-y-2 pt-2">
                    <label className="block text-[10px] font-mono uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
                      Mobile Phone / WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={formData.phone || ""}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className={inputCls}
                      style={{
                        ...inputStyle,
                        borderBottomColor: formData.phone ? "var(--accent-steel)" : undefined,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* ── Step 3: Password ── */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div>
                    <h2
                      className="font-bold font-orbitron leading-tight mb-2"
                      style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", color: "var(--text-primary)" }}
                    >
                      Create an account password
                    </h2>
                    <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                      Minimum 6 characters.
                    </p>
                  </div>

                  {/* Create Password Field */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-mono uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
                      Create Password
                    </label>
                    <div className="relative">
                      <input
                        ref={inputRef}
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••••"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className={`${inputCls} pr-12`}
                        style={{
                          ...inputStyle,
                          borderBottomColor: formData.password ? "var(--accent-steel)" : undefined,
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center transition-colors focus:outline-none"
                        style={{ color: "var(--text-muted)" }}
                        title={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.046 10.046 0 012.122-.063c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21M3 3l18 18" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Re-enter Password Field */}
                  <div className="space-y-2 pt-2">
                    <label className="block text-[10px] font-mono uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
                      Re-enter Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Re-enter password"
                        value={formData.confirmPassword || ""}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        className={`${inputCls} pr-12`}
                        style={{
                          ...inputStyle,
                          borderBottomColor: formData.confirmPassword
                            ? formData.password === formData.confirmPassword
                              ? "var(--accent-steel)"
                              : "#ef4444"
                            : undefined,
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center transition-colors focus:outline-none"
                        style={{ color: "var(--text-muted)" }}
                        title={showConfirmPassword ? "Hide password" : "Show password"}
                      >
                        {showConfirmPassword ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.046 10.046 0 012.122-.063c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21M3 3l18 18" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {!errorMsg && formData.confirmPassword && formData.password !== formData.confirmPassword && (
                      <p className="font-mono text-xs text-red-400 mt-1">Passwords do not match.</p>
                    )}
                  </div>
                </div>
              )}

              {/* ── Step 4: Year ── */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <h2
                    className="font-bold font-orbitron leading-tight"
                    style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", color: "var(--text-primary)" }}
                  >
                    Which academic year are you in?
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    {["1st Year", "2nd Year", "3rd Year", "4th Year"].map((year) => (
                      <button
                        key={year}
                        type="button"
                        onClick={() => handleRadioSelect("year", year)}
                        style={optionCard(formData.year === year)}
                      >
                        {year}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Step 5: Branch ── */}
              {currentStep === 5 && (
                <div className="space-y-5">
                  <h2
                    className="font-bold font-orbitron leading-tight"
                    style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", color: "var(--text-primary)" }}
                  >
                    Your branch of study?
                  </h2>
                  <select
                    ref={inputRef}
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    className="w-full py-4 text-lg outline-none transition-all font-inter"
                    style={{
                      background: "transparent",
                      border: "none",
                      borderBottom: "2px solid var(--border-card)",
                      color: formData.branch ? "var(--text-primary)" : "var(--text-muted)",
                      borderBottomColor: formData.branch ? "var(--accent-steel)" : undefined,
                    }}
                  >
                    <option value="" disabled style={{ background: "var(--bg-secondary)", color: "var(--text-muted)" }}>
                      Choose your branch...
                    </option>
                    <option value="AIE" style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}>Artificial Intelligence Engineering (AIE)</option>
                    <option value="CSE" style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}>Computer Science (CSE)</option>
                    <option value="CCE" style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}>Computer &amp; Communication (CCE)</option>
                    <option value="AIDS" style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}>AI and Data Science (AIDS)</option>
                  </select>
                </div>
              )}

              {/* ── Step 6: Section ── */}
              {currentStep === 6 && (
                <div className="space-y-5">
                  <h2
                    className="font-bold font-orbitron leading-tight"
                    style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", color: "var(--text-primary)" }}
                  >
                    Class section?
                  </h2>
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="e.g. A, B, C..."
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    className={inputCls}
                    style={{
                      ...inputStyle,
                      borderBottomColor: formData.section ? "var(--accent-steel)" : undefined,
                    }}
                  />
                </div>
              )}

              {/* ── Step 7: Interests ── */}
              {currentStep === 7 && (
                <div className="space-y-6">
                  <h2
                    className="font-bold font-orbitron leading-tight"
                    style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", color: "var(--text-primary)" }}
                  >
                    Primary engineering track?
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { label: "Software / AI", code: "01" },
                      { label: "Hardware / IoT", code: "02" },
                      { label: "Mechanical / Design", code: "03" },
                      { label: "Management", code: "04" },
                    ].map(({ label, code }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => handleRadioSelect("interests", label)}
                        style={optionCard(formData.interests === label)}
                      >
                        <span className="font-mono text-xs mr-2.5" style={{ color: "var(--accent-orange)" }}>{code}</span>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Step 8: Reason ── */}
              {currentStep === 8 && (
                <div className="space-y-5">
                  <h2
                    className="font-bold font-orbitron leading-tight"
                    style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", color: "var(--text-primary)" }}
                  >
                    What would you like to build or contribute?
                  </h2>
                  <textarea
                    ref={inputRef}
                    rows={4}
                    placeholder="Share projects, skills, or engineering problems you want to work on..."
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    className="w-full py-4 text-lg outline-none font-inter resize-none transition-all"
                    style={{
                      background: "transparent",
                      border: "none",
                      borderBottom: "2px solid var(--border-card)",
                      color: "var(--text-primary)",
                      borderBottomColor: formData.reason ? "var(--accent-steel)" : undefined,
                    }}
                  />
                  <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                    Minimum 10 characters.
                  </p>
                </div>
              )}

              {/* ── Step 9: Photo ── */}
              {currentStep === 9 && (
                <div className="space-y-6">
                  <h2
                    className="font-bold font-orbitron leading-tight"
                    style={{ fontSize: "clamp(1.5rem, 3vw, 2.1rem)", color: "var(--text-primary)" }}
                  >
                    Upload your profile photo
                  </h2>

                  <div
                    className="flex flex-col sm:flex-row items-center gap-6 p-6 sm:p-8 rounded-xl"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border-card)",
                    }}
                  >
                    {/* Avatar preview */}
                    <div
                      className="relative w-24 h-24 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
                      style={{
                        background: "var(--bg-secondary)",
                        border: "1.5px solid var(--border-card)",
                      }}
                    >
                      {photoPreview ? (
                        <img
                          src={photoPreview}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <svg
                          fill="none"
                          stroke="var(--text-muted)"
                          viewBox="0 0 24 24"
                          className="w-9 h-9"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.5"
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                      )}
                    </div>

                    <div className="flex-1 text-center sm:text-left space-y-3">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                        id="photo-upload"
                      />
                      <label
                        htmlFor="photo-upload"
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-orbitron font-semibold text-xs cursor-pointer transition-all hover:brightness-105"
                        style={{
                          background: "var(--accent-steel)",
                          color: "#fff",
                        }}
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        {photoPreview ? "Change Photo" : "Select Photo"}
                      </label>
                      <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                        PNG or JPG · Max 5 MB
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Error message ── */}
              {errorMsg && (
                <div
                  className="flex items-start gap-3 p-4 rounded-lg font-mono text-xs"
                  style={{
                    background: "rgba(239,68,68,0.08)",
                    border: "1px solid rgba(239,68,68,0.25)",
                    color: "#ef4444",
                  }}
                >
                  <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  {errorMsg}
                </div>
              )}

              {/* ── Submitting progress ── */}
              {submittingMsg && (
                <div
                  className="flex items-center gap-3 text-xs font-mono"
                  style={{ color: "var(--accent-steel)" }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0"
                  />
                  {submittingMsg}
                </div>
              )}

              {/* ── Navigation ── */}
              <div className="flex items-center gap-3 pt-4">
                {currentStep === 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg("");
                      setFlowMode(null);
                    }}
                    disabled={!!submittingMsg || isUploading}
                    className="min-h-[46px] px-5 py-3 rounded-lg font-orbitron font-semibold text-xs whitespace-nowrap transition-all hover:opacity-80 disabled:opacity-40"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border-card)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    ← Back
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={!!submittingMsg || isUploading}
                    className="min-h-[46px] px-5 py-3 rounded-lg font-orbitron font-semibold text-xs whitespace-nowrap transition-all hover:opacity-80 disabled:opacity-40"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border-card)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    ← Back
                  </button>
                )}

                {currentStep < TOTAL_STEPS ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={!!submittingMsg}
                    className="flex-1 sm:flex-none min-h-[46px] px-7 py-3 rounded-lg font-orbitron font-semibold text-xs whitespace-nowrap transition-all hover:brightness-105 disabled:opacity-40"
                    style={{
                      background: "var(--accent-orange)",
                      color: "#fff",
                    }}
                  >
                    Continue →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!!submittingMsg || isUploading}
                    className="flex-1 sm:flex-none min-h-[46px] px-6 py-3 rounded-lg font-orbitron font-semibold text-xs whitespace-nowrap transition-all hover:brightness-105 disabled:opacity-40"
                    style={{
                      background: "var(--accent-orange)",
                      color: "#fff",
                    }}
                  >
                    Submit Application →
                  </button>
                )}

                {currentStep < TOTAL_STEPS && (
                  <span className="hidden sm:inline font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                    press <strong style={{ color: "var(--text-secondary)" }}>Enter ↵</strong>
                  </span>
                )}
              </div>

              <div className="text-center pt-2 text-xs font-mono" style={{ color: "var(--text-secondary)" }}>
                Already have an account?{" "}
                <Link href="/login" className="font-semibold hover:underline" style={{ color: "var(--accent-steel)" }}>
                  Sign In
                </Link>
                {" · "}
                <Link href="/" className="hover:underline transition-colors" style={{ color: "var(--text-primary)" }}>
                  Home
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}