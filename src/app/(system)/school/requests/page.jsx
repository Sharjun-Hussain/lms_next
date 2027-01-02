"use client";

import { FileCheck2 } from "lucide-react";
import { StudioHeroBanner } from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { SchoolRequestsTab } from "@/components/school/SchoolRequestsTab";
import { useSchoolData } from "@/components/school/useSchoolData";

export default function SchoolRequestsPage() {
	const {
		auth,
		token,
		enrollments,
		users,
		schoolEnabled,
		canView,
		canCreate,
		canManageRequests,
		canDelete,
	} = useSchoolData({ loadEnrollments: true });

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Documents"
				title="Student Document Requests"
				subtitle="Manage Character Certificates, Leaving Certificates, Bona Fide letters & Transcripts with live assigned-staff notifications and signed PDF uploads."
				icon={FileCheck2}
			/>
			<SchoolRequestsTab
				auth={auth}
				token={token}
				enrollments={enrollments}
				users={users}
				canCreate={canCreate}
				canManageRequests={canManageRequests}
				canDelete={canDelete}
			/>
		</div>
	);
}

