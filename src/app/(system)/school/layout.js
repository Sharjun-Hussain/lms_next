import { Suspense } from "react";
import { SchoolSessionGate } from "@/components/school/SchoolSessionGate";

export const metadata = {
	title: "School Management",
};

export default function SchoolLayout({ children }) {
	return (
		<Suspense fallback={null}>
			<SchoolSessionGate>{children}</SchoolSessionGate>
		</Suspense>
	);
}
