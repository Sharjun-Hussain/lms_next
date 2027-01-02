"use client";

import { Award } from "lucide-react";
import { StudioHeroBanner } from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { SchoolMarksTab } from "@/components/school/SchoolMarksTab";
import { useSchoolData } from "@/components/school/useSchoolData";

export default function SchoolMarksPage() {
	const {
		auth,
		token,
		years,
		classes,
		subjects,
		schoolEnabled,
		canView,
		canManage,
		canEnterMarks,
		canPublishMarks,
	} = useSchoolData();

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Exams & Results"
				title="Marks Entry & Report Cards"
				subtitle="Enter marks inline or via CSV, publish term results, view class rankings, and export individual PDFs or bulk class ZIPs."
				icon={Award}
			/>
			<SchoolMarksTab
				auth={auth}
				token={token}
				years={years}
				classes={classes}
				subjects={subjects}
				canManage={canManage}
				canEnterMarks={canEnterMarks}
				canPublishMarks={canPublishMarks}
			/>
		</div>
	);
}

