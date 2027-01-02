"use client";

import {
	ArrowRight,
	Award,
	BookOpen,
	Building2,
	CalendarDays,
	FileCheck2,
	FolderOpen,
	GraduationCap,
	HeartHandshake,
	Loader2,
	Sparkles,
	UserCheck,
	Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
	StudioHeroBanner,
	StudioIconTile,
	StudioSection,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { useSchoolData } from "@/components/school/useSchoolData";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import api from "@/lib/axios";

const QUICK_LINKS = [
	{ title: "Enrollments", desc: "Admissions, Index No & portals", href: "/school/enrollments", icon: Users, tone: "emerald" },
	{ title: "Teachers", desc: "Staff profiles, logins & workload", href: "/school/teachers", icon: UserCheck, tone: "sky" },
	{ title: "Years & Classes", desc: "Grades 1–13 & class sections", href: "/school/classes", icon: CalendarDays, tone: "violet" },
	{ title: "Subjects", desc: "Curriculum & teacher mapping", href: "/school/subjects", icon: BookOpen, tone: "amber" },
	{ title: "Exam Schedules", desc: "Timetable, halls & invigilators", href: "/school/exams", icon: CalendarDays, tone: "rose" },
	{ title: "Marks & Reports", desc: "Entry grid, CSV & PDF/ZIP cards", href: "/school/marks", icon: Award, tone: "emerald" },
	{ title: "Document Center", desc: "All student docs & verify queue", href: "/school/documents", icon: FolderOpen, tone: "sky" },
	{ title: "Doc Requests", desc: "Character & leaving letters", href: "/school/requests", icon: FileCheck2, tone: "violet" },
	{ title: "Rooms & Halls", desc: "Inventory & conflict-free booking", href: "/school/rooms", icon: Building2, tone: "amber" },
	{ title: "Events & Calendar", desc: "Sports, meetings & holidays", href: "/school/events", icon: CalendarDays, tone: "emerald" },
	{ title: "Alumni & Promotion", desc: "Grade promotion & past students", href: "/school/alumni", icon: GraduationCap, tone: "sky" },
	{ title: "Funding & Donations", desc: "Campaigns & receipt PDFs", href: "/school/funding", icon: HeartHandshake, tone: "rose" },
];

export default function SchoolOverviewPage() {
	const { token, auth, schoolEnabled, canView, canManage, grades, reload } =
		useSchoolData();
	const [overview, setOverview] = useState(null);
	const [loading, setLoading] = useState(true);
	const [seeding, setSeeding] = useState(false);

	const loadOverview = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const res = await api.get("/school/overview", auth());
			setOverview(res.data?.data || null);
		} catch {
			// Keep UI clean
		} finally {
			setLoading(false);
		}
	}, [token, canView, auth]);

	useEffect(() => {
		loadOverview();
	}, [loadOverview]);

	if (!schoolEnabled) {
		return (
			<AccessDenied message="School Management is only enabled for organizations configured as School (K–12)." />
		);
	}
	if (!canView) {
		return (
			<AccessDenied message="You do not have permission to view School Management." />
		);
	}

	const seedGrades = async () => {
		setSeeding(true);
		try {
			await api.post("/school/setup/seed-grades", {}, auth());
			toast.success("Seeded Grades 1–13, core subjects & academic year!");
			await Promise.all([reload(), loadOverview()]);
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not seed grades.");
		} finally {
			setSeeding(false);
		}
	};

	const stats = overview?.stats || {};

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School Management (K–12)"
				title="School Overview"
				subtitle="Navigate every school module cleanly from the grouped School sidebar menu."
				meta={`${stats.enrollments ?? 0} students · ${stats.teachers ?? 0} teachers · ${stats.classes ?? 0} classes`}
				icon={GraduationCap}
				actions={
					grades.length === 0 && canManage ? (
						<Button
							size="sm"
							disabled={seeding}
							onClick={seedGrades}
							className="bg-emerald-500 text-white hover:bg-emerald-600"
						>
							{seeding ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<Sparkles className="size-4" />
							)}
							Seed Grades 1–13
						</Button>
					) : null
				}
			/>

			{/* Key Stats */}
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
				{[
					["Active Students", stats.enrollments ?? 0, "/school/enrollments"],
					["Teachers", stats.teachers ?? 0, "/school/teachers"],
					["Classes", stats.classes ?? 0, "/school/classes"],
					["Upcoming Exams", stats.upcoming_exams ?? 0, "/school/exams"],
					["Pending Requests", stats.pending_requests ?? 0, "/school/requests"],
					["Unverified Docs", stats.unverified_docs ?? 0, "/school/documents"],
				].map(([label, val, href]) => (
					<Link
						key={label}
						href={href}
						className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-emerald-500/50"
					>
						<div className="text-xs text-muted-foreground">{label}</div>
						<div className="mt-1 text-2xl font-bold tabular-nums">{val}</div>
					</Link>
				))}
			</div>

			{/* Quick Module Navigation Grid */}
			<StudioSection
				index={1}
				title="School Modules"
				description="Direct links to every dedicated School Management page (also grouped inside the School sidebar)."
				icon={GraduationCap}
				tone="emerald"
			>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{QUICK_LINKS.map((item) => (
						<Link
							key={item.href}
							href={item.href}
							className="group flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 transition-all hover:border-emerald-500/40 hover:bg-muted/40"
						>
							<StudioIconTile icon={item.icon} tone={item.tone} size="sm" />
							<div className="min-w-0 flex-1">
								<div className="flex items-center justify-between gap-1 font-semibold text-sm">
									<span className="truncate">{item.title}</span>
									<ArrowRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
								</div>
								<div className="mt-0.5 text-xs text-muted-foreground">
									{item.desc}
								</div>
							</div>
						</Link>
					))}
				</div>
			</StudioSection>

			{loading ? (
				<div className="flex justify-center py-6">
					<Loader2 className="size-5 animate-spin text-emerald-500" />
				</div>
			) : (
				<div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
					<StudioSection
						index={2}
						title="Upcoming Exams"
						icon={CalendarDays}
						tone="rose"
					>
						{(overview?.next_exams || []).length === 0 ? (
							<p className="text-sm text-muted-foreground">
								No upcoming exams scheduled.{" "}
								<Link href="/school/exams" className="text-emerald-500 underline">
									Schedule an exam
								</Link>
							</p>
						) : (
							<div className="space-y-2.5">
								{overview.next_exams.map((ex) => (
									<div
										key={ex.id}
										className="flex items-center justify-between rounded-lg border border-border p-3"
									>
										<div>
											<div className="font-medium text-sm">{ex.title}</div>
											<div className="text-xs text-muted-foreground">
												{ex.grade?.name || "All Grades"} ·{" "}
												{ex.subject?.name || "General"}
												{ex.room?.name ? ` · ${ex.room.name}` : ""}
											</div>
										</div>
										<Badge variant="outline" className="tabular-nums text-xs">
											{ex.exam_date} {ex.start_time}
										</Badge>
									</div>
								))}
							</div>
						)}
					</StudioSection>

					<StudioSection
						index={3}
						title="Upcoming Events"
						icon={CalendarDays}
						tone="sky"
					>
						{(overview?.next_events || []).length === 0 ? (
							<p className="text-sm text-muted-foreground">
								No upcoming events.{" "}
								<Link href="/school/events" className="text-emerald-500 underline">
									Create an event
								</Link>
							</p>
						) : (
							<div className="space-y-2.5">
								{overview.next_events.map((ev) => (
									<div
										key={ev.id}
										className="flex items-center justify-between rounded-lg border border-border p-3"
									>
										<div>
											<div className="font-medium text-sm">{ev.title}</div>
											<div className="capitalize text-xs text-muted-foreground">
												{ev.category} · {ev.target_scope}
											</div>
										</div>
										<Badge variant="outline" className="tabular-nums text-xs">
											{new Date(ev.start_at).toLocaleDateString()}
										</Badge>
									</div>
								))}
							</div>
						)}
					</StudioSection>
				</div>
			)}
		</div>
	);
}
