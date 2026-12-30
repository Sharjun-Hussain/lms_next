"use client";

import {
  Award,
  BookOpen,
  CalendarDays,
  ExternalLink,
  GraduationCap,
  Loader2,
  Receipt,
  RefreshCw,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  StudioHeroBanner,
  StudioIconTile,
  StudioKpiCard,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const fmtMoney = (n) => `LKR ${Number(n || 0).toLocaleString()}`;

/**
 * Upgraded CoDesk-animated Student Portal reading exclusively from /api/v1/portal/*.
 */
export default function StudentPortalPage() {
  const { data: session } = useSession();
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [profile, setProfile] = useState(null);
  const [courses, setCourses] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [launchError, setLaunchError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async () => {
    if (!token) return;
    try {
      const [meRes, cRes, fRes, eRes, rRes, certRes] = await Promise.all([
        api.get("/portal/me", auth()).catch(() => ({ data: { data: null } })),
        api.get("/portal/courses", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/portal/fees", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/portal/exams", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/portal/results", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/portal/certificates", auth()).catch(() => ({ data: { data: { data: [] } } })),
      ]);
      setProfile(meRes.data?.data || null);
      setCourses(cRes.data?.data?.data || []);
      setInvoices(fRes.data?.data?.data || []);
      setExams(eRes.data?.data?.data || []);
      setResults(rRes.data?.data?.data || []);
      setCertificates(certRes.data?.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, [token, auth]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const joinExam = async (examId) => {
    setLaunchError("");
    try {
      const res = await api.post(`/exams/${examId}/launch`, {}, auth());
      const url = res.data?.data?.launch_url;
      if (url) window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setLaunchError(
        err.response?.data?.message || "Could not launch exam right now.",
      );
    }
  };

  const balanceDue = useMemo(
    () =>
      invoices
        .filter((i) => i.status !== "void")
        .reduce((s, i) => s + Math.max(0, Number(i.amount || 0) - Number(i.paid_amount || 0)), 0),
    [invoices],
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-[#6a2ff0]" />
      </div>
    );
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <StudioHeroBanner
        eyebrow="Student Portal"
        title={profile ? profile.full_name : "Welcome, Student"}
        subtitle={
          profile
            ? `Enrollment No: ${profile.enrollment_no} · View courses, fees, exams, results, and certificates.`
            : "Your courses, hall tickets, results, fees, and certificates."
        }
        icon={GraduationCap}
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

      {!profile && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-800 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-300">
          No student record is linked to your account yet. Contact admissions if you expected to see your courses here.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard index={1} label="My Courses" value={String(courses.length)} sub="Active enrollments" icon={BookOpen} tone="violet" />
        <StudioKpiCard index={2} label="Balance Due" value={fmtMoney(balanceDue)} sub={`${invoices.length} invoice(s)`} icon={Wallet} tone={balanceDue > 0 ? "orange" : "emerald"} />
        <StudioKpiCard index={3} label="Upcoming Exams" value={String(exams.length)} sub={`${results.length} published result(s)`} icon={CalendarDays} tone="blue" />
        <StudioKpiCard index={4} label="Certificates" value={String(certificates.length)} sub="Verified credentials" icon={Award} tone="emerald" />
      </div>

      <Tabs defaultValue="courses" className="gap-4">
        <TabsList>
          <TabsTrigger value="courses" className="gap-1.5">
            <BookOpen className="size-3.5" />
            My Courses ({courses.length})
          </TabsTrigger>
          <TabsTrigger value="fees" className="gap-1.5">
            <Receipt className="size-3.5" />
            My Fees ({invoices.length})
          </TabsTrigger>
          <TabsTrigger value="exams" className="gap-1.5">
            <CalendarDays className="size-3.5" />
            Exams & Results
          </TabsTrigger>
          <TabsTrigger value="certificates" className="gap-1.5">
            <Award className="size-3.5" />
            Certificates ({certificates.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="courses">
          {courses.length === 0 ? (
            <StudioSection index={2} className="py-10 text-center">
              <div className="flex flex-col items-center gap-2">
                <StudioIconTile icon={BookOpen} tone="slate" size="lg" />
                <p className="text-[14px] font-semibold">No enrolled courses yet</p>
              </div>
            </StudioSection>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {courses.map((en, idx) => (
                <div
                  key={en.id}
                  style={{ "--i": Math.min(idx + 1, 8) }}
                  className={cn(
                    studioMotion.in,
                    studioMotion.card,
                    studioMotion.interactive,
                    "flex flex-col gap-3 rounded-2xl border border-border bg-card p-5",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <StudioIconTile icon={BookOpen} tone="violet" />
                      <div>
                        <div className="font-semibold">{en.course?.name || "Course"}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">{en.enrollment_no}</div>
                      </div>
                    </div>
                    <Badge variant="success">{en.status}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Batch: {en.batch?.name || "Not assigned"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="fees">
          <StudioSection index={2} title="Fee Invoices" icon={Receipt} tone="orange" noPadding>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="py-10 text-center text-[13px] text-muted-foreground">No invoices found.</TableCell></TableRow>
                ) : (
                  invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-xs tabular-nums">{inv.number}</TableCell>
                      <TableCell className="text-xs">{inv.description}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{fmtMoney(inv.amount)}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">{fmtMoney(inv.paid_amount)}</TableCell>
                      <TableCell className="text-xs tabular-nums">{inv.due_date}</TableCell>
                      <TableCell>
                        <Badge variant={inv.status === "paid" ? "success" : "violet"}>{inv.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>

        <TabsContent value="exams" className="flex flex-col gap-4">
          {launchError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {launchError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {exams.length === 0 ? (
              <StudioSection index={2} className="md:col-span-2 py-8 text-center">
                <p className="text-[13px] text-muted-foreground">No exams scheduled yet.</p>
              </StudioSection>
            ) : (
              exams.map((ex, idx) => (
                <div
                  key={ex.id}
                  style={{ "--i": Math.min(idx + 1, 8) }}
                  className={cn(studioMotion.in, studioMotion.card, "flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-5")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate font-semibold">{ex.title}</span>
                      <Badge variant={ex.type === "assignment" ? "orange" : "violet"} className="shrink-0 text-[10px]">
                        {ex.type === "assignment" ? "Assignment" : "Exam"}
                      </Badge>
                    </div>
                    <Badge variant="outline">{ex.status}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {ex.course?.name}
                    {ex.batch?.name ? ` · ${ex.batch.name}` : " · All batches"}
                    {" · "}
                    {ex.duration_min} min
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums">Opens {new Date(ex.opens_at).toLocaleString()}</div>
                  {ex.status === "published" && (
                    <Button size="sm" className="mt-1 w-fit" onClick={() => joinExam(ex.id)}>
                      <ExternalLink className="size-3.5" />
                      {ex.type === "assignment" ? "Open Assignment" : "Join Exam"}
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>

          <StudioSection index={3} title="Published Results" icon={Award} tone="emerald" noPadding>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exam</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Outcome</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="py-8 text-center text-[13px] text-muted-foreground">No published results yet.</TableCell></TableRow>
                ) : (
                  results.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.exam_session?.title || "-"}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{r.grade} / {r.grade_max}</TableCell>
                      <TableCell><Badge variant={r.passed ? "success" : "destructive"}>{r.passed ? "PASS" : "FAIL"}</Badge></TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>

        <TabsContent value="certificates">
          {certificates.length === 0 ? (
            <StudioSection index={2} className="py-10 text-center">
              <div className="flex flex-col items-center gap-2">
                <StudioIconTile icon={Award} tone="slate" size="lg" />
                <p className="text-[14px] font-semibold">No certificates issued yet</p>
              </div>
            </StudioSection>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {certificates.map((cert, idx) => (
                <div
                  key={cert.id}
                  style={{ "--i": Math.min(idx + 1, 8) }}
                  className={cn(studioMotion.in, studioMotion.card, "flex flex-col gap-3 rounded-2xl border border-border bg-card p-5")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <StudioIconTile icon={Award} tone="emerald" />
                      <div>
                        <div className="font-semibold">{cert.course?.name || "Certificate"}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">{cert.certificate_no}</div>
                      </div>
                    </div>
                    <Badge variant="violet" className="font-mono">{cert.code}</Badge>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
                    <span className="tabular-nums">Issued {cert.issued_on}</span>
                    <Button size="sm" variant="outline" asChild className="h-7 px-2.5 text-xs">
                      <Link href={`/verify/${cert.code}`} target="_blank">
                        <ExternalLink className="size-3" />
                        Verify & View
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </main>
  );
}
