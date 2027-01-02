"use client";

import {
	AlertTriangle,
	ArrowRight,
	Award,
	Bell,
	BookOpen,
	Building2,
	CalendarDays,
	CheckCircle2,
	Crown,
	FileCheck2,
	FileWarning,
	FolderOpen,
	GraduationCap,
	HeartHandshake,
	Loader2,
	Plus,
	Sparkles,
	Trophy,
	UserCheck,
	UserPlus,
	Users,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useState } from "react";
import {
	StudioHeroBanner,
	StudioIconTile,
	StudioKpiCard,
	StudioSection,
} from "@/components/design/StudioPrimitives";
import { SchoolAnthemPlayer } from "@/components/school/SchoolAnthemPlayer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

const QUICK_ACCESS = [
	{ title: "Enroll Student", desc: "Add student & documents", href: "/school/enrollments", icon: UserPlus, tone: "emerald" },
	{ title: "Teachers", desc: "Staff & workload", href: "/school/teachers", icon: UserCheck, tone: "sky" },
	{ title: "Marks & Reports", desc: "Entry grid & PDF cards", href: "/school/marks", icon: Award, tone: "amber" },
	{ title: "Exam Schedules", desc: "Timetable & halls", href: "/school/exams", icon: CalendarDays, tone: "rose" },
	{ title: "Document Center", desc: "Verify uploaded docs", href: "/school/documents", icon: FolderOpen, tone: "sky" },
	{ title: "Doc Requests", desc: "Signed letters queue", href: "/school/requests", icon: FileCheck2, tone: "violet" },
	{ title: "Years & Classes", desc: "Grades 1–13 sections", href: "/school/classes", icon: BookOpen, tone: "emerald" },
	{ title: "Rooms & Halls", desc: "Bookings & capacity", href: "/school/rooms", icon: Building2, tone: "amber" },
	{ title: "Events", desc: "School calendar", href: "/school/events", icon: CalendarDays, tone: "emerald" },
	{ title: "Alumni", desc: "Promotion & past pupils", href: "/school/alumni", icon: GraduationCap, tone: "violet" },
	{ title: "Funding", desc: "Donations & receipts", href: "/school/funding", icon: HeartHandshake, tone: "rose" },
	{ title: "Heritage", desc: "Principals & anthem", href: "/school/heritage", icon: Crown, tone: "amber" },
	{ title: "Timetable", desc: "Auto-arrange periods", href: "/school/timetable", icon: CalendarDays, tone: "emerald" },
	{ title: "Subjects", desc: "Curriculum mapping", href: "/school/subjects", icon: BookOpen, tone: "sky" },
];

function greetingForHour() {
	const h = new Date().getHours();
	if (h < 12) return "Good morning";
	if (h < 17) return "Good afternoon";
	return "Good evening";
}

export function SchoolDashboard() {
	const { data: session } = useSession();
	const notificationsId = useId();
	const token = session?.accessToken || "";
	const firstName = session?.user?.name?.split(" ")[0] || "there";
	const schoolName =
		session?.user?.active_institute?.name ||
		session?.user?.organization?.name ||
		"Your School";
	const roleLabel = session?.user?.roles?.[0] || "Staff";

	const [overview, setOverview] = useState(null);
	const [heritage, setHeritage] = useState(null);
	const [notifications, setNotifications] = useState([]);
	const [unreadCount, setUnreadCount] = useState(0);
	const [loading, setLoading] = useState(true);

	const load = useCallback(async () => {
		if (!token) {
			setLoading(false);
			return;
		}
		const headers = { Authorization: `Bearer ${token}` };
		setLoading(true);
		try {
			const [ovRes, hRes, nRes, uRes] = await Promise.all([
				api.get("/school/overview", { headers }).catch(() => null),
				api.get("/school/heritage", { headers }).catch(() => null),
				api.get("/notifications?limit=6", { headers }).catch(() => null),
				api.get("/notifications/unread-count", { headers }).catch(() => null),
			]);
			setOverview(ovRes?.data?.data || null);
			setHeritage(hRes?.data?.data || null);
			const nList =
				nRes?.data?.data?.notifications ||
				nRes?.data?.data?.data ||
				nRes?.data?.data ||
				[];
			setNotifications(Array.isArray(nList) ? nList.slice(0, 6) : []);
			setUnreadCount(
				Number(
					uRes?.data?.data?.unread_count ??
						uRes?.data?.data?.count ??
						0,
				),
			);
		} finally {
			setLoading(false);
		}
	}, [token]);

	useEffect(() => {
		load();
	}, [load]);

	const s = overview?.stats || {};
	const yearName = overview?.current_year?.name || "";
	const termName = overview?.current_term?.name || "";
	const metaParts = [roleLabel, yearName, termName].filter(Boolean);

	// Urgent attention cards — shown prominently when action is needed
	const urgentItems = [
		s.classes === 0 && {
			key: "setup",
			title: "Finish School Setup",
			desc: "Seed Grades 1–13 and create your first class section to start enrolling.",
			count: "Required",
			href: "/school/classes",
			icon: Sparkles,
			tone: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300",
		},
		(s.pending_requests || 0) > 0 && {
			key: "requests",
			title: "Pending Document Requests",
			desc: "Students are waiting for signed letters or certificates.",
			count: s.pending_requests,
			href: "/school/requests",
			icon: FileCheck2,
			tone: "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300",
		},
		(s.unverified_docs || 0) > 0 && {
			key: "unverified",
			title: "Documents Waiting Review",
			desc: "Review and verify uploaded birth certificates & NICs.",
			count: s.unverified_docs,
			href: "/school/documents",
			icon: AlertTriangle,
			tone: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300",
		},
		(s.missing_birth_cert || 0) > 0 && {
			key: "missing",
			title: "Missing Birth Certificates",
			desc: "Active students without a birth certificate on file.",
			count: s.missing_birth_cert,
			href: "/school/documents",
			icon: FileWarning,
			tone: "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300",
		},
		unreadCount > 0 && {
			key: "notifs",
			title: "Unread Notifications",
			desc: "New updates, assignments, or alerts waiting below.",
			count: unreadCount,
			href: `#${notificationsId}`,
			icon: Bell,
			tone: "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300",
		},
	].filter(Boolean);

	const currency = session?.user?.active_institute?.currency || "LKR";

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow={schoolName}
				title={`${greetingForHour()}, ${firstName}`}
				subtitle="Quick access to admissions, teachers, exams, documents, and urgent school tasks."
				meta={metaParts.join(" · ")}
				icon={GraduationCap}
				actions={
					<div className="flex flex-wrap gap-2">
						<Button
							size="sm"
							asChild
							className="bg-emerald-500 text-white hover:bg-emerald-600"
						>
							<Link href={s.classes === 0 ? "/school/classes" : "/school/enrollments"}>
								<Plus className="size-4" />
								{s.classes === 0 ? "Create Class" : "Enroll Student"}
							</Link>
						</Button>
						<Button
							size="sm"
							variant="outline"
							asChild
							className="border-white/25 bg-white/10 text-white hover:bg-white/20"
						>
							<Link href="/school/marks">
								<Award className="size-4" /> Enter Marks
							</Link>
						</Button>
					</div>
				}
			/>

			{/* School Anthem Player (when uploaded) */}
			{heritage?.profile?.anthem_audio_url && (
				<SchoolAnthemPlayer
					compact
					title={heritage.profile.anthem_title || "School Anthem"}
					audioUrl={heritage.profile.anthem_audio_url}
					lyrics={heritage.profile.anthem_lyrics}
				/>
			)}

			{/* Urgent Attention Strip */}
			{!loading && (
				<div className="flex flex-col gap-2.5">
					<div className="flex items-center justify-between">
						<h2 className="flex items-center gap-2 text-sm font-semibold">
							{urgentItems.length > 0 ? (
								<>
									<AlertTriangle className="size-4 text-amber-500" />
									Needs Your Attention ({urgentItems.length})
								</>
							) : (
								<>
									<CheckCircle2 className="size-4 text-emerald-500" />
									All Caught Up
								</>
							)}
						</h2>
						<span className="text-xs text-muted-foreground">
							{new Date().toLocaleDateString(undefined, {
								weekday: "long",
								month: "short",
								day: "numeric",
							})}
						</span>
					</div>

					{urgentItems.length === 0 ? (
						<div className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-sm text-emerald-700 dark:text-emerald-300">
							<CheckCircle2 className="size-5 shrink-0" />
							<span>
								No pending document requests, missing certificates, or urgent alerts right now.
							</span>
						</div>
					) : (
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
							{urgentItems.map((item) => {
								const Icon = item.icon;
								return (
									<Link
										key={item.key}
										href={item.href}
										className={cn(
											"group flex items-start gap-3 rounded-xl border p-3.5 transition-all hover:scale-[1.01]",
											item.tone,
										)}
									>
										<div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-background/60">
											<Icon className="size-4" />
										</div>
										<div className="min-w-0 flex-1">
											<div className="flex items-center justify-between gap-2">
												<span className="font-semibold text-sm text-foreground">
													{item.title}
												</span>
												<Badge variant="secondary" className="tabular-nums text-[11px]">
													{item.count}
												</Badge>
											</div>
											<p className="mt-0.5 text-xs text-muted-foreground">
												{item.desc}
											</p>
										</div>
									</Link>
								);
							})}
						</div>
					)}
				</div>
			)}

			{/* School KPI Cards */}
			<section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
				<StudioKpiCard
					index={1}
					label="Active Students"
					value={s.enrollments ?? 0}
					icon={Users}
					tone="emerald"
				/>
				<StudioKpiCard
					index={2}
					label="Teachers"
					value={s.teachers ?? 0}
					icon={UserCheck}
					tone="sky"
				/>
				<StudioKpiCard
					index={3}
					label="Classes"
					value={s.classes ?? 0}
					icon={BookOpen}
					tone="violet"
				/>
				<StudioKpiCard
					index={4}
					label="Upcoming Exams"
					value={s.upcoming_exams ?? 0}
					icon={CalendarDays}
					tone="rose"
				/>
				<StudioKpiCard
					index={5}
					label="Alumni"
					value={s.alumni ?? 0}
					icon={GraduationCap}
					tone="amber"
				/>
				<StudioKpiCard
					index={6}
					label="Funds Raised"
					value={`${currency} ${Number(s.total_funds_raised || 0).toLocaleString()}`}
					icon={HeartHandshake}
					tone="emerald"
				/>
			</section>

			{/* Quick Access Grid */}
			<StudioSection
				index={2}
				title="Quick Access"
				description="Jump straight to any daily school task in one click."
				icon={Sparkles}
				tone="emerald"
			>
				<div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
					{QUICK_ACCESS.map((item) => (
						<Link
							key={item.href}
							href={item.href}
							className="group flex flex-col items-start gap-2 rounded-xl border border-border bg-card p-3 transition-all hover:border-emerald-500/40 hover:bg-muted/40"
						>
							<StudioIconTile icon={item.icon} tone={item.tone} size="sm" />
							<div className="min-w-0">
								<div className="flex items-center gap-1 font-semibold text-sm">
									<span className="truncate">{item.title}</span>
									<ArrowRight className="size-3 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
								</div>
								<div className="text-[11px] text-muted-foreground">
									{item.desc}
								</div>
							</div>
						</Link>
					))}
				</div>
			</StudioSection>

			{/* Live Notifications + Upcoming Exams + Events/Requests */}
			{loading ? (
				<div className="flex justify-center py-8">
					<Loader2 className="size-6 animate-spin text-emerald-500" />
				</div>
			) : (
				<div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
					{/* Notifications */}
					<div id={notificationsId}>
						<StudioSection
							index={3}
							title="Notifications"
							description="Latest alerts & updates."
							icon={Bell}
							tone="sky"
						>
							{notifications.length === 0 ? (
								<p className="py-4 text-center text-sm text-muted-foreground">
									No notifications yet.
								</p>
							) : (
								<div className="space-y-2.5">
									{notifications.map((n) => (
										<Link
											key={n.id}
											href={n.action_url || "/dashboard"}
											className={cn(
												"block rounded-lg border p-2.5 transition-colors hover:bg-muted/50",
												n.is_read
													? "border-border bg-card"
													: "border-sky-500/35 bg-sky-500/5",
											)}
										>
											<div className="flex items-center justify-between gap-2">
												<span className="truncate font-medium text-xs">
													{!n.is_read && (
														<span className="mr-1.5 inline-block size-1.5 rounded-full bg-sky-500 align-middle" />
													)}
													{n.title}
												</span>
												<span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
													{n.created_at
														? new Date(n.created_at).toLocaleDateString()
														: ""}
												</span>
											</div>
											<p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
												{n.body}
											</p>
										</Link>
									))}
								</div>
							)}
						</StudioSection>
					</div>

					{/* Upcoming Exams */}
					<StudioSection
						index={4}
						title="Upcoming Exams"
						description="Next scheduled papers & halls."
						icon={CalendarDays}
						tone="rose"
					>
						{(overview?.next_exams || []).length === 0 ? (
							<div className="py-4 text-center text-sm text-muted-foreground">
								No upcoming exams.{" "}
								<Link href="/school/exams" className="text-emerald-500 underline">
									Schedule one
								</Link>
							</div>
						) : (
							<div className="space-y-2.5">
								{overview.next_exams.map((ex) => (
									<Link
										key={ex.id}
										href="/school/exams"
										className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5 transition-colors hover:bg-muted/40"
									>
										<div className="min-w-0">
											<div className="truncate font-medium text-xs">
												{ex.title}
											</div>
											<div className="truncate text-[11px] text-muted-foreground">
												{ex.grade?.name || "All Grades"} ·{" "}
												{ex.subject?.name || "General"}
											</div>
										</div>
										<Badge variant="outline" className="shrink-0 tabular-nums text-[10px]">
											{ex.exam_date}
										</Badge>
									</Link>
								))}
							</div>
						)}
					</StudioSection>

					{/* Events & Pending Requests */}
					<StudioSection
						index={5}
						title="Events & Requests"
						description="Calendar & letters waiting."
						icon={FileCheck2}
						tone="violet"
					>
						{(overview?.recent_requests || []).length === 0 &&
						(overview?.next_events || []).length === 0 ? (
							<div className="py-4 text-center text-sm text-muted-foreground">
								No pending requests or events.{" "}
								<Link href="/school/events" className="text-emerald-500 underline">
									Add event
								</Link>
							</div>
						) : (
							<div className="space-y-2.5">
								{(overview?.recent_requests || []).slice(0, 3).map((r) => (
									<Link
										key={r.id}
										href="/school/requests"
										className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 transition-colors hover:bg-amber-500/10"
									>
										<div className="min-w-0">
											<div className="truncate font-medium text-xs">
												{r.student?.full_name}
											</div>
											<div className="capitalize text-[11px] text-muted-foreground">
												{String(r.request_type || "").replace(/_/g, " ")}
											</div>
										</div>
										<Badge variant="outline" className="shrink-0 capitalize text-[10px]">
											{String(r.status || "").replace(/_/g, " ")}
										</Badge>
									</Link>
								))}
								{(overview?.next_events || []).slice(0, 3).map((ev) => (
									<Link
										key={ev.id}
										href="/school/events"
										className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5 transition-colors hover:bg-muted/40"
									>
										<div className="min-w-0">
											<div className="truncate font-medium text-xs">
												{ev.title}
											</div>
											<div className="capitalize text-[11px] text-muted-foreground">
												{ev.category}
											</div>
										</div>
										<Badge variant="outline" className="shrink-0 tabular-nums text-[10px]">
											{new Date(ev.start_at).toLocaleDateString()}
										</Badge>
									</Link>
								))}
							</div>
						)}
					</StudioSection>
				</div>
			)}

			{/* Principal Hierarchy, History & Featured Achievements Showcase */}
			<StudioSection
				index={6}
				title="Leadership, History & Achievements"
				description={
					heritage?.profile?.motto
						? `Motto: "${heritage.profile.motto}"${heritage.profile.founded_year ? ` · Est. ${heritage.profile.founded_year}` : ""}`
						: "Principal hierarchy, school milestones, featured achievements, and School Anthem."
				}
				icon={Crown}
				tone="amber"
				actions={
					<Button size="sm" variant="outline" asChild>
						<Link href="/school/heritage">Manage Heritage</Link>
					</Button>
				}
			>
				{!heritage ||
				((heritage.leadership || []).length === 0 &&
					(heritage.achievements || []).length === 0 &&
					(heritage.history || []).length === 0) ? (
					<div className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm text-muted-foreground">
						<span>
							Add your Principal hierarchy, school history, achievements, and upload the School Anthem audio.
						</span>
						<Button size="sm" asChild className="bg-amber-600 text-white hover:bg-amber-700">
							<Link href="/school/heritage">
								<Crown className="size-4" /> Set Up Heritage &amp; Anthem
							</Link>
						</Button>
					</div>
				) : (
					<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
						<div className="space-y-2">
							<div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
								Current Leadership
							</div>
							{(heritage.leadership || [])
								.filter((l) => l.is_current)
								.slice(0, 4)
								.map((l) => (
									<div
										key={l.id}
										className="flex items-center justify-between rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2"
									>
										<div>
											<div className="font-semibold text-sm">{l.full_name}</div>
											<div className="text-xs text-muted-foreground">
												{l.role_title}
											</div>
										</div>
										<Badge variant="outline" className="tabular-nums text-[10px]">
											{l.term_start || "Present"} – {l.term_end || "Present"}
										</Badge>
									</div>
								))}
						</div>
						<div className="space-y-2">
							<div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
								Featured Achievements
							</div>
							{(heritage.achievements || []).slice(0, 4).map((a) => (
								<div
									key={a.id}
									className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2"
								>
									<div className="flex min-w-0 items-center gap-2">
										<Trophy className="size-3.5 shrink-0 text-amber-500" />
										<span className="truncate font-medium text-sm">
											{a.title}
										</span>
									</div>
									<Badge variant="outline" className="shrink-0 tabular-nums text-[10px]">
										{a.year_label}
									</Badge>
								</div>
							))}
						</div>
					</div>
				)}
			</StudioSection>
		</div>
	);
}
