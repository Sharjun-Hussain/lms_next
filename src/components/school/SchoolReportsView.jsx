"use client";

import {
	Award,
	BarChart3,
	CheckCircle2,
	Download,
	FileCheck2,
	GraduationCap,
	HeartHandshake,
	Loader2,
	UserCheck,
	Users,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import {
	StudioHeroBanner,
	StudioKpiCard,
	StudioSection,
} from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

function csvCell(val) {
	const raw = String(val ?? "");
	const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
	return `"${safe.replaceAll('"', '""')}"`;
}

export function SchoolReportsView() {
	const { data: session } = useSession();
	const token = session?.accessToken || "";
	const currency = session?.user?.active_institute?.currency || "LKR";
	const schoolName =
		session?.user?.active_institute?.name ||
		session?.user?.organization?.name ||
		"School";

	const [data, setData] = useState(null);
	const [loading, setLoading] = useState(true);
	const [yearId, setYearId] = useState("all");
	const [termId, setTermId] = useState("all");

	const load = useCallback(async () => {
		if (!token) return;
		setLoading(true);
		try {
			const params = new URLSearchParams();
			if (yearId !== "all") params.set("academic_year_id", yearId);
			if (termId !== "all") params.set("term_id", termId);
			const res = await api.get(`/school/reports?${params.toString()}`, {
				headers: { Authorization: `Bearer ${token}` },
			});
			setData(res.data?.data || null);
		} catch {
			setData(null);
		} finally {
			setLoading(false);
		}
	}, [token, yearId, termId]);

	useEffect(() => {
		load();
	}, [load]);

	const exportCsv = () => {
		if (!data) return;
		const lines = [
			["Metric", "Value"].map(csvCell).join(","),
			["Active Enrollments", data.kpis.active_enrollments].map(csvCell).join(","),
			["Active Teachers", data.kpis.active_teachers].map(csvCell).join(","),
			["Alumni", data.kpis.alumni_count].map(csvCell).join(","),
			["Average Score (%)", data.kpis.avg_score].map(csvCell).join(","),
			["Pass Rate (%)", data.kpis.pass_rate].map(csvCell).join(","),
			["Documents Verified (%)", data.kpis.doc_verify_rate].map(csvCell).join(","),
			["Missing Birth Certificates", data.kpis.missing_birth_cert].map(csvCell).join(","),
			[`Total Funds Raised (${currency})`, data.kpis.total_raised].map(csvCell).join(","),
			"",
			["Subject", "Entries", "Avg (%)", "Pass Rate (%)"].map(csvCell).join(","),
			...(data.subject_performance || []).map((s) =>
				[s.name, s.entries, s.avg_pct, s.pass_rate].map(csvCell).join(","),
			),
		];
		const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "school-analytics-report.csv";
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 4000);
	};

	const k = data?.kpis || {};
	const distData = data?.grade_distribution
		? Object.entries(data.grade_distribution).map(([grade, count]) => ({
				grade,
				count,
			}))
		: [];

	return (
		<div className="flex flex-col gap-5">
			<StudioHeroBanner
				eyebrow={schoolName}
				title="School Reports & Analytics"
				subtitle="Enrollment by grade & medium, term exam performance, teacher workload, document compliance, and funding progress."
				meta={`${k.active_enrollments ?? 0} students · ${k.active_teachers ?? 0} teachers`}
				icon={BarChart3}
				actions={
					<Button
						size="sm"
						variant="outline"
						onClick={exportCsv}
						disabled={!data}
						className="border-white/25 bg-white/10 text-white hover:bg-white/20"
					>
						<Download className="size-4" /> Export CSV
					</Button>
				}
			/>

			{/* Labeled Filters */}
			<div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4">
				<div className="space-y-1.5">
					<Label className="whitespace-nowrap text-xs text-muted-foreground">
						Academic Year
					</Label>
					<Select value={yearId} onValueChange={setYearId}>
						<SelectTrigger className="h-9 w-44">
							<SelectValue />
						</SelectTrigger>
						<SelectContent searchable>
							<SelectItem value="all">All Academic Years</SelectItem>
							{(data?.filters?.years || []).map((y) => (
								<SelectItem key={y.id} value={y.id}>
									{y.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<div className="space-y-1.5">
					<Label className="whitespace-nowrap text-xs text-muted-foreground">
						Academic Term
					</Label>
					<Select value={termId} onValueChange={setTermId}>
						<SelectTrigger className="h-9 w-44">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All Terms</SelectItem>
							{(data?.filters?.terms || []).map((t) => (
								<SelectItem key={t.id} value={t.id}>
									{t.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>

			{loading ? (
				<div className="flex justify-center py-14">
					<Loader2 className="size-6 animate-spin text-emerald-500" />
				</div>
			) : !data ? (
				<div className="rounded-xl border border-border bg-card py-12 text-center text-sm text-muted-foreground">
					Could not load school reports.
				</div>
			) : (
				<>
					{/* KPI Strip */}
					<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
						<StudioKpiCard index={1} label="Active Students" value={k.active_enrollments ?? 0} icon={Users} tone="emerald" />
						<StudioKpiCard index={2} label="Teachers" value={k.active_teachers ?? 0} icon={UserCheck} tone="sky" />
						<StudioKpiCard index={3} label="Avg Score" value={`${k.avg_score ?? 0}%`} icon={Award} tone="amber" />
						<StudioKpiCard index={4} label="Pass Rate" value={`${k.pass_rate ?? 0}%`} icon={CheckCircle2} tone="emerald" />
						<StudioKpiCard index={5} label="Docs Verified" value={`${k.doc_verify_rate ?? 0}%`} icon={FileCheck2} tone="violet" />
						<StudioKpiCard index={6} label="Funds Raised" value={`${currency} ${Number(k.total_raised || 0).toLocaleString()}`} icon={HeartHandshake} tone="rose" />
					</div>

					{/* Charts Row */}
					<div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
						<StudioSection index={1} title="Enrollment by Grade" icon={GraduationCap} tone="emerald">
							{(data.enrollment_by_grade || []).length === 0 ? (
								<p className="py-8 text-center text-sm text-muted-foreground">No enrollments recorded yet.</p>
							) : (
								<div className="h-64 w-full">
									<ResponsiveContainer width="100%" height="100%">
										<BarChart data={data.enrollment_by_grade}>
											<CartesianGrid strokeDasharray="3 3" opacity={0.15} />
											<XAxis dataKey="name" tick={{ fontSize: 11 }} />
											<YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
											<Tooltip />
											<Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
										</BarChart>
									</ResponsiveContainer>
								</div>
							)}
						</StudioSection>

						<StudioSection index={2} title="Term Grade Distribution (A–W / AB)" icon={Award} tone="amber">
							{distData.every((d) => d.count === 0) ? (
								<p className="py-8 text-center text-sm text-muted-foreground">No marks entered for this term yet.</p>
							) : (
								<div className="h-64 w-full">
									<ResponsiveContainer width="100%" height="100%">
										<BarChart data={distData}>
											<CartesianGrid strokeDasharray="3 3" opacity={0.15} />
											<XAxis dataKey="grade" tick={{ fontSize: 12 }} />
											<YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
											<Tooltip />
											<Bar dataKey="count" fill="#f59e0b" radius={[6, 6, 0, 0]} />
										</BarChart>
									</ResponsiveContainer>
								</div>
							)}
						</StudioSection>
					</div>

					{/* Subject Performance + Teacher Workload */}
					<div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
						<StudioSection index={3} title="Subject Performance" icon={Award} tone="sky" noPadding>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Subject</TableHead>
										<TableHead className="text-right">Entries</TableHead>
										<TableHead className="text-right">Avg %</TableHead>
										<TableHead className="text-right">Pass Rate</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{(data.subject_performance || []).length === 0 ? (
										<TableRow><TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">No marks recorded yet.</TableCell></TableRow>
									) : (
										data.subject_performance.map((s) => (
											<TableRow key={s.name}>
												<TableCell className="font-medium">{s.name}</TableCell>
												<TableCell className="text-right tabular-nums">{s.entries}</TableCell>
												<TableCell className="text-right font-semibold tabular-nums">{s.avg_pct}%</TableCell>
												<TableCell className="text-right tabular-nums">{s.pass_rate}%</TableCell>
											</TableRow>
										))
									)}
								</TableBody>
							</Table>
						</StudioSection>

						<StudioSection index={4} title="Teacher Workload" icon={UserCheck} tone="violet" noPadding>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Teacher</TableHead>
										<TableHead className="text-right">Homeroom</TableHead>
										<TableHead className="text-right">Subjects</TableHead>
										<TableHead className="text-right">Periods / Wk</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{(data.teacher_workload || []).length === 0 ? (
										<TableRow><TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">No teacher profiles added yet.</TableCell></TableRow>
									) : (
										data.teacher_workload.map((t) => (
											<TableRow key={t.id}>
												<TableCell>
													<div className="font-medium text-sm">{t.full_name}</div>
													<div className="text-xs text-muted-foreground">{t.department}</div>
												</TableCell>
												<TableCell className="text-right tabular-nums">{t.homeroom_classes}</TableCell>
												<TableCell className="text-right tabular-nums">{t.subjects_assigned}</TableCell>
												<TableCell className="text-right font-semibold tabular-nums">{t.periods_per_week}</TableCell>
											</TableRow>
										))
									)}
								</TableBody>
							</Table>
						</StudioSection>
					</div>

					{/* Documents Compliance + Medium + Funding Campaigns */}
					<div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
						<StudioSection index={5} title="Enrollment by Medium" icon={Users} tone="emerald">
							{(data.enrollment_by_medium || []).length === 0 ? (
								<p className="text-sm text-muted-foreground">No enrollments yet.</p>
							) : (
								<div className="space-y-2.5">
									{data.enrollment_by_medium.map((m) => (
										<div key={m.name} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
											<span>{m.name} Medium</span>
											<Badge variant="outline" className="tabular-nums">{m.count}</Badge>
										</div>
									))}
								</div>
							)}
						</StudioSection>

						<StudioSection index={6} title="Document Compliance" icon={FileCheck2} tone="amber">
							<div className="space-y-2 text-sm">
								<div className="flex justify-between"><span>Total Files</span><span className="font-semibold tabular-nums">{k.total_docs ?? 0}</span></div>
								<div className="flex justify-between"><span>Verified</span><span className="font-semibold text-emerald-500 tabular-nums">{k.verified_docs ?? 0}</span></div>
								<div className="flex justify-between"><span>Missing Birth Certs</span><span className="font-semibold text-rose-500 tabular-nums">{k.missing_birth_cert ?? 0}</span></div>
								<div className="mt-2 flex flex-wrap gap-1.5 border-t border-border pt-2">
									{Object.entries(data.document_requests_by_status || {}).map(([st, cnt]) => (
										<Badge key={st} variant="outline" className="capitalize text-[10px]">
											{st.replace(/_/g, " ")}: {cnt}
										</Badge>
									))}
								</div>
							</div>
						</StudioSection>

						<StudioSection index={7} title="Funding Campaigns" icon={HeartHandshake} tone="rose">
							{(data.funds || []).length === 0 ? (
								<p className="text-sm text-muted-foreground">No funding campaigns yet.</p>
							) : (
								<div className="space-y-3">
									{data.funds.slice(0, 4).map((f) => {
										const pct = f.target_amount > 0 ? Math.min(100, (f.raised_amount / f.target_amount) * 100) : 0;
										return (
											<div key={f.id} className="space-y-1">
												<div className="flex justify-between text-xs">
													<span className="truncate font-medium">{f.name}</span>
													<span className="tabular-nums text-muted-foreground">{pct.toFixed(0)}%</span>
												</div>
												<div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
													<div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
												</div>
											</div>
										);
									})}
								</div>
							)}
						</StudioSection>
					</div>
				</>
			)}
		</div>
	);
}

