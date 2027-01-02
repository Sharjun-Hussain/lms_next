const API_ORIGIN = (
	process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1"
).replace(/\/api\/v1\/?$/, "");

/**
 * Safely resolve an uploaded media/document URL while blocking dangerous schemes
 * (`javascript:`, `data:`, `vbscript:`) and path traversal.
 */
export function safeMediaUrl(raw, origin = API_ORIGIN) {
	if (!raw || typeof raw !== "string") return "";
	const trimmed = raw.trim();
	if (!trimmed || trimmed.includes("\0") || trimmed.includes("\\")) return "";
	if (trimmed.startsWith("/uploads/")) {
		if (trimmed.includes("..")) return "";
		return `${origin}${trimmed}`;
	}
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol === "https:" || parsed.protocol === "http:") {
			return parsed.href;
		}
		return "";
	} catch {
		return "";
	}
}

