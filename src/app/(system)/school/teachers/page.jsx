"use client";

import {
	KeyRound,
	Loader2,
	Pencil,
	Plus,
	Search,
	Trash2,
	UserCheck,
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
import { Switch } from "@/components/ui/switch";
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

const EMPTY_TEACHER = {
	full_name: "",
	employee_no: "",
	email: "",
	phone: "",
	nic: "",
	gender: "",
	qualification: "",
	specialization: "",
	department: "",
	employment_type: "permanent",
	joined_date: "",
	emergency_contact_name: "",
	emergency_contact_phone: "",
	address: "",
	notes: "",
	status: "active",
	create_login: true,
	login_password: "",
};

export default function SchoolTeachersPage() {
	const confirm = useConfirm();
	const { token, auth, schoolEnabled, canView, canCreate, canUpdate, canDelete } =
		useSchoolData();
	const [teachers, setTeachers] = useState([]);
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState("all");

	const [open, setOpen] = useState(false);
	const [editingId, setEditingId] = useState(null);
	const [draft, setDraft] = useState(EMPTY_TEACHER);
	const [saving, setSaving] = useState(false);

	const load = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const params = new URLSearchParams();
			if (search.trim()) params.set("search", search.trim());
			if (statusFilter !== "all") params.set("status", statusFilter);
			const res = await api.get(`/school/teachers?${params.toString()}`, auth());
			setTeachers(res.data?.data?.data || []);
		} catch {
			toast.error("Could not load teachers.");
		} finally {
			setLoading(false);
		}
	}, [token, canView, search, statusFilter, auth]);

	useEffect(() => {
		const t = setTimeout(load, 200);
		return () => clearTimeout(t);
	}, [load]);

	if (!schoolEnabled) {
		return <AccessDenied message="School Management is only enabled for School organizations." />;
	}
	if (!canView) {
		return <AccessDenied message="You do not have permission to view teachers." />;
	}

	const openCreate = () => {
		setEditingId(null);
		setDraft(EMPTY_TEACHER);
		setOpen(true);
	};

	const openEdit = (t) => {
		setEditingId(t.id);
		setDraft({ ...EMPTY_TEACHER, ...t, create_login: false, login_password: "" });
		setOpen(true);
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!draft.full_name.trim()) {
			toast.error("Teacher name is required.");
			return;
		}
		setSaving(true);
		try {
			if (editingId) {
				await api.patch(`/school/teachers/${editingId}`, draft, auth());
				toast.success("Teacher profile updated.");
			} else {
				const res = await api.post("/school/teachers", draft, auth());
				const tempPw = res.data?.data?.temp_password;
				toast.success(
					tempPw
						? `Teacher added! Temp login password: ${tempPw}`
						: "Teacher profile added.",
					{ duration: tempPw ? 9000 : 4000 },
				);
			}
			setOpen(false);
			await load();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not save teacher.");
		} finally {
			setSaving(false);
		}
	};

	const removeTeacher = async (t) => {
		const ok = await confirm({
			title: `Remove "${t.full_name}"?`,
			description: "Deletes the teacher profile record (user login stays intact).",
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/teachers/${t.id}`, auth());
		toast.success("Teacher removed.");
		await load();
	};

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Academics"
				title="Teacher Management"
				subtitle="Manage teacher profiles, qualifications, departments, workload assignments, and portal logins."
				meta={`${teachers.length} teacher(s)`}
				icon={UserCheck}
				actions={
					canCreate && (
						<Button
							size="sm"
							onClick={openCreate}
							className="bg-emerald-500 text-white hover:bg-emerald-600"
						>
							<Plus className="size-4" /> Add Teacher
						</Button>
					)
				}
			/>

			<StudioSection
				index={1}
				title="Faculty Directory"
				description="Search teachers by name, employee ID, email, or subject specialization."
				icon={UserCheck}
				tone="sky"
				noPadding
			>
				<div className="flex flex-wrap items-center gap-2.5 border-b border-border p-4">
					<div className="relative min-w-56 flex-1">
						<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							className="h-9 pl-9"
							placeholder="Search teachers..."
							value={search}
							onChange={(e) => setSearch(e.target.value)}
						/>
					</div>
					<Select value={statusFilter} onValueChange={setStatusFilter}>
						<SelectTrigger className="h-9 w-36">
							<SelectValue placeholder="Status" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All statuses</SelectItem>
							<SelectItem value="active">Active</SelectItem>
							<SelectItem value="on_leave">On Leave</SelectItem>
							<SelectItem value="inactive">Inactive</SelectItem>
							<SelectItem value="resigned">Resigned</SelectItem>
						</SelectContent>
					</Select>
				</div>

				{loading ? (
					<div className="flex justify-center py-12">
						<Loader2 className="size-5 animate-spin text-sky-500" />
					</div>
				) : teachers.length === 0 ? (
					<div className="py-12 text-center text-sm text-muted-foreground">
						No teacher profiles added yet.
					</div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Emp ID</TableHead>
								<TableHead>Teacher</TableHead>
								<TableHead>Specialization / Dept</TableHead>
								<TableHead>Assigned Workload</TableHead>
								<TableHead>Portal</TableHead>
								<TableHead>Status</TableHead>
								<TableHead className="w-24 text-right">Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{teachers.map((t) => (
								<TableRow key={t.id}>
									<TableCell className="font-mono text-xs">
										{t.employee_no || "-"}
									</TableCell>
									<TableCell>
										<div className="font-medium">{t.full_name}</div>
										<div className="text-xs text-muted-foreground">
											{t.email || t.phone || "-"}
										</div>
									</TableCell>
									<TableCell className="text-xs">
										<div>{t.specialization || "-"}</div>
										<div className="text-muted-foreground">
											{t.department || t.qualification || ""}
										</div>
									</TableCell>
									<TableCell className="text-xs">
										<div className="flex flex-wrap gap-1">
											{(t.homeroom_classes || []).map((c) => (
												<Badge
													key={c.id}
													className="bg-emerald-500/15 text-emerald-600 text-[10px]"
												>
													Class Teacher: {c.name}
												</Badge>
											))}
											{(t.subject_assignments || []).slice(0, 2).map((a) => (
												<Badge
													key={a.id}
													variant="outline"
													className="text-[10px]"
												>
													{a.subject_name} ({a.class_name})
												</Badge>
											))}
											{(t.subject_assignments || []).length > 2 && (
												<Badge variant="secondary" className="text-[10px]">
													+{t.subject_assignments.length - 2} more
												</Badge>
											)}
											{(t.homeroom_classes || []).length === 0 &&
												(t.subject_assignments || []).length === 0 && (
													<span className="text-muted-foreground">
														Unassigned
													</span>
												)}
										</div>
									</TableCell>
									<TableCell>
										{t.user_id ? (
											<Badge variant="outline" className="gap-1 text-[10px]">
												<KeyRound className="size-3 text-emerald-500" /> Linked
											</Badge>
										) : (
											<span className="text-xs text-muted-foreground">
												No login
											</span>
										)}
									</TableCell>
									<TableCell>
										<Badge variant="outline" className="capitalize text-[11px]">
											{t.status.replace(/_/g, " ")}
										</Badge>
									</TableCell>
									<TableCell className="text-right">
										<div className="flex justify-end gap-1">
											{canUpdate && (
												<Button
													size="icon"
													variant="ghost"
													className="size-8"
													onClick={() => openEdit(t)}
												>
													<Pencil className="size-3.5" />
												</Button>
											)}
											{canDelete && (
												<Button
													size="icon"
													variant="ghost"
													className="size-8 text-rose-500"
													onClick={() => removeTeacher(t)}
												>
													<Trash2 className="size-3.5" />
												</Button>
											)}
										</div>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</StudioSection>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="flex max-h-[90vh] flex-col overflow-hidden p-0 sm:max-w-2xl">
					<DialogHeader className={`${studioMotion.hero} relative p-5 text-white`}>
						<span className={studioMotion.slat1} />
						<span className={studioMotion.slat2} />
						<span className={studioMotion.slat3} />
						<div className="relative z-10 flex items-center gap-3">
							<div className="flex size-10 items-center justify-center rounded-xl bg-white/15">
								<UserCheck className="size-5 text-white" />
							</div>
							<div>
								<DialogTitle className="text-white">
									{editingId ? "Edit Teacher Profile" : "Add Teacher Profile"}
								</DialogTitle>
								<DialogDescription className="text-white/75">
									Record qualifications, department, contact details, and
									optional portal login access.
								</DialogDescription>
							</div>
						</div>
						<div className={studioMotion.triLine} />
					</DialogHeader>
					<form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
						<div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div className="space-y-1">
									<Label>Full Name *</Label>
									<Input
										value={draft.full_name}
										onChange={(e) =>
											setDraft((p) => ({ ...p, full_name: e.target.value }))
										}
									/>
								</div>
								<div className="space-y-1">
									<Label>Employee No</Label>
									<Input
										placeholder="Auto-generated if empty"
										value={draft.employee_no || ""}
										onChange={(e) =>
											setDraft((p) => ({ ...p, employee_no: e.target.value }))
										}
									/>
								</div>
								<div className="space-y-1">
									<Label>Email</Label>
									<Input
										type="email"
										value={draft.email || ""}
										onChange={(e) =>
											setDraft((p) => ({ ...p, email: e.target.value }))
										}
									/>
								</div>
								<div className="space-y-1">
									<Label>Phone</Label>
									<Input
										value={draft.phone || ""}
										onChange={(e) =>
											setDraft((p) => ({ ...p, phone: e.target.value }))
										}
									/>
								</div>
								<div className="space-y-1">
									<Label>NIC</Label>
									<Input
										value={draft.nic || ""}
										onChange={(e) =>
											setDraft((p) => ({ ...p, nic: e.target.value }))
										}
									/>
								</div>
								<div className="space-y-1">
									<Label>Qualification</Label>
									<Input
										placeholder="e.g. B.Sc, PGDE, M.Ed"
										value={draft.qualification || ""}
										onChange={(e) =>
											setDraft((p) => ({ ...p, qualification: e.target.value }))
										}
									/>
								</div>
								<div className="space-y-1">
									<Label>Subject Specialization</Label>
									<Input
										placeholder="e.g. Mathematics & Physics"
										value={draft.specialization || ""}
										onChange={(e) =>
											setDraft((p) => ({
												...p,
												specialization: e.target.value,
											}))
										}
									/>
								</div>
								<div className="space-y-1">
									<Label>Department</Label>
									<Input
										placeholder="e.g. Science, Languages"
										value={draft.department || ""}
										onChange={(e) =>
											setDraft((p) => ({ ...p, department: e.target.value }))
										}
									/>
								</div>
								<div className="space-y-1">
									<Label>Employment Type</Label>
									<Select
										value={draft.employment_type}
										onValueChange={(v) =>
											setDraft((p) => ({ ...p, employment_type: v }))
										}
									>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="permanent">Permanent</SelectItem>
											<SelectItem value="contract">Contract</SelectItem>
											<SelectItem value="part_time">Part Time</SelectItem>
											<SelectItem value="visiting">Visiting</SelectItem>
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-1">
									<Label>Joined Date</Label>
									<Input
										type="date"
										value={draft.joined_date || ""}
										onChange={(e) =>
											setDraft((p) => ({ ...p, joined_date: e.target.value }))
										}
									/>
								</div>
							</div>

							{!editingId && (
								<div className="rounded-xl border border-border bg-muted/30 p-3.5">
									<div className="flex items-center justify-between gap-3">
										<div>
											<div className="font-medium text-sm">
												Create Teacher Portal Login
											</div>
											<div className="text-xs text-muted-foreground">
												Allows this teacher to sign in, enter marks, and view
												assigned classes.
											</div>
										</div>
										<Switch
											checked={draft.create_login}
											onCheckedChange={(chk) =>
												setDraft((p) => ({ ...p, create_login: chk }))
											}
										/>
									</div>
									{draft.create_login && (
										<div className="mt-3 space-y-1">
											<Label>Password (leave blank to auto-generate)</Label>
											<Input
												type="password"
												value={draft.login_password}
												onChange={(e) =>
													setDraft((p) => ({
														...p,
														login_password: e.target.value,
													}))
												}
											/>
										</div>
									)}
								</div>
							)}

							<div className="space-y-1">
								<Label>Notes</Label>
								<Textarea
									rows={2}
									value={draft.notes || ""}
									onChange={(e) =>
										setDraft((p) => ({ ...p, notes: e.target.value }))
									}
								/>
							</div>
						</div>
						<DialogFooter className="border-t border-border p-4">
							<Button
								type="button"
								variant="outline"
								onClick={() => setOpen(false)}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={saving}>
								{saving && <Loader2 className="size-4 animate-spin" />}
								{editingId ? "Save Changes" : "Create Teacher"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}

