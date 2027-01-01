"use client";

import {
	BellRing,
	Loader2,
	Mail,
	MessageCircle,
	Play,
	Save,
	Smartphone,
	Users,
	Wallet,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { usePermission } from "@/hooks/use-permission";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

const CHANNELS = [
	{ key: "email", label: "Email", icon: Mail, tone: "text-blue-500" },
	{ key: "sms", label: "SMS", icon: Smartphone, tone: "text-violet-500" },
	{
		key: "whatsapp",
		label: "WhatsApp",
		icon: MessageCircle,
		tone: "text-emerald-500",
	},
];

/**
 * Settings Center card for automated pre-due / due-today / overdue fee
 * reminders and payment receipts (Student, Parent guardian_phone, or Both).
 */
export function FeeRemindersSettingsCard({ token }) {
	const { hasPermission } = usePermission();
	const canUpdate = hasPermission("settings:update");
	const canRun = hasPermission("fees:update");
	const auth = useCallback(
		() => ({ headers: { Authorization: `Bearer ${token}` } }),
		[token],
	);

	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [running, setRunning] = useState(false);
	const [dirty, setDirty] = useState(false);
	const [waTemplates, setWaTemplates] = useState([]);
	useUnsavedChanges(dirty);

	const [form, setForm] = useState({
		enabled: true,
		channels: ["email"],
		recipients: "both",
		pre_due_days: 3,
		overdue_repeat_days: 3,
		send_payment_receipt: true,
		whatsapp_template_key: "",
	});

	const load = useCallback(async () => {
		if (!token) return;
		setLoading(true);
		try {
			const [cfgRes, tplRes] = await Promise.all([
				api
					.get("/settings/category/fees", auth())
					.catch(() => ({ data: { data: {} } })),
				api
					.get(
						"/communications/templates?channel=whatsapp&is_active=true",
						auth(),
					)
					.catch(() => ({ data: { data: { data: [] } } })),
			]);
			const d = cfgRes.data?.data || {};
			let channels = d["fees.reminder_channels"];
			if (typeof channels === "string") {
				try {
					channels = JSON.parse(channels);
				} catch {
					channels = channels
						.split(",")
						.map((c) => c.trim())
						.filter(Boolean);
				}
			}
			setForm({
				enabled:
					d["fees.reminders_enabled"] === undefined
						? true
						: d["fees.reminders_enabled"] === true ||
							d["fees.reminders_enabled"] === "true",
				channels:
					Array.isArray(channels) && channels.length > 0 ? channels : ["email"],
				recipients: d["fees.reminder_recipients"] || "both",
				pre_due_days:
					d["fees.pre_due_days"] !== undefined
						? Number(d["fees.pre_due_days"])
						: 3,
				overdue_repeat_days:
					d["fees.overdue_repeat_days"] !== undefined
						? Number(d["fees.overdue_repeat_days"])
						: 3,
				send_payment_receipt:
					d["fees.send_payment_receipt"] === undefined
						? true
						: d["fees.send_payment_receipt"] === true ||
							d["fees.send_payment_receipt"] === "true",
				whatsapp_template_key: d["fees.whatsapp_template_key"] || "",
			});
			setWaTemplates(tplRes.data?.data?.data || []);
			setDirty(false);
		} finally {
			setLoading(false);
		}
	}, [token, auth]);

	useEffect(() => {
		load();
	}, [load]);

	const toggleChannel = (key) => {
		setDirty(true);
		setForm((prev) => {
			const has = prev.channels.includes(key);
			const next = has
				? prev.channels.filter((c) => c !== key)
				: [...prev.channels, key];
			return { ...prev, channels: next.length ? next : prev.channels };
		});
	};

	const save = async (e) => {
		e.preventDefault();
		setSaving(true);
		try {
			const upsert = (key, value) =>
				api.put(
					`/settings/${key}`,
					{ value, category: "fees", is_encrypted: false },
					auth(),
				);
			await Promise.all([
				upsert("fees.reminders_enabled", Boolean(form.enabled)),
				upsert("fees.reminder_channels", form.channels),
				upsert("fees.reminder_recipients", form.recipients),
				upsert(
					"fees.pre_due_days",
					Math.max(0, Math.min(30, Number(form.pre_due_days) || 0)),
				),
				upsert(
					"fees.overdue_repeat_days",
					Math.max(1, Math.min(60, Number(form.overdue_repeat_days) || 3)),
				),
				upsert("fees.send_payment_receipt", Boolean(form.send_payment_receipt)),
				upsert("fees.whatsapp_template_key", form.whatsapp_template_key || ""),
			]);
			toast.success("Fee reminder & receipt settings saved.");
			setDirty(false);
		} catch (err) {
			toast.error(
				err.response?.data?.message || "Could not save fee reminder settings.",
			);
		} finally {
			setSaving(false);
		}
	};

	const runNow = async () => {
		setRunning(true);
		try {
			const res = await api.post("/fees/reminders/run", {}, auth());
			toast.success(res.data?.message || "Fee reminders executed.");
		} catch (err) {
			toast.error(
				err.response?.data?.message || "Could not run fee reminders.",
			);
		} finally {
			setRunning(false);
		}
	};

	return (
		<StudioSection
			index={1}
			title="Fee Reminders & Automatic Receipts"
			description="Notify students and parents (guardian phone) via Email, SMS, or WhatsApp with anti-spam cooldown."
			icon={Wallet}
			tone="emerald"
			actions={
				canRun && (
					<Button
						type="button"
						size="sm"
						variant="outline"
						disabled={running || loading}
						onClick={runNow}
					>
						{running ? (
							<Loader2 className="size-3.5 animate-spin" />
						) : (
							<Play className="size-3.5" />
						)}
						Run Reminders Now
					</Button>
				)
			}
		>
			{loading ? (
				<div className="flex justify-center py-8">
					<Loader2 className="size-5 animate-spin text-muted-foreground" />
				</div>
			) : (
				<form onSubmit={save} className="flex flex-col gap-5">
					{/* Main toggles */}
					<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
						<div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 p-3.5">
							<div className="min-w-0">
								<div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
									<BellRing className="size-3.5 text-emerald-500" />
									Automated Fee Reminders
								</div>
								<p className="text-[11.5px] text-muted-foreground">
									Runs daily at 08:00 AM for pre-due, due-today &amp; overdue
									invoices.
								</p>
							</div>
							<Switch
								disabled={!canUpdate}
								checked={form.enabled}
								onCheckedChange={(checked) => {
									setDirty(true);
									setForm((p) => ({ ...p, enabled: checked }));
								}}
							/>
						</div>

						<div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 p-3.5">
							<div className="min-w-0">
								<div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
									<Wallet className="size-3.5 text-blue-500" />
									Auto-Send Payment Receipts
								</div>
								<p className="text-[11.5px] text-muted-foreground">
									Sends receipt number &amp; remaining balance immediately when
									paid.
								</p>
							</div>
							<Switch
								disabled={!canUpdate}
								checked={form.send_payment_receipt}
								onCheckedChange={(checked) => {
									setDirty(true);
									setForm((p) => ({ ...p, send_payment_receipt: checked }));
								}}
							/>
						</div>
					</div>

					{/* Channels */}
					<div className="flex flex-col gap-2">
						<span className="text-[12px] font-semibold text-foreground">
							Notification Channels
						</span>
						<div className="flex flex-wrap gap-2">
							{CHANNELS.map((ch) => {
								const Icon = ch.icon;
								const active = form.channels.includes(ch.key);
								return (
									<button
										key={ch.key}
										type="button"
										disabled={!canUpdate}
										onClick={() => toggleChannel(ch.key)}
										className={cn(
											"inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[12.5px] font-semibold transition-all cursor-pointer",
											active
												? "border-emerald-500 bg-emerald-500/12 text-foreground shadow-xs"
												: "border-border bg-card text-muted-foreground hover:bg-muted/60",
										)}
									>
										<Icon className={cn("size-4", active && ch.tone)} />
										{ch.label}
									</button>
								);
							})}
						</div>
					</div>

					{/* Recipients & schedule */}
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<StudioField label="Send To" hint="Deduplicated">
							<Select
								disabled={!canUpdate}
								value={form.recipients}
								onValueChange={(v) => {
									setDirty(true);
									setForm((p) => ({ ...p, recipients: v }));
								}}
							>
								<SelectTrigger className="h-10">
									<Users className="mr-1.5 size-3.5 text-muted-foreground" />
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="both">
										Student &amp; Parent (Guardian)
									</SelectItem>
									<SelectItem value="student">Student only</SelectItem>
									<SelectItem value="parent">
										Parent (Guardian phone) only
									</SelectItem>
								</SelectContent>
							</Select>
						</StudioField>

						<StudioField label="Pre-Due Days" hint="0 = off">
							<StudioIconInput
								disabled={!canUpdate}
								type="number"
								min={0}
								max={30}
								value={form.pre_due_days}
								onChange={(e) => {
									setDirty(true);
									setForm((p) => ({ ...p, pre_due_days: e.target.value }));
								}}
							/>
						</StudioField>

						<StudioField label="Overdue Repeat (Days)" hint="Anti-spam">
							<StudioIconInput
								disabled={!canUpdate}
								type="number"
								min={1}
								max={60}
								value={form.overdue_repeat_days}
								onChange={(e) => {
									setDirty(true);
									setForm((p) => ({
										...p,
										overdue_repeat_days: e.target.value,
									}));
								}}
							/>
						</StudioField>

						<StudioField label="WhatsApp Template" hint="Optional">
							<Select
								disabled={!canUpdate}
								value={form.whatsapp_template_key || "__none__"}
								onValueChange={(v) => {
									setDirty(true);
									setForm((p) => ({
										...p,
										whatsapp_template_key: v === "__none__" ? "" : v,
									}));
								}}
							>
								<SelectTrigger className="h-10">
									<SelectValue placeholder="None (free text)" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="__none__">
										Plain text (24h window)
									</SelectItem>
									{waTemplates.map((t) => (
										<SelectItem key={t.id} value={t.key}>
											{t.key}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</StudioField>
					</div>

					{canUpdate && (
						<div className="flex items-center justify-end gap-2 pt-1">
							<Button type="submit" size="sm" disabled={saving}>
								{saving ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									<Save className="size-4" />
								)}
								Save Fee Rules
							</Button>
						</div>
					)}
				</form>
			)}
		</StudioSection>
	);
}

