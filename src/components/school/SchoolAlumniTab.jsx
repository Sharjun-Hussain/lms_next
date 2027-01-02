"use client";

import {
	ArrowUpRight,
	GraduationCap,
	Loader2,
	Pencil,
	Search,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import studioMotion from "@/components/design/lms-motion.module.css";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/axios";

export function SchoolAlumniTab({
	auth,
	token,
	years,
	classes,
	enrollments,
	canManage,
	onRefreshEnrollments,
}) {
	const confirm = useConfirm();
	const [alumni, setAlumni] = useState([]);
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");

	// Promotion wizard
	const [action, setAction] = useState("promote");
	const [fromYearId, setFromYearId] = useState("");
	const [toYearId, setToYearId] = useState("");
	const [toClassId, setToClassId] = useState("");
	const [selectedIds, setSelectedIds] = useState([]);
	const [running, setRunning] = useState(false);

	// Edit profile modal
	const [editing, setEditing] = useState(null);
	const [savingEdit, setSavingEdit] = useState(false);

	const loadAlumni = useCallback(async () => {
		if (!token) return;
		setLoading(true);
		try {
			const qs = search.trim()
				? `?search=${encodeURIComponent(search.trim())}`
				: "";
			const res = await api.get(`/school/alumni${qs}`, auth());
			setAlumni(res.data?.data?.data || []);
		} catch {
			toast.error("Could not load alumni directory.");
		} finally {
			setLoading(false);
		}
	}, [token, search, auth]);

	useEffect(() => {
		const t = setTimeout(loadAlumni, 200);
		return () => clearTimeout(t);
	}, [loadAlumni]);

	const activeEnrollments = enrollments.filter(
		(e) => e.status === "active" && e.student,
	);
	const filteredCandidates = fromYearId
		? activeEnrollments.filter((e) => e.academic_year_id === fromYearId)
		: activeEnrollments;

	const toggleOne = (sid) => {
		setSelectedIds((prev) =>
			prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid],
		);
	};

	const toggleAll = () => {
		if (selectedIds.length === filteredCandidates.length) {
			setSelectedIds([]);
		} else {
			setSelectedIds(filteredCandidates.map((e) => e.student_id));
		}
	};

	const executePromotion = async () => {
		if (selectedIds.length === 0) {
			toast.error("Select at least one student.");
			return;
		}
		if (action === "promote" && (!toYearId || !toClassId)) {
			toast.error("Choose target academic year and class.");
			return;
		}
		const ok = await confirm({
			title:
				action === "graduate"
					? `Graduate ${selectedIds.length} student(s) to Alumni?`
					: `Promote ${selectedIds.length} student(s)?`,
			description:
				action === "graduate"
					? "Marks them as Alumni and issues leaving certificate numbers."
					: "Moves selected students to the target academic year and class.",
			confirmLabel: action === "graduate" ? "Graduate" : "Promote",
		});
		if (!ok) return;

		setRunning(true);
		try {
			const res = await api.post(
				"/school/promotions/run",
				{
					action,
					student_ids: selectedIds,
					from_academic_year_id: fromYearId || undefined,
					to_academic_year_id: action === "promote" ? toYearId : undefined,
					to_class_id: action === "promote" ? toClassId : undefined,
				},
				auth(),
			);
			toast.success(res.data?.message || "Completed.");
			setSelectedIds([]);
			await Promise.all([loadAlumni(), onRefreshEnrollments?.()]);
		} catch (err) {
			toast.error(err.response?.data?.message || "Promotion failed.");
		} finally {
			setRunning(false);
		}
	};

	const saveAlumniEdit = async (e) => {
		e.preventDefault();
		if (!editing) return;
		setSavingEdit(true);
		try {
			await api.patch(`/school/alumni/${editing.id}`, editing, auth());
			toast.success("Alumni profile updated.");
			setEditing(null);
			await loadAlumni();
		} catch {
			toast.error("Could not update alumni profile.");
		} finally {
			setSavingEdit(false);
		}
	};

	return (
		<div className="flex flex-col gap-5">
			{/* Year-End Promotion / Graduation Wizard */}
			{canManage && (
				<StudioSection
					index={1}
					title="Year-End Grade Promotion & Graduation"
					description="Promote batches of students to the next grade/class (e.g. Grade 10 → Grade 11) or graduate them into the Past Students Alumni Directory."
					icon={ArrowUpRight}
					tone="emerald"
				>
					<div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-5">
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Action
							</Label>
							<Select value={action} onValueChange={setAction}>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="promote">Promote to Next Grade</SelectItem>
									<SelectItem value="graduate">Graduate to Alumni</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								From Year (Filter)
							</Label>
							<Select
								value={fromYearId || "all"}
								onValueChange={(v) => setFromYearId(v === "all" ? "" : v)}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="From year" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All active years</SelectItem>
									{years.map((y) => (
										<SelectItem key={y.id} value={y.id}>
											{y.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						{action === "promote" && (
							<>
								<div className="min-w-0 space-y-1.5">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										To Academic Year *
									</Label>
									<Select value={toYearId} onValueChange={setToYearId}>
										<SelectTrigger className="w-full">
											<SelectValue placeholder="Select target year" />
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
								<div className="min-w-0 space-y-1.5">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										To Class / Section *
									</Label>
									<Select value={toClassId} onValueChange={setToClassId}>
										<SelectTrigger className="w-full">
											<SelectValue placeholder="Select target class" />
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
							</>
						)}
						<Button
							disabled={running || selectedIds.length === 0}
							onClick={executePromotion}
							className="h-9 bg-emerald-600 text-white hover:bg-emerald-700"
						>
							{running && <Loader2 className="size-4 animate-spin" />}
							{action === "graduate" ? "Graduate" : "Promote"} (
							{selectedIds.length})
						</Button>
					</div>

					{filteredCandidates.length > 0 && (
						<div className="mt-4 max-h-56 overflow-y-auto rounded-lg border border-border">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="w-10">
											<Checkbox
												checked={
													selectedIds.length > 0 &&
													selectedIds.length === filteredCandidates.length
												}
												onCheckedChange={toggleAll}
											/>
										</TableHead>
										<TableHead>Index No</TableHead>
										<TableHead>Student</TableHead>
										<TableHead>Current Class</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredCandidates.map((e) => (
										<TableRow key={e.id}>
											<TableCell>
												<Checkbox
													checked={selectedIds.includes(e.student_id)}
													onCheckedChange={() => toggleOne(e.student_id)}
												/>
											</TableCell>
											<TableCell className="font-mono text-xs">
												{e.student?.index_number || e.student?.enrollment_no}
											</TableCell>
											<TableCell className="font-medium">
												{e.student?.full_name}
											</TableCell>
											<TableCell className="text-xs text-muted-foreground">
												{e.school_class?.name || e.grade?.name}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</StudioSection>
			)}

			{/* Past Students / Alumni Directory */}
			<StudioSection
				index={2}
				title="Past Students (Alumni Directory)"
				description="Track graduated & transferred students, leaving certificate references, occupations, and donor history."
				icon={GraduationCap}
				tone="violet"
				noPadding
			>
				<div className="flex flex-wrap items-center gap-2.5 border-b border-border p-4">
					<div className="relative min-w-56 flex-1">
						<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							className="h-9 pl-9"
							placeholder="Search past students by name or index number..."
							value={search}
							onChange={(e) => setSearch(e.target.value)}
						/>
					</div>
				</div>

				{loading ? (
					<div className="flex justify-center py-10">
						<Loader2 className="size-5 animate-spin text-violet-500" />
					</div>
				) : alumni.length === 0 ? (
					<div className="py-10 text-center text-sm text-muted-foreground">
						No alumni records yet. Graduate students using the promotion tool
						above.
					</div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Student</TableHead>
								<TableHead>Year / Final Class</TableHead>
								<TableHead>Leaving Cert Ref</TableHead>
								<TableHead>Occupation / Organization</TableHead>
								<TableHead>Tags</TableHead>
								<TableHead className="w-16" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{alumni.map((a) => (
								<TableRow key={a.id}>
									<TableCell>
										<div className="font-medium">{a.student?.full_name}</div>
										<div className="font-mono text-xs text-muted-foreground">
											{a.student?.index_number || a.student?.enrollment_no}
										</div>
									</TableCell>
									<TableCell className="text-xs">
										<div>{a.graduated_year || "-"}</div>
										<div className="text-muted-foreground">
											{a.final_class_name || a.final_grade_name || "-"}
										</div>
									</TableCell>
									<TableCell className="font-mono text-xs">
										{a.leaving_certificate_no || "-"}
									</TableCell>
									<TableCell className="text-xs">
										<div>{a.current_occupation || "-"}</div>
										<div className="text-muted-foreground">
											{a.university_or_company || ""}
										</div>
									</TableCell>
									<TableCell>
										<div className="flex flex-wrap gap-1">
											<Badge variant="outline" className="capitalize text-[10px]">
												{a.leaving_reason}
											</Badge>
											{a.is_donor && (
												<Badge className="bg-emerald-500/15 text-emerald-600 text-[10px]">
													Donor
												</Badge>
											)}
										</div>
									</TableCell>
									<TableCell>
										<Button
											size="icon"
											variant="ghost"
											className="size-8"
											onClick={() => setEditing({ ...a })}
										>
											<Pencil className="size-3.5" />
										</Button>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</StudioSection>

			<Dialog
				open={Boolean(editing)}
				onOpenChange={(o) => !o && setEditing(null)}
			>
				<DialogContent className="flex max-h-[90vh] flex-col overflow-hidden p-0 sm:max-w-xl">
					<DialogHeader className={`${studioMotion.hero} relative p-5 text-white`}>
						<span className={studioMotion.slat1} />
						<span className={studioMotion.slat2} />
						<span className={studioMotion.slat3} />
						<div className="relative z-10 flex items-center gap-3">
							<div className="flex size-10 items-center justify-center rounded-xl bg-white/15">
								<GraduationCap className="size-5 text-white" />
							</div>
							<div>
								<DialogTitle className="text-white">
									Edit Alumni Profile
								</DialogTitle>
								<DialogDescription className="text-white/75">
									{editing?.student?.full_name}
								</DialogDescription>
							</div>
						</div>
						<div className={studioMotion.triLine} />
					</DialogHeader>
					{editing && (
						<form
							onSubmit={saveAlumniEdit}
							className="flex min-h-0 flex-1 flex-col"
						>
							<div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
								<div className="grid grid-cols-2 gap-3">
									<div className="space-y-1">
										<Label>Leaving Cert No</Label>
										<Input
											value={editing.leaving_certificate_no || ""}
											onChange={(e) =>
												setEditing((p) => ({
													...p,
													leaving_certificate_no: e.target.value,
												}))
											}
										/>
									</div>
									<div className="space-y-1">
										<Label>City</Label>
										<Input
											value={editing.city || ""}
											onChange={(e) =>
												setEditing((p) => ({ ...p, city: e.target.value }))
											}
										/>
									</div>
								</div>
								<div className="grid grid-cols-2 gap-3">
									<div className="space-y-1">
										<Label>Current Occupation</Label>
										<Input
											value={editing.current_occupation || ""}
											onChange={(e) =>
												setEditing((p) => ({
													...p,
													current_occupation: e.target.value,
												}))
											}
										/>
									</div>
									<div className="space-y-1">
										<Label>University / Company</Label>
										<Input
											value={editing.university_or_company || ""}
											onChange={(e) =>
												setEditing((p) => ({
													...p,
													university_or_company: e.target.value,
												}))
											}
										/>
									</div>
								</div>
								<div className="space-y-1">
									<Label>Notes</Label>
									<Textarea
										rows={3}
										value={editing.notes || ""}
										onChange={(e) =>
											setEditing((p) => ({ ...p, notes: e.target.value }))
										}
									/>
								</div>
							</div>
							<DialogFooter className="border-t border-border p-4">
								<Button
									type="button"
									variant="outline"
									onClick={() => setEditing(null)}
								>
									Cancel
								</Button>
								<Button type="submit" disabled={savingEdit}>
									{savingEdit && <Loader2 className="size-4 animate-spin" />}
									Save Profile
								</Button>
							</DialogFooter>
						</form>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}

