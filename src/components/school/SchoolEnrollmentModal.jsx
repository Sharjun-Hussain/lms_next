"use client";

import {
	FileText,
	GraduationCap,
	KeyRound,
	Loader2,
	Paperclip,
	Trash2,
	UserPlus,
	Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import studioMotion from "@/components/design/lms-motion.module.css";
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
import { Switch } from "@/components/ui/switch";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

const DOC_TYPES = [
	{ value: "birth_certificate", label: "Birth Certificate" },
	{ value: "leaving_certificate", label: "Leaving Certificate" },
	{ value: "student_nic", label: "Student NIC / Postal ID" },
	{ value: "parent_nic", label: "Parent / Guardian NIC" },
	{ value: "photo", label: "Student Photo" },
	{ value: "medical", label: "Medical Report" },
	{ value: "transfer_letter", label: "Transfer Letter" },
	{ value: "other", label: "Other Document" },
];

const EMPTY_FORM = {
	full_name: "",
	index_number: "",
	academic_year_id: "",
	grade_id: "",
	school_class_id: "",
	roll_no: "",
	stream: "",
	medium: "English",
	previous_school: "",
	dob: "",
	nic: "",
	email: "",
	phone: "",
	address: "",
	guardian_name: "",
	guardian_phone: "",
	guardian_email: "",
	relationship: "guardian",
	enable_student_login: true,
	student_password: "",
	enable_parent_login: false,
	parent_password: "",
};

/**
 * CoDesk-animated School Enrollment Modal:
 * Year → Grade (1–13) → Class/Section/Batch No, Index Number, Parent info,
 * toggleable Student & Parent Portal logins, and multi-document upload.
 */
export function SchoolEnrollmentModal({
	open,
	onOpenChange,
	token,
	years = [],
	grades = [],
	classes = [],
	onSaved,
}) {
	const [form, setForm] = useState(EMPTY_FORM);
	const [docs, setDocs] = useState([]); // [{ doc_type, title, file }]
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (!open) return;
		const currentYear = years.find((y) => y.is_current) || years[0];
		setForm({
			...EMPTY_FORM,
			academic_year_id: currentYear?.id || "",
			grade_id: grades[0]?.id || "",
		});
		setDocs([]);
	}, [open, years, grades]);

	const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

	const filteredClasses = classes.filter(
		(c) =>
			(!form.academic_year_id ||
				c.academic_year_id === form.academic_year_id) &&
			(!form.grade_id || c.grade_id === form.grade_id),
	);

	const selectedGrade = grades.find((g) => g.id === form.grade_id);
	const showStreams = selectedGrade && Number(selectedGrade.level_number) >= 12;

	const addDocRow = (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setDocs((prev) => [
			...prev,
			{
				id: `${Date.now()}-${Math.random()}`,
				doc_type: "birth_certificate",
				title: file.name.replace(/\.[^.]+$/, ""),
				file,
			},
		]);
	};

	const submit = async (e) => {
		e.preventDefault();
		if (
			!form.full_name.trim() ||
			!form.index_number.trim() ||
			!form.school_class_id
		) {
			toast.error("Full name, Index Number, and Class/Section are required.");
			return;
		}
		if (form.enable_parent_login && !form.guardian_email.trim()) {
			toast.error("Guardian email is required to enable Parent Login.");
			return;
		}
		setSaving(true);
		try {
			const headers = { Authorization: `Bearer ${token}` };
			const res = await api.post("/school/enrollments", form, { headers });
			const data = res.data?.data || {};
			const studentId = data?.student?.id;

			// Upload attached documents sequentially into organized per-student folder
			let uploadedCount = 0;
			if (studentId && docs.length > 0) {
				for (const d of docs) {
					const fd = new FormData();
					fd.append("file", d.file);
					fd.append("doc_type", d.doc_type);
					fd.append("title", d.title || d.file.name);
					await api
						.post(`/school/students/${studentId}/documents`, fd, {
							headers: { ...headers, "Content-Type": "multipart/form-data" },
						})
						.then(() => {
							uploadedCount += 1;
						})
						.catch((err) =>
							toast.error(
								`Doc "${d.file.name}" failed: ${err.response?.data?.message || "invalid file"}`,
							),
						);
				}
			}

			const notes = [];
			if (data?.student_login?.temp_password) {
				notes.push(
					`Student Index ${data.student_login.index_number} / Password: ${data.student_login.temp_password}`,
				);
			}
			if (data?.parent_login?.temp_password) {
				notes.push(
					`Parent ${data.parent_login.email} / Password: ${data.parent_login.temp_password}`,
				);
			}
			if (uploadedCount > 0) {
				notes.push(`${uploadedCount} document(s) uploaded`);
			}
			toast.success(
				notes.length
					? `Enrolled! ${notes.join(" · ")}`
					: `${form.full_name} enrolled successfully!`,
				{ duration: notes.length ? 12000 : 4000 },
			);
			onSaved?.(data);
			onOpenChange(false);
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not enroll student.");
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
				<div className={cn(studioMotion.hero, "shrink-0")}>
					{["#10b981", "#6a2ff0", "#ff8a1a"].map((color, i) => (
						<span
							key={color}
							aria-hidden="true"
							className={studioMotion.slat}
							style={{ "--slat": color, "--i": i }}
						/>
					))}
					<DialogHeader className="relative p-5 text-left">
						<div className="flex items-center gap-3.5 pr-8">
							<span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
								<UserPlus className="size-5" strokeWidth={1.85} />
							</span>
							<div className="min-w-0">
								<DialogTitle className="truncate text-lg font-semibold text-white">
									School Student Enrollment
								</DialogTitle>
								<DialogDescription className="mt-0.5 text-[13px] text-[#cbc6df]">
									Assign Index Number, Academic Year, Grade (1–13),
									Class/Section, portal logins, and enrollment documents.
								</DialogDescription>
							</div>
						</div>
					</DialogHeader>
				</div>
				<div className={cn(studioMotion.triLine, "shrink-0")} />

				<form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
					<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
						{/* Section 1: Student Identity */}
						<div
							style={{ "--i": 1 }}
							className={cn(studioMotion.in, "flex flex-col gap-3")}
						>
							<div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
								<GraduationCap className="size-3.5" />
								Student Information
							</div>
							<div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
								<div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
									<Label className="whitespace-nowrap text-[13px]">
										Full Name *
									</Label>
									<Input
										required
										placeholder="e.g. Kavindu Fernando"
										value={form.full_name}
										onChange={(e) => set("full_name", e.target.value)}
									/>
								</div>
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Index Number *
									</Label>
									<Input
										required
										className="font-mono"
										placeholder="e.g. 10425"
										value={form.index_number}
										onChange={(e) => set("index_number", e.target.value)}
									/>
								</div>
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Date of Birth
									</Label>
									<Input
										type="date"
										value={form.dob}
										onChange={(e) => set("dob", e.target.value)}
									/>
								</div>
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Medium
									</Label>
									<Select
										value={form.medium}
										onValueChange={(v) => set("medium", v)}
									>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="English">English</SelectItem>
											<SelectItem value="Sinhala">Sinhala</SelectItem>
											<SelectItem value="Tamil">Tamil</SelectItem>
										</SelectContent>
									</Select>
								</div>
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Previous School
									</Label>
									<Input
										placeholder="Optional"
										value={form.previous_school}
										onChange={(e) => set("previous_school", e.target.value)}
									/>
								</div>
							</div>
						</div>

						{/* Section 2: Academic Placement */}
						<div
							style={{ "--i": 2 }}
							className={cn(
								studioMotion.in,
								"flex flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4",
							)}
						>
							<div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
								Year, Grade & Class Placement
							</div>
							<div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Academic Year *
									</Label>
									<Select
										value={form.academic_year_id}
										onValueChange={(v) => {
											set("academic_year_id", v);
											set("school_class_id", "");
										}}
									>
										<SelectTrigger>
											<SelectValue placeholder="Select year" />
										</SelectTrigger>
										<SelectContent>
											{years.map((y) => (
												<SelectItem key={y.id} value={y.id}>
													{y.name}
													{y.is_current ? " (Current)" : ""}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Grade *
									</Label>
									<Select
										value={form.grade_id}
										onValueChange={(v) => {
											set("grade_id", v);
											set("school_class_id", "");
										}}
									>
										<SelectTrigger>
											<SelectValue placeholder="Select grade" />
										</SelectTrigger>
										<SelectContent>
											{grades.map((g) => (
												<SelectItem key={g.id} value={g.id}>
													{g.name}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Class / Section *
									</Label>
									<Select
										value={form.school_class_id}
										onValueChange={(v) => set("school_class_id", v)}
									>
										<SelectTrigger>
											<SelectValue
												placeholder={
													filteredClasses.length
														? "Select class"
														: "No class created"
												}
											/>
										</SelectTrigger>
										<SelectContent>
											{filteredClasses.map((c) => (
												<SelectItem key={c.id} value={c.id}>
													{c.name}
													{c.batch_number ? ` · ${c.batch_number}` : ""}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Roll / Register No
									</Label>
									<Input
										placeholder="Optional"
										value={form.roll_no}
										onChange={(e) => set("roll_no", e.target.value)}
									/>
								</div>
								{showStreams && (
									<div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
										<Label className="whitespace-nowrap text-[13px]">
											A/L Stream
										</Label>
										<Select
											value={form.stream}
											onValueChange={(v) => set("stream", v)}
										>
											<SelectTrigger>
												<SelectValue placeholder="Select stream" />
											</SelectTrigger>
											<SelectContent>
												{["Science", "Commerce", "Arts", "Technology"].map(
													(s) => (
														<SelectItem key={s} value={s}>
															{s}
														</SelectItem>
													),
												)}
											</SelectContent>
										</Select>
									</div>
								)}
							</div>
						</div>

						{/* Section 3: Parent / Guardian & Portal Logins */}
						<div
							style={{ "--i": 3 }}
							className={cn(
								studioMotion.in,
								"flex flex-col gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4",
							)}
						>
							<div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
								<Users className="size-3.5" />
								Parent / Guardian & Portal Logins
							</div>
							<div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Guardian Name
									</Label>
									<Input
										placeholder="e.g. Mr. R. Fernando"
										value={form.guardian_name}
										onChange={(e) => set("guardian_name", e.target.value)}
									/>
								</div>
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Guardian Phone (WA/SMS)
									</Label>
									<Input
										placeholder="+94 77 123 4567"
										value={form.guardian_phone}
										onChange={(e) => set("guardian_phone", e.target.value)}
									/>
								</div>
								<div className="flex min-w-0 flex-col gap-1.5">
									<Label className="whitespace-nowrap text-[13px]">
										Guardian Email
									</Label>
									<Input
										type="email"
										placeholder="parent@email.com"
										value={form.guardian_email}
										onChange={(e) => set("guardian_email", e.target.value)}
									/>
								</div>
							</div>

							<div className="grid grid-cols-1 gap-3 border-t border-border/60 pt-3 sm:grid-cols-2">
								<div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
									<div className="flex items-center justify-between gap-2">
										<div className="min-w-0">
											<div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
												<KeyRound className="size-3.5 text-[#6a2ff0]" />
												Student Login
											</div>
											<p className="text-[11px] text-muted-foreground">
												Sign in with Index No + Password
											</p>
										</div>
										<Switch
											checked={form.enable_student_login}
											onCheckedChange={(v) => set("enable_student_login", v)}
										/>
									</div>
									{form.enable_student_login && (
										<Input
											type="password"
											autoComplete="new-password"
											placeholder="Password (blank = auto-generated)"
											className="h-8 text-xs"
											value={form.student_password}
											onChange={(e) => set("student_password", e.target.value)}
										/>
									)}
								</div>

								<div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
									<div className="flex items-center justify-between gap-2">
										<div className="min-w-0">
											<div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
												<Users className="size-3.5 text-emerald-600" />
												Parent Login
											</div>
											<p className="text-[11px] text-muted-foreground">
												Multi-child link via Guardian Email
											</p>
										</div>
										<Switch
											checked={form.enable_parent_login}
											onCheckedChange={(v) => set("enable_parent_login", v)}
										/>
									</div>
									{form.enable_parent_login && (
										<Input
											type="password"
											autoComplete="new-password"
											placeholder="Password (blank = auto-generated)"
											className="h-8 text-xs"
											value={form.parent_password}
											onChange={(e) => set("parent_password", e.target.value)}
										/>
									)}
								</div>
							</div>
						</div>

						{/* Section 4: Enrollment Documents */}
						<div
							style={{ "--i": 4 }}
							className={cn(
								studioMotion.in,
								"flex flex-col gap-3 rounded-2xl border border-dashed border-border p-4",
							)}
						>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
									<FileText className="size-3.5" />
									Enrollment Documents ({docs.length})
								</div>
								<label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold hover:bg-muted cursor-pointer">
									<Paperclip className="size-3.5" />
									Attach Document
									<input
										type="file"
										accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
										className="hidden"
										onChange={addDocRow}
									/>
								</label>
							</div>
							{docs.length === 0 ? (
								<p className="text-xs text-muted-foreground">
									Optional: attach Birth Certificate, Leaving Certificate, NIC
									copies, Photo, or Medical report (verified with magic-byte
									security checks).
								</p>
							) : (
								<div className="flex flex-col gap-2">
									{docs.map((d) => (
										<div
											key={d.id}
											className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2"
										>
											<Select
												value={d.doc_type}
												onValueChange={(v) =>
													setDocs((prev) =>
														prev.map((x) =>
															x.id === d.id ? { ...x, doc_type: v } : x,
														),
													)
												}
											>
												<SelectTrigger className="h-8 w-44 text-xs">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													{DOC_TYPES.map((t) => (
														<SelectItem key={t.value} value={t.value}>
															{t.label}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
											<Input
												className="h-8 min-w-36 flex-1 text-xs"
												value={d.title}
												onChange={(e) =>
													setDocs((prev) =>
														prev.map((x) =>
															x.id === d.id
																? { ...x, title: e.target.value }
																: x,
														),
													)
												}
											/>
											<Button
												type="button"
												size="sm"
												variant="ghost"
												className="h-8 w-8 p-0 text-red-500"
												onClick={() =>
													setDocs((prev) => prev.filter((x) => x.id !== d.id))
												}
											>
												<Trash2 className="size-3.5" />
											</Button>
										</div>
									))}
								</div>
							)}
						</div>
					</div>

					<DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Button
							type="submit"
							disabled={saving}
							className="bg-emerald-600 text-white hover:bg-emerald-700"
						>
							{saving && <Loader2 className="size-4 animate-spin" />}
							Enroll Student
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

