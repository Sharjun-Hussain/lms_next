"use client";

import {
	Download,
	HeartHandshake,
	Loader2,
	PiggyBank,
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

const FUND_CATEGORIES = [
	"building",
	"scholarship",
	"sports",
	"lab",
	"library",
	"welfare",
	"general",
	"other",
];

const DONOR_TYPES = [
	"individual",
	"alumni",
	"parent",
	"corporate",
	"ngo",
	"government",
	"anonymous",
];

const PAYMENT_METHODS = [
	"bank_transfer",
	"cash",
	"cheque",
	"card",
	"in_kind",
];

export function SchoolFundingTab({
	auth,
	token,
	canManage,
	canCreate,
	canDelete,
}) {
	const confirm = useConfirm();
	const [funds, setFunds] = useState([]);
	const [donations, setDonations] = useState([]);
	const [loading, setLoading] = useState(true);

	const [newFund, setNewFund] = useState({
		name: "",
		category: "building",
		target_amount: "",
		currency: "LKR",
	});
	const [newDonation, setNewDonation] = useState({
		fund_id: "",
		donor_name: "",
		donor_type: "alumni",
		amount: "",
		payment_method: "bank_transfer",
		reference_no: "",
		donated_on: new Date().toISOString().slice(0, 10),
	});

	const loadAll = useCallback(async () => {
		if (!token) return;
		setLoading(true);
		try {
			const [fRes, dRes] = await Promise.all([
				api.get("/school/funds", auth()),
				api.get("/school/donations", auth()),
			]);
			const fList = fRes.data?.data?.data || [];
			setFunds(fList);
			setDonations(dRes.data?.data?.data || []);
			setNewDonation((p) => ({ ...p, fund_id: p.fund_id || fList[0]?.id || "" }));
		} catch {
			toast.error("Could not load funding & donations.");
		} finally {
			setLoading(false);
		}
	}, [token, auth]);

	useEffect(() => {
		loadAll();
	}, [loadAll]);

	const addFund = async (e) => {
		e.preventDefault();
		if (!newFund.name.trim()) return;
		try {
			await api.post("/school/funds", newFund, auth());
			setNewFund({
				name: "",
				category: "building",
				target_amount: "",
				currency: "LKR",
			});
			toast.success("Fund campaign created.");
			await loadAll();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not create fund.");
		}
	};

	const removeFund = async (fund) => {
		const ok = await confirm({
			title: `Delete "${fund.name}"?`,
			confirmLabel: "Delete",
		});
		if (!ok) return;
		try {
			await api.delete(`/school/funds/${fund.id}`, auth());
			toast.success("Fund deleted.");
			await loadAll();
		} catch (err) {
			toast.error(err.response?.data?.message || "Cannot delete fund.");
		}
	};

	const addDonation = async (e) => {
		e.preventDefault();
		if (!newDonation.fund_id || !newDonation.donor_name.trim() || !newDonation.amount) {
			toast.error("Fund, donor name, and amount are required.");
			return;
		}
		try {
			const res = await api.post("/school/donations", newDonation, auth());
			toast.success(res.data?.message || "Donation recorded.");
			setNewDonation((p) => ({
				...p,
				donor_name: "",
				amount: "",
				reference_no: "",
			}));
			await loadAll();
		} catch (err) {
			toast.error(err.response?.data?.message || "Could not record donation.");
		}
	};

	const removeDonation = async (d) => {
		const ok = await confirm({
			title: `Delete receipt ${d.receipt_no}?`,
			description: "Fund raised total will be automatically adjusted.",
			confirmLabel: "Delete",
		});
		if (!ok) return;
		await api.delete(`/school/donations/${d.id}`, auth());
		toast.success("Donation removed.");
		await loadAll();
	};

	const downloadReceipt = async (d) => {
		try {
			const res = await api.get(`/school/donations/${d.id}/receipt-pdf`, {
				...auth(),
				responseType: "blob",
			});
			const url = URL.createObjectURL(res.data);
			const a = document.createElement("a");
			a.href = url;
			a.download = `${d.receipt_no}.pdf`;
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 4000);
		} catch {
			toast.error("Could not generate receipt PDF.");
		}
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
			{/* Funding Campaigns */}
			<StudioSection
				index={1}
				title="Funding Campaigns & Development Funds"
				description="Manage building funds, scholarships, lab upgrades, sports sponsorships, and live raised progress."
				icon={PiggyBank}
				tone="emerald"
			>
				{canManage && (
					<form
						onSubmit={addFund}
						className="mb-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-5"
					>
						<div className="min-w-0 space-y-1.5 sm:col-span-2">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Fund / Campaign Name *
							</Label>
							<Input
								placeholder="e.g. Science Lab Upgrade"
								value={newFund.name}
								onChange={(e) =>
									setNewFund((p) => ({ ...p, name: e.target.value }))
								}
							/>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Category
							</Label>
							<Select
								value={newFund.category}
								onValueChange={(v) => setNewFund((p) => ({ ...p, category: v }))}
							>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{FUND_CATEGORIES.map((c) => (
										<SelectItem key={c} value={c} className="capitalize">
											{c}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Target Amount (LKR)
							</Label>
							<Input
								type="number"
								min="0"
								placeholder="e.g. 500000"
								value={newFund.target_amount}
								onChange={(e) =>
									setNewFund((p) => ({ ...p, target_amount: e.target.value }))
								}
							/>
						</div>
						<Button type="submit" className="h-9">
							<Plus className="size-4" /> Create Fund
						</Button>
					</form>
				)}

				{funds.length === 0 ? (
					<p className="py-6 text-center text-sm text-muted-foreground">
						No funding campaigns created yet.
					</p>
				) : (
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{funds.map((f) => {
							const raised = Number(f.raised_amount || 0);
							const target = Number(f.target_amount || 0);
							const pct = target > 0 ? Math.min(100, (raised / target) * 100) : 0;
							return (
								<div
									key={f.id}
									className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-4"
								>
									<div className="flex items-start justify-between gap-2">
										<div>
											<div className="font-semibold text-sm">{f.name}</div>
											<Badge
												variant="outline"
												className="mt-1 capitalize text-[10px]"
											>
												{f.category}
											</Badge>
										</div>
										{canDelete && (
											<Button
												size="icon"
												variant="ghost"
												className="size-7 text-rose-500"
												onClick={() => removeFund(f)}
											>
												<Trash2 className="size-3.5" />
											</Button>
										)}
									</div>
									<div className="space-y-1">
										<div className="flex justify-between text-xs tabular-nums">
											<span className="font-semibold text-emerald-600 dark:text-emerald-400">
												{f.currency} {raised.toLocaleString()}
											</span>
											<span className="text-muted-foreground">
												Target: {f.currency} {target.toLocaleString()}
											</span>
										</div>
										<div className="h-2 w-full overflow-hidden rounded-full bg-muted">
											<div
												className="h-full rounded-full bg-emerald-500 transition-all"
												style={{ width: `${pct}%` }}
											/>
										</div>
										<div className="text-right text-[11px] text-muted-foreground tabular-nums">
											{pct.toFixed(1)}% raised
										</div>
									</div>
								</div>
							);
						})}
					</div>
				)}
			</StudioSection>

			{/* Donations Ledger */}
			<StudioSection
				index={2}
				title="Donations & Sponsors Ledger"
				description="Record cash, bank transfer, cheque, card, or in-kind donations with instant official DON-YYYY-XXXXXX receipt PDFs."
				icon={HeartHandshake}
				tone="amber"
				noPadding
			>
				{canCreate && funds.length > 0 && (
					<form
						onSubmit={addDonation}
						className="grid grid-cols-1 items-end gap-3 border-b border-border p-4 sm:grid-cols-6"
					>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Fund / Campaign *
							</Label>
							<Select
								value={newDonation.fund_id}
								onValueChange={(v) =>
									setNewDonation((p) => ({ ...p, fund_id: v }))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="Choose fund" />
								</SelectTrigger>
								<SelectContent searchable>
									{funds.map((f) => (
										<SelectItem key={f.id} value={f.id}>
											{f.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Donor / Sponsor *
							</Label>
							<Input
								placeholder="Full name or company"
								value={newDonation.donor_name}
								onChange={(e) =>
									setNewDonation((p) => ({ ...p, donor_name: e.target.value }))
								}
							/>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Donor Type
							</Label>
							<Select
								value={newDonation.donor_type}
								onValueChange={(v) =>
									setNewDonation((p) => ({ ...p, donor_type: v }))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{DONOR_TYPES.map((dt) => (
										<SelectItem key={dt} value={dt} className="capitalize">
											{dt}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Amount *
							</Label>
							<Input
								type="number"
								min="1"
								placeholder="e.g. 25000"
								value={newDonation.amount}
								onChange={(e) =>
									setNewDonation((p) => ({ ...p, amount: e.target.value }))
								}
							/>
						</div>
						<div className="min-w-0 space-y-1.5">
							<Label className="whitespace-nowrap text-xs text-muted-foreground">
								Payment Method
							</Label>
							<Select
								value={newDonation.payment_method}
								onValueChange={(v) =>
									setNewDonation((p) => ({ ...p, payment_method: v }))
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{PAYMENT_METHODS.map((pm) => (
										<SelectItem key={pm} value={pm} className="capitalize">
											{pm.replace(/_/g, " ")}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<Button type="submit" className="h-9">
							<Plus className="size-4" /> Record
						</Button>
					</form>
				)}

				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Receipt No</TableHead>
							<TableHead>Donor</TableHead>
							<TableHead>Fund</TableHead>
							<TableHead className="text-right">Amount</TableHead>
							<TableHead>Method</TableHead>
							<TableHead>Date</TableHead>
							<TableHead className="text-right">Receipt</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{donations.length === 0 ? (
							<TableRow>
								<TableCell
									colSpan={7}
									className="py-8 text-center text-sm text-muted-foreground"
								>
									No donations recorded yet.
								</TableCell>
							</TableRow>
						) : (
							donations.map((d) => (
								<TableRow key={d.id}>
									<TableCell className="font-mono text-xs">
										{d.receipt_no}
									</TableCell>
									<TableCell>
										<div className="font-medium">{d.donor_name}</div>
										<div className="capitalize text-xs text-muted-foreground">
											{d.donor_type}
										</div>
									</TableCell>
									<TableCell className="text-xs">{d.fund?.name}</TableCell>
									<TableCell className="text-right font-semibold tabular-nums">
										{d.currency} {Number(d.amount).toLocaleString()}
									</TableCell>
									<TableCell className="capitalize text-xs">
										{d.payment_method.replace(/_/g, " ")}
									</TableCell>
									<TableCell className="tabular-nums text-xs">
										{d.donated_on}
									</TableCell>
									<TableCell className="text-right">
										<div className="flex items-center justify-end gap-1">
											<Button
												size="sm"
												variant="outline"
												onClick={() => downloadReceipt(d)}
											>
												<Download className="size-3.5" /> PDF
											</Button>
											{canDelete && (
												<Button
													size="icon"
													variant="ghost"
													className="size-8 text-rose-500"
													onClick={() => removeDonation(d)}
												>
													<Trash2 className="size-3.5" />
												</Button>
											)}
										</div>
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

