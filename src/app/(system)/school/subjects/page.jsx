"use client";

import { BookOpen, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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

export default function SchoolSubjectsPage() {
	const {
		auth,
		loading,
		reload,
		subjects,
		classes,
		users,
		schoolEnabled,
		canView,
		canCreate,
		canUpdate,
	} = useSchoolData();

	const [newSubject, setNewSubject] = useState({ code: "", name: "", category: "core" });
	const [assignDraft, setAssignDraft] = useState({ school_class_id: "", subject_id: "", teacher_id: "" });

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	const addSubject = async (e) => {
		e.preventDefault();
		if (!newSubject.name.trim()) return;
		await api.post("/school/subjects", newSubject, auth());
		setNewSubject({ code: "", name: "", category: "core" });
		toast.success("Subject added.");
		await reload();
	};

	const assignSubject = async (e) => {
		e.preventDefault();
		if (!assignDraft.school_class_id || !assignDraft.subject_id) return;
		await api.post(
			`/school/classes/${assignDraft.school_class_id}/subjects`,
			{ subject_id: assignDraft.subject_id, teacher_id: assignDraft.teacher_id || null },
			auth(),
		);
		toast.success("Subject & teacher assigned.");
		await reload();
	};

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Academics"
				title="Subjects & Teacher Assignments"
				subtitle="Manage the school curriculum and assign teachers to each class and subject."
				meta={`${subjects.length} subject(s)`}
				icon={BookOpen}
			/>

			{canUpdate && (
				<StudioSection index={1} title="Assign Subject & Teacher to Class" icon={Plus} tone="emerald">
					<form onSubmit={assignSubject} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-4">
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Class / Section *</Label>
							<Select value={assignDraft.school_class_id} onValueChange={(v) => setAssignDraft((p) => ({ ...p, school_class_id: v }))}>
								<SelectTrigger className="w-full"><SelectValue placeholder="Choose class..." /></SelectTrigger>
								<SelectContent searchable>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Subject *</Label>
							<Select value={assignDraft.subject_id} onValueChange={(v) => setAssignDraft((p) => ({ ...p, subject_id: v }))}>
								<SelectTrigger className="w-full"><SelectValue placeholder="Choose subject..." /></SelectTrigger>
								<SelectContent searchable>{subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.code ? `${s.code} · ` : ""}{s.name}</SelectItem>)}</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Assigned Teacher</Label>
							<Select value={assignDraft.teacher_id || "none"} onValueChange={(v) => setAssignDraft((p) => ({ ...p, teacher_id: v === "none" ? "" : v }))}>
								<SelectTrigger className="w-full"><SelectValue placeholder="Choose teacher..." /></SelectTrigger>
								<SelectContent searchable>
									<SelectItem value="none">No teacher yet</SelectItem>
									{users.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
								</SelectContent>
							</Select>
						</div>
						<Button type="submit" className="h-9">Assign Teacher</Button>
					</form>
				</StudioSection>
			)}

			<StudioSection index={2} title="Subject Catalog" icon={BookOpen} tone="amber" noPadding>
				{canCreate && (
					<form onSubmit={addSubject} className="grid grid-cols-1 items-end gap-3 border-b border-border p-4 sm:grid-cols-4">
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Subject Code</Label>
							<Input placeholder="e.g. MAT" value={newSubject.code} onChange={(e) => setNewSubject((p) => ({ ...p, code: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Subject Name *</Label>
							<Input placeholder="e.g. Mathematics" value={newSubject.name} onChange={(e) => setNewSubject((p) => ({ ...p, name: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Category</Label>
							<Select value={newSubject.category} onValueChange={(v) => setNewSubject((p) => ({ ...p, category: v }))}>
								<SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
								<SelectContent>
									<SelectItem value="core">Core</SelectItem>
									<SelectItem value="optional">Optional</SelectItem>
									<SelectItem value="stream">A/L Stream</SelectItem>
									<SelectItem value="aesthetic">Aesthetic</SelectItem>
									<SelectItem value="religion">Religion</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<Button type="submit" className="h-9"><Plus className="size-4" /> Add Subject</Button>
					</form>
				)}

				{loading ? (
					<div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-amber-500" /></div>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Code</TableHead>
								<TableHead>Subject Name</TableHead>
								<TableHead>Category</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{subjects.map((s) => (
								<TableRow key={s.id}>
									<TableCell className="font-mono text-xs">{s.code || "-"}</TableCell>
									<TableCell className="font-medium">{s.name}</TableCell>
									<TableCell><Badge variant="outline" className="capitalize text-[11px]">{s.category}</Badge></TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</StudioSection>
		</div>
	);
}

