"use client";

import {
	Bell,
	Download,
	FileCheck2,
	Loader2,
	Plus,
	Trash2,
	Upload,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import studioMotion from "@/components/design/lms-motion.module.css";
import { StudioSection } from "@/components/design/StudioPrimitives";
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
import { safeMediaUrl } from "@/lib/safe-url";

const REQUEST_TYPES = [
	{ value: "character_certificate", label: "Character Certificate" },
	{ value: "leaving_certificate", label: "Leaving Certificate" },
	{ value: "bona_fide", label: "Bona Fide / Enrollment Letter" },
	{ value: "transcript", label: "Academic Transcript" },
	{ value: "attendance_letter", label: "Attendance Confirmation" },
	{ value: "other", label: "Other Letter" },
];

const STATUS_BADGE = {
	pending: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
	in_progress: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
	ready: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
	rejected: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
	cancelled: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30",
};

export function SchoolRequestsTab({
	auth,
	token,
	enrollments,
	users,
	canCreate,
	canManageRequests,
	canDelete,
}) {
	const confirm = useConfirm();
	const [requests, setRequests] = useState([]);
	const [loading, setLoading] = useState(true);
	const [statusFilter, setStatusFilter] = useState("all");
	const [open, setOpen] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [uploadingId, setUploadingId] = useState(null);
	const [draft, setDraft] = useState({
		student_id: "",
		request_type: "character_certificate",
		assigned_staff_id: "",
		reason: "",
	});

	const load = useCallback(async () => {
		if (!token) return;
		setLoading(true);
		try {
			const qs = statusFilter !== "all" ? `?status=${statusFilter}` : "";
			const res = await api.get(`/school/document-requests${qs}`, auth());
			setRequests(res.data?.data?.data || []);
		} catch {
			toast.error("Could not load document requests.");
		} finally {
			setLoading(false);
		}
	}, [token, statusFilter, auth]);

	useEffect(() => {
		load();
	}, [load]);

	const createRequest = async (e) => {
		e.preventDefault();
		if (!draft.student_id) {
			toast.error("Please select a student.");
			return;
		}
		setSubmitting(true);
		try {
			await api.post(
				"/school/document-requests",
				{
					...draft,
					assigned_staff_id: draft.assigned_staff_id || null,
				},
				auth(),
			);
			toast.success("Request submitted and assigned staff notified.");
			setOpen(false);
			setDraft({
				student_id: "",
				request_type: "character_certificate",
				assigned_staff_id: "",
				reason: "",
			});
			await load();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not submit request.");
		} finally {
			setSubmitting(false);
		}
	};

	const patchRequest = async (id, patch) => {
		try {
			await api.patch(`/school/document-requests/${id}`, patch, auth());
			toast.success("Request updated.");
			await load();
		} catch (err) {
			toast.error(err.response?.data?.message || "Update failed.");
		}
	};

	const uploadSigned = async (id, file) => {
		if (!file) return;
		setUploadingId(id);
		try {
			const fd = new FormData();
			fd.append("file", file);
			await api.post(`/school/document-requests/${id}/upload`, fd, auth());
			toast.success("Signed document uploaded & student/parent notified.");
			await load();
		} catch (err) {
			toast.error(err.response?.data?.message || "Upload failed.");
		} finally {
			setUploadingId(null);
		}
	};

	const removeRequest = async (row) => {
		const ok = await confirm({
			title: "Delete document request?",
			description: `Remove ${row.student?.full_name}'s ${row.request_type.replace(/_/g, " ")} request.`,
			confirmLabel: "Delete",
		});
		if (!ok) return;
		try {
			await api.delete(`/school/document-requests/${row.id}`, auth());
			toast.success("Request deleted.");
			await load();
		} catch {
			toast.error("Could not delete request.");
		}
	};

	const students = enrollments
		.filter((e) => e.student)
		.map((e) => e.student)
		.filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i);

	return (
		<div className="flex flex-col gap-5">
			<StudioSection
				index={1}
				title="Student Document Requests"
				description="Track Character Certificates, Leaving Certificates, Bona Fide letters & Transcripts. Assigned staff receive instant bell notifications."
				icon={FileCheck2}
				tone="violet"
				noPadding
			>
				<div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
					<div className="space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">Filter by Status</Label>
						<Select value={statusFilter} onValueChange={setStatusFilter}>
							<SelectTrigger className="h-9 w-44">
								<SelectValue placeholder="Status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All statuses</SelectItem>
								<SelectItem value="pending">Pending</SelectItem>
								<SelectItem value="in_progress">In progress</SelectItem>
								<SelectItem value="ready">Ready</SelectItem>
								<SelectItem value="rejected">Rejected</SelectItem>
							</SelectContent>
						</Select>
					</div>
					{canCreate && (
						<Button size="sm" className="ml-auto h-9" onClick={() => setOpen(true)}>
							<Plus className="size-4" /> New Request
						</Button>
					)}
				</div>

				{loading ? (
					<div className="flex justify-center py-12">
						<Loader2 className="size-5 animate-spin text-violet-500" />
					</div>
				) : requests.length === 0 ? (
					<div className="py-10 text-center text-sm text-muted-foreground">
						No document requests found.
					</div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Student</TableHead>
								<TableHead>Document Type</TableHead>
								<TableHead>Reason</TableHead>
								<TableHead>Assigned Staff</TableHead>
								<TableHead>Status</TableHead>
								<TableHead className="text-right">Signed File / Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{requests.map((r) => {
								const href = r.signed_file_url
									? safeMediaUrl(r.signed_file_url)
									: "";
								return (
									<TableRow key={r.id}>
										<TableCell>
											<div className="font-medium">{r.student?.full_name}</div>
											<div className="font-mono text-xs text-muted-foreground">
												{r.student?.index_number || r.student?.enrollment_no}
											</div>
										</TableCell>
										<TableCell className="capitalize">
											{r.request_type.replace(/_/g, " ")}
										</TableCell>
										<TableCell className="max-w-56 truncate text-xs text-muted-foreground">
											{r.reason || "-"}
										</TableCell>
										<TableCell>
											{canManageRequests ? (
												<Select
													value={r.assigned_staff_id || "none"}
													onValueChange={(v) =>
														patchRequest(r.id, {
															assigned_staff_id: v === "none" ? null : v,
														})
													}
												>
													<SelectTrigger className="h-8 w-40 text-xs">
														<SelectValue placeholder="Assign staff" />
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
											) : (
												<span className="text-xs">
													{r.assigned_staff?.name || "Unassigned"}
												</span>
											)}
										</TableCell>
										<TableCell>
											{canManageRequests ? (
												<Select
													value={r.status}
													onValueChange={(v) =>
														patchRequest(r.id, { status: v })
													}
												>
													<SelectTrigger className="h-8 w-32 text-xs">
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="pending">Pending</SelectItem>
														<SelectItem value="in_progress">
															In Progress
														</SelectItem>
														<SelectItem value="ready">Ready</SelectItem>
														<SelectItem value="rejected">Rejected</SelectItem>
													</SelectContent>
												</Select>
											) : (
												<Badge
													variant="outline"
													className={STATUS_BADGE[r.status] || ""}
												>
													{r.status.replace(/_/g, " ")}
												</Badge>
											)}
										</TableCell>
										<TableCell className="text-right">
											<div className="flex items-center justify-end gap-1.5">
												{href && (
													<Button size="sm" variant="outline" asChild>
														<a
															href={href}
															target="_blank"
															rel="noopener noreferrer"
														>
															<Download className="size-3.5" /> File
														</a>
													</Button>
												)}
												{canManageRequests && (
													<label className="inline-flex cursor-pointer">
														<input
															type="file"
															accept=".pdf,image/*"
															className="hidden"
															onChange={(e) => {
																uploadSigned(r.id, e.target.files?.[0]);
																e.target.value = "";
															}}
														/>
														<span className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted">
															{uploadingId === r.id ? (
																<Loader2 className="size-3.5 animate-spin" />
															) : (
																<Upload className="size-3.5" />
															)}
															Upload Signed
														</span>
													</label>
												)}
												{canDelete && (
													<Button
														size="icon"
														variant="ghost"
														className="size-8 text-rose-500"
														onClick={() => removeRequest(r)}
													>
														<Trash2 className="size-3.5" />
													</Button>
												)}
											</div>
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				)}
			</StudioSection>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="flex max-h-[90vh] flex-col overflow-hidden p-0 sm:max-w-xl">
					<DialogHeader className={`${studioMotion.hero} relative p-5 text-white`}>
						<span className={studioMotion.slat1} />
						<span className={studioMotion.slat2} />
						<span className={studioMotion.slat3} />
						<div className="relative z-10 flex items-center gap-3">
							<div className="flex size-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
								<Bell className="size-5 text-white" />
							</div>
							<div>
								<DialogTitle className="text-white">
									New Document Request
								</DialogTitle>
								<DialogDescription className="text-white/75">
									Assigned staff get an instant notification to prepare and
									upload the signed document.
								</DialogDescription>
							</div>
						</div>
						<div className={studioMotion.triLine} />
					</DialogHeader>
					<form
						onSubmit={createRequest}
						className="flex min-h-0 flex-1 flex-col"
					>
						<div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
							<div className="space-y-1.5">
								<Label>Student *</Label>
								<Select
									value={draft.student_id}
									onValueChange={(v) =>
										setDraft((p) => ({ ...p, student_id: v }))
									}
								>
									<SelectTrigger>
										<SelectValue placeholder="Choose enrolled student..." />
									</SelectTrigger>
									<SelectContent searchable>
										{students.map((s) => (
											<SelectItem key={s.id} value={s.id}>
												{s.full_name} ({s.index_number || s.enrollment_no})
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label className="whitespace-nowrap">Document Type</Label>
									<Select
										value={draft.request_type}
										onValueChange={(v) =>
											setDraft((p) => ({ ...p, request_type: v }))
										}
									>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											{REQUEST_TYPES.map((rt) => (
												<SelectItem key={rt.value} value={rt.value}>
													{rt.label}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-1.5">
									<Label className="whitespace-nowrap">Assign Staff</Label>
									<Select
										value={draft.assigned_staff_id || "auto"}
										onValueChange={(v) =>
											setDraft((p) => ({
												...p,
												assigned_staff_id: v === "auto" ? "" : v,
											}))
										}
									>
										<SelectTrigger>
											<SelectValue placeholder="Notify Admins" />
										</SelectTrigger>
										<SelectContent searchable>
											<SelectItem value="auto">Notify All Admins</SelectItem>
											{users.map((u) => (
												<SelectItem key={u.id} value={u.id}>
													{u.name}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
							</div>
							<div className="space-y-1.5">
								<Label>Reason / Purpose</Label>
								<Textarea
									rows={3}
									placeholder="e.g. Applying for university admission, bank account, or transfer..."
									value={draft.reason}
									onChange={(e) =>
										setDraft((p) => ({ ...p, reason: e.target.value }))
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
							<Button type="submit" disabled={submitting}>
								{submitting && <Loader2 className="size-4 animate-spin" />}
								Submit &amp; Notify
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
