"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import useAuth from "@/hooks/useAuth";
import { isStaffRole } from "@/utils/constants";

export default function AdminRoute({ children }) {
  const { loading, isAuthenticated, profile } = useAuth();
  const router = useRouter();

  const isAuthorized = isStaffRole(profile?.role);

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.replace("/login");
      } else if (!isAuthorized) {
        if (profile?.role === "member" && profile?.status === "accepted") {
          router.replace("/member");
        } else {
          router.replace("/");
        }
      }
    }
  }, [loading, isAuthenticated, isAuthorized, router]);

  if (loading) {
    const prefersDark =
      typeof window !== "undefined" &&
      window.localStorage?.getItem("rc-admin-theme") === "dark";
    return (
      <div
        className={`min-h-screen flex items-center justify-center font-mono text-sm ${
          prefersDark
            ? "bg-[#0a0a0c] text-[#8DB8E3]"
            : "bg-[#f8fafc] text-[#2D5C85]"
        }`}
      >
        &gt; Authorizing credentials...
      </div>
    );
  }

  if (!isAuthenticated || !isAuthorized) {
    return null;
  }

  return children;
}
