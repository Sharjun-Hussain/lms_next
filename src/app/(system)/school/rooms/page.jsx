"use client";

import { Building2, Clock, Loader2, Plus, Trash2 } from "lucide-react";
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

const ROOM_TYPES = ["classroom", "lab", "hall", "auditorium", "library", "ground", "other"];

export default function SchoolRoomsPage() {
	const confirm = useConfirm();
	const { token, auth, schoolEnabled, canView, canCreate, canDelete } = useSchoolData();
	const [rooms, setRooms] = useState([]);
	const [bookings, setBookings] = useState([]);
	const [loading, setLoading] = useState(true);
	const [newRoom, setNewRoom] = useState({ code: "", name: "", room_type: "classroom", capacity: 40 });
	const [newBooking, setNewBooking] = useState({ room_id: "", title: "", start_at: "", end_at: "" });

	const load = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const [rRes, bRes] = await Promise.all([
				api.get("/school/rooms", auth()),
				api.get("/school/room-bookings", auth()),
			]);
			const rList = rRes.data?.data?.data || [];
			setRooms(rList);
			setBookings(bRes.data?.data?.data || []);
			setNewBooking((p) => ({ ...p, room_id: p.room_id || rList[0]?.id || "" }));
		} finally {
			setLoading(false);
		}
	}, [token, canView, auth]);

	useEffect(() => {
		load();
	}, [load]);

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	const addRoom = async (e) => {
		e.preventDefault();
		if (!newRoom.name.trim()) return;
		await api.post("/school/rooms", newRoom, auth());
		setNewRoom({ code: "", name: "", room_type: "classroom", capacity: 40 });
		toast.success("Room / Hall added.");
		await load();
	};

	const removeRoom = async (r) => {
		const ok = await confirm({ title: `Delete "${r.name}"?`, confirmLabel: "Delete" });
		if (!ok) return;
		await api.delete(`/school/rooms/${r.id}`, auth());
		toast.success("Room deleted.");
		await load();
	};

	const addBooking = async (e) => {
		e.preventDefault();
		try {
			await api.post("/school/room-bookings", newBooking, auth());
			setNewBooking((p) => ({ ...p, title: "", start_at: "", end_at: "" }));
			toast.success("Booking confirmed.");
			await load();
		} catch (err) {
			toast.error(err.response?.data?.message || "Booking conflict.");
		}
	};

	const removeBooking = async (b) => {
		const ok = await confirm({ title: `Cancel "${b.title}"?`, confirmLabel: "Delete" });
		if (!ok) return;
		await api.delete(`/school/room-bookings/${b.id}`, auth());
		toast.success("Booking removed.");
		await load();
	};

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Facilities & Events"
				title="Classrooms, Labs & Halls"
				subtitle="Manage school room inventory, capacities, and conflict-checked hall bookings."
				meta={`${rooms.length} room(s) · ${bookings.length} booking(s)`}
				icon={Building2}
			/>

			<StudioSection index={1} title="Room Inventory" icon={Building2} tone="sky">
				{canCreate && (
					<form onSubmit={addRoom} className="mb-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-6">
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Room Code</Label>
							<Input placeholder="e.g. H-01" value={newRoom.code} onChange={(e) => setNewRoom((p) => ({ ...p, code: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5 sm:col-span-2">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Room / Hall Name *</Label>
							<Input placeholder="e.g. Main Auditorium" value={newRoom.name} onChange={(e) => setNewRoom((p) => ({ ...p, name: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Type</Label>
							<Select value={newRoom.room_type} onValueChange={(v) => setNewRoom((p) => ({ ...p, room_type: v }))}>
								<SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
								<SelectContent>{ROOM_TYPES.map((rt) => <SelectItem key={rt} value={rt} className="capitalize">{rt}</SelectItem>)}</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Capacity (Seats)</Label>
							<Input type="number" min="1" value={newRoom.capacity} onChange={(e) => setNewRoom((p) => ({ ...p, capacity: e.target.value }))} />
						</div>
						<Button type="submit" className="h-9"><Plus className="size-4" /> Add Room</Button>
					</form>
				)}
				{loading ? (
					<div className="flex justify-center py-8"><Loader2 className="size-5 animate-spin text-sky-500" /></div>
				) : (
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{rooms.map((r) => (
							<div key={r.id} className="flex items-start justify-between rounded-xl border border-border bg-card p-3.5">
								<div>
									<div className="font-semibold text-sm">{r.name} {r.code ? <span className="font-mono text-xs text-muted-foreground">({r.code})</span> : null}</div>
									<div className="mt-0.5 capitalize text-xs text-muted-foreground">{r.room_type} · {r.capacity} seats</div>
								</div>
								{canDelete && <Button size="icon" variant="ghost" className="size-7 text-rose-500" onClick={() => removeRoom(r)}><Trash2 className="size-3.5" /></Button>}
							</div>
						))}
					</div>
				)}
			</StudioSection>

			<StudioSection index={2} title="Hall Bookings (Conflict-Checked)" icon={Clock} tone="amber" noPadding>
				{canCreate && rooms.length > 0 && (
					<form onSubmit={addBooking} className="grid grid-cols-1 items-end gap-3 border-b border-border p-4 sm:grid-cols-5">
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Room / Hall *</Label>
							<Select value={newBooking.room_id} onValueChange={(v) => setNewBooking((p) => ({ ...p, room_id: v }))}>
								<SelectTrigger className="w-full"><SelectValue placeholder="Choose room" /></SelectTrigger>
								<SelectContent searchable>{rooms.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Booking Purpose *</Label>
							<Input placeholder="e.g. Science Club Meeting" value={newBooking.title} onChange={(e) => setNewBooking((p) => ({ ...p, title: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">Start Date &amp; Time *</Label>
							<Input type="datetime-local" value={newBooking.start_at} onChange={(e) => setNewBooking((p) => ({ ...p, start_at: e.target.value }))} />
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">End Date &amp; Time *</Label>
							<Input type="datetime-local" value={newBooking.end_at} onChange={(e) => setNewBooking((p) => ({ ...p, end_at: e.target.value }))} />
						</div>
						<Button type="submit" className="h-9"><Plus className="size-4" /> Book Room</Button>
					</form>
				)}
				<Table>
					<TableHeader><TableRow><TableHead>Room</TableHead><TableHead>Title</TableHead><TableHead>Start</TableHead><TableHead>End</TableHead><TableHead>Status</TableHead><TableHead className="w-12" /></TableRow></TableHeader>
					<TableBody>
						{bookings.map((b) => (
							<TableRow key={b.id}>
								<TableCell className="font-medium">{b.room?.name}</TableCell>
								<TableCell>{b.title}</TableCell>
								<TableCell className="tabular-nums text-xs">{new Date(b.start_at).toLocaleString()}</TableCell>
								<TableCell className="tabular-nums text-xs">{new Date(b.end_at).toLocaleString()}</TableCell>
								<TableCell><Badge variant="outline" className="capitalize">{b.status}</Badge></TableCell>
								<TableCell>{canDelete && <Button size="icon" variant="ghost" className="size-7 text-rose-500" onClick={() => removeBooking(b)}><Trash2 className="size-3.5" /></Button>}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</StudioSection>
		</div>
	);
}

