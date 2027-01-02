"use client";

import {
	Building2,
	CalendarDays,
	Clock,
	Loader2,
	MapPin,
	Plus,
	Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const ROOM_TYPES = [
	"classroom",
	"lab",
	"hall",
	"auditorium",
	"library",
	"ground",
	"other",
];
const EVENT_CATEGORIES = [
	"academic",
	"sports",
	"exam",
	"holiday",
	"meeting",
	"cultural",
	"ceremony",
	"other",
];

export function SchoolFacilitiesTab({
	auth,
	token,
	years,
	grades,
	canCreate,
	canDelete,
}) {
	const confirm = useConfirm();
	const [rooms, setRooms] = useState([]);
	const [bookings, setBookings] = useState([]);
	const [events, setEvents] = useState([]);
	const [loading, setLoading] = useState(true);

	const [newRoom, setNewRoom] = useState({
		code: "",
		name: "",
		room_type: "classroom",
		building: "",
		capacity: 40,
		facilities: "",
	});
	const [newBooking, setNewBooking] = useState({
		room_id: "",
		title: "",
		start_at: "",
		end_at: "",
	});
	const [newEvent, setNewEvent] = useState({
		title: "",
		category: "academic",
		start_at: "",
		end_at: "",
		room_id: "",
		target_scope: "all",
		target_grade_id: "",
		academic_year_id: "",
	});

	const loadAll = useCallback(async () => {
		if (!token) return;
		setLoading(true);
		try {
			const [rRes, bRes, eRes] = await Promise.all([
				api.get("/school/rooms", auth()),
				api.get("/school/room-bookings", auth()),
				api.get("/school/events", auth()),
			]);
			const rList = rRes.data?.data?.data || [];
			setRooms(rList);
			setBookings(bRes.data?.data?.data || []);
			setEvents(eRes.data?.data?.data || []);
			setNewBooking((p) => ({ ...p, room_id: p.room_id || rList[0]?.id || "" }));
		} catch {
			toast.error("Could not load rooms & events.");
		} finally {
			setLoading(false);
		}
	}, [token, auth]);

	useEffect(() => {
		loadAll();
	}, [loadAll]);

	const addRoom = async (e) => {
		e.preventDefault();
		if (!newRoom.name.trim()) return;
		try {
			await api.post("/school/rooms", newRoom, auth());
			setNewRoom({
				code: "",
				name: "",
				room_type: "classroom",
				building: "",
				capacity: 40,
				facilities: "",
			});
			toast.success("Room / Hall added.");
			await loadAll();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not add room.");
		}
	};

	const removeRoom = async (room) => {
		const ok = await confirm({
			title: `Delete "${room.name}"?`,
			description: "This also removes bookings linked to this room/hall.",
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/rooms/${room.id}`, auth());
		toast.success("Room deleted.");
		await loadAll();
	};

	const addBooking = async (e) => {
		e.preventDefault();
		if (!newBooking.room_id || !newBooking.title.trim() || !newBooking.start_at || !newBooking.end_at) {
			toast.error("Select room, title, start & end time.");
			return;
		}
		try {
			await api.post("/school/room-bookings", newBooking, auth());
			setNewBooking((p) => ({ ...p, title: "", start_at: "", end_at: "" }));
			toast.success("Hall/Room booked with zero conflicts.");
			await loadAll();
		} catch (err) {
			toast.error(err.response?.data?.message || "Booking conflict.");
		}
	};

	const removeBooking = async (b) => {
		const ok = await confirm({
			title: `Cancel booking "${b.title}"?`,
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/room-bookings/${b.id}`, auth());
		toast.success("Booking removed.");
		await loadAll();
	};

	const addEvent = async (e) => {
		e.preventDefault();
		if (!newEvent.title.trim() || !newEvent.start_at) return;
		try {
			await api.post(
				"/school/events",
				{
					...newEvent,
					room_id: newEvent.room_id || null,
					target_grade_id:
						newEvent.target_scope === "grade" && newEvent.target_grade_id
							? newEvent.target_grade_id
							: null,
					academic_year_id: newEvent.academic_year_id || years[0]?.id || null,
				},
				auth(),
			);
			setNewEvent((p) => ({ ...p, title: "", start_at: "", end_at: "" }));
			toast.success("School event scheduled.");
			await loadAll();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not add event.");
		}
	};

	const removeEvent = async (ev) => {
		const ok = await confirm({
			title: `Delete event "${ev.title}"?`,
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/events/${ev.id}`, auth());
		toast.success("Event deleted.");
		await loadAll();
	};

	if (loading) {
		return (
			<div className="flex justify-center py-12">
				<Loader2 className="size-6 animate-spin text-emerald-500" />
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-5">
			{/* Rooms & Halls */}
			<StudioSection
				index={1}
				title="Classrooms, Labs & Halls"
				description="Manage room inventory, seating capacities, and facilities (Projector, AC, Sound System)."
				icon={Building2}
				tone="sky"
			>
				{canCreate && (
					<form
						onSubmit={addRoom}
						className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-6"
					>
						<Input
							placeholder="Code (e.g. H-01)"
							value={newRoom.code}
							onChange={(e) =>
								setNewRoom((p) => ({ ...p, code: e.target.value }))
							}
						/>
						<Input
							placeholder="Room / Hall name *"
							className="sm:col-span-2"
							value={newRoom.name}
							onChange={(e) =>
								setNewRoom((p) => ({ ...p, name: e.target.value }))
							}
						/>
						<Select
							value={newRoom.room_type}
							onValueChange={(v) =>
								setNewRoom((p) => ({ ...p, room_type: v }))
							}
						>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{ROOM_TYPES.map((rt) => (
									<SelectItem key={rt} value={rt} className="capitalize">
										{rt}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Input
							type="number"
							min="1"
							placeholder="Capacity"
							value={newRoom.capacity}
							onChange={(e) =>
								setNewRoom((p) => ({ ...p, capacity: e.target.value }))
							}
						/>
						<Button type="submit">
							<Plus className="size-4" /> Add Room
						</Button>
					</form>
				)}

				{rooms.length === 0 ? (
					<p className="py-6 text-center text-sm text-muted-foreground">
						No classrooms or halls added yet.
					</p>
				) : (
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{rooms.map((r) => (
							<div
								key={r.id}
								className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-sky-500/40"
							>
								<div className="flex items-start justify-between gap-2">
									<div>
										<div className="flex items-center gap-2">
											<span className="font-semibold text-sm">{r.name}</span>
											{r.code && (
												<Badge variant="outline" className="font-mono text-[10px]">
													{r.code}
												</Badge>
											)}
										</div>
										<div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
											<span className="capitalize">{r.room_type}</span>
											<span>·</span>
											<span className="tabular-nums">{r.capacity} seats</span>
										</div>
									</div>
									{canDelete && (
										<Button
											size="icon"
											variant="ghost"
											className="size-7 text-rose-500"
											onClick={() => removeRoom(r)}
										>
											<Trash2 className="size-3.5" />
										</Button>
									)}
								</div>
								{Array.isArray(r.facilities) && r.facilities.length > 0 && (
									<div className="flex flex-wrap gap-1">
										{r.facilities.map((f) => (
											<Badge
												key={f}
												variant="secondary"
												className="text-[10px]"
											>
												{f}
											</Badge>
										))}
									</div>
								)}
							</div>
						))}
					</div>
				)}
			</StudioSection>

			{/* Conflict-checked Hall Bookings */}
			<StudioSection
				index={2}
				title="Hall & Lab Bookings (Conflict-Checked)"
				description="Automatically blocks double-booking overlapping time slots for the same room or auditorium."
				icon={Clock}
				tone="amber"
				noPadding
			>
				{canCreate && rooms.length > 0 && (
					<form
						onSubmit={addBooking}
						className="grid grid-cols-1 gap-2.5 border-b border-border p-4 sm:grid-cols-5"
					>
						<Select
							value={newBooking.room_id}
							onValueChange={(v) =>
								setNewBooking((p) => ({ ...p, room_id: v }))
							}
						>
							<SelectTrigger>
								<SelectValue placeholder="Room/Hall" />
							</SelectTrigger>
							<SelectContent>
								{rooms.map((r) => (
									<SelectItem key={r.id} value={r.id}>
										{r.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Input
							placeholder="Purpose / title *"
							value={newBooking.title}
							onChange={(e) =>
								setNewBooking((p) => ({ ...p, title: e.target.value }))
							}
						/>
						<Input
							type="datetime-local"
							value={newBooking.start_at}
							onChange={(e) =>
								setNewBooking((p) => ({ ...p, start_at: e.target.value }))
							}
						/>
						<Input
							type="datetime-local"
							value={newBooking.end_at}
							onChange={(e) =>
								setNewBooking((p) => ({ ...p, end_at: e.target.value }))
							}
						/>
						<Button type="submit">
							<Plus className="size-4" /> Book Room
						</Button>
					</form>
				)}

				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Room / Hall</TableHead>
							<TableHead>Title</TableHead>
							<TableHead>Start</TableHead>
							<TableHead>End</TableHead>
							<TableHead>Status</TableHead>
							<TableHead className="w-14" />
						</TableRow>
					</TableHeader>
					<TableBody>
						{bookings.length === 0 ? (
							<TableRow>
								<TableCell
									colSpan={6}
									className="py-8 text-center text-sm text-muted-foreground"
								>
									No bookings scheduled yet.
								</TableCell>
							</TableRow>
						) : (
							bookings.map((b) => (
								<TableRow key={b.id}>
									<TableCell className="font-medium">{b.room?.name}</TableCell>
									<TableCell>{b.title}</TableCell>
									<TableCell className="tabular-nums text-xs">
										{new Date(b.start_at).toLocaleString()}
									</TableCell>
									<TableCell className="tabular-nums text-xs">
										{new Date(b.end_at).toLocaleString()}
									</TableCell>
									<TableCell>
										<Badge variant="outline" className="capitalize">
											{b.status}
										</Badge>
									</TableCell>
									<TableCell>
										{canDelete && (
											<Button
												size="icon"
												variant="ghost"
												className="size-7 text-rose-500"
												onClick={() => removeBooking(b)}
											>
												<Trash2 className="size-3.5" />
											</Button>
										)}
									</TableCell>
								</TableRow>
							))
						)}
					</TableBody>
				</Table>
			</StudioSection>

			{/* School Events & Calendar */}
			<StudioSection
				index={3}
				title="School Events & Calendar"
				description="Sports meets, prize givings, parent meetings, exam schedules, and school holidays."
				icon={CalendarDays}
				tone="emerald"
				noPadding
			>
				{canCreate && (
					<form
						onSubmit={addEvent}
						className="grid grid-cols-1 gap-2.5 border-b border-border p-4 sm:grid-cols-6"
					>
						<Input
							placeholder="Event title *"
							className="sm:col-span-2"
							value={newEvent.title}
							onChange={(e) =>
								setNewEvent((p) => ({ ...p, title: e.target.value }))
							}
						/>
						<Select
							value={newEvent.category}
							onValueChange={(v) =>
								setNewEvent((p) => ({ ...p, category: v }))
							}
						>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{EVENT_CATEGORIES.map((c) => (
									<SelectItem key={c} value={c} className="capitalize">
										{c}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Input
							type="datetime-local"
							value={newEvent.start_at}
							onChange={(e) =>
								setNewEvent((p) => ({ ...p, start_at: e.target.value }))
							}
						/>
						<Select
							value={newEvent.target_scope}
							onValueChange={(v) =>
								setNewEvent((p) => ({ ...p, target_scope: v }))
							}
						>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">Whole School</SelectItem>
								<SelectItem value="grade">Specific Grade</SelectItem>
								<SelectItem value="staff">Staff Only</SelectItem>
								<SelectItem value="parents">Parents</SelectItem>
							</SelectContent>
						</Select>
						<Button type="submit">
							<Plus className="size-4" /> Add Event
						</Button>
						{newEvent.target_scope === "grade" && (
							<Select
								value={newEvent.target_grade_id}
								onValueChange={(v) =>
									setNewEvent((p) => ({ ...p, target_grade_id: v }))
								}
							>
								<SelectTrigger className="sm:col-span-2">
									<SelectValue placeholder="Choose grade..." />
								</SelectTrigger>
								<SelectContent>
									{grades.map((g) => (
										<SelectItem key={g.id} value={g.id}>
											{g.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						)}
					</form>
				)}

				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Event</TableHead>
							<TableHead>Category</TableHead>
							<TableHead>Date &amp; Time</TableHead>
							<TableHead>Venue</TableHead>
							<TableHead>Audience</TableHead>
							<TableHead className="w-14" />
						</TableRow>
					</TableHeader>
					<TableBody>
						{events.length === 0 ? (
							<TableRow>
								<TableCell
									colSpan={6}
									className="py-8 text-center text-sm text-muted-foreground"
								>
									No school events scheduled yet.
								</TableCell>
							</TableRow>
						) : (
							events.map((ev) => (
								<TableRow key={ev.id}>
									<TableCell className="font-medium">{ev.title}</TableCell>
									<TableCell>
										<Badge variant="outline" className="capitalize">
											{ev.category}
										</Badge>
									</TableCell>
									<TableCell className="tabular-nums text-xs">
										{new Date(ev.start_at).toLocaleString()}
									</TableCell>
									<TableCell className="text-xs text-muted-foreground">
										<span className="inline-flex items-center gap-1">
											<MapPin className="size-3" />
											{ev.room?.name || ev.location_text || "Main Campus"}
										</span>
									</TableCell>
									<TableCell className="capitalize text-xs">
										{ev.target_scope}
										{ev.target_grade?.name ? ` · ${ev.target_grade.name}` : ""}
									</TableCell>
									<TableCell>
										{canDelete && (
											<Button
												size="icon"
												variant="ghost"
												className="size-7 text-rose-500"
												onClick={() => removeEvent(ev)}
											>
												<Trash2 className="size-3.5" />
											</Button>
										)}
									</TableCell>
								</TableRow>
							))
						)}
					</TableBody>
				</Table>
			</StudioSection>
		</div>
	);
}

