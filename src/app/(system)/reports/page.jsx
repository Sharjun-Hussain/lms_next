"use client";

import {
  BarChart3,
  CheckCircle2,
  Download,
  GraduationCap,
  Loader2,
  Receipt,
  RefreshCw,
  TrendingUp,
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
import { AccessDenied } from "@/components/general/access-denied";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

function csvCell(val) {
  const raw = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export default function ReportsPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();

  const canView = hasPermission("reports:view");
  const canViewRevenue = hasPermission("fees:view");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [funnel, setFunnel] = useState(null);
  const [enrollments, setEnrollments] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [exams, setExams] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const [fRes, eRes, rRes, xRes] = await Promise.all([
        api.get("/reports/funnel", auth()),
        api.get("/reports/enrollments", auth()),
        canViewRevenue ? api.get("/reports/revenue", auth()) : null,
        api.get("/reports/exams", auth()),
      ]);
      setFunnel(fRes.data?.data || null);
      setEnrollments(eRes.data?.data || null);
      setRevenue(rRes?.data?.data || null);
      setExams(xRes.data?.data || null);
    } finally {
      setLoading(false);
    }
  }, [token, canView, canViewRevenue, auth]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  if (!canView) {
    return (
      <AccessDenied message="You need reports:view permission to access Reports." />
    );
  }

  const funnelData = (funnel?.by_status || []).map((r) => ({
    name: r.status,
    count: Number(r.count || 0),
  }));
  const sourceData = (funnel?.by_source || []).map((r) => ({
    name: r.source,
    count: Number(r.count || 0),
  }));
  const methodData = (revenue?.by_method || []).map((r) => ({
    name: r.method,
    total: Number(r.total || 0),
  }));

  const totalLeads = funnelData.reduce((s, r) => s + r.count, 0);
  const totalEnrollments = (enrollments?.by_course || []).reduce(
    (s, r) => s + Number(r.count || 0),
    0,
  );

  const exportEnrollmentsCsv = () => {
    const header = ["Code", "Course", "Enrollments"];
    const lines = [
      header.map(csvCell).join(","),
      ...(enrollments?.by_course || []).map((r) =>
        [r.course_code, r.course_name, r.count].map(csvCell).join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `enrollments-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Executive Analytics"
        title="Reports & Analytics"
        subtitle="Admissions funnel, enrollment distribution, fee collection, and exam performance in real time."
        icon={BarChart3}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
            className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
          >
            <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard index={1} label="Total Leads" value={String(totalLeads)} sub="Across all sources" icon={Users} tone="violet" />
        <StudioKpiCard index={2} label="Course Enrollments" value={String(totalEnrollments)} sub={`${(enrollments?.by_course || []).length} active courses`} icon={GraduationCap} tone="blue" />
        {canViewRevenue && <StudioKpiCard index={3} label="Revenue Collected" value={`LKR ${Number(revenue?.total_collected || 0).toLocaleString()}`} sub={`Outstanding: LKR ${Number(revenue?.outstanding_balance || 0).toLocaleString()}`} icon={TrendingUp} tone="emerald" />}
        <StudioKpiCard index={4} label="Exam Pass Rate" value={`${exams?.pass_rate_pct ?? 0}%`} sub={`Avg score: ${exams?.avg_score_pct ?? 0}%`} icon={CheckCircle2} tone="pink" />
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="size-6 animate-spin text-[#6a2ff0]" />
        </div>
      ) : (
        <Tabs defaultValue="funnel" className="gap-4">
          <TabsList>
            <TabsTrigger value="funnel">Admissions Funnel</TabsTrigger>
            <TabsTrigger value="enrollments">Enrollments</TabsTrigger>
            {canViewRevenue && <TabsTrigger value="revenue">Revenue</TabsTrigger>}
            <TabsTrigger value="exams">Exam Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="funnel" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <StudioSection index={1} title="Leads by Status" tone="violet">
              {funnelData.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-muted-foreground">No lead data yet.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={funnelData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis allowDecimals={false} fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#6a2ff0" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </StudioSection>

            <StudioSection index={2} title="Leads by Source" tone="pink">
              {sourceData.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-muted-foreground">No lead source data yet.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={sourceData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis allowDecimals={false} fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#ef2fb8" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </StudioSection>
          </TabsContent>

          <TabsContent value="enrollments">
            <StudioSection
              index={1}
              title="Enrollments by Course"
              icon={GraduationCap}
              tone="blue"
              noPadding
              actions={
                <Button size="sm" variant="outline" onClick={exportEnrollmentsCsv} disabled={(enrollments?.by_course || []).length === 0}>
                  <Download className="size-3.5" />
                  Export CSV
                </Button>
              }
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead className="text-right">Students</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(enrollments?.by_course || []).length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="py-8 text-center text-[13px] text-muted-foreground">No enrollments yet.</TableCell></TableRow>
                  ) : (
                    (enrollments?.by_course || []).map((row) => (
                      <TableRow key={row.course_id}>
                        <TableCell className="font-mono text-xs">{row.course_code}</TableCell>
                        <TableCell className="font-medium">{row.course_name}</TableCell>
                        <TableCell className="text-right font-mono tabular-nums">{row.count}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </StudioSection>
          </TabsContent>

          {canViewRevenue && <TabsContent value="revenue" className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-2xl">
              <StudioKpiCard index={1} label="Total Collected (LKR)" value={Number(revenue?.total_collected || 0).toLocaleString()} icon={TrendingUp} tone="emerald" />
              <StudioKpiCard index={2} label="Outstanding Balance (LKR)" value={Number(revenue?.outstanding_balance || 0).toLocaleString()} icon={Receipt} tone="orange" />
            </div>

            <StudioSection index={3} title="Collection by Payment Method" tone="orange">
              {methodData.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-muted-foreground">No payments recorded yet.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={methodData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="total" fill="#ff8a1a" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </StudioSection>
          </TabsContent>}

          <TabsContent value="exams" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StudioKpiCard index={1} label="Total Sessions" value={exams?.total_sessions ?? 0} icon={BarChart3} tone="violet" />
            <StudioKpiCard index={2} label="Graded Attempts" value={exams?.total_graded ?? 0} icon={GraduationCap} tone="blue" />
            <StudioKpiCard index={3} label="Pass Rate" value={`${exams?.pass_rate_pct ?? 0}%`} icon={CheckCircle2} tone="emerald" />
            <StudioKpiCard index={4} label="Average Score" value={`${exams?.avg_score_pct ?? 0}%`} icon={TrendingUp} tone="pink" />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
