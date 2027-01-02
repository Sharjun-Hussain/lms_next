"use client";

import { GraduationCap } from "lucide-react";
import { StudioHeroBanner } from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { SchoolAlumniTab } from "@/components/school/SchoolAlumniTab";
import { useSchoolData } from "@/components/school/useSchoolData";

export default function SchoolAlumniPage() {
	const {
		auth,
		token,
		years,
		classes,
		enrollments,
		schoolEnabled,
		canView,
		canManage,
		reload,
	} = useSchoolData({ loadEnrollments: true });

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Students & Progression"
				title="Alumni & Year-End Promotion"
				subtitle="Promote students to the next grade/class or graduate batches into the Past Students Alumni Directory."
				icon={GraduationCap}
			/>
			<SchoolAlumniTab
				auth={auth}
				token={token}
				years={years}
				classes={classes}
				enrollments={enrollments}
				canManage={canManage}
				onRefreshEnrollments={reload}
			/>
		</div>
	);
}

