"use client";

import { useSession } from "next-auth/react";
import { useCallback, useMemo } from "react";

const SCHOOL_ONLY_KEYS = new Set([
	"school_classes",
	"timetable",
	"homework",
	"report_cards",
	"circulars",
	"parent_portal",
	"attendance",
]);

const PRIVATE_DEFAULT_KEYS = new Set([
	"crm",
	"communications",
	"academics",
	"exams",
	"fees",
	"certificates",
	"automations",
]);

/**
 * Reads the active institute's `institution_type` (`private_institute` | `school`)
 * and `enabled_modules` map from NextAuth session to cleanly show/hide
 * school-only vs institute modules across navigation and pages.
 */
export function useModule() {
	const { data: session } = useSession();
	const activeInst =
		session?.user?.active_institute || session?.user?.organization || null;

	const institutionType =
		activeInst?.institution_type === "school" ? "school" : "private_institute";
	const isSchool = institutionType === "school";
	const isPrivateInstitute = institutionType === "private_institute";

	const enabledModules = useMemo(
		() => activeInst?.enabled_modules || null,
		[activeInst?.enabled_modules],
	);

	const isModuleEnabled = useCallback(
		(key) => {
			if (!key) return true;
			if (enabledModules && Object.hasOwn(enabledModules, key)) {
				return Boolean(enabledModules[key]);
			}
			// Safe fallback before session refresh
			if (SCHOOL_ONLY_KEYS.has(key)) return isSchool;
			if (PRIVATE_DEFAULT_KEYS.has(key)) return !isSchool;
			return true;
		},
		[enabledModules, isSchool],
	);

	return {
		institutionType,
		isSchool,
		isPrivateInstitute,
		enabledModules,
		isModuleEnabled,
		activeInstitute: activeInst,
	};
}
