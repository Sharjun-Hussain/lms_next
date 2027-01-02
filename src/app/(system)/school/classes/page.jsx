"use client";

import { CalendarDays, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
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

export default function SchoolClassesPage() {
	const confirm = useConfirm();
	const {
		auth,
		loading,
		reload,
		years,
		grades,
		classes,
		users,
		schoolEnabled,
		canView,
		canCreate,
		canDelete,
		canManage,
	} = useSchoolData();

	const [seeding, setSeeding] = useState(false);
	const [newYear, setNewYear] = useState("");
	const [draft, setDraft] = useState({
		academic_year_id: "",
		grade_id: "",
		section: "A",
		batch_number: "",
		medium: "English",
		room_label: "",
		class_teacher_id: "",
		capacity: 40,
	});

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	const seedGrades = async () => {
		setSeeding(true);
		try {
			await api.post("/school/setup/seed-grades", {}, auth());
			toast.success("Grades 1–13 & subjects seeded!");
			await reload();
		} catch {
			toast.error("Could not seed grades.");
		} finally {
			setSeeding(false);
		}
	};

	const addYear = async (e) => {
		e.preventDefault();
		if (!newYear.trim()) return;
		await api.post("/school/years", { name: newYear.trim(), is_current: years.length === 0 }, auth());
		setNewYear("");
		toast.success("Academic year added.");
		await reload();
	};

	const addClass = async (e) => {
		e.preventDefault();
		const yearId = draft.academic_year_id || years.find((y) => y.is_current)?.id || years[0]?.id;
		const gradeId = draft.grade_id || grades[0]?.id;
		if (!yearId || !gradeId) return;
		try {
			await api.post(
				"/school/classes",
				{ ...draft, academic_year_id: yearId, grade_id: gradeId, class_teacher_id: draft.class_teacher_id || null },
				auth(),
			);
			setDraft((p) => ({ ...p, section: "", batch_number: "", room_label: "" }));
			toast.success("Class section created.");
			await reload();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not create class.");
		}
	};

	const removeClass = async (c) => {
		const ok = await confirm({ title: `Delete "${c.name}"?`, confirmLabel: "Delete" });
		if (!ok) return;
		await api.delete(`/school/classes/${c.id}`, auth());
		toast.success("Class deleted.");
		await reload();
	};

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Academics"
				title="Academic Years, Grades & Classes"
				subtitle="Manage academic years, Grades 1–13 (Primary, Junior, O/L, A/L), sections, batch numbers, and homeroom class teachers."
				meta={`${years.length} year(s) · ${grades.length} grades · ${classes.length} classes`}
				icon={CalendarDays}
				actions={
					grades.length === 0 && canManage ? (
						<Button size="sm" disabled={seeding} onClick={seedGrades} className="bg-emerald-500 text-white hover:bg-emerald-600">
							{seeding ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Seed Grades 1–13
						</Button>
					) : null
				}
			/>

			<StudioSection index={1} title="Academic Years" icon={CalendarDays} tone="violet">
				<div className="flex flex-wrap items-center gap-2">
					{years.map((y) => (
						<Badge key={y.id} variant={y.is_current ? "default" : "outline"} className="px-3 py-1 text-xs">
							{y.name} {y.is_current ? "(Current)" : ""}
						</Badge>
					))}
					{canManage && (
						<form onSubmit={addYear} className="ml-auto flex gap-2">
							<Input className="h-8 w-36 text-xs" placeholder="e.g. 2028" value={newYear} onChange={(e) => setNewYear(e.target.value)} />
							<Button type="submit" size="sm" className="h-8"><Plus className="size-3.5" /> Add Year</Button>
						</form>
					)}
				</div>
			</StudioSection>

			{canCreate && grades.length > 0 && (
				<StudioSection index={2} title="Create Class / Section" icon={Plus} tone="emerald">
					<form onSubmit={addClass} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-6">
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Academic Year *</Label>
							<Select value={draft.academic_year_id || years.find((y) => y.is_current)?.id || ""} onValueChange={(v) => setDraft((p) => ({ ...p, academic_year_id: v }))}>
								<SelectTrigger className="w-full"><SelectValue placeholder="Year" /></SelectTrigger>
								<SelectContent searchable>{years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Grade *</Label>
							<Select value={draft.grade_id || grades[0]?.id || ""} onValueChange={(v) => setDraft((p) => ({ ...p, grade_id: v }))}>
								<SelectTrigger className="w-full"><SelectValue placeholder="Grade" /></SelectTrigger>
								<SelectContent searchable>{grades.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Section *</Label>
							<Input placeholder="e.g. A" value={draft.section} onChange={(e) => setDraft((p) => ({ ...p, section: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Batch No (Optional)</Label>
							<Input placeholder="e.g. 2027-G1" value={draft.batch_number} onChange={(e) => setDraft((p) => ({ ...p, batch_number: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Class Teacher</Label>
							<Select value={draft.class_teacher_id || "none"} onValueChange={(v) => setDraft((p) => ({ ...p, class_teacher_id: v === "none" ? "" : v }))}>
								<SelectTrigger className="w-full"><SelectValue placeholder="Choose teacher" /></SelectTrigger>
								<SelectContent searchable>
									<SelectItem value="none">No teacher yet</SelectItem>
									{users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
								</SelectContent>
							</Select>
						</div>
						<Button type="submit" className="h-9"><Plus className="size-4" /> Add Class</Button>
					</form>
				</StudioSection>
			)}

			<StudioSection index={3} title="Active Classes" icon={CalendarDays} tone="sky" noPadding>
				{loading ? (
					<div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-sky-500" /></div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Class Name</TableHead>
								<TableHead>Year</TableHead>
								<TableHead>Grade</TableHead>
								<TableHead>Medium</TableHead>
								<TableHead>Batch No</TableHead>
								<TableHead>Class Teacher</TableHead>
								<TableHead className="w-14" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{classes.length === 0 ? (
								<TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">No classes created yet.</TableCell></TableRow>
							) : (
								classes.map((c) => (
									<TableRow key={c.id}>
										<TableCell className="font-medium">{c.name}</TableCell>
										<TableCell className="text-xs">{c.academic_year?.name}</TableCell>
										<TableCell className="text-xs">{c.grade?.name}</TableCell>
										<TableCell className="text-xs">{c.medium}</TableCell>
										<TableCell className="font-mono text-xs">{c.batch_number || "-"}</TableCell>
										<TableCell className="text-xs">{c.class_teacher?.name || "-"}</TableCell>
										<TableCell>
											{canDelete && (
												<Button size="icon" variant="ghost" className="size-8 text-rose-500" onClick={() => removeClass(c)}>
													<Trash2 className="size-3.5" />
												</Button>
											)}
										</TableCell>
									</TableRow>
								))
							)}
						</TableBody>
					</Table>
				)}
			</StudioSection>
		</div>
	);
}

