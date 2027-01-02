"use client";

import { CalendarDays, Loader2, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import {
	StudioHeroBanner,
	StudioSection,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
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

const EXAM_TYPES = [
	["term_test", "Term Test"],
	["mid_term", "Mid-Term"],
	["practical", "Practical"],
	["mock_ol", "Mock O/L"],
	["mock_al", "Mock A/L"],
	["quiz", "Quiz"],
	["other", "Other"],
];

export default function SchoolExamsPage() {
	const confirm = useConfirm();
	const {
		token,
		auth,
		schoolEnabled,
		canView,
		canCreate,
		canDelete,
		years,
		grades,
		subjects,
		users,
	} = useSchoolData();

	const [terms, setTerms] = useState([]);
	const [rooms, setRooms] = useState([]);
	const [schedules, setSchedules] = useState([]);
	const [loading, setLoading] = useState(true);
	const [draft, setDraft] = useState({
		title: "",
		exam_type: "term_test",
		term_id: "",
		grade_id: "",
		subject_id: "",
		room_id: "",
		invigilator_id: "",
		exam_date: new Date().toISOString().slice(0, 10),
		start_time: "09:00",
		end_time: "11:00",
		max_marks: 100,
	});

	const load = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const [sRes, tRes, rRes] = await Promise.all([
				api.get("/school/exam-schedules", auth()),
				api.get("/school/terms", auth()).catch(() => null),
				api.get("/school/rooms", auth()).catch(() => null),
			]);
			setSchedules(sRes.data?.data?.data || []);
			setTerms(tRes?.data?.data?.data || []);
			setRooms(rRes?.data?.data?.data || []);
		} catch {
			toast.error("Could not load exam schedules.");
		} finally {
			setLoading(false);
		}
	}, [token, canView, auth]);

	useEffect(() => {
		load();
	}, [load]);

	if (!schoolEnabled) {
		return <AccessDenied message="School Management is only enabled for School organizations." />;
	}
	if (!canView) {
		return <AccessDenied message="You do not have permission to view exam schedules." />;
	}

	const addSchedule = async (e) => {
		e.preventDefault();
		if (!draft.title.trim() || !draft.exam_date) {
			toast.error("Exam title and date are required.");
			return;
		}
		try {
			await api.post(
				"/school/exam-schedules",
				{
					...draft,
					academic_year_id: years.find((y) => y.is_current)?.id || years[0]?.id || null,
					term_id: draft.term_id || null,
					grade_id: draft.grade_id || null,
					subject_id: draft.subject_id || null,
					room_id: draft.room_id || null,
					invigilator_id: draft.invigilator_id || null,
				},
				auth(),
			);
			setDraft((p) => ({ ...p, title: "" }));
			toast.success("Exam scheduled!");
			await load();
		} catch (err) {
			toast.error(err.response?.data?.message || "Hall/schedule conflict.");
		}
	};

	const removeSchedule = async (row) => {
		const ok = await confirm({
			title: `Delete exam "${row.title}"?`,
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/exam-schedules/${row.id}`, auth());
		toast.success("Exam schedule removed.");
		await load();
	};

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Exams & Results"
				title="Exam Schedules & Hall Allocation"
				subtitle="Schedule Term Tests, Mid-Terms, Practicals, and Mock O/L & A/L exams with automatic hall conflict detection."
				meta={`${schedules.length} scheduled exam(s)`}
				icon={CalendarDays}
			/>

			{canCreate && (
				<StudioSection
					index={1}
					title="Schedule New Exam"
					description="Assign grade, subject, exam hall/room, invigilator teacher, and time slot."
					icon={Plus}
					tone="rose"
				>
					<form
						onSubmit={addSchedule}
						className="grid grid-cols-1 items-end gap-3 sm:grid-cols-4"
					>
						<div className="min-w-0 space-y-1.5 sm:col-span-2">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Exam Title *
							</Label>
							<Input
								placeholder="e.g. Term 1 Mathematics Paper I"
								value={draft.title}
								onChange={(e) =>
									setDraft((p) => ({ ...p, title: e.target.value }))
								}
							/>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Exam Type
							</Label>
							<Select
								value={draft.exam_type}
								onValueChange={(v) => setDraft((p) => ({ ...p, exam_type: v }))}
							>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{EXAM_TYPES.map(([val, lbl]) => (
										<SelectItem key={val} value={val}>
											{lbl}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Academic Term
							</Label>
							<Select
								value={draft.term_id || "none"}
								onValueChange={(v) =>
									setDraft((p) => ({ ...p, term_id: v === "none" ? "" : v }))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="Choose term" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="none">No term</SelectItem>
									{terms.map((t) => (
										<SelectItem key={t.id} value={t.id}>
											{t.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Grade
							</Label>
							<Select
								value={draft.grade_id || "none"}
								onValueChange={(v) =>
									setDraft((p) => ({ ...p, grade_id: v === "none" ? "" : v }))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="All Grades" />
								</SelectTrigger>
								<SelectContent searchable>
									<SelectItem value="none">All Grades</SelectItem>
									{grades.map((g) => (
										<SelectItem key={g.id} value={g.id}>
											{g.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Subject
							</Label>
							<Select
								value={draft.subject_id || "none"}
								onValueChange={(v) =>
									setDraft((p) => ({ ...p, subject_id: v === "none" ? "" : v }))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="General" />
								</SelectTrigger>
								<SelectContent searchable>
									<SelectItem value="none">General</SelectItem>
									{subjects.map((s) => (
										<SelectItem key={s.id} value={s.id}>
											{s.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Exam Hall / Room
							</Label>
							<Select
								value={draft.room_id || "none"}
								onValueChange={(v) =>
									setDraft((p) => ({ ...p, room_id: v === "none" ? "" : v }))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="Choose hall" />
								</SelectTrigger>
								<SelectContent searchable>
									<SelectItem value="none">Unassigned hall</SelectItem>
									{rooms.map((r) => (
										<SelectItem key={r.id} value={r.id}>
											{r.name} ({r.capacity})
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Invigilator Teacher
							</Label>
							<Select
								value={draft.invigilator_id || "none"}
								onValueChange={(v) =>
									setDraft((p) => ({
										...p,
										invigilator_id: v === "none" ? "" : v,
									}))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="Choose teacher" />
								</SelectTrigger>
								<SelectContent searchable>
									<SelectItem value="none">Unassigned</SelectItem>
									{users.map((u) => (
										<SelectItem key={u.id} value={u.id}>
											{u.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Exam Date *
							</Label>
							<Input
								type="date"
								value={draft.exam_date}
								onChange={(e) =>
									setDraft((p) => ({ ...p, exam_date: e.target.value }))
								}
							/>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Start Time
							</Label>
							<Input
								type="time"
								value={draft.start_time}
								onChange={(e) =>
									setDraft((p) => ({ ...p, start_time: e.target.value }))
								}
							/>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								End Time
							</Label>
							<Input
								type="time"
								value={draft.end_time}
								onChange={(e) =>
									setDraft((p) => ({ ...p, end_time: e.target.value }))
								}
							/>
						</div>
						<Button type="submit" className="h-9">
							<Plus className="size-4" /> Schedule Exam
						</Button>
					</form>
				</StudioSection>
			)}

			<StudioSection
				index={2}
				title="Exam Timetable"
				icon={CalendarDays}
				tone="emerald"
				noPadding
			>
				{loading ? (
					<div className="flex justify-center py-12">
						<Loader2 className="size-5 animate-spin text-emerald-500" />
					</div>
				) : schedules.length === 0 ? (
					<div className="py-10 text-center text-sm text-muted-foreground">
						No exams scheduled yet.
					</div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Date / Time</TableHead>
								<TableHead>Exam</TableHead>
								<TableHead>Grade / Subject</TableHead>
								<TableHead>Hall / Room</TableHead>
								<TableHead>Invigilator</TableHead>
								<TableHead>Status</TableHead>
								<TableHead className="w-14" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{schedules.map((row) => (
								<TableRow key={row.id}>
									<TableCell className="tabular-nums text-xs">
										<div className="font-semibold">{row.exam_date}</div>
										<div className="text-muted-foreground">
											{row.start_time} – {row.end_time}
										</div>
									</TableCell>
									<TableCell>
										<div className="font-medium">{row.title}</div>
										<Badge variant="outline" className="capitalize text-[10px]">
											{row.exam_type.replace(/_/g, " ")}
										</Badge>
									</TableCell>
									<TableCell className="text-xs">
										<div>{row.grade?.name || "All Grades"}</div>
										<div className="text-muted-foreground">
											{row.subject?.name || "General"}
										</div>
									</TableCell>
									<TableCell className="text-xs">
										{row.room?.name || "-"}
									</TableCell>
									<TableCell className="text-xs">
										{row.invigilator?.name || "-"}
									</TableCell>
									<TableCell>
										<Badge variant="outline" className="capitalize text-[11px]">
											{row.status}
										</Badge>
									</TableCell>
									<TableCell>
										{canDelete && (
											<Button
												size="icon"
												variant="ghost"
												className="size-8 text-rose-500"
												onClick={() => removeSchedule(row)}
											>
												<Trash2 className="size-3.5" />
											</Button>
										)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</StudioSection>
		</div>
	);
}

