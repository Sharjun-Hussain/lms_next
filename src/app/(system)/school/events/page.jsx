"use client";

import { CalendarDays, Loader2, MapPin, Plus, Trash2 } from "lucide-react";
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

const CATEGORIES = ["academic", "sports", "exam", "holiday", "meeting", "cultural", "ceremony", "other"];

export default function SchoolEventsPage() {
	const confirm = useConfirm();
	const { token, auth, schoolEnabled, canView, canCreate, canDelete, years, grades } = useSchoolData();
	const [events, setEvents] = useState([]);
	const [loading, setLoading] = useState(true);
	const [draft, setDraft] = useState({ title: "", category: "academic", start_at: "", target_scope: "all", target_grade_id: "", location_text: "" });

	const load = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const res = await api.get("/school/events", auth());
			setEvents(res.data?.data?.data || []);
		} finally {
			setLoading(false);
		}
	}, [token, canView, auth]);

	useEffect(() => {
		load();
	}, [load]);

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	const addEvent = async (e) => {
		e.preventDefault();
		if (!draft.title.trim() || !draft.start_at) return;
		await api.post(
			"/school/events",
			{
				...draft,
				academic_year_id: years[0]?.id || null,
				target_grade_id: draft.target_scope === "grade" && draft.target_grade_id ? draft.target_grade_id : null,
			},
			auth(),
		);
		setDraft({ title: "", category: "academic", start_at: "", target_scope: "all", target_grade_id: "", location_text: "" });
		toast.success("School event scheduled.");
		await load();
	};

	const removeEvent = async (ev) => {
		const ok = await confirm({ title: `Delete event "${ev.title}"?`, confirmLabel: "Delete" });
		if (!ok) return;
		await api.delete(`/school/events/${ev.id}`, auth());
		toast.success("Event deleted.");
		await load();
	};

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Facilities & Events"
				title="Events & School Calendar"
				subtitle="Sports meets, prize givings, parent-teacher meetings, cultural days, and holidays."
				meta={`${events.length} event(s)`}
				icon={CalendarDays}
			/>

			<StudioSection index={1} title="Scheduled Events" icon={CalendarDays} tone="emerald" noPadding>
				{canCreate && (
					<form onSubmit={addEvent} className="grid grid-cols-1 items-end gap-3 border-b border-border p-4 sm:grid-cols-6">
						<div className="min-w-0 space-y-1.5 sm:col-span-2">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Event Title *</Label>
							<Input placeholder="e.g. Annual Sports Meet" value={draft.title} onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Category</Label>
							<Select value={draft.category} onValueChange={(v) => setDraft((p) => ({ ...p, category: v }))}>
								<SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
								<SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Start Date &amp; Time *</Label>
							<Input type="datetime-local" value={draft.start_at} onChange={(e) => setDraft((p) => ({ ...p, start_at: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Audience</Label>
							<Select value={draft.target_scope} onValueChange={(v) => setDraft((p) => ({ ...p, target_scope: v }))}>
								<SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Whole School</SelectItem>
									<SelectItem value="grade">Specific Grade</SelectItem>
									<SelectItem value="staff">Staff</SelectItem>
									<SelectItem value="parents">Parents</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<Button type="submit" className="h-9"><Plus className="size-4" /> Add Event</Button>
						{draft.target_scope === "grade" && (
							<div className="min-w-0 space-y-1.5 sm:col-span-2">
								<Label className="whitespace-nowrap text-xs text-muted-foreground">Target Grade</Label>
								<Select value={draft.target_grade_id} onValueChange={(v) => setDraft((p) => ({ ...p, target_grade_id: v }))}>
									<SelectTrigger className="w-full"><SelectValue placeholder="Choose grade..." /></SelectTrigger>
									<SelectContent searchable>{grades.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent>
								</Select>
							</div>
						)}
					</form>
				)}

				{loading ? (
					<div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-emerald-500" /></div>
				) : (
					<Table>
						<TableHeader><TableRow><TableHead>Event</TableHead><TableHead>Category</TableHead><TableHead>Date &amp; Time</TableHead><TableHead>Venue</TableHead><TableHead>Audience</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
						<TableBody>
							{events.length === 0 ? (
								<TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No events scheduled yet.</TableCell></TableRow>
							) : (
								events.map((ev) => (
									<TableRow key={ev.id}>
										<TableCell className="font-medium">{ev.title}</TableCell>
										<TableCell><Badge variant="outline" className="capitalize">{ev.category}</Badge></TableCell>
										<TableCell className="tabular-nums text-xs">{new Date(ev.start_at).toLocaleString()}</TableCell>
										<TableCell className="text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><MapPin className="size-3" />{ev.room?.name || ev.location_text || "Main School"}</span></TableCell>
										<TableCell className="capitalize text-xs">{ev.target_scope}{ev.target_grade?.name ? ` · ${ev.target_grade.name}` : ""}</TableCell>
										<TableCell>{canDelete && <Button size="icon" variant="ghost" className="size-7 text-rose-500" onClick={() => removeEvent(ev)}><Trash2 className="size-3.5" /></Button>}</TableCell>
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

