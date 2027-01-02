"use client";

import { Loader2 } from "lucide-react";
import { useSession } from "next-auth/react";

/**
 * Prevents premature AccessDenied flash across all `/school/*` pages while
 * NextAuth is still hydrating the user's active institute & permissions.
 */
export function SchoolSessionGate({ children }) {
	const { status } = useSession();
	if (status === "loading") {
		return (
			<div className="flex min-h-[40vh] items-center justify-center">
				<Loader2 className="size-6 animate-spin text-emerald-500" />
			</div>
		);
	}
	return children;
}

