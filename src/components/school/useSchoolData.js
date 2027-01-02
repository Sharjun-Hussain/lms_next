"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useModule } from "@/hooks/use-module";
import { usePermission } from "@/hooks/use-permission";
import api from "@/lib/axios";

/**
 * Shared loader & permission helper for all dedicated `/school/*` pages.
 */
export function useSchoolData({ loadEnrollments: wantEnrollments = false } = {}) {
	const { data: session, status } = useSession();
	const { hasPermission } = usePermission();
	const { isModuleEnabled } = useModule();
	const sessionLoading = status === "loading";
	const token = session?.accessToken || "";
	const auth = useCallback(
		() => ({ headers: { Authorization: `Bearer ${token}` } }),
		[token],
	);

	const canView = hasPermission("school:view");
	const canCreate = hasPermission("school:create");
	const canUpdate = hasPermission("school:update");
	const canDelete = hasPermission("school:delete");
	const canManage = hasPermission("school:manage");
	const canEnterMarks = canManage || hasPermission("school:marks_enter");
	const canPublishMarks = canManage || hasPermission("school:marks_publish");
	const canManageRequests = canManage || hasPermission("school:requests_manage");
	const schoolEnabled = isModuleEnabled("school_classes");

	const [loading, setLoading] = useState(true);
	const [years, setYears] = useState([]);
	const [grades, setGrades] = useState([]);
	const [classes, setClasses] = useState([]);
	const [subjects, setSubjects] = useState([]);
	const [users, setUsers] = useState([]);
	const [enrollments, setEnrollments] = useState([]);

	const reload = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const reqs = [
				api.get("/school/years", auth()),
				api.get("/school/grades", auth()),
				api.get("/school/classes", auth()),
				api.get("/school/subjects", auth()),
				api
					.get("/users?page=1&size=100", auth())
					.catch(() => ({ data: { data: { data: [] } } })),
			];
			if (wantEnrollments) {
				reqs.push(
					api
						.get("/school/enrollments?page=1&size=150", auth())
						.catch(() => ({ data: { data: { data: [] } } })),
				);
			}
			const results = await Promise.all(reqs);
			setYears(results[0].data?.data?.data || []);
			setGrades(results[1].data?.data?.data || []);
			setClasses(results[2].data?.data?.data || []);
			setSubjects(results[3].data?.data?.data || []);
			setUsers(results[4].data?.data?.data || []);
			if (wantEnrollments && results[5]) {
				setEnrollments(results[5].data?.data?.data || []);
			}
		} catch (err) {
			toast.error(
				err.response?.data?.message || "Could not load school data.",
			);
		} finally {
			setLoading(false);
		}
	}, [token, canView, auth, wantEnrollments]);

	useEffect(() => {
		reload();
	}, [reload]);

	return {
		token,
		auth,
		sessionLoading,
		loading,
		reload,
		years,
		grades,
		classes,
		subjects,
		users,
		enrollments,
		schoolEnabled,
		canView,
		canCreate,
		canUpdate,
		canDelete,
		canManage,
		canEnterMarks,
		canPublishMarks,
		canManageRequests,
	};
}

