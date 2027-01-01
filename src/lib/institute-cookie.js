// Active institute selection stored in a cookie so both client components
// and Next.js server components can read the current tenant context.
export const INSTITUTE_ID_COOKIE = "selected_institute_id";

const COOKIE_MAX_AGE = 365 * 24 * 60 * 60; // 1 year

export function getInstituteIdClient() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return "";
  }
  try {
    const row = document.cookie
      .split("; ")
      .find((item) => item.startsWith(`${INSTITUTE_ID_COOKIE}=`));
    if (row) return decodeURIComponent(row.slice(INSTITUTE_ID_COOKIE.length + 1));
    return "";
  } catch {
    return "";
  }
}

export function setInstituteIdClient(id) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }
  try {
    const value = id == null ? "" : String(id);
    document.cookie = `${INSTITUTE_ID_COOKIE}=${encodeURIComponent(value)}; path=/; max-age=${value ? COOKIE_MAX_AGE : 0}; SameSite=Lax`;
  } catch {
    /* ignore */
  }
}

