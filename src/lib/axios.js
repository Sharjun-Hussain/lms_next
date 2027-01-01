import axios from "axios";
import { getInstituteIdClient, setInstituteIdClient } from "./institute-cookie";

// create axios instance with base URL if needed
const baseURL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
});

// Automatically attach the active institute ID header on every API request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    try {
      const instituteId = getInstituteIdClient();
      if (instituteId) {
        config.headers = config.headers || {};
        if (!config.headers["X-Institute-Id"] && !config.headers["x-institute-id"]) {
          config.headers["X-Institute-Id"] = instituteId;
        }
      }
    } catch {
      /* ignore */
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Clear stale institute cookie if backend rejects tenant membership
    const errCode = error.response?.data?.errors?.code;
    if (error.response?.status === 403 && errCode === "TENANT_ACCESS_DENIED") {
      setInstituteIdClient("");
    }
    // Only redirect to login on 401 Unauthorized (token expired/invalid/missing).
    // Do NOT redirect on 403 Forbidden — that means the user IS authenticated but
    // lacks permission, and should stay on the page and see an error message instead.
    if (error.response && error.response.status === 401) {
      if (typeof window !== "undefined") {
        const currentPath = window.location.pathname;
        if (!currentPath.includes("/login")) {
          window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`;
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
