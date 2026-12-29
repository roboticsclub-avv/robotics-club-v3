"use client";

import React, { createContext, useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export const AuthContext = createContext({
  user: null,
  profile: null,
  loading: true,
  isAuthenticated: false,
  isAdmin: false,
  logout: async () => {},
  refreshProfile: async () => {},
});

function buildFallbackProfile(currentUser) {
  return {
    uid: currentUser.id,
    email: currentUser.email,
    name:
      currentUser.user_metadata?.name ||
      currentUser.email?.split("@")[0] ||
      "Member",
    role: "member",
    status: "pending",
    createdAt: new Date().toISOString(),
    _synthetic: true,
  };
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const currentUidRef = useRef(null);

  const loadProfileForUser = useCallback(async (currentUser) => {
    const { data: profileData } = await supabase
      .from("users")
      .select("*")
      .eq("uid", currentUser.id)
      .maybeSingle();

    if (profileData) {
      setProfile(profileData);
    } else {
      setProfile(buildFallbackProfile(currentUser));
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      await loadProfileForUser(session.user);
    }
  }, [loadProfileForUser]);

  useEffect(() => {
    let mounted = true;

    const getInitialSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!mounted) return;

        if (session?.user) {
          currentUidRef.current = session.user.id;
          setUser(session.user);
          await loadProfileForUser(session.user);
        }
      } catch (err) {
        console.error("Error getting initial session:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    getInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;

      // Never trigger full-page loading unmount on background token refresh
      if (event === "TOKEN_REFRESHED") {
        if (session?.user) {
          setUser(session.user);
        }
        return;
      }

      const incomingUid = session?.user?.id || null;
      const isNewIdentity = incomingUid !== currentUidRef.current;

      if (isNewIdentity && event !== "INITIAL_SESSION") {
        setLoading(true);
      }

      try {
        if (session?.user) {
          currentUidRef.current = session.user.id;
          setUser(session.user);
          if (isNewIdentity || event === "USER_UPDATED") {
            await loadProfileForUser(session.user);
          }
        } else {
          currentUidRef.current = null;
          setUser(null);
          setProfile(null);
        }
      } catch (err) {
        console.error("Error on auth state change:", err);
        currentUidRef.current = null;
        setUser(null);
        setProfile(null);
      } finally {
        if (mounted) setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [loadProfileForUser]);

  const logout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      currentUidRef.current = null;
      setUser(null);
      setProfile(null);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, []);

  const isAuthenticated = !!user;
  const isAdmin = profile?.role === "admin";

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAuthenticated,
        isAdmin,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
