import api from "@/lib/axios";

/** API origin without the `/api/v1` suffix — used for `/uploads/...` assets. */
export const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1"
).replace(/\/api\/v1\/?$/, "");

/** Resolve a stored `/uploads/...` path to a browser-loadable URL. */
export function resolveUploadUrl(url) {
  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  if (url.startsWith("/uploads/")) return `${API_ORIGIN}${url}`;
  return url;
}

export function sanitizeDownloadName(name, fallback = "download") {
  const cleaned = Array.from(String(name || ""))
    .filter((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127)
    .join("")
    .replace(/[<>:"/\\|?*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  return cleaned || fallback;
}

function filenameFromDisposition(header) {
  if (!header) return "";
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1].trim().replace(/^"|"$/g, ""));
    } catch {
      /* fall through */
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1].trim() : "";
}

/** Trigger a browser download for a Blob. */
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = sanitizeDownloadName(filename, "download");
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/** Extract a readable error message even when the API response is a Blob. */
export async function extractDownloadError(err, fallback = "Download failed.") {
  const data = err?.response?.data;
  if (data && typeof data === "object" && typeof data.text === "function") {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.message) return parsed.message;
    } catch {
      /* ignore non-JSON blob */
    }
  }
  if (data && typeof data === "object" && data.message) return data.message;
  return err?.message || fallback;
}

function headerFromResponse(res) {
  const headers = res?.headers;
  if (!headers) return "";
  if (typeof headers.get === "function") {
    return headers.get("content-disposition") || headers.get("Content-Disposition") || "";
  }
  return headers["content-disposition"] || headers["Content-Disposition"] || "";
}

/** Download one certificate as a server-rendered A4 PDF. */
export async function downloadCertificatePdf(cert, authConfig = {}) {
  const res = await api.get(`/certificates/${cert.id}/pdf`, {
    ...authConfig,
    responseType: "blob",
    timeout: 120000,
  });
  const fromHeader = filenameFromDisposition(headerFromResponse(res));
  const fallback = `Certificate-${cert.certificate_no || cert.id}.pdf`;
  const filename = fromHeader || fallback;
  saveBlob(res.data, filename);
  return filename;
}

/** Download many certificates as a ZIP with organized student/course folders. */
export async function downloadCertificatesZip(
  certificateIds,
  folderBy = "student_course",
  authConfig = {},
) {
  const res = await api.post(
    "/certificates/bulk-pdf",
    { certificate_ids: certificateIds, folder_by: folderBy },
    {
      ...authConfig,
      responseType: "blob",
      timeout: 600000,
    },
  );
  const fromHeader = filenameFromDisposition(headerFromResponse(res));
  const fallback = `certificates-${new Date().toISOString().slice(0, 10)}.zip`;
  const filename = fromHeader || fallback;
  saveBlob(res.data, filename);
  return filename;
}
