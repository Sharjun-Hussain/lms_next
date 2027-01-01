"use client";

import {
  ArrowLeft,
  Award,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  TrendingUp,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  StudioHeroBanner,
  StudioKpiCard,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { ExamFormModal } from "@/components/exams/ExamFormModal";
import { AccessDenied } from "@/components/general/access-denied";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

function csvCell(val) {
  const raw = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export default function ExamDetailPage() {
  const { id } = useParams();
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const gradeId = useId();
  const maxGradeId = useId();

  const canView = hasPermission("exams:view");
  const canUpdate = hasPermission("exams:update");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [exam, setExam] = useState(null);
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState("");
  const [editOpen, setEditOpen] = useState(false);

  // Manual grade entry modal
  const [gradeOpen, setGradeOpen] = useState(false);
  const [gStudentId, setGStudentId] = useState("");
  const [gScore, setGScore] = useState("");
  const [gMax, setGMax] = useState("100");
  const [savingGrade, setSavingGrade] = useState(false);

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    if (!token || !canView || !id) return;
    try {
      const [eRes, cRes, sRes] = await Promise.all([
        api.get(`/exams/${id}`, auth()),
        api.get("/courses", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/students?size=100", auth()).catch(() => ({ data: { data: { data: [] } } })),
      ]);
      const data = eRes.data?.data || null;
      setExam(data);
      if (data?.max_grade) setGMax(String(data.max_grade));
      setCourses(cRes.data?.data?.data || []);
      setStudents(sRes.data?.data?.data || []);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load exam.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, id, auth, flash]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runAction = async (path, successMsg) => {
    setBusy(true);
    try {
      const res = await api.post(path, {}, auth());
      const extra =
        res.data?.data?.synced !== undefined
          ? ` (${res.data.data.synced} synced${res.data.data.kept ? `, ${res.data.data.kept} manual or published kept` : ""})`
          : "";
      flash("success", `${successMsg}${extra}`);
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const saveGrade = async (e) => {
    e.preventDefault();
    if (!gStudentId) return;
    setSavingGrade(true);
    try {
      await api.post(
        `/exams/${id}/results`,
        {
          student_id: gStudentId,
          grade: Number(gScore),
          grade_max: Number(gMax) || 100,
        },
        auth(),
      );
      flash("success", "Grade recorded.");
      setGradeOpen(false);
      setGScore("");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not save grade.");
    } finally {
      setSavingGrade(false);
    }
  };

  const decideReEval = async (reqId, status) => {
    try {
      await api.patch(`/exams/re-evaluations/${reqId}`, { status }, auth());
      flash("success", `Re-evaluation marked ${status}.`);
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not update request.");
    }
  };

  const results = exam?.results || [];
  const reEvals = exam?.re_evaluations || [];
  const filteredResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    return results.filter((r) => !q || String(r.student?.full_name || "").toLowerCase().includes(q));
  }, [results, search]);

  const passedCount = results.filter((r) => r.passed).length;
  const passRate = results.length > 0 ? Math.round((passedCount / results.length) * 100) : 0;
  const avgPct =
    results.length > 0
      ? Math.round(
          results.reduce((s, r) => {
            const max = Number(r.grade_max || exam?.max_grade || 100);
            return s + (max > 0 && r.grade !== null ? (Number(r.grade) / max) * 100 : 0);
          }, 0) / results.length,
        )
      : 0;
  const pendingReEvals = reEvals.filter((r) => r.status === "pending").length;

  const exportCsv = () => {
    const header = ["Student", "Enrollment No", "Grade", "Max", "Outcome", "Published"];
    const lines = [
      header.map(csvCell).join(","),
      ...filteredResults.map((r) =>
        [
          r.student?.full_name || "",
          r.student?.enrollment_no || "",
          r.grade ?? "",
          r.grade_max ?? exam?.max_grade ?? 100,
          r.passed ? "PASS" : "FAIL",
          r.published_at || "Draft",
        ].map(csvCell).join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `exam-results-${String(id).slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!canView) {
    return (
      <AccessDenied message="You need exams:view permission to view exam details." />
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!exam) {
    return (
      <StudioSection index={0} className="mx-auto max-w-lg py-12 text-center">
        <p className="text-[15px] font-semibold">Exam session not found</p>
        <Button variant="outline" size="sm" asChild className="mt-3">
          <Link href="/exams">All exams</Link>
        </Button>
      </StudioSection>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow={`${exam.course?.name || "Course"} · ${exam.status}`}
        title={exam.title}
        subtitle={`${new Date(exam.opens_at).toLocaleString()} → ${new Date(exam.closes_at).toLocaleString()} · ${exam.duration_min} min · Pass ${exam.pass_mark}%`}
        icon={CalendarDays}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              asChild
              className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/exams">
                <ArrowLeft className="size-4" />
                Exams
              </Link>
            </Button>
            {canUpdate && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditOpen(true)}
                  className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <Pencil className="size-4" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => runAction(`/exams/${id}/sync-grades`, "Grade sync completed")}
                  className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <RefreshCw className={cn("size-4", busy && "animate-spin")} />
                  Sync Grades
                </Button>
                {exam.status === "draft" && (
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => runAction(`/exams/${id}/publish`, "Exam published.")}
                    className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                  >
                    <Send className="size-4" />
                    Publish Exam
                  </Button>
                )}
                {exam.status !== "draft" && (
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => runAction(`/exams/${id}/results/publish`, "Results published.")}
                    className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                  >
                    <CheckCircle2 className="size-4" />
                    Publish Results
                  </Button>
                )}
              </>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard index={1} label="Graded Results" value={String(results.length)} sub={`${passedCount} passed`} icon={ClipboardCheck} tone="violet" />
        <StudioKpiCard index={2} label="Pass Rate" value={`${passRate}%`} sub={`Threshold: ${exam.pass_mark}%`} icon={Award} tone="emerald" />
        <StudioKpiCard index={3} label="Average Score" value={`${avgPct}%`} sub={`Out of ${exam.max_grade ?? 100}`} icon={TrendingUp} tone="blue" />
        <StudioKpiCard index={4} label="Pending Re-evals" value={String(pendingReEvals)} sub={`${reEvals.length} total`} icon={CalendarDays} tone={pendingReEvals > 0 ? "orange" : "slate"} />
      </div>

      {notice && (
        <div
          className={cn(
            studioMotion.in,
            "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[13px]",
            notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
          )}
        >
          {notice.type === "error" ? <XCircle className="size-4 shrink-0" /> : <CheckCircle2 className="size-4 shrink-0" />}
          {notice.text}
        </div>
      )}

      <Tabs defaultValue="results" className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="results">Results ({results.length})</TabsTrigger>
            <TabsTrigger value="reevals">Re-evaluations ({reEvals.length})</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={exportCsv} disabled={filteredResults.length === 0}>
              <Download className="size-3.5" />
              Export CSV
            </Button>
            {canUpdate && (
              <Button size="sm" onClick={() => setGradeOpen(true)}>
                <Plus className="size-4" />
                Enter Grade
              </Button>
            )}
          </div>
        </div>

        <TabsContent value="results">
          <StudioSection index={2} title="Student Grades" icon={Award} tone="violet" noPadding>
            <div className="border-b border-border bg-muted/20 px-5 py-3">
              <div className="relative max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="h-9 pl-9 text-[13px]" placeholder="Search student name..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Outcome</TableHead>
                  <TableHead>Published</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredResults.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="py-10 text-center text-[13px] text-muted-foreground">No results recorded yet.</TableCell></TableRow>
                ) : (
                  filteredResults.map((r) => {
                    const max = Number(r.grade_max ?? exam.max_grade ?? 100);
                    const pct = r.grade !== null && max > 0 ? Math.round((Number(r.grade) / max) * 100) : 0;
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="font-semibold">
                          {r.student ? (
                            <Link href={`/students/${r.student.id}`} className="hover:text-[#6a2ff0]">{r.student.full_name}</Link>
                          ) : r.student_id}
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {r.grade ?? "-"} / {max} <span className="text-muted-foreground">({pct}%)</span>
                        </TableCell>
                        <TableCell>
                          <Badge variant={r.passed ? "success" : "destructive"}>{r.passed ? "PASS" : "FAIL"}</Badge>
                        </TableCell>
                        <TableCell className="text-xs tabular-nums text-muted-foreground">
                          {r.published_at ? new Date(r.published_at).toLocaleString() : "Draft"}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>

        <TabsContent value="reevals">
          <StudioSection index={2} title="Re-evaluation Queue" icon={ClipboardCheck} tone="orange" noPadding>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Decision</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reEvals.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="py-10 text-center text-[13px] text-muted-foreground">No re-evaluation requests.</TableCell></TableRow>
                ) : (
                  reEvals.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className="font-medium">{req.student?.full_name || "-"}</TableCell>
                      <TableCell className="max-w-md text-xs text-muted-foreground">{req.reason}</TableCell>
                      <TableCell><Badge variant="outline">{req.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        {canUpdate && req.status === "pending" && (
                          <div className="inline-flex gap-1">
                            <Button size="sm" variant="outline" className="h-7 px-2 text-xs text-emerald-700" onClick={() => decideReEval(req.id, "approved")}>
                              <Check className="size-3" />
                              Approve
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 px-2 text-xs text-red-600" onClick={() => decideReEval(req.id, "rejected")}>
                              <X className="size-3" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>
      </Tabs>

      <Dialog open={gradeOpen} onOpenChange={setGradeOpen}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
          <div className={cn(studioMotion.hero, "shrink-0")}>
            {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
              <span key={color} aria-hidden="true" className={studioMotion.slat} style={{ "--slat": color, "--i": i }} />
            ))}
            <DialogHeader className="relative p-5 text-left">
              <div className="flex items-center gap-3.5 pr-8">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
                  <ClipboardCheck className="size-5" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div>
                  <DialogTitle className="text-lg font-semibold text-white">Enter / Override Grade</DialogTitle>
                  <DialogDescription className="text-[13px] text-[#cbc6df]">Pass/Fail is automatically calculated against {exam.pass_mark}%.</DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>
          <div className={cn(studioMotion.triLine, "shrink-0")} />
          <form onSubmit={saveGrade} className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Student *</Label>
                <Select value={gStudentId} onValueChange={setGStudentId}>
                  <SelectTrigger><SelectValue placeholder="Pick student" /></SelectTrigger>
                  <SelectContent>
                    {students.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.full_name} ({s.enrollment_no})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 items-end gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={gradeId} className="whitespace-nowrap text-[13px]">Score *</Label>
                  <Input id={gradeId} type="number" step="0.01" min="0" required className="tabular-nums" value={gScore} onChange={(e) => setGScore(e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={maxGradeId} className="whitespace-nowrap text-[13px]">Max Grade</Label>
                  <Input id={maxGradeId} type="number" min="1" className="tabular-nums" value={gMax} onChange={(e) => setGMax(e.target.value)} />
                </div>
              </div>
            </div>
            <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setGradeOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={savingGrade || !gStudentId}>
                {savingGrade && <Loader2 className="size-4 animate-spin" />}
                Save Grade
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ExamFormModal
        open={editOpen}
        onOpenChange={setEditOpen}
        exam={exam}
        courses={courses}
        token={token}
        onSaved={(msg) => { flash("success", msg); loadAll(); }}
      />
    </div>
  );
}
