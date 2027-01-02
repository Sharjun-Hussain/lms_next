"use client";

import { HeartHandshake } from "lucide-react";
import { StudioHeroBanner } from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { SchoolFundingTab } from "@/components/school/SchoolFundingTab";
import { useSchoolData } from "@/components/school/useSchoolData";

export default function SchoolFundingPage() {
	const {
		auth,
		token,
		schoolEnabled,
		canView,
		canManage,
		canCreate,
		canDelete,
	} = useSchoolData();

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Finance & Sponsors"
				title="Funding, Donations & Sponsors"
				subtitle="Track school development funds, alumni & corporate sponsorships, and generate official DON-YYYY-XXXXXX receipt PDFs."
				icon={HeartHandshake}
			/>
			<SchoolFundingTab
				auth={auth}
				token={token}
				canManage={canManage}
				canCreate={canCreate}
				canDelete={canDelete}
			/>
		</div>
	);
}

