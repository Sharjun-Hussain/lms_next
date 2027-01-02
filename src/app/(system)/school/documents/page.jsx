"use client";

import {
	CheckCircle2,
	Download,
	FolderOpen,
	Loader2,
	Search,
	Trash2,
} from "lucide-react";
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
import { safeMediaUrl } from "@/lib/safe-url";

const DOC_TYPES = [
	"birth_certificate",
	"leaving_certificate",
	"student_nic",
	"parent_nic",
	"photo",
	"medical",
	"transfer_letter",
	"other",
];

export default function SchoolDocumentsPage() {
	const confirm = useConfirm();
	const { token, auth, schoolEnabled, canView, canUpdate, canDelete } =
		useSchoolData();
	const [docs, setDocs] = useState([]);
	const [stats, setStats] = useState({
		total: 0,
		verified: 0,
		pending: 0,
		missing_birth_cert: 0,
	});
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");
	const [docType, setDocType] = useState("all");
	const [verifiedFilter, setVerifiedFilter] = useState("all");
	const [selected, setSelected] = useState([]);

	const load = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const params = new URLSearchParams();
			if (search.trim()) params.set("search", search.trim());
			if (docType !== "all") params.set("doc_type", docType);
			if (verifiedFilter !== "all") params.set("verified", verifiedFilter);
			const res = await api.get(`/school/documents?${params.toString()}`, auth());
			setDocs(res.data?.data?.data || []);
			if (res.data?.data?.stats) setStats(res.data.data.stats);
		} catch {
			toast.error("Could not load school documents.");
		} finally {
			setLoading(false);
		}
	}, [token, canView, search, docType, verifiedFilter, auth]);

	useEffect(() => {
		const t = setTimeout(load, 200);
		return () => clearTimeout(t);
	}, [load]);

	if (!schoolEnabled) {
		return <AccessDenied message="School Management is only enabled for School organizations." />;
	}
	if (!canView) {
		return <AccessDenied message="You do not have permission to view documents." />;
	}

	const bulkVerify = async () => {
		if (!selected.length) return;
		try {
			const res = await api.post(
				"/school/documents/bulk-verify",
				{ doc_ids: selected },
				auth(),
			);
			toast.success(res.data?.message || "Documents verified.");
			setSelected([]);
			await load();
		} catch {
			toast.error("Bulk verify failed.");
		}
	};

	const removeDoc = async (doc) => {
		const ok = await confirm({
			title: `Delete "${doc.title}"?`,
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/documents/${doc.id}`, auth());
		toast.success("Document deleted.");
		await load();
	};

	const toggleOne = (id) => {
		setSelected((prev) =>
			prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
		);
	};

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Documents"
				title="Central Document Center"
				subtitle="Browse, search, audit missing birth certificates, and bulk-verify all uploaded student documents."
				meta={`${stats.total} files · ${stats.pending} pending review`}
				icon={FolderOpen}
			/>

			<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				{[
					["Total Files", stats.total],
					["Verified", stats.verified],
					["Pending Review", stats.pending],
					["Missing Birth Cert", stats.missing_birth_cert],
				].map(([label, val]) => (
					<div key={label} className="rounded-xl border border-border bg-card p-4">
						<div className="text-xs text-muted-foreground">{label}</div>
						<div className="mt-1 text-2xl font-bold tabular-nums">{val}</div>
					</div>
				))}
			</div>

			<StudioSection
				index={1}
				title="All Student Documents"
				icon={FolderOpen}
				tone="sky"
				noPadding
			>
				<div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
					<div className="min-w-52 flex-1 space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">Search Student / Index No</Label>
						<div className="relative">
							<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
							<Input
								className="h-9 pl-9"
								placeholder="Search student name or index number..."
								value={search}
								onChange={(e) => setSearch(e.target.value)}
							/>
						</div>
					</div>
					<div className="space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">Document Type</Label>
						<Select value={docType} onValueChange={setDocType}>
							<SelectTrigger className="h-9 w-44">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All types</SelectItem>
								{DOC_TYPES.map((dt) => (
									<SelectItem key={dt} value={dt} className="capitalize">
										{dt.replace(/_/g, " ")}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="space-y-1.5">
						<Label className="whitespace-nowrap text-xs text-muted-foreground">Verification Status</Label>
						<Select value={verifiedFilter} onValueChange={setVerifiedFilter}>
							<SelectTrigger className="h-9 w-36">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All statuses</SelectItem>
								<SelectItem value="verified">Verified</SelectItem>
								<SelectItem value="pending">Pending</SelectItem>
							</SelectContent>
						</Select>
					</div>
					{canUpdate && selected.length > 0 && (
						<Button size="sm" className="h-9" onClick={bulkVerify}>
							<CheckCircle2 className="size-3.5" /> Verify ({selected.length})
						</Button>
					)}
				</div>

				{loading ? (
					<div className="flex justify-center py-12">
						<Loader2 className="size-5 animate-spin text-sky-500" />
					</div>
				) : docs.length === 0 ? (
					<div className="py-12 text-center text-sm text-muted-foreground">
						No documents found.
					</div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-10" />
								<TableHead>Student</TableHead>
								<TableHead>Title</TableHead>
								<TableHead>Type</TableHead>
								<TableHead>Verification</TableHead>
								<TableHead className="w-28 text-right">Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{docs.map((d) => {
								const href = safeMediaUrl(d.file_url);
								return (
									<TableRow key={d.id}>
										<TableCell>
											{!d.verified_at && (
												<Checkbox
													checked={selected.includes(d.id)}
													onCheckedChange={() => toggleOne(d.id)}
												/>
											)}
										</TableCell>
										<TableCell>
											<div className="font-medium">{d.student?.full_name}</div>
											<div className="font-mono text-xs text-muted-foreground">
												{d.student?.index_number || d.student?.enrollment_no}
											</div>
										</TableCell>
										<TableCell className="text-sm">{d.title}</TableCell>
										<TableCell>
											<Badge variant="outline" className="capitalize text-[10px]">
												{d.doc_type.replace(/_/g, " ")}
											</Badge>
										</TableCell>
										<TableCell>
											{d.verified_at ? (
												<Badge className="bg-emerald-500/15 text-emerald-600 text-[10px]">
													Verified
												</Badge>
											) : (
												<Badge className="bg-amber-500/15 text-amber-600 text-[10px]">
													Pending
												</Badge>
											)}
										</TableCell>
										<TableCell className="text-right">
											<div className="flex justify-end gap-1">
												{href && (
													<Button size="icon" variant="ghost" className="size-8" asChild>
														<a href={href} target="_blank" rel="noopener noreferrer">
															<Download className="size-3.5" />
														</a>
													</Button>
												)}
												{canDelete && (
													<Button
														size="icon"
														variant="ghost"
														className="size-8 text-rose-500"
														onClick={() => removeDoc(d)}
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
		</div>
	);
}
