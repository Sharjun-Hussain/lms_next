"use client";

import {
	Award,
	CheckCircle2,
	Download,
	FileSpreadsheet,
	Loader2,
	Plus,
	Save,
	Send,
	Sparkles,
	Trophy,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

const GRADE_STYLE = {
	A: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
	B: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
	C: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
	S: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30",
	W: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
	AB: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300 border-zinc-500/30",
};

const calcLetter = (val, max, isAbsent) => {
	if (isAbsent) return "AB";
	if (val === "" || val == null) return "-";
	const pct = (Number(val) / (Number(max) || 100)) * 100;
	if (!Number.isFinite(pct)) return "-";
	if (pct >= 75) return "A";
	if (pct >= 65) return "B";
	if (pct >= 55) return "C";
	if (pct >= 35) return "S";
	return "W";
};

export function SchoolMarksTab({
	auth,
	token,
	years,
	classes,
	subjects,
	canManage,
	canEnterMarks,
	canPublishMarks,
}) {
	const [terms, setTerms] = useState([]);
	const [newTermName, setNewTermName] = useState("");
	const [termYearId, setTermYearId] = useState("");
	const [selectedTermId, setSelectedTermId] = useState("");
	const [selectedClassId, setSelectedClassId] = useState("");
	const [selectedSubjectId, setSelectedSubjectId] = useState("");

	const [gridRows, setGridRows] = useState([]);
	const [rankings, setRankings] = useState([]);
	const [loadingGrid, setLoadingGrid] = useState(false);
	const [saving, setSaving] = useState(false);
	const [seedingTerms, setSeedingTerms] = useState(false);
	const [publishing, setPublishing] = useState(false);
	const [uploadingCsv, setUploadingCsv] = useState(false);
	const fileInputRef = useRef(null);

	const loadTerms = useCallback(async () => {
		if (!token) return;
		const res = await api.get("/school/terms", auth()).catch(() => null);
		const list = res?.data?.data?.data || [];
		setTerms(list);
		setSelectedTermId((prev) => prev || list[0]?.id || "");
	}, [token, auth]);

	useEffect(() => {
		loadTerms();
	}, [loadTerms]);

	useEffect(() => {
		const curYear = years.find((y) => y.is_current) || years[0];
		if (curYear && !termYearId) setTermYearId(curYear.id);
		if (classes[0] && !selectedClassId) setSelectedClassId(classes[0].id);
		if (subjects[0] && !selectedSubjectId) setSelectedSubjectId(subjects[0].id);
	}, [years, classes, subjects, termYearId, selectedClassId, selectedSubjectId]);

	const loadGrid = useCallback(async () => {
		if (!selectedTermId || !selectedClassId || !selectedSubjectId) return;
		setLoadingGrid(true);
		try {
			const [gridRes, sumRes] = await Promise.all([
				api.get(
					`/school/marks/grid?term_id=${selectedTermId}&school_class_id=${selectedClassId}&subject_id=${selectedSubjectId}`,
					auth(),
				),
				api
					.get(
						`/school/report-cards/class-summary?term_id=${selectedTermId}&school_class_id=${selectedClassId}`,
						auth(),
					)
					.catch(() => null),
			]);
			setGridRows(gridRes.data?.data?.rows || []);
			setRankings(sumRes?.data?.data?.data || []);
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not load marks grid.");
			setGridRows([]);
		} finally {
			setLoadingGrid(false);
		}
	}, [selectedTermId, selectedClassId, selectedSubjectId, auth]);

	useEffect(() => {
		loadGrid();
	}, [loadGrid]);

	const seedTerms = async () => {
		setSeedingTerms(true);
		try {
			await api.post(
				"/school/terms/seed",
				{ academic_year_id: termYearId || undefined },
				auth(),
			);
			toast.success("Seeded Terms 1, 2 & 3.");
			await loadTerms();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not seed terms.");
		} finally {
			setSeedingTerms(false);
		}
	};

	const addTerm = async (e) => {
		e.preventDefault();
		if (!newTermName.trim() || !termYearId) return;
		try {
			await api.post(
				"/school/terms",
				{
					academic_year_id: termYearId,
					name: newTermName.trim(),
					term_number: terms.length + 1,
				},
				auth(),
			);
			setNewTermName("");
			toast.success("Term created.");
			await loadTerms();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not create term.");
		}
	};

	const updateRow = (studentId, patch) => {
		setGridRows((prev) =>
			prev.map((r) => (r.student_id === studentId ? { ...r, ...patch } : r)),
		);
	};

	const saveMarks = async (submit = false) => {
		if (!selectedTermId || !selectedClassId || !selectedSubjectId) return;
		setSaving(true);
		try {
			const res = await api.post(
				"/school/marks/bulk",
				{
					term_id: selectedTermId,
					school_class_id: selectedClassId,
					subject_id: selectedSubjectId,
					submit,
					entries: gridRows.map((r) => ({
						student_id: r.student_id,
						marks_obtained: r.marks_obtained,
						max_marks: r.max_marks || 100,
						is_absent: r.is_absent,
						remarks: r.remarks,
					})),
				},
				auth(),
			);
			toast.success(res.data?.message || "Marks saved.");
			await loadGrid();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not save marks.");
		} finally {
			setSaving(false);
		}
	};

	const publishMarks = async () => {
		if (!selectedTermId || !selectedClassId) return;
		setPublishing(true);
		try {
			const res = await api.post(
				"/school/marks/publish",
				{
					term_id: selectedTermId,
					school_class_id: selectedClassId,
					subject_id: selectedSubjectId || undefined,
				},
				auth(),
			);
			toast.success(res.data?.message || "Marks published!");
			await loadGrid();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not publish marks.");
		} finally {
			setPublishing(false);
		}
	};

	const handleCsvImport = async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setUploadingCsv(true);
		try {
			const fd = new FormData();
			fd.append("file", file);
			fd.append("term_id", selectedTermId);
			fd.append("school_class_id", selectedClassId);
			fd.append("subject_id", selectedSubjectId);
			const res = await api.post("/school/marks/import-csv", fd, auth());
			toast.success(res.data?.message || "CSV marks imported.");
			await loadGrid();
		} catch (err) {
			toast.error(err.response?.data?.message || "CSV import failed.");
		} finally {
			setUploadingCsv(false);
			e.target.value = "";
		}
	};

	const downloadReportCard = async (studentId, indexNo) => {
		try {
			const res = await api.get(
				`/school/report-cards/students/${studentId}/pdf?term_id=${selectedTermId}`,
				{ ...auth(), responseType: "blob" },
			);
			const url = URL.createObjectURL(res.data);
			const a = document.createElement("a");
			a.href = url;
			a.download = `report-card-${indexNo || "student"}.pdf`;
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 4000);
		} catch {
			toast.error("Could not generate report card PDF.");
		}
	};

	const downloadClassZip = async () => {
		if (!selectedTermId || !selectedClassId) return;
		try {
			toast.info("Generating class report cards ZIP...");
			const res = await api.get(
				`/school/report-cards/class-zip?term_id=${selectedTermId}&school_class_id=${selectedClassId}`,
				{ ...auth(), responseType: "blob" },
			);
			const url = URL.createObjectURL(res.data);
			const a = document.createElement("a");
			a.href = url;
			a.download = "class-report-cards.zip";
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 5000);
		} catch {
			toast.error("Could not generate bulk report card ZIP.");
		}
	};

	return (
		<div className="flex flex-col gap-5">
			{/* Terms setup strip */}
			<StudioSection
				index={1}
				title="Academic Terms"
				description="Create Term 1 / Term 2 / Term 3 for each academic year to organize exams and report cards."
				icon={Award}
				tone="emerald"
			>
				<div className="flex flex-wrap items-center gap-2.5">
					{terms.map((t) => (
						<Badge
							key={t.id}
							variant={selectedTermId === t.id ? "default" : "outline"}
							className="cursor-pointer gap-1.5 px-3 py-1 text-xs"
							onClick={() => setSelectedTermId(t.id)}
						>
							{t.name}
							{t.academic_year?.name ? ` (${t.academic_year.name})` : ""}
							{t.is_published && (
								<CheckCircle2 className="size-3 text-emerald-300" />
							)}
						</Badge>
					))}
					{canManage && (
						<form
							onSubmit={addTerm}
							className="ml-auto flex flex-wrap items-end gap-2"
						>
							<div className="space-y-1">
								<Label className="whitespace-nowrap text-[11px] text-muted-foreground">Academic Year</Label>
								<Select value={termYearId} onValueChange={setTermYearId}>
									<SelectTrigger className="h-8 w-32 text-xs">
										<SelectValue placeholder="Year" />
									</SelectTrigger>
									<SelectContent>
										{years.map((y) => (
											<SelectItem key={y.id} value={y.id}>
												{y.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1">
								<Label className="whitespace-nowrap text-[11px] text-muted-foreground">Term Name</Label>
								<Input
									className="h-8 w-36 text-xs"
									placeholder="e.g. Term 1"
									value={newTermName}
									onChange={(e) => setNewTermName(e.target.value)}
								/>
							</div>
							<Button type="submit" size="sm" className="h-8 text-xs">
								<Plus className="size-3.5" /> Add Term
							</Button>
							{terms.length === 0 && (
								<Button
									type="button"
									size="sm"
									variant="outline"
									disabled={seedingTerms}
									onClick={seedTerms}
									className="h-8 text-xs"
								>
									{seedingTerms ? (
										<Loader2 className="size-3.5 animate-spin" />
									) : (
										<Sparkles className="size-3.5" />
									)}
									Seed Terms 1–3
								</Button>
							)}
						</form>
					)}
				</div>
			</StudioSection>

			{/* Marks Entry Grid */}
			<StudioSection
				index={2}
				title="Teachers Marks Entry Grid"
				description="Enter marks inline (0–100) or upload a CSV (index_no,marks,remarks). Teachers only see classes assigned to them."
				icon={FileSpreadsheet}
				tone="sky"
				noPadding
			>
				<div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
					<div className="min-w-44 space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">
							Academic Term
						</Label>
						<Select value={selectedTermId} onValueChange={setSelectedTermId}>
							<SelectTrigger className="h-9 w-48">
								<SelectValue placeholder="Select term" />
							</SelectTrigger>
							<SelectContent>
								{terms.map((t) => (
									<SelectItem key={t.id} value={t.id}>
										{t.name} {t.academic_year?.name ? `(${t.academic_year.name})` : ""}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="min-w-48 space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">
							Class / Section
						</Label>
						<Select value={selectedClassId} onValueChange={setSelectedClassId}>
							<SelectTrigger className="h-9 w-52">
								<SelectValue placeholder="Select class" />
							</SelectTrigger>
							<SelectContent searchable>
								{classes.map((c) => (
									<SelectItem key={c.id} value={c.id}>
										{c.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="min-w-48 space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">
							Subject
						</Label>
						<Select
							value={selectedSubjectId}
							onValueChange={setSelectedSubjectId}
						>
							<SelectTrigger className="h-9 w-52">
								<SelectValue placeholder="Select subject" />
							</SelectTrigger>
							<SelectContent searchable>
								{subjects.map((s) => (
									<SelectItem key={s.id} value={s.id}>
										{s.code ? `${s.code} · ` : ""}
										{s.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="ml-auto flex flex-wrap items-center gap-2">
						{canEnterMarks && (
							<>
								<input
									ref={fileInputRef}
									type="file"
									accept=".csv,text/csv"
									className="hidden"
									onChange={handleCsvImport}
								/>
								<Button
									size="sm"
									variant="outline"
									disabled={uploadingCsv || !selectedTermId || !selectedClassId}
									onClick={() => fileInputRef.current?.click()}
								>
									{uploadingCsv ? (
										<Loader2 className="size-3.5 animate-spin" />
									) : (
										<FileSpreadsheet className="size-3.5" />
									)}
									Import CSV
								</Button>
								<Button
									size="sm"
									variant="outline"
									disabled={saving || gridRows.length === 0}
									onClick={() => saveMarks(false)}
								>
									<Save className="size-3.5" /> Save Draft
								</Button>
								<Button
									size="sm"
									disabled={saving || gridRows.length === 0}
									onClick={() => saveMarks(true)}
								>
									<Send className="size-3.5" /> Submit
								</Button>
							</>
						)}
						{canPublishMarks && (
							<Button
								size="sm"
								disabled={publishing || gridRows.length === 0}
								onClick={publishMarks}
								className="bg-emerald-600 text-white hover:bg-emerald-700"
							>
								{publishing ? (
									<Loader2 className="size-3.5 animate-spin" />
								) : (
									<CheckCircle2 className="size-3.5" />
								)}
								Publish
							</Button>
						)}
					</div>
				</div>

				{loadingGrid ? (
					<div className="flex justify-center py-12">
						<Loader2 className="size-5 animate-spin text-emerald-500" />
					</div>
				) : gridRows.length === 0 ? (
					<div className="py-10 text-center text-sm text-muted-foreground">
						Select a term, class, and subject with enrolled students to enter
						marks.
					</div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-16">Roll</TableHead>
								<TableHead className="w-32">Index No</TableHead>
								<TableHead>Student</TableHead>
								<TableHead className="w-28">Marks</TableHead>
								<TableHead className="w-20">Max</TableHead>
								<TableHead className="w-20 text-center">Absent</TableHead>
								<TableHead className="w-20 text-center">Grade</TableHead>
								<TableHead>Remarks</TableHead>
								<TableHead className="w-24">Status</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{gridRows.map((row) => {
								const letter = calcLetter(
									row.marks_obtained,
									row.max_marks,
									row.is_absent,
								);
								return (
									<TableRow key={row.student_id}>
										<TableCell className="tabular-nums text-xs text-muted-foreground">
											{row.roll_no || "-"}
										</TableCell>
										<TableCell className="font-mono text-xs">
											{row.index_number}
										</TableCell>
										<TableCell className="font-medium">
											{row.full_name}
										</TableCell>
										<TableCell>
											<Input
												type="number"
												step="0.5"
												min="0"
												max={row.max_marks || 100}
												disabled={row.is_absent || !canEnterMarks}
												className="h-8 w-24 tabular-nums"
												value={row.is_absent ? "" : row.marks_obtained}
												onChange={(e) =>
													updateRow(row.student_id, {
														marks_obtained: e.target.value,
													})
												}
											/>
										</TableCell>
										<TableCell className="tabular-nums text-xs text-muted-foreground">
											{row.max_marks || 100}
										</TableCell>
										<TableCell className="text-center">
											<Checkbox
												checked={row.is_absent}
												disabled={!canEnterMarks}
												onCheckedChange={(chk) =>
													updateRow(row.student_id, {
														is_absent: Boolean(chk),
														marks_obtained: chk ? "" : row.marks_obtained,
													})
												}
											/>
										</TableCell>
										<TableCell className="text-center">
											<Badge
												variant="outline"
												className={GRADE_STYLE[letter] || ""}
											>
												{letter}
											</Badge>
										</TableCell>
										<TableCell>
											<Input
												className="h-8 text-xs"
												placeholder="Optional remark..."
												disabled={!canEnterMarks}
												value={row.remarks}
												onChange={(e) =>
													updateRow(row.student_id, { remarks: e.target.value })
												}
											/>
										</TableCell>
										<TableCell>
											<Badge
												variant="outline"
												className="capitalize text-[11px]"
											>
												{row.status}
											</Badge>
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				)}
			</StudioSection>

			{/* Class Ranking & Report Card PDF */}
			<StudioSection
				index={3}
				title="Class Ranking & Term Report Cards"
				description="Computed totals, averages, and rank positions across all subjects with 1-click printable PDF report cards or bulk class ZIP export."
				icon={Trophy}
				tone="amber"
				actions={
					rankings.length > 0 && (
						<Button size="sm" variant="outline" onClick={downloadClassZip}>
							<Download className="size-3.5" /> Download Class ZIP
						</Button>
					)
				}
				noPadding
			>
				{rankings.length === 0 ? (
					<div className="py-8 text-center text-sm text-muted-foreground">
						No report card rankings yet for this term/class.
					</div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-20">Rank</TableHead>
								<TableHead>Index No</TableHead>
								<TableHead>Student</TableHead>
								<TableHead className="text-right">Subjects</TableHead>
								<TableHead className="text-right">Total</TableHead>
								<TableHead className="text-right">Average</TableHead>
								<TableHead className="w-36 text-right">Report Card</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{rankings.map((r) => (
								<TableRow key={r.student_id}>
									<TableCell className="font-bold tabular-nums">
										{r.rank ? `#${r.rank}` : "-"}
									</TableCell>
									<TableCell className="font-mono text-xs">
										{r.student?.index_number || r.student?.enrollment_no}
									</TableCell>
									<TableCell className="font-medium">
										{r.student?.full_name}
									</TableCell>
									<TableCell className="text-right tabular-nums">
										{r.marks_count}
									</TableCell>
									<TableCell className="text-right tabular-nums">
										{Number(r.total).toFixed(1)} /{" "}
										{Number(r.maxTotal).toFixed(0)}
									</TableCell>
									<TableCell className="text-right font-semibold tabular-nums">
										{Number(r.average).toFixed(1)}%
									</TableCell>
									<TableCell className="text-right">
										<Button
											size="sm"
											variant="outline"
											onClick={() =>
												downloadReportCard(
													r.student_id,
													r.student?.index_number,
												)
											}
										>
											<Download className="size-3.5" /> PDF
										</Button>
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

