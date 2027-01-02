"use client";

import {
	Crown,
	History,
	Loader2,
	Music,
	Plus,
	Save,
	Star,
	Trash2,
	Trophy,
	Upload,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import {
	StudioHeroBanner,
	StudioSection,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { SchoolAnthemPlayer } from "@/components/school/SchoolAnthemPlayer";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/axios";

const TIER_LABELS = {
	1: "Tier 1 · Principal",
	2: "Tier 2 · Deputy / Vice Principal",
	3: "Tier 3 · Sectional Head",
	4: "Tier 4 · Head of Department / Prefect",
};

const CATEGORIES = [
	"founding",
	"academic",
	"sports",
	"arts",
	"infrastructure",
	"award",
	"community",
	"other",
];

export default function SchoolHeritagePage() {
	const confirm = useConfirm();
	const { token, auth, schoolEnabled, canView, canManage } = useSchoolData();

	const [loading, setLoading] = useState(true);
	const [savingProfile, setSavingProfile] = useState(false);
	const [uploadingAnthem, setUploadingAnthem] = useState(false);

	const [profile, setProfile] = useState({
		motto: "",
		founded_year: "",
		history_summary: "",
		anthem_title: "School Anthem",
		anthem_lyrics: "",
		anthem_audio_url: "",
		anthem_file_name: "",
	});
	const [leadership, setLeadership] = useState([]);
	const [history, setHistory] = useState([]);
	const [achievements, setAchievements] = useState([]);

	const [leaderDraft, setLeaderDraft] = useState({
		full_name: "",
		role_title: "Principal",
		tier_level: "1",
		term_start: "",
		term_end: "",
		is_current: true,
		qualifications: "",
	});

	const [mileDraft, setMileDraft] = useState({
		record_type: "achievement",
		year_label: String(new Date().getFullYear()),
		title: "",
		category: "academic",
		description: "",
		is_featured: true,
	});

	const load = useCallback(async () => {
		if (!token || !canView) {
			setLoading(false);
			return;
		}
		setLoading(true);
		try {
			const res = await api.get("/school/heritage", auth());
			const d = res.data?.data || {};
			if (d.profile) setProfile(d.profile);
			setLeadership(d.leadership || []);
			setHistory(d.history || []);
			setAchievements(d.achievements || []);
		} catch {
			toast.error("Could not load school heritage.");
		} finally {
			setLoading(false);
		}
	}, [token, canView, auth]);

	useEffect(() => {
		load();
	}, [load]);

	if (!schoolEnabled) return <AccessDenied message="School Management is disabled." />;
	if (!canView) return <AccessDenied message="You do not have permission." />;

	const saveProfile = async (e) => {
		e.preventDefault();
		setSavingProfile(true);
		try {
			const res = await api.put("/school/heritage/profile", profile, auth());
			if (res.data?.data) setProfile(res.data.data);
			toast.success("School identity & anthem info saved.");
		} catch {
			toast.error("Could not save school profile.");
		} finally {
			setSavingProfile(false);
		}
	};

	const uploadAnthemFile = async (file) => {
		if (!file) return;
		setUploadingAnthem(true);
		try {
			const fd = new FormData();
			fd.append("file", file);
			fd.append("anthem_title", profile.anthem_title || "School Anthem");
			const res = await api.post("/school/heritage/anthem", fd, auth());
			if (res.data?.data) setProfile(res.data.data);
			toast.success("School anthem uploaded!");
		} catch (err) {
			toast.error(err.response?.data?.message || "Anthem upload failed.");
		} finally {
			setUploadingAnthem(false);
		}
	};

	const removeAnthem = async () => {
		const ok = await confirm({
			title: "Remove uploaded school anthem?",
			confirmLabel: "Remove",
		});
		if (!ok) return;
		const res = await api.delete("/school/heritage/anthem", auth());
		if (res.data?.data) setProfile(res.data.data);
		toast.success("Anthem removed.");
	};

	const addLeader = async (e) => {
		e.preventDefault();
		if (!leaderDraft.full_name.trim()) return;
		try {
			await api.post(
				"/school/heritage/leadership",
				{ ...leaderDraft, tier_level: Number(leaderDraft.tier_level) },
				auth(),
			);
			setLeaderDraft({
				full_name: "",
				role_title: "Principal",
				tier_level: "1",
				term_start: "",
				term_end: "",
				is_current: true,
				qualifications: "",
			});
			toast.success("Leadership member added.");
			await load();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not add entry.");
		}
	};

	const deleteLeader = async (item) => {
		const ok = await confirm({
			title: `Remove "${item.full_name}"?`,
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/heritage/leadership/${item.id}`, auth());
		toast.success("Entry removed.");
		await load();
	};

	const addMilestone = async (e) => {
		e.preventDefault();
		if (!mileDraft.title.trim() || !mileDraft.year_label.trim()) return;
		try {
			await api.post("/school/heritage/milestones", mileDraft, auth());
			setMileDraft((p) => ({ ...p, title: "", description: "" }));
			toast.success(
				mileDraft.record_type === "history"
					? "History milestone added."
					: "Achievement added.",
			);
			await load();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not add record.");
		}
	};

	const deleteMilestone = async (m) => {
		const ok = await confirm({
			title: `Delete "${m.title}"?`,
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/heritage/milestones/${m.id}`, auth());
		toast.success("Record deleted.");
		await load();
	};

	const toggleFeatured = async (m) => {
		await api.patch(
			`/school/heritage/milestones/${m.id}`,
			{ is_featured: !m.is_featured },
			auth(),
		);
		await load();
	};

	const currentLeaders = leadership.filter((l) => l.is_current);
	const pastLeaders = leadership.filter((l) => !l.is_current);

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow="School · Heritage & Pride"
				title="Leadership, Heritage & Anthem"
				subtitle="Showcase the Principal hierarchy, school history timeline, achievements, motto, and playable School Anthem on the Dashboard."
				meta={`${leadership.length} leaders · ${history.length} milestones · ${achievements.length} achievements`}
				icon={Crown}
			/>

			{loading ? (
				<div className="flex justify-center py-12">
					<Loader2 className="size-6 animate-spin text-emerald-500" />
				</div>
			) : (
				<>
					{/* 1. School Identity & Anthem Studio */}
					<StudioSection
						index={1}
						title="School Identity & Anthem Audio"
						description="Upload an MP3/WAV/M4A/OGG recording of the school anthem (max 20 MB) — it appears as a playable widget on your School Dashboard."
						icon={Music}
						tone="emerald"
					>
						<div className="space-y-4">
							{profile.anthem_audio_url && (
								<div className="space-y-2">
									<SchoolAnthemPlayer
										title={profile.anthem_title || "School Anthem"}
										audioUrl={profile.anthem_audio_url}
										lyrics={profile.anthem_lyrics}
									/>
									{canManage && (
										<div className="flex items-center justify-between text-xs text-muted-foreground">
											<span>File: {profile.anthem_file_name || "anthem"}</span>
											<Button
												type="button"
												size="sm"
												variant="ghost"
												className="h-7 text-rose-500"
												onClick={removeAnthem}
											>
												<Trash2 className="size-3.5" /> Remove Audio
											</Button>
										</div>
									)}
								</div>
							)}

							{canManage && (
								<div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border bg-muted/20 p-4">
									<div className="flex-1 text-sm">
										<div className="font-medium">
											{profile.anthem_audio_url
												? "Replace School Anthem Audio"
												: "Upload School Anthem Audio"}
										</div>
										<div className="text-xs text-muted-foreground">
											Supports MP3, WAV, M4A, OGG, AAC (signature verified, max 20 MB).
										</div>
									</div>
									<label className="inline-flex cursor-pointer">
										<input
											type="file"
											accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
											className="hidden"
											onChange={(e) => {
												uploadAnthemFile(e.target.files?.[0]);
												e.target.value = "";
											}}
										/>
										<span className="inline-flex h-9 items-center gap-2 rounded-md bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700">
											{uploadingAnthem ? (
												<Loader2 className="size-4 animate-spin" />
											) : (
												<Upload className="size-4" />
											)}
											Upload Audio
										</span>
									</label>
								</div>
							)}

							<form onSubmit={saveProfile} className="space-y-3">
								<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
									<div className="space-y-1.5">
										<Label className="text-xs text-muted-foreground">
											Founded Year
										</Label>
										<Input
											placeholder="e.g. 1952"
											disabled={!canManage}
											value={profile.founded_year}
											onChange={(e) =>
												setProfile((p) => ({
													...p,
													founded_year: e.target.value,
												}))
											}
										/>
									</div>
									<div className="space-y-1.5">
										<Label className="text-xs text-muted-foreground">
											School Motto
										</Label>
										<Input
											placeholder="e.g. Knowledge Is Power"
											disabled={!canManage}
											value={profile.motto}
											onChange={(e) =>
												setProfile((p) => ({ ...p, motto: e.target.value }))
											}
										/>
									</div>
									<div className="space-y-1.5">
										<Label className="text-xs text-muted-foreground">
											Anthem Title
										</Label>
										<Input
											placeholder="School Anthem"
											disabled={!canManage}
											value={profile.anthem_title}
											onChange={(e) =>
												setProfile((p) => ({
													...p,
													anthem_title: e.target.value,
												}))
											}
										/>
									</div>
								</div>
								<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
									<div className="space-y-1.5">
										<Label className="text-xs text-muted-foreground">
											School History Summary
										</Label>
										<Textarea
											rows={4}
											disabled={!canManage}
											placeholder="Short overview of the school's founding and heritage..."
											value={profile.history_summary}
											onChange={(e) =>
												setProfile((p) => ({
													...p,
													history_summary: e.target.value,
												}))
											}
										/>
									</div>
									<div className="space-y-1.5">
										<Label className="text-xs text-muted-foreground">
											Anthem Lyrics (Optional)
										</Label>
										<Textarea
											rows={4}
											disabled={!canManage}
											placeholder="Paste the school anthem lyrics here..."
											value={profile.anthem_lyrics}
											onChange={(e) =>
												setProfile((p) => ({
													...p,
													anthem_lyrics: e.target.value,
												}))
											}
										/>
									</div>
								</div>
								{canManage && (
									<Button type="submit" disabled={savingProfile}>
										{savingProfile ? (
											<Loader2 className="size-4 animate-spin" />
										) : (
											<Save className="size-4" />
										)}
										Save Identity &amp; Lyrics
									</Button>
								)}
							</form>
						</div>
					</StudioSection>

					{/* 2. Principal & Leadership Hierarchy */}
					<StudioSection
						index={2}
						title="Principal & Leadership Hierarchy"
						description="Build the current leadership hierarchy tree and honor past Principals."
						icon={Crown}
						tone="amber"
					>
						{canManage && (
							<form
								onSubmit={addLeader}
								className="mb-5 grid grid-cols-1 items-end gap-3 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-6"
							>
								<div className="space-y-1.5 sm:col-span-2">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										Full Name *
									</Label>
									<Input
										placeholder="e.g. Dr. A. Perera"
										value={leaderDraft.full_name}
										onChange={(e) =>
											setLeaderDraft((p) => ({
												...p,
												full_name: e.target.value,
											}))
										}
									/>
								</div>
								<div className="space-y-1.5">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										Role Title
									</Label>
									<Input
										placeholder="Principal"
										value={leaderDraft.role_title}
										onChange={(e) =>
											setLeaderDraft((p) => ({
												...p,
												role_title: e.target.value,
											}))
										}
									/>
								</div>
								<div className="space-y-1.5">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										Hierarchy Tier
									</Label>
									<Select
										value={leaderDraft.tier_level}
										onValueChange={(v) =>
											setLeaderDraft((p) => ({ ...p, tier_level: v }))
										}
									>
										<SelectTrigger className="w-full">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											{Object.entries(TIER_LABELS).map(([k, v]) => (
												<SelectItem key={k} value={k}>
													{v}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-1.5">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										Term (Start – End)
									</Label>
									<div className="flex gap-1.5">
										<Input
											placeholder="2022"
											value={leaderDraft.term_start}
											onChange={(e) =>
												setLeaderDraft((p) => ({
													...p,
													term_start: e.target.value,
												}))
											}
										/>
										<Input
											placeholder="Now"
											value={leaderDraft.term_end}
											onChange={(e) =>
												setLeaderDraft((p) => ({
													...p,
													term_end: e.target.value,
												}))
											}
										/>
									</div>
								</div>
								<div className="flex items-center justify-between gap-2">
									<div className="flex items-center gap-2 text-xs">
										<Switch
											checked={leaderDraft.is_current}
											onCheckedChange={(chk) =>
												setLeaderDraft((p) => ({ ...p, is_current: chk }))
											}
										/>
										<span>Current</span>
									</div>
									<Button type="submit" size="sm" className="h-9">
										<Plus className="size-4" /> Add
									</Button>
								</div>
							</form>
						)}

						{/* Visual Hierarchy Tiers */}
						{currentLeaders.length === 0 && pastLeaders.length === 0 ? (
							<p className="py-6 text-center text-sm text-muted-foreground">
								No leadership entries added yet.
							</p>
						) : (
							<div className="space-y-5">
								{[1, 2, 3, 4].map((tier) => {
									const members = currentLeaders.filter(
										(l) => Number(l.tier_level) === tier,
									);
									if (members.length === 0) return null;
									return (
										<div key={tier} className="space-y-2">
											<div className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
												{TIER_LABELS[tier]}
											</div>
											<div className="flex flex-wrap justify-center gap-3">
												{members.map((m) => (
													<div
														key={m.id}
														className="flex min-w-56 items-start justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5"
													>
														<div>
															<div className="font-semibold text-sm">
																{m.full_name}
															</div>
															<div className="text-xs text-amber-600 dark:text-amber-400">
																{m.role_title}
															</div>
															<div className="mt-1 text-[11px] text-muted-foreground tabular-nums">
																{m.term_start || "Present"} –{" "}
																{m.term_end || "Present"}
															</div>
														</div>
														{canManage && (
															<Button
																size="icon"
																variant="ghost"
																className="size-7 text-rose-500"
																onClick={() => deleteLeader(m)}
															>
																<Trash2 className="size-3.5" />
															</Button>
														)}
													</div>
												))}
											</div>
										</div>
									);
								})}

								{pastLeaders.length > 0 && (
									<div className="border-t border-border pt-4">
										<div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
											Past Principals &amp; Leaders
										</div>
										<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
											{pastLeaders.map((m) => (
												<div
													key={m.id}
													className="flex items-start justify-between rounded-lg border border-border bg-card p-3"
												>
													<div>
														<div className="font-medium text-sm">
															{m.full_name}
														</div>
														<div className="text-xs text-muted-foreground">
															{m.role_title} · {m.term_start || "?"}–
															{m.term_end || "?"}
														</div>
													</div>
													{canManage && (
														<Button
															size="icon"
															variant="ghost"
															className="size-7 text-rose-500"
															onClick={() => deleteLeader(m)}
														>
															<Trash2 className="size-3.5" />
														</Button>
													)}
												</div>
											))}
										</div>
									</div>
								)}
							</div>
						)}
					</StudioSection>

					{/* 3. History Timeline & Achievements Showcase */}
					<StudioSection
						index={3}
						title="School History & Achievements Showcase"
						description="Add founding milestones, awards, sports trophies & academic achievements. Starred items appear on the School Dashboard."
						icon={Trophy}
						tone="violet"
					>
						{canManage && (
							<form
								onSubmit={addMilestone}
								className="mb-5 grid grid-cols-1 items-end gap-3 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-6"
							>
								<div className="space-y-1.5">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										Type
									</Label>
									<Select
										value={mileDraft.record_type}
										onValueChange={(v) =>
											setMileDraft((p) => ({ ...p, record_type: v }))
										}
									>
										<SelectTrigger className="w-full">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="achievement">Achievement</SelectItem>
											<SelectItem value="history">History Milestone</SelectItem>
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-1.5">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										Year *
									</Label>
									<Input
										placeholder="e.g. 2026"
										value={mileDraft.year_label}
										onChange={(e) =>
											setMileDraft((p) => ({
												...p,
												year_label: e.target.value,
											}))
										}
									/>
								</div>
								<div className="space-y-1.5 sm:col-span-2">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										Title *
									</Label>
									<Input
										placeholder="e.g. All-Island Science Gold Medal"
										value={mileDraft.title}
										onChange={(e) =>
											setMileDraft((p) => ({ ...p, title: e.target.value }))
										}
									/>
								</div>
								<div className="space-y-1.5">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										Category
									</Label>
									<Select
										value={mileDraft.category}
										onValueChange={(v) =>
											setMileDraft((p) => ({ ...p, category: v }))
										}
									>
										<SelectTrigger className="w-full">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											{CATEGORIES.map((c) => (
												<SelectItem key={c} value={c} className="capitalize">
													{c}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
								<Button type="submit" className="h-9">
									<Plus className="size-4" /> Add Record
								</Button>
								<div className="space-y-1.5 sm:col-span-5">
									<Label className="whitespace-nowrap text-xs text-muted-foreground">
										Short Description
									</Label>
									<Input
										placeholder="Optional context or award details..."
										value={mileDraft.description}
										onChange={(e) =>
											setMileDraft((p) => ({
												...p,
												description: e.target.value,
											}))
										}
									/>
								</div>
								<div className="flex h-9 items-center gap-2 text-xs">
									<Switch
										checked={mileDraft.is_featured}
										onCheckedChange={(chk) =>
											setMileDraft((p) => ({ ...p, is_featured: chk }))
										}
									/>
									<span>Feature</span>
								</div>
							</form>
						)}

						<div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
							<div className="space-y-2.5">
								<h3 className="flex items-center gap-1.5 font-semibold text-sm">
									<Trophy className="size-4 text-amber-500" /> Achievements (
									{achievements.length})
								</h3>
								{achievements.length === 0 ? (
									<p className="text-xs text-muted-foreground">
										No achievements added yet.
									</p>
								) : (
									achievements.map((m) => (
										<div
											key={m.id}
											className="flex items-start justify-between gap-2 rounded-xl border border-border bg-card p-3"
										>
											<div>
												<div className="flex flex-wrap items-center gap-1.5">
													<Badge variant="outline" className="tabular-nums text-[10px]">
														{m.year_label}
													</Badge>
													<Badge variant="secondary" className="capitalize text-[10px]">
														{m.category}
													</Badge>
													{m.is_featured && (
														<Star className="size-3.5 fill-amber-400 text-amber-400" />
													)}
												</div>
												<div className="mt-1 font-medium text-sm">{m.title}</div>
												{m.description && (
													<div className="text-xs text-muted-foreground">
														{m.description}
													</div>
												)}
											</div>
											{canManage && (
												<div className="flex shrink-0 gap-1">
													<Button
														size="icon"
														variant="ghost"
														className="size-7"
														onClick={() => toggleFeatured(m)}
														title="Toggle featured"
													>
														<Star
															className={
																m.is_featured
																	? "size-3.5 fill-amber-400 text-amber-400"
																	: "size-3.5 text-muted-foreground"
															}
														/>
													</Button>
													<Button
														size="icon"
														variant="ghost"
														className="size-7 text-rose-500"
														onClick={() => deleteMilestone(m)}
													>
														<Trash2 className="size-3.5" />
													</Button>
												</div>
											)}
										</div>
									))
								)}
							</div>

							<div className="space-y-2.5">
								<h3 className="flex items-center gap-1.5 font-semibold text-sm">
									<History className="size-4 text-sky-500" /> History Timeline (
									{history.length})
								</h3>
								{history.length === 0 ? (
									<p className="text-xs text-muted-foreground">
										No history milestones added yet.
									</p>
								) : (
									history.map((m) => (
										<div
											key={m.id}
											className="flex items-start justify-between gap-2 rounded-xl border border-border bg-card p-3"
										>
											<div>
												<Badge variant="outline" className="tabular-nums text-[10px]">
													{m.year_label}
												</Badge>
												<div className="mt-1 font-medium text-sm">{m.title}</div>
												{m.description && (
													<div className="text-xs text-muted-foreground">
														{m.description}
													</div>
												)}
											</div>
											{canManage && (
												<Button
													size="icon"
													variant="ghost"
													className="size-7 text-rose-500"
													onClick={() => deleteMilestone(m)}
												>
													<Trash2 className="size-3.5" />
												</Button>
											)}
										</div>
									))
								)}
							</div>
						</div>
					</StudioSection>
				</>
			)}
		</div>
	);
}

