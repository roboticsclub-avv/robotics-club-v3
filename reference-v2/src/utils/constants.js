export const THEMES = {
  COSMIC: "theme-cosmic",
  AURORA: "theme-aurora",
  DEEPSPACE: "theme-deepspace",
};

export const ROLES = {
  ADMIN: "admin",
  TECHNICAL: "technical",
  OPS: "ops",
  DATA: "data",
  SECRETARY: "secretary",
  MEDIA: "media",
  IT: "it",
  MEMBER: "member",
};

export const STAFF_ROLES = [
  ROLES.ADMIN,
  ROLES.TECHNICAL,
  ROLES.OPS,
  ROLES.DATA,
  ROLES.SECRETARY,
  ROLES.MEDIA,
  ROLES.IT,
];

export const isStaffRole = (role) =>
  Boolean(role && STAFF_ROLES.includes(String(role).toLowerCase()));

export const STATUSES = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  REJECTED: "rejected",
};

export const isSafeExternalUrl = (url) => {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};
