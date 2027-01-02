"use client";

/**
 * Browser tab blinking title + favicon unread dot helper.
 * Works safely across Chrome, Edge, Firefox & Safari without extra dependencies.
 */

let baseTitle = null;
let originalFaviconHref = null;
let blinkTimer = null;
let blinkState = false;
let unreadCount = 0;

function getFaviconLink() {
	if (typeof document === "undefined") return null;
	let link = document.querySelector("link[rel*='icon']");
	if (!link) {
		link = document.createElement("link");
		link.rel = "icon";
		document.head.appendChild(link);
	}
	return link;
}

function drawBadgedFavicon(count) {
	if (typeof document === "undefined") return;
	const link = getFaviconLink();
	if (!link) return;
	if (originalFaviconHref === null) {
		originalFaviconHref = link.getAttribute("href") || "/logo.svg";
	}

	const renderBadge = (img) => {
		try {
			const size = 32;
			const canvas = document.createElement("canvas");
			canvas.width = size;
			canvas.height = size;
			const ctx = canvas.getContext("2d");
			if (!ctx) return;

			if (img) {
				ctx.drawImage(img, 0, 0, size, size);
			} else {
				ctx.fillStyle = "#111827";
				ctx.beginPath();
				ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
				ctx.fill();
			}

			// Draw crisp unread dot / pill in top-right corner
			const label = count > 9 ? "9+" : String(count);
			const radius = count > 0 ? 10 : 7;
			const cx = size - radius;
			const cy = radius;

			ctx.beginPath();
			ctx.arc(cx, cy, radius, 0, Math.PI * 2);
			ctx.fillStyle = "#ef4444";
			ctx.fill();
			ctx.lineWidth = 2;
			ctx.strokeStyle = "#ffffff";
			ctx.stroke();

			if (count > 0) {
				ctx.fillStyle = "#ffffff";
				ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				ctx.fillText(label, cx, cy + 0.5);
			}

			link.setAttribute("href", canvas.toDataURL("image/png"));
		} catch {
			// Ignore canvas tainting errors gracefully
		}
	};

	const img = new Image();
	img.crossOrigin = "anonymous";
	img.onload = () => renderBadge(img);
	img.onerror = () => renderBadge(null);
	img.src = originalFaviconHref;
}

function restoreFavicon() {
	if (typeof document === "undefined" || originalFaviconHref === null) return;
	const link = getFaviconLink();
	if (link) link.setAttribute("href", originalFaviconHref);
}

export function clearTabAlert() {
	if (typeof document === "undefined") return;
	unreadCount = 0;
	blinkState = false;
	if (blinkTimer) {
		clearInterval(blinkTimer);
		blinkTimer = null;
	}
	if (baseTitle !== null) {
		document.title = baseTitle;
		baseTitle = null;
	}
	restoreFavicon();
}

export function triggerTabAlert(label = "New message") {
	if (typeof document === "undefined") return;
	if (baseTitle === null) {
		baseTitle = document.title;
	}
	unreadCount += 1;
	drawBadgedFavicon(unreadCount);

	if (blinkTimer) clearInterval(blinkTimer);
	blinkState = true;
	document.title = `(${unreadCount}) ${label} • ${baseTitle}`;
	blinkTimer = setInterval(() => {
		blinkState = !blinkState;
		document.title = blinkState
			? `(${unreadCount}) ${label} • ${baseTitle}`
			: baseTitle;
	}, 1200);
}

