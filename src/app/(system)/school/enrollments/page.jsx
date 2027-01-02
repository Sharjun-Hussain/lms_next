"use client";

import {
	CalendarDays,
	FileText,
	KeyRound,
	Loader2,
	Search,
	UserPlus,
	Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
	StudioHeroBanner,
	StudioSection,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { SchoolEnrollmentModal } from "@/components/school/SchoolEnrollmentModal";
import { StudentDocumentsModal } from "@/components/school/StudentDocumentsModal";
import { useSchoolData } from "@/components/school/useSchoolData";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import api from "@/lib/axios";

export default function SchoolEnrollmentsPage() {
	const {
		token,
		auth,
		schoolEnabled,
		canView,
		canCreate,
		years,
		grades,
		classes,
		reload,
	} = useSchoolData();

	const [rows, setRows] = useState([]);
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");
	const [yearFilter, setYearFilter] = useState("all");
	const [gradeFilter, setGradeFilter] = useState("all");
	const [enrollOpen, setEnrollOpen] = useState(false);
	const [docStudent, setDocStudent] = useState(null);

	const load = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const params = new URLSearchParams({ page: "1", size: "100" });
			if (search.trim()) params.set("search", search.trim());
			if (yearFilter !== "all") params.set("academic_year_id", yearFilter);
			if (gradeFilter !== "all") params.set("grade_id", gradeFilter);
			const res = await api.get(`/school/enrollments?${params.toString()}`, auth());
			setRows(res.data?.data?.data || []);
		} finally {
			setLoading(false);
		}
	}, [token, canView, search, yearFilter, gradeFilter, auth]);

	useEffect(() => {
		const t = setTimeout(load, 200);
		return () => clearTimeout(t);
	}, [load]);

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Academics"
				title="Student Enrollments"
				subtitle="Enroll students with Index Numbers, Grade/Class placement, birth certificate uploads, and toggleable Student/Parent logins."
				meta={`${rows.length} record(s)`}
				icon={Users}
				actions={
					canCreate &&
					(classes.length === 0 ? (
						<Button size="sm" variant="outline" asChild className="border-amber-400/50 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 hover:text-white">
							<Link href="/school/classes">
								<CalendarDays className="size-4" /> Create a Class First
							</Link>
						</Button>
					) : (
						<Button
							size="sm"
							onClick={() => setEnrollOpen(true)}
							className="bg-emerald-500 text-white hover:bg-emerald-600"
						>
							<UserPlus className="size-4" /> Enroll Student
						</Button>
					))
				}
			/>

			{classes.length === 0 && (
				<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
					<div>
						<div className="font-semibold text-amber-600 dark:text-amber-300">
							No classes created yet
						</div>
						<div className="text-xs text-muted-foreground">
							Add Grades 1–13 and at least one class section (e.g. Grade 1-A) before enrolling students.
						</div>
					</div>
					<Button size="sm" asChild className="bg-amber-600 text-white hover:bg-amber-700">
						<Link href="/school/classes">
							<CalendarDays className="size-4" /> Go to Years &amp; Classes
						</Link>
					</Button>
				</div>
			)}

			<StudioSection index={1} title="Enrolled Students" icon={Users} tone="emerald" noPadding>
				<div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
					<div className="min-w-52 flex-1 space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">Search Student / Index No / Guardian</Label>
						<div className="relative">
							<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
							<Input
								className="h-9 pl-9"
								placeholder="Search index number, student, or guardian..."
								value={search}
								onChange={(e) => setSearch(e.target.value)}
							/>
						</div>
					</div>
					<div className="space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">Academic Year</Label>
						<Select value={yearFilter} onValueChange={setYearFilter}>
							<SelectTrigger className="h-9 w-36"><SelectValue placeholder="All years" /></SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All years</SelectItem>
								{years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}
							</SelectContent>
						</Select>
					</div>
					<div className="space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">Grade</Label>
						<Select value={gradeFilter} onValueChange={setGradeFilter}>
							<SelectTrigger className="h-9 w-36"><SelectValue placeholder="All grades" /></SelectTrigger>
							<SelectContent searchable>
								<SelectItem value="all">All grades</SelectItem>
								{grades.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
							</SelectContent>
						</Select>
					</div>
				</div>

				{loading ? (
					<div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-emerald-500" /></div>
				) : rows.length === 0 ? (
					<div className="py-12 text-center text-sm text-muted-foreground">No enrollments found.</div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Index No</TableHead>
								<TableHead>Student</TableHead>
								<TableHead>Year / Grade / Class</TableHead>
								<TableHead>Guardian</TableHead>
								<TableHead>Portals</TableHead>
								<TableHead>Status</TableHead>
								<TableHead className="text-right">Documents / Access</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{rows.map((e) => (
								<TableRow key={e.id}>
									<TableCell className="font-mono text-xs">{e.student?.index_number || e.student?.enrollment_no}</TableCell>
									<TableCell>
										<div className="font-medium">{e.student?.full_name}</div>
										<div className="text-xs text-muted-foreground">{e.medium} Medium</div>
									</TableCell>
									<TableCell className="text-xs">
										<div>{e.school_class?.name || e.grade?.name}</div>
										<div className="text-muted-foreground">{e.academic_year?.name}</div>
									</TableCell>
									<TableCell className="text-xs">
										<div>{e.student?.guardian_name || "-"}</div>
										<div className="text-muted-foreground">{e.student?.guardian_phone || ""}</div>
									</TableCell>
									<TableCell>
										<div className="flex flex-wrap gap-1">
											{e.student?.student_login_enabled && <Badge variant="outline" className="gap-1 text-[10px]"><KeyRound className="size-2.5" /> Student</Badge>}
											{e.student?.parent_login_enabled && <Badge variant="outline" className="gap-1 text-[10px]"><KeyRound className="size-2.5" /> Parent</Badge>}
										</div>
									</TableCell>
									<TableCell><Badge variant="outline" className="capitalize text-[11px]">{e.status}</Badge></TableCell>
									<TableCell className="text-right">
										<Button size="sm" variant="outline" onClick={() => setDocStudent(e.student)}>
											<FileText className="size-3.5" /> Docs &amp; Login
										</Button>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</StudioSection>

			<SchoolEnrollmentModal
				open={enrollOpen}
				onOpenChange={setEnrollOpen}
				token={token}
				years={years}
				grades={grades}
				classes={classes}
				onSaved={() => { load(); reload(); }}
			/>
			<StudentDocumentsModal
				open={Boolean(docStudent)}
				onOpenChange={(o) => !o && setDocStudent(null)}
				student={docStudent}
				token={token}
				onUpdated={load}
			/>
		</div>
	);
}

