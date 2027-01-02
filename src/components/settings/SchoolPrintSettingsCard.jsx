"use client";

import {
	FileText,
	ImagePlus,
	Loader2,
	Save,
	Stamp,
	Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { StudioSection } from "@/components/design/StudioPrimitives";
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
import api from "@/lib/axios";
import { safeMediaUrl } from "@/lib/safe-url";

export function SchoolPrintSettingsCard({ token }) {
	const auth = useCallback(
		() => ({ headers: { Authorization: `Bearer ${token}` } }),
		[token],
	);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [uploading, setUploading] = useState(false);
	const [settings, setSettings] = useState({
		letterhead_url: "",
		letterhead_file_name: "",
		sig_count: 3,
		sig_1_title: "Class Teacher",
		sig_1_name: "",
		sig_2_title: "Vice Principal",
		sig_2_name: "",
		sig_3_title: "Principal",
		sig_3_name: "",
		show_frank_box: true,
		frank_label: "Official Frank / Seal",
	});

	useEffect(() => {
		if (!token) return;
		let active = true;
		api
			.get("/school/print-settings", auth())
			.then((res) => {
				if (active && res.data?.data) setSettings(res.data.data);
			})
			.catch(() => {})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
		};
	}, [token, auth]);

	const handleUpload = async (file) => {
		if (!file) return;
		setUploading(true);
		try {
			const fd = new FormData();
			fd.append("file", file);
			const res = await api.post("/school/print-settings/letterhead", fd, auth());
			if (res.data?.data) setSettings(res.data.data);
			toast.success("School letterhead uploaded!");
		} catch (err) {
			toast.error(err.response?.data?.message || "Letterhead upload failed.");
		} finally {
			setUploading(false);
		}
	};

	const removeLetterhead = async () => {
		const res = await api.delete("/school/print-settings/letterhead", auth());
		if (res.data?.data) setSettings(res.data.data);
		toast.success("Letterhead removed.");
	};

	const save = async (e) => {
		e.preventDefault();
		setSaving(true);
		try {
			const res = await api.put("/school/print-settings", settings, auth());
			if (res.data?.data) setSettings(res.data.data);
			toast.success("Letterhead, signatures & frank settings saved!");
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not save settings.");
		} finally {
			setSaving(false);
		}
	};

	const previewUrl = safeMediaUrl(settings.letterhead_url);

	if (loading) {
		return (
			<div className="flex justify-center py-12">
				<Loader2 className="size-6 animate-spin text-emerald-500" />
			</div>
		);
	}

	return (
		<StudioSection
			index={1}
			title="School Letterhead, Signatures & Official Frank"
			description="Upload your wide PNG/JPG school letterhead banner (recommended ~1600×240 px). It prints at the top of A4 Landscape Timetables above your 2 or 3 signatures and official frank/stamp box."
			icon={FileText}
			tone="emerald"
		>
			<div className="space-y-5">
				{/* Letterhead Upload */}
				<div className="space-y-3 rounded-xl border border-dashed border-border bg-muted/20 p-4">
					{previewUrl ? (
						<div className="space-y-2.5">
							<div className="overflow-hidden rounded-lg border border-border bg-white p-2">
								{/* biome-ignore lint/performance/noImgElement: User-uploaded letterhead preview */}
								<img
									src={previewUrl}
									alt="School Letterhead"
									className="mx-auto max-h-28 w-full object-contain"
								/>
							</div>
							<div className="flex items-center justify-between text-xs text-muted-foreground">
								<span>{settings.letterhead_file_name || "letterhead"}</span>
								<Button
									type="button"
									size="sm"
									variant="ghost"
									className="h-7 text-rose-500"
									onClick={removeLetterhead}
								>
									<Trash2 className="size-3.5" /> Remove Letterhead
								</Button>
							</div>
						</div>
					) : (
						<div className="text-sm text-muted-foreground">
							No letterhead uploaded yet. Timetable PDFs will use a clean branded
							school header banner until you upload one.
						</div>
					)}

					<label className="inline-flex cursor-pointer">
						<input
							type="file"
							accept="image/png,image/jpeg,.png,.jpg,.jpeg"
							className="hidden"
							onChange={(e) => {
								handleUpload(e.target.files?.[0]);
								e.target.value = "";
							}}
						/>
						<span className="inline-flex h-9 items-center gap-2 rounded-md bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700">
							{uploading ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<ImagePlus className="size-4" />
							)}
							{previewUrl ? "Replace Letterhead Image" : "Upload Letterhead (PNG/JPG)"}
						</span>
					</label>
				</div>

				{/* Signatures & Frank Box */}
				<form onSubmit={save} className="space-y-4">
					<div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
						<div className="space-y-1.5">
							<Label className="text-xs text-muted-foreground">
								Number of Signatures
							</Label>
							<Select
								value={String(settings.sig_count)}
								onValueChange={(v) =>
									setSettings((p) => ({ ...p, sig_count: Number(v) }))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="2">2 Signatures</SelectItem>
									<SelectItem value="3">3 Signatures</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="flex h-9 items-center gap-2.5">
							<Switch
								checked={settings.show_frank_box}
								onCheckedChange={(chk) =>
									setSettings((p) => ({ ...p, show_frank_box: chk }))
								}
							/>
							<span className="flex items-center gap-1.5 text-sm font-medium">
								<Stamp className="size-4 text-emerald-500" />
								Include Frank / Seal Box
							</span>
						</div>

						{settings.show_frank_box && (
							<div className="space-y-1.5">
								<Label className="text-xs text-muted-foreground">
									Frank / Stamp Box Label
								</Label>
								<Input
									value={settings.frank_label}
									onChange={(e) =>
										setSettings((p) => ({ ...p, frank_label: e.target.value }))
									}
								/>
							</div>
						)}
					</div>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
						{[1, 2, 3].slice(0, settings.sig_count === 2 ? 2 : 3).map((num) => (
							<div
								key={num}
								className="space-y-2.5 rounded-xl border border-border bg-card p-3.5"
							>
								<div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
									Signature {num}
								</div>
								<div className="space-y-1">
									<Label className="text-xs text-muted-foreground">
										Position / Title
									</Label>
									<Input
										placeholder="e.g. Principal"
										value={settings[`sig_${num}_title`] || ""}
										onChange={(e) =>
											setSettings((p) => ({
												...p,
												[`sig_${num}_title`]: e.target.value,
											}))
										}
									/>
								</div>
								<div className="space-y-1">
									<Label className="text-xs text-muted-foreground">
										Name (Optional)
									</Label>
									<Input
										placeholder="e.g. Dr. A. Perera"
										value={settings[`sig_${num}_name`] || ""}
										onChange={(e) =>
											setSettings((p) => ({
												...p,
												[`sig_${num}_name`]: e.target.value,
											}))
										}
									/>
								</div>
							</div>
						))}
					</div>

					<Button type="submit" disabled={saving}>
						{saving ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<Save className="size-4" />
						)}
						Save Print &amp; Signature Settings
					</Button>
				</form>
			</div>
		</StudioSection>
	);
}

