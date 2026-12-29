import { supabase } from "../supabase";

/**
 * Fetch all applicants (users) from Supabase.
 * Sorts them by createdAt (newest first).
 */
export async function fetchApplicants() {
  try {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .order("createdAt", { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.uid,
      ...row,
    }));
  } catch (error) {
    console.error("[supabase/dashboardService] Error fetching applicants:", error);
    throw error;
  }
}

/**
 * Generate the next sequential Member ID in the format RC-XXXX (e.g. RC-0001).
 * Uses atomic PostgreSQL sequence RPC when available, falling back to max scan.
 */
export async function generateNextMemberId() {
  try {
    const { data: rpcId, error: rpcErr } = await supabase.rpc("generate_next_rc_member_id");
    if (!rpcErr && typeof rpcId === "string" && rpcId.startsWith("RC-")) {
      return rpcId;
    }

    const { data, error } = await supabase.from("users").select("memberId");
    if (error) throw error;

    let maxSeq = 0;
    (data || []).forEach((row) => {
      if (row.memberId && typeof row.memberId === "string") {
        const match =
          row.memberId.match(/^RC-(?:2\d-)?(\d{4})$/i) ||
          row.memberId.match(/^RC-(\d{4})$/i);
        if (match) {
          const seq = parseInt(match[1], 10);
          if (seq > maxSeq) maxSeq = seq;
        }
      }
    });

    const nextSeq = maxSeq + 1;
    return `RC-${String(nextSeq).padStart(4, "0")}`;
  } catch (error) {
    console.error("[supabase/dashboardService] Error generating sequential member ID:", error);
    throw new Error("Could not generate sequential Member ID. Please verify database permissions.");
  }
}

/**
 * Update an applicant's registration status in Supabase without demoting staff roles.
 */
export async function updateApplicantStatus(uid, status, memberId = null) {
  try {
    const updates = {
      status,
      statusUpdatedAt: new Date().toISOString(),
    };

    if (status === "accepted" && memberId) {
      updates.memberId = memberId;
    }

    const { data, error } = await supabase
      .from("users")
      .update(updates)
      .eq("uid", uid)
      .select("uid");

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error("Update blocked by database security policy or user not found.");
    }
    return true;
  } catch (error) {
    console.error("[supabase/dashboardService] Error updating applicant status:", error);
    throw error;
  }
}

/**
 * Update admin notes for an applicant in Supabase.
 */
export async function updateAdminNotes(uid, notes) {
  try {
    const { data, error } = await supabase
      .from("users")
      .update({ adminNotes: notes })
      .eq("uid", uid)
      .select("uid");

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error("Update blocked by database security policy.");
    }
    return true;
  } catch (error) {
    console.error("[supabase/dashboardService] Error updating admin notes:", error);
    throw error;
  }
}

/**
 * Update a user's role in Supabase.
 */
export async function updateUserRole(uid, role) {
  try {
    const { data, error } = await supabase
      .from("users")
      .update({ role })
      .eq("uid", uid)
      .select("uid");

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error("Role update blocked by database security policy.");
    }
    return true;
  } catch (error) {
    console.error("[supabase/dashboardService] Error updating user role:", error);
    throw error;
  }
}

/**
 * Update a user's email address in the database.
 */
export async function updateUserEmail(uid, newEmail) {
  try {
    const { data, error } = await supabase
      .from("users")
      .update({ email: newEmail.trim().toLowerCase() })
      .eq("uid", uid)
      .select("uid");

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error("Email update blocked by database security policy.");
    }
    return true;
  } catch (error) {
    console.error("[supabase/dashboardService] Error updating user email:", error);
    throw error;
  }
}

/**
 * Update a user's member ID (RC ID) in the database.
 */
export async function updateUserMemberId(uid, newMemberId) {
  try {
    const formatted = newMemberId.trim().toUpperCase();
    const { data, error } = await supabase
      .from("users")
      .update({ memberId: formatted })
      .eq("uid", uid)
      .select("uid");

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error("Member ID update blocked by database security policy.");
    }
    return true;
  } catch (error) {
    console.error("[supabase/dashboardService] Error updating user memberId:", error);
    throw error;
  }
}

/**
 * Delete a single user profile from Supabase.
 */
export async function deleteUser(uid) {
  try {
    const { data, error } = await supabase
      .from("users")
      .delete()
      .eq("uid", uid)
      .select("uid");

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error("Delete blocked by database security policy or user not found.");
    }
    return true;
  } catch (error) {
    console.error("[supabase/dashboardService] Error deleting user profile:", error);
    throw error;
  }
}

/**
 * Delete multiple user profiles from Supabase.
 */
export async function deleteBulkUsers(uidsArray) {
  try {
    const { data, error } = await supabase
      .from("users")
      .delete()
      .in("uid", uidsArray)
      .select("uid");

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error("Bulk delete blocked by database security policy.");
    }
    return true;
  } catch (error) {
    console.error("[supabase/dashboardService] Error bulk deleting users:", error);
    throw error;
  }
}

/**
 * Fetch all events from Supabase.
 * Sorts them by date (newest first).
 */
export async function fetchEvents() {
  try {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("date", { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("[supabase/dashboardService] Error fetching events:", error);
    throw error;
  }
}
