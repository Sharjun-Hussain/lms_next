"use client";

import {
	CalendarClock,
	Clock,
	Download,
	Loader2,
	Plus,
	Printer,
	Sparkles,
	Trash2,
	Wand2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import studioMotion from "@/components/design/lms-motion.module.css";
import {
	StudioHeroBanner,
	StudioSection,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { useSchoolData } from "@/components/school/useSchoolData";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

const ALL_DAYS = [
	{ id: 1, short: "Mon", name: "Monday" },
	{ id: 2, short: "Tue", name: "Tuesday" },
	{ id: 3, short: "Wed", name: "Wednesday" },
	{ id: 4, short: "Thu", name: "Thursday" },
	{ id: 5, short: "Fri", name: "Friday" },
	{ id: 6, short: "Sat", name: "Saturday" },
];

const PERIOD_TYPES = [
	{ value: "class", label: "Class Period" },
	{ value: "break", label: "Interval / Break" },
	{ value: "assembly", label: "Assembly" },
	{ value: "lunch", label: "Lunch Break" },
	{ value: "activity", label: "Sports / Activity" },
];

const NON_CLASS_STYLE = {
	break: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
	assembly: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
	lunch: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
	activity: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
};

export default function SchoolTimetablePage() {
	const confirm = useConfirm();
	const {
		token,
		auth,
		schoolEnabled,
		canView,
		canUpdate,
		canManage,
		classes,
		subjects,
		users,
	} = useSchoolData();

	const [periods, setPeriods] = useState([]);
	const [entries, setEntries] = useState([]);
	const [rooms, setRooms] = useState([]);
	const [loading, setLoading] = useState(true);

	const [viewMode, setViewMode] = useState("class"); // 'class' | 'teacher'
	const [selectedClassId, setSelectedClassId] = useState("");
	const [selectedTeacherId, setSelectedTeacherId] = useState("");
	const [activeDays, setActiveDays] = useState([1, 2, 3, 4, 5]);
	const [showPeriodEditor, setShowPeriodEditor] = useState(false);

	const [newPeriod, setNewPeriod] = useState({
		label: "",
		period_type: "class",
		start_time: "08:00",
		end_time: "08:40",
	});

	const [seeding, setSeeding] = useState(false);
	const [generating, setGenerating] = useState(false);

	// Slot edit modal
	const [editingSlot, setEditingSlot] = useState(null);
	const [savingSlot, setSavingSlot] = useState(false);

	useEffect(() => {
		if (classes[0] && !selectedClassId) setSelectedClassId(classes[0].id);
		if (users[0] && !selectedTeacherId) setSelectedTeacherId(users[0].id);
	}, [classes, users, selectedClassId, selectedTeacherId]);

	const loadTimetable = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const params = new URLSearchParams();
			if (viewMode === "class" && selectedClassId) {
				params.set("school_class_id", selectedClassId);
			} else if (viewMode === "teacher" && selectedTeacherId) {
				params.set("teacher_id", selectedTeacherId);
			}
			const [ttRes, rRes] = await Promise.all([
				api.get(`/school/timetable?${params.toString()}`, auth()),
				api.get("/school/rooms", auth()).catch(() => null),
			]);
			setPeriods(ttRes.data?.data?.periods || []);
			setEntries(ttRes.data?.data?.entries || []);
			setRooms(rRes?.data?.data?.data || []);
		} catch {
			toast.error("Could not load timetable.");
		} finally {
			setLoading(false);
		}
	}, [token, canView, viewMode, selectedClassId, selectedTeacherId, auth]);

	useEffect(() => {
		loadTimetable();
	}, [loadTimetable]);

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	const seedPeriods = async () => {
		setSeeding(true);
		try {
			const res = await api.post("/school/timetable/periods/seed", {}, auth());
			toast.success(res.data?.message || "Default bell schedule seeded!");
			await loadTimetable();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not seed schedule.");
		} finally {
			setSeeding(false);
		}
	};

	const addPeriod = async (e) => {
		e.preventDefault();
		if (!newPeriod.label.trim()) return;
		try {
			await api.post("/school/timetable/periods", newPeriod, auth());
			setNewPeriod({
				label: "",
				period_type: "class",
				start_time: newPeriod.end_time,
				end_time: "09:20",
			});
			toast.success("Period added.");
			await loadTimetable();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not add period.");
		}
	};

	const deletePeriod = async (p) => {
		const ok = await confirm({
			title: `Delete "${p.label}"?`,
			description: "Removes this period slot from all class timetables.",
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/timetable/periods/${p.id}`, auth());
		toast.success("Period removed.");
		await loadTimetable();
	};

	const toggleDay = (dayId) => {
		setActiveDays((prev) =>
			prev.includes(dayId)
				? prev.length > 1
					? prev.filter((d) => d !== dayId)
					: prev
				: [...prev, dayId].sort((a, b) => a - b),
		);
	};

	const runAutoArrange = async (allClasses = false) => {
		if (!allClasses && !selectedClassId) {
			toast.error("Select a class first.");
			return;
		}
		const ok = await confirm({
			title: allClasses
				? "Auto-arrange ALL active classes?"
				: "Auto-arrange selected class?",
			description:
				"Evenly distributes assigned subjects across active days while preventing teacher double-booking and consecutive duplicate subjects.",
			confirmLabel: "Auto-Arrange",
		});
		if (!ok) return;

		setGenerating(true);
		try {
			const res = await api.post(
				"/school/timetable/auto-generate",
				{
					school_class_ids: allClasses ? [] : [selectedClassId],
					days: activeDays,
					overwrite: true,
				},
				auth(),
			);
			const d = res.data?.data || {};
			toast.success(
				`${res.data?.message || "Timetable generated!"}${d.conflicts_skipped ? ` (${d.conflicts_skipped} skipped due to teacher conflicts)` : ""}`,
			);
			await loadTimetable();
		} catch (err) {
			toast.error(err.response?.data?.message || "Auto-arrange failed.");
		} finally {
			setGenerating(false);
		}
	};

	const openSlotEditor = (day, period, entry) => {
		if (viewMode !== "class" || !selectedClassId || !canUpdate) return;
		if (period.period_type !== "class") return;
		setEditingSlot({
			id: entry?.id || null,
			school_class_id: selectedClassId,
			day_of_week: day.id,
			day_name: day.name,
			period_id: period.id,
			period_label: `${period.label} (${period.start_time}–${period.end_time})`,
			subject_id: entry?.subject_id || "",
			teacher_id: entry?.teacher_id || "",
			room_id: entry?.room_id || "",
			notes: entry?.notes || "",
		});
	};

	const saveSlot = async (e) => {
		e.preventDefault();
		if (!editingSlot) return;
		setSavingSlot(true);
		try {
			await api.post(
				"/school/timetable/entries",
				{
					school_class_id: editingSlot.school_class_id,
					day_of_week: editingSlot.day_of_week,
					period_id: editingSlot.period_id,
					subject_id: editingSlot.subject_id || null,
					teacher_id: editingSlot.teacher_id || null,
					room_id: editingSlot.room_id || null,
					notes: editingSlot.notes || null,
				},
				auth(),
			);
			toast.success("Slot saved.");
			setEditingSlot(null);
			await loadTimetable();
		} catch (err) {
			toast.error(err.response?.data?.message || "Conflict detected.");
		} finally {
			setSavingSlot(false);
		}
	};

	const clearSlot = async () => {
		if (!editingSlot?.id) return;
		await api.delete(`/school/timetable/entries/${editingSlot.id}`, auth());
		toast.success("Slot cleared.");
		setEditingSlot(null);
		await loadTimetable();
	};

	const downloadLandscapePdf = async () => {
		try {
			const params = new URLSearchParams({ days: activeDays.join(",") });
			if (viewMode === "class" && selectedClassId) {
				params.set("school_class_id", selectedClassId);
			} else if (viewMode === "teacher" && selectedTeacherId) {
				params.set("teacher_id", selectedTeacherId);
			}
			const res = await api.get(`/school/timetable/pdf?${params.toString()}`, {
				...auth(),
				responseType: "blob",
			});
			const url = URL.createObjectURL(res.data);
			const a = document.createElement("a");
			a.href = url;
			a.download = "school-timetable-landscape.pdf";
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 5000);
		} catch {
			toast.error("Could not generate landscape timetable PDF.");
		}
	};

	const entryMap = new Map();
	for (const e of entries) {
		entryMap.set(`${e.day_of_week}:${e.period_id}`, e);
	}

	const shownDays = ALL_DAYS.filter((d) => activeDays.includes(d.id));

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Academics"
				title="Timetable & Auto-Arrange"
				subtitle="Customize bell schedules, automatically arrange conflict-free weekly timetables, and view schedules by Class or Teacher."
				meta={`${periods.filter((p) => p.period_type === "class").length} class periods · ${entries.length} scheduled slot(s)`}
				icon={CalendarClock}
				actions={
					<div className="flex flex-wrap gap-2 print:hidden">
						{canManage && (
							<Button
								size="sm"
								variant="outline"
								onClick={() => setShowPeriodEditor((v) => !v)}
								className="border-white/25 bg-white/10 text-white hover:bg-white/20"
							>
								<Clock className="size-4" />
								{showPeriodEditor ? "Hide Bell Schedule" : "Customize Periods"}
							</Button>
						)}
						<Button
							size="sm"
							variant="outline"
							onClick={downloadLandscapePdf}
							className="border-white/25 bg-white/10 text-white hover:bg-white/20"
						>
							<Download className="size-4" /> Landscape PDF
						</Button>
						<Button
							size="sm"
							variant="outline"
							onClick={() => window.print()}
							className="border-white/25 bg-white/10 text-white hover:bg-white/20"
						>
							<Printer className="size-4" /> Print
						</Button>
					</div>
				}
			/>

			{/* Custom Bell Schedule Editor */}
			{(showPeriodEditor || periods.length === 0) && canManage && (
				<StudioSection
					index={1}
					title="Custom Bell Schedule & Breaks"
					description="Define Assembly, Class Periods, Interval, Lunch, and Activity times. Or seed the standard Sri Lankan 8-period schedule in 1 click."
					icon={Clock}
					tone="amber"
					actions={
						periods.length === 0 && (
							<Button
								size="sm"
								disabled={seeding}
								onClick={seedPeriods}
								className="bg-emerald-600 text-white hover:bg-emerald-700"
							>
								{seeding ? (
									<Loader2 className="size-3.5 animate-spin" />
								) : (
									<Sparkles className="size-3.5" />
								)}
								Seed 8-Period Default
							</Button>
						)
					}
				>
					<form
						onSubmit={addPeriod}
						className="mb-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-5"
					>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Period Label *
							</Label>
							<Input
								placeholder="e.g. Period 1 or Interval"
								value={newPeriod.label}
								onChange={(e) =>
									setNewPeriod((p) => ({ ...p, label: e.target.value }))
								}
							/>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Type
							</Label>
							<Select
								value={newPeriod.period_type}
								onValueChange={(v) =>
									setNewPeriod((p) => ({ ...p, period_type: v }))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{PERIOD_TYPES.map((pt) => (
										<SelectItem key={pt.value} value={pt.value}>
											{pt.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Start Time *
							</Label>
							<Input
								type="time"
								value={newPeriod.start_time}
								onChange={(e) =>
									setNewPeriod((p) => ({ ...p, start_time: e.target.value }))
								}
							/>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								End Time *
							</Label>
							<Input
								type="time"
								value={newPeriod.end_time}
								onChange={(e) =>
									setNewPeriod((p) => ({ ...p, end_time: e.target.value }))
								}
							/>
						</div>
						<Button type="submit" className="h-9">
							<Plus className="size-4" /> Add Slot
						</Button>
					</form>

					{periods.length > 0 && (
						<div className="flex flex-wrap gap-2">
							{periods.map((p) => (
								<div
									key={p.id}
									className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs"
								>
									<span className="font-semibold">{p.label}</span>
									<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
										{p.start_time}–{p.end_time}
									</span>
									<Badge variant="outline" className="capitalize text-[10px]">
										{p.period_type}
									</Badge>
									<button
										type="button"
										onClick={() => deletePeriod(p)}
										className="text-rose-500 hover:text-rose-400"
										aria-label={`Delete ${p.label}`}
									>
										<Trash2 className="size-3" />
									</button>
								</div>
							))}
						</div>
					)}
				</StudioSection>
			)}

			{/* Controls + Auto-Arrange Bar */}
			<StudioSection
				index={2}
				title="Weekly Timetable Grid"
				description={
					viewMode === "class"
						? "Click any period cell to assign/edit Subject, Teacher & Room — or click Auto-Arrange to fill conflict-free."
						: "Viewing teacher's personal weekly timetable across all assigned classes."
				}
				icon={CalendarClock}
				tone="emerald"
				noPadding
			>
				<div className="flex flex-wrap items-end gap-3 border-b border-border p-4 print:hidden">
					<div className="space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">
							View Mode
						</Label>
						<Select value={viewMode} onValueChange={setViewMode}>
							<SelectTrigger className="h-9 w-36">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="class">By Class</SelectItem>
								<SelectItem value="teacher">By Teacher</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{viewMode === "class" ? (
						<div className="space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Class / Section
							</Label>
							<Select
								value={selectedClassId}
								onValueChange={setSelectedClassId}
							>
								<SelectTrigger className="h-9 w-52">
									<SelectValue placeholder="Choose class" />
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
					) : (
						<div className="space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Teacher
							</Label>
							<Select
								value={selectedTeacherId}
								onValueChange={setSelectedTeacherId}
							>
								<SelectTrigger className="h-9 w-52">
									<SelectValue placeholder="Choose teacher" />
								</SelectTrigger>
								<SelectContent searchable>
									{users.map((u) => (
										<SelectItem key={u.id} value={u.id}>
											{u.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					)}

					<div className="space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">
							Active Days
						</Label>
						<div className="flex h-9 items-center gap-1">
							{ALL_DAYS.map((d) => (
								<Button
									key={d.id}
									type="button"
									size="sm"
									variant={activeDays.includes(d.id) ? "default" : "outline"}
									className="h-8 px-2.5 text-xs"
									onClick={() => toggleDay(d.id)}
								>
									{d.short}
								</Button>
							))}
						</div>
					</div>

					{canManage && viewMode === "class" && periods.length > 0 && (
						<div className="ml-auto flex flex-wrap gap-2">
							<Button
								size="sm"
								variant="outline"
								disabled={generating || !selectedClassId}
								onClick={() => runAutoArrange(false)}
								className="h-9"
							>
								{generating ? (
									<Loader2 className="size-3.5 animate-spin" />
								) : (
									<Wand2 className="size-3.5" />
								)}
								Auto-Arrange Class
							</Button>
							<Button
								size="sm"
								disabled={generating || classes.length === 0}
								onClick={() => runAutoArrange(true)}
								className="h-9 bg-emerald-600 text-white hover:bg-emerald-700"
							>
								<Sparkles className="size-3.5" />
								Auto-Arrange All
							</Button>
						</div>
					)}
				</div>

				{loading ? (
					<div className="flex justify-center py-14">
						<Loader2 className="size-6 animate-spin text-emerald-500" />
					</div>
				) : periods.length === 0 ? (
					<div className="py-12 text-center text-sm text-muted-foreground">
						Click <strong>Seed 8-Period Default</strong> above to set up your
						school bell schedule first.
					</div>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[720px] border-collapse text-sm">
							<thead>
								<tr className="border-b border-border bg-muted/40">
									<th className="w-36 border-r border-border px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
										Period / Time
									</th>
									{shownDays.map((d) => (
										<th
											key={d.id}
											className="border-r border-border px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wider last:border-r-0"
										>
											{d.name}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{periods.map((period) => {
									const isBreak = period.period_type !== "class";
									if (isBreak) {
										return (
											<tr key={period.id} className="border-b border-border">
												<td className="border-r border-border px-3 py-2">
													<div className="font-semibold text-xs">
														{period.label}
													</div>
													<div className="font-mono text-[10px] text-muted-foreground tabular-nums">
														{period.start_time} – {period.end_time}
													</div>
												</td>
												<td
													colSpan={shownDays.length}
													className={cn(
														"px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider",
														NON_CLASS_STYLE[period.period_type] ||
															"bg-muted/30 text-muted-foreground",
													)}
												>
													{period.label} ({period.start_time} – {period.end_time})
												</td>
											</tr>
										);
									}

									return (
										<tr key={period.id} className="border-b border-border">
											<td className="border-r border-border bg-muted/20 px-3 py-2.5 align-top">
												<div className="font-semibold text-xs">
													{period.label}
												</div>
												<div className="font-mono text-[11px] text-muted-foreground tabular-nums">
													{period.start_time} – {period.end_time}
												</div>
											</td>
											{shownDays.map((day) => {
												const entry = entryMap.get(`${day.id}:${period.id}`);
												return (
													<td
														key={day.id}
														className="border-r border-border p-1.5 align-top last:border-r-0"
													>
														<button
															type="button"
															disabled={viewMode !== "class" || !canUpdate}
															onClick={() => openSlotEditor(day, period, entry)}
															className={cn(
																"flex min-h-[64px] w-full flex-col items-start justify-center rounded-lg border p-2 text-left transition-all",
																entry
																	? "border-emerald-500/30 bg-emerald-500/10 hover:border-emerald-500/60"
																	: "border-dashed border-border/70 bg-transparent hover:border-emerald-500/40 hover:bg-muted/30",
																viewMode !== "class" && "cursor-default",
															)}
														>
															{entry ? (
																<>
																	<div className="font-semibold text-xs leading-tight text-foreground">
																		{entry.subject?.name || "Free Period"}
																	</div>
																	<div className="mt-0.5 text-[11px] text-muted-foreground">
																		{viewMode === "teacher"
																			? entry.school_class?.name || "-"
																			: entry.teacher?.name || "No teacher"}
																	</div>
																	{entry.room?.name && (
																		<Badge
																			variant="outline"
																			className="mt-1 px-1.5 py-0 text-[9px]"
																		>
																			{entry.room.name}
																		</Badge>
																	)}
																</>
															) : (
																<span className="text-[11px] text-muted-foreground/60">
																	{viewMode === "class" && canUpdate
																		? "+ Assign"
																		: "—"}
																</span>
															)}
														</button>
													</td>
												);
											})}
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				)}
			</StudioSection>

			{/* Edit Slot Modal */}
			<Dialog
				open={Boolean(editingSlot)}
				onOpenChange={(o) => !o && setEditingSlot(null)}
			>
				<DialogContent className="flex max-h-[90vh] flex-col overflow-hidden p-0 sm:max-w-lg">
					<DialogHeader className={`${studioMotion.hero} relative p-5 text-white`}>
						<span className={studioMotion.slat1} />
						<span className={studioMotion.slat2} />
						<span className={studioMotion.slat3} />
						<div className="relative z-10 flex items-center gap-3">
							<div className="flex size-10 items-center justify-center rounded-xl bg-white/15">
								<CalendarClock className="size-5 text-white" />
							</div>
							<div>
								<DialogTitle className="text-white">
									{editingSlot?.day_name} — Edit Slot
								</DialogTitle>
								<DialogDescription className="text-white/75">
									{editingSlot?.period_label}
								</DialogDescription>
							</div>
						</div>
						<div className={studioMotion.triLine} />
					</DialogHeader>
					{editingSlot && (
						<form onSubmit={saveSlot} className="flex min-h-0 flex-1 flex-col">
							<div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-5">
								<div className="space-y-1.5">
									<Label>Subject</Label>
									<Select
										value={editingSlot.subject_id || "none"}
										onValueChange={(v) =>
											setEditingSlot((p) => ({
												...p,
												subject_id: v === "none" ? "" : v,
											}))
										}
									>
										<SelectTrigger>
											<SelectValue placeholder="Choose subject..." />
										</SelectTrigger>
										<SelectContent searchable>
											<SelectItem value="none">Free / Unassigned</SelectItem>
											{subjects.map((s) => (
												<SelectItem key={s.id} value={s.id}>
													{s.code ? `${s.code} · ` : ""}
													{s.name}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-1.5">
									<Label>Teacher (Conflict-Checked)</Label>
									<Select
										value={editingSlot.teacher_id || "none"}
										onValueChange={(v) =>
											setEditingSlot((p) => ({
												...p,
												teacher_id: v === "none" ? "" : v,
											}))
										}
									>
										<SelectTrigger>
											<SelectValue placeholder="Choose teacher..." />
										</SelectTrigger>
										<SelectContent searchable>
											<SelectItem value="none">No teacher</SelectItem>
											{users.map((u) => (
												<SelectItem key={u.id} value={u.id}>
													{u.name}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-1.5">
									<Label>Room / Lab (Conflict-Checked)</Label>
									<Select
										value={editingSlot.room_id || "none"}
										onValueChange={(v) =>
											setEditingSlot((p) => ({
												...p,
												room_id: v === "none" ? "" : v,
											}))
										}
									>
										<SelectTrigger>
											<SelectValue placeholder="Default classroom" />
										</SelectTrigger>
										<SelectContent searchable>
											<SelectItem value="none">Default classroom</SelectItem>
											{rooms.map((r) => (
												<SelectItem key={r.id} value={r.id}>
													{r.name} ({r.capacity})
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
							</div>
							<DialogFooter className="flex items-center justify-between border-t border-border p-4">
								<div>
									{editingSlot.id && (
										<Button
											type="button"
											variant="ghost"
											className="text-rose-500"
											onClick={clearSlot}
										>
											<Trash2 className="size-4" /> Clear Slot
										</Button>
									)}
								</div>
								<div className="flex gap-2">
									<Button
										type="button"
										variant="outline"
										onClick={() => setEditingSlot(null)}
									>
										Cancel
									</Button>
									<Button type="submit" disabled={savingSlot}>
										{savingSlot && <Loader2 className="size-4 animate-spin" />}
										Save Slot
									</Button>
								</div>
							</DialogFooter>
						</form>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}

