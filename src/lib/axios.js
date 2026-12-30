import axios from "axios";

// create axios instance with base URL if needed
const baseURL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Only redirect to login on 401 Unauthorized (token expired/invalid/missing).
    // Do NOT redirect on 403 Forbidden — that means the user IS authenticated but
    // lacks permission, and should stay on the page and see an error message instead.
    if (error.response && error.response.status === 401) {
      // If we are on the client side
      if (typeof window !== "undefined") {
        const currentPath = window.location.pathname;

        // Don't loop if already on login
        if (!currentPath.includes("/login")) {
          // Force a redirect to login
          window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`;
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
