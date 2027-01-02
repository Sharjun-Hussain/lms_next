"use client";

import {
	CheckCircle2,
	Download,
	FileText,
	KeyRound,
	Loader2,
	Paperclip,
	Trash2,
	Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import studioMotion from "@/components/design/lms-motion.module.css";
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

const API_ORIGIN = (
	process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1"
).replace(/\/api\/v\d+\/?$/i, "");

const DOC_TYPES = [
	{ value: "birth_certificate", label: "Birth Certificate" },
	{ value: "leaving_certificate", label: "Leaving Certificate" },
	{ value: "student_nic", label: "Student NIC" },
	{ value: "parent_nic", label: "Parent NIC" },
	{ value: "photo", label: "Student Photo" },
	{ value: "medical", label: "Medical Report" },
	{ value: "transfer_letter", label: "Transfer Letter" },
	{ value: "other", label: "Other" },
];

export function StudentDocumentsModal({
	open,
	onOpenChange,
	student,
	token,
	onUpdated,
}) {
	const auth = useCallback(
		() => ({ headers: { Authorization: `Bearer ${token}` } }),
		[token],
	);
	const [docs, setDocs] = useState([]);
	const [loading, setLoading] = useState(false);
	const [uploading, setUploading] = useState(false);
	const [docType, setDocType] = useState("birth_certificate");
	const [docTitle, setDocTitle] = useState("");
	const [stuLoginOn, setStuLoginOn] = useState(false);
	const [parLoginOn, setParLoginOn] = useState(false);
	const [stuPass, setStuPass] = useState("");
	const [parPass, setParPass] = useState("");
	const [guardianEmail, setGuardianEmail] = useState("");
	const [savingAccess, setSavingAccess] = useState(false);

	const loadDocs = useCallback(async () => {
		if (!student?.id || !token) return;
		setLoading(true);
		try {
			const res = await api.get(
				`/school/students/${student.id}/documents`,
				auth(),
			);
			setDocs(res.data?.data?.data || []);
		} finally {
			setLoading(false);
		}
	}, [student?.id, token, auth]);

	useEffect(() => {
		if (open && student) {
			setStuLoginOn(Boolean(student.student_login_enabled));
			setParLoginOn(Boolean(student.parent_login_enabled));
			setGuardianEmail(student.guardian_email || "");
			setStuPass("");
			setParPass("");
			loadDocs();
		}
	}, [open, student, loadDocs]);

	const handleUpload = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file || !student?.id) return;
		setUploading(true);
		try {
			const fd = new FormData();
			fd.append("file", file);
			fd.append("doc_type", docType);
			fd.append("title", docTitle.trim() || file.name);
			await api.post(`/school/students/${student.id}/documents`, fd, {
				headers: {
					Authorization: `Bearer ${token}`,
					"Content-Type": "multipart/form-data",
				},
			});
			setDocTitle("");
			toast.success("Document uploaded.");
			await loadDocs();
			onUpdated?.();
		} catch (err) {
			toast.error(err.response?.data?.message || "Upload failed.");
		} finally {
			setUploading(false);
		}
	};

	const toggleVerify = async (doc) => {
		try {
			await api.patch(`/school/documents/${doc.id}/verify`, {}, auth());
			await loadDocs();
			onUpdated?.();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not verify document.");
		}
	};

	const deleteDoc = async (doc) => {
		try {
			await api.delete(`/school/documents/${doc.id}`, auth());
			toast.success("Document removed.");
			await loadDocs();
			onUpdated?.();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not delete document.");
		}
	};

	const savePortalAccess = async () => {
		if (!student?.id) return;
		setSavingAccess(true);
		try {
			const res = await api.patch(
				`/school/students/${student.id}/portal-access`,
				{
					student_login_enabled: stuLoginOn,
					parent_login_enabled: parLoginOn,
					guardian_email: guardianEmail.trim() || undefined,
					student_password: stuPass.trim() || undefined,
					parent_password: parPass.trim() || undefined,
				},
				auth(),
			);
			const d = res.data?.data || {};
			const notes = [];
			if (d.student_temp_password)
				notes.push(`Student password: ${d.student_temp_password}`);
			if (d.parent_temp_password)
				notes.push(`Parent password: ${d.parent_temp_password}`);
			toast.success(
				notes.length
					? `Access updated! ${notes.join(" · ")}`
					: "Portal login access updated.",
				{ duration: notes.length ? 10000 : 3500 },
			);
			setStuPass("");
			setParPass("");
			onUpdated?.();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not update access.");
		} finally {
			setSavingAccess(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
				<div className={cn(studioMotion.hero, "shrink-0")}>
					{["#6a2ff0", "#10b981", "#ff8a1a"].map((color, i) => (
						<span
							key={color}
							aria-hidden="true"
							className={studioMotion.slat}
							style={{ "--slat": color, "--i": i }}
						/>
					))}
					<DialogHeader className="relative p-5 text-left">
						<div className="flex items-center gap-3 pr-8">
							<span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20">
								<FileText className="size-5" />
							</span>
							<div className="min-w-0">
								<DialogTitle className="truncate text-lg font-semibold text-white">
									{student?.full_name || "Student"} — Documents & Logins
								</DialogTitle>
								<DialogDescription className="text-[13px] text-[#cbc6df]">
									Index No: {student?.index_number || "—"} · Manage verified
									documents & portal login toggles.
								</DialogDescription>
							</div>
						</div>
					</DialogHeader>
				</div>
				<div className={cn(studioMotion.triLine, "shrink-0")} />

				<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
					{/* Portal Access Controls */}
					<div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4">
						<div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
							Portal Login Access
						</div>
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
								<div className="flex items-center justify-between gap-2">
									<span className="flex items-center gap-1.5 text-[12.5px] font-semibold">
										<KeyRound className="size-3.5 text-[#6a2ff0]" />
										Student Login
									</span>
									<Switch
										checked={stuLoginOn}
										onCheckedChange={setStuLoginOn}
									/>
								</div>
								<Input
									type="password"
									autoComplete="new-password"
									placeholder="Reset password (optional)"
									className="h-8 text-xs"
									value={stuPass}
									onChange={(e) => setStuPass(e.target.value)}
								/>
							</div>

							<div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
								<div className="flex items-center justify-between gap-2">
									<span className="flex items-center gap-1.5 text-[12.5px] font-semibold">
										<Users className="size-3.5 text-emerald-600" />
										Parent Login
									</span>
									<Switch
										checked={parLoginOn}
										onCheckedChange={setParLoginOn}
									/>
								</div>
								<Input
									type="email"
									placeholder="Guardian email"
									className="h-8 text-xs"
									value={guardianEmail}
									onChange={(e) => setGuardianEmail(e.target.value)}
								/>
								<Input
									type="password"
									autoComplete="new-password"
									placeholder="Reset password (optional)"
									className="h-8 text-xs"
									value={parPass}
									onChange={(e) => setParPass(e.target.value)}
								/>
							</div>
						</div>
						<div className="flex justify-end">
							<Button
								size="sm"
								disabled={savingAccess}
								onClick={savePortalAccess}
							>
								{savingAccess && <Loader2 className="size-3.5 animate-spin" />}
								Save Portal Access
							</Button>
						</div>
					</div>

					{/* Documents List & Upload */}
					<div className="flex flex-col gap-3">
						<div className="flex flex-wrap items-center gap-2">
							<Select value={docType} onValueChange={setDocType}>
								<SelectTrigger className="h-9 w-44 text-xs">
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
								className="h-9 min-w-36 flex-1 text-xs"
								placeholder="Document title (optional)"
								value={docTitle}
								onChange={(e) => setDocTitle(e.target.value)}
							/>
							<label className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6a2ff0] px-3 text-xs font-semibold text-white hover:bg-[#5a22db] cursor-pointer">
								{uploading ? (
									<Loader2 className="size-3.5 animate-spin" />
								) : (
									<Paperclip className="size-3.5" />
								)}
								Upload
								<input
									type="file"
									accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
									className="hidden"
									onChange={handleUpload}
									disabled={uploading}
								/>
							</label>
						</div>

						{loading ? (
							<div className="flex justify-center py-6">
								<Loader2 className="size-5 animate-spin text-muted-foreground" />
							</div>
						) : docs.length === 0 ? (
							<p className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
								No documents uploaded yet.
							</p>
						) : (
							<div className="flex flex-col gap-2">
								{docs.map((doc) => {
									const href = doc.file_url?.startsWith("http")
										? doc.file_url
										: `${API_ORIGIN}${doc.file_url}`;
									return (
										<div
											key={doc.id}
											className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5"
										>
											<div className="min-w-0 flex-1">
												<div className="flex items-center gap-2">
													<span className="truncate text-[13px] font-semibold">
														{doc.title}
													</span>
													<Badge variant="slate" className="text-[10px]">
														{DOC_TYPES.find((t) => t.value === doc.doc_type)
															?.label || doc.doc_type}
													</Badge>
													{doc.verified_at && (
														<Badge variant="success" className="text-[10px]">
															Verified
														</Badge>
													)}
												</div>
												<div className="text-[11px] text-muted-foreground">
													{doc.file_name}
												</div>
											</div>
											<div className="flex shrink-0 items-center gap-1">
												<Button
													size="sm"
													variant="ghost"
													className="h-8 w-8 p-0"
													title={doc.verified_at ? "Unverify" : "Mark verified"}
													onClick={() => toggleVerify(doc)}
												>
													<CheckCircle2
														className={cn(
															"size-4",
															doc.verified_at
																? "text-emerald-500"
																: "text-muted-foreground",
														)}
													/>
												</Button>
												<Button
													size="sm"
													variant="ghost"
													className="h-8 w-8 p-0"
													asChild
												>
													<a
														href={href}
														target="_blank"
														rel="noopener noreferrer"
														download
													>
														<Download className="size-4" />
													</a>
												</Button>
												<Button
													size="sm"
													variant="ghost"
													className="h-8 w-8 p-0 text-red-500"
													onClick={() => deleteDoc(doc)}
												>
													<Trash2 className="size-4" />
												</Button>
											</div>
										</div>
									);
								})}
							</div>
						)}
					</div>
				</div>

				<DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Close
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

