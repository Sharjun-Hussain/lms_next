"use client";

import {
  ArrowRight,
  Award,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const EXAM_BADGE = {
  draft: "slate",
  published: "info",
  results_published: "success",
  closed: "orange",
};

const REQ_BADGE = {
  pending: "orange",
  approved: "success",
  rejected: "destructive",
};

export default function ExamsPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();

  const canView = hasPermission("exams:view");
  const canCreate = hasPermission("exams:create");
  const canUpdate = hasPermission("exams:update");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [tab, setTab] = useState("sessions");
  const [exams, setExams] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [reEvals, setReEvals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("opens_desc");
  const [reqFilter, setReqFilter] = useState("all");

  // Modal
  const [examModal, setExamModal] = useState({ open: false, item: null });

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const [eRes, cRes, bRes, rRes] = await Promise.all([
        api.get("/exams", auth()),
        api.get("/courses", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/batches", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/exams/re-evaluations", auth()).catch(() => ({ data: { data: { data: [] } } })),
      ]);
      setExams(eRes.data?.data?.data || []);
      setCourses(cRes.data?.data?.data || []);
      setBatches(bRes.data?.data?.data || []);
      setReEvals(rRes.data?.data?.data || []);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load exams.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, auth, flash]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const publishedCount = exams.filter((e) => e.status === "published").length;
  const resultsPublishedCount = exams.filter((e) => e.status === "results_published").length;
  const pendingReEvals = reEvals.filter((r) => r.status === "pending").length;

  const filteredExams = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = exams.filter((ex) => {
      if (courseFilter !== "all" && ex.course_id !== courseFilter) return false;
      if (batchFilter !== "all" && ex.batch_id !== batchFilter) return false;
      if (typeFilter !== "all" && (ex.type || "exam") !== typeFilter) return false;
      if (statusFilter !== "all" && ex.status !== statusFilter) return false;
      if (q && !ex.title?.toLowerCase().includes(q) && !ex.course?.name?.toLowerCase().includes(q) && !ex.batch?.name?.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...rows].sort((a, b) => {
      if (sort === "opens_asc") return new Date(a.opens_at) - new Date(b.opens_at);
      if (sort === "title_asc") return String(a.title || "").localeCompare(String(b.title || ""));
      return new Date(b.opens_at) - new Date(a.opens_at);
    });
  }, [exams, search, courseFilter, batchFilter, typeFilter, statusFilter, sort]);

  const filteredReEvals = useMemo(
    () => reEvals.filter((r) => reqFilter === "all" || r.status === reqFilter),
    [reEvals, reqFilter],
  );

  const publishExam = async (id) => {
    setBusyId(`pub:${id}`);
    try {
      await api.post(`/exams/${id}/publish`, {}, auth());
      flash("success", "Exam published and students notified.");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not publish exam.");
    } finally {
      setBusyId(null);
    }
  };

  const syncGrades = async (id) => {
    setBusyId(`sync:${id}`);
    try {
      const res = await api.post(`/exams/${id}/sync-grades`, {}, auth());
      const sum = res.data?.data || {};
      flash("success", `Grade sync finished (${sum.synced ?? sum.updated ?? 0} updated${sum.kept ? `, ${sum.kept} manual or published kept` : ""}).`);
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Grade sync failed.");
    } finally {
      setBusyId(null);
    }
  };

  const decideReEval = async (reqId, decision) => {
    setBusyId(`req:${reqId}`);
    try {
      await api.patch(`/exams/re-evaluations/${reqId}`, { status: decision }, auth());
      flash("success", `Re-evaluation marked ${decision}.`);
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not update request.");
    } finally {
      setBusyId(null);
    }
  };

  if (!canView) {
    return (
      <AccessDenied message="You need exams:view permission to access Exams." />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Assessments & Grading"
        title="Exams & Assignments"
        subtitle="Schedule batch-specific or course-wide Moodle exams & assignments, sync grades, publish results, and review re-evaluations."
        icon={CalendarDays}
        actions={
          <>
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
            {canCreate && (
              <Button
                size="sm"
                onClick={() => setExamModal({ open: true, item: null })}
                className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
              >
                <Plus className="size-4" />
                Schedule Exam
              </Button>
            )}
          </>
        }
      >
        <div className="relative flex flex-wrap items-center gap-2 border-t border-white/10 px-5 py-2.5 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            Live / Published: {publishedCount}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            Results Out: {resultsPublishedCount}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            Pending Re-evals: {pendingReEvals}
          </span>
        </div>
      </StudioHeroBanner>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard index={1} label="Total Sessions" value={String(exams.length)} sub="Scheduled across courses" icon={CalendarDays} tone="violet" />
        <StudioKpiCard index={2} label="Published / Live" value={String(publishedCount)} sub="Open to enrolled students" icon={Send} tone="blue" />
        <StudioKpiCard index={3} label="Results Published" value={String(resultsPublishedCount)} sub="Grades visible in portal" icon={Award} tone="emerald" />
        <StudioKpiCard index={4} label="Pending Re-evals" value={String(pendingReEvals)} sub={`${reEvals.length} total requests`} icon={ClipboardCheck} tone={pendingReEvals > 0 ? "orange" : "slate"} />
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

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList>
          <TabsTrigger value="sessions" className="gap-1.5">
            <CalendarDays className="size-3.5" />
            Exam Sessions ({exams.length})
          </TabsTrigger>
          <TabsTrigger value="reevals" className="gap-1.5">
            <ClipboardCheck className="size-3.5" />
            Re-evaluations
            {pendingReEvals > 0 && (
              <Badge variant="orange" className="ml-0.5 px-1.5 py-0 text-[10px] tabular-nums">
                {pendingReEvals}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sessions">
          <StudioSection index={2} title="Exam Schedule" icon={CalendarDays} tone="violet" noPadding>
            <div className="flex flex-wrap items-center gap-2.5 border-b border-border bg-muted/20 px-5 py-3">
              <div className="relative min-w-52 flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="h-9 pl-9 text-[13px]" placeholder="Search exam title or course..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <Select value={courseFilter} onValueChange={(v) => { setCourseFilter(v); setBatchFilter("all"); }}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All courses</SelectItem>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={batchFilter} onValueChange={setBatchFilter}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All batches</SelectItem>
                  {batches
                    .filter((b) => courseFilter === "all" || b.course_id === courseFilter)
                    .map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="exam">Exams</SelectItem>
                  <SelectItem value="assignment">Assignments</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="results_published">Results Published</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={setSort}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="opens_desc">Latest first</SelectItem>
                  <SelectItem value="opens_asc">Soonest first</SelectItem>
                  <SelectItem value="title_asc">Title A → Z</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Assessment</TableHead>
                  <TableHead>Course & Batch</TableHead>
                  <TableHead>Window</TableHead>
                  <TableHead>Moodle Ref</TableHead>
                  <TableHead>Results</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                ) : filteredExams.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center text-[13px] text-muted-foreground">No exam sessions match your filters.</TableCell></TableRow>
                ) : (
                  filteredExams.map((ex) => {
                    const results = ex.results || [];
                    const passed = results.filter((r) => r.passed).length;
                    return (
                      <TableRow key={ex.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Link href={`/exams/${ex.id}`} className="font-semibold hover:text-[#6a2ff0]">{ex.title}</Link>
                            <Badge variant={ex.type === "assignment" ? "orange" : "violet"} className="px-1.5 py-0 text-[10px]">
                              {ex.type === "assignment" ? "Assignment" : "Exam"}
                            </Badge>
                          </div>
                          <div className="text-[11px] text-muted-foreground tabular-nums">
                            {ex.duration_min} min · Pass {ex.pass_mark ?? 50}%
                            {ex.venue ? ` · ${ex.venue}` : ""}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-medium">{ex.course?.name || "-"}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {ex.batch?.name || "All batches"}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs tabular-nums">
                          {new Date(ex.opens_at).toLocaleString()}
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {ex.type === "assignment"
                            ? (ex.moodle_assignment_id ? `Assign #${ex.moodle_assignment_id}` : "-")
                            : (ex.moodle_quiz_id ? `Quiz #${ex.moodle_quiz_id}` : "-")}
                        </TableCell>
                        <TableCell className="text-xs tabular-nums">
                          {results.length > 0 ? `${passed}/${results.length} passed` : "0"}
                        </TableCell>
                        <TableCell><Badge variant={EXAM_BADGE[ex.status] || "slate"}>{ex.status}</Badge></TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            {canUpdate && ex.status === "draft" && (
                              <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busyId === `pub:${ex.id}`} onClick={() => publishExam(ex.id)}>
                                {busyId === `pub:${ex.id}` ? <Loader2 className="size-3 animate-spin" /> : <Send className="size-3" />}
                                Publish
                              </Button>
                            )}
                            {canUpdate && ex.moodle_quiz_id && (
                              <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busyId === `sync:${ex.id}`} onClick={() => syncGrades(ex.id)}>
                                {busyId === `sync:${ex.id}` ? <Loader2 className="size-3 animate-spin" /> : <RotateCcw className="size-3" />}
                                Sync
                              </Button>
                            )}
                            {canUpdate && (
                              <Button size="icon" variant="ghost" className="size-8" onClick={() => setExamModal({ open: true, item: ex })}>
                                <Pencil className="size-3.5" />
                              </Button>
                            )}
                            <Button size="icon" variant="ghost" className="size-8" asChild>
                              <Link href={`/exams/${ex.id}`} aria-label="Open exam"><ArrowRight className="size-4" /></Link>
                            </Button>
                          </div>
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
          <StudioSection index={2} title="Re-evaluation Requests" icon={ClipboardCheck} tone="orange" noPadding>
            <div className="flex items-center gap-2.5 border-b border-border bg-muted/20 px-5 py-3">
              <Select value={reqFilter} onValueChange={setReqFilter}>
                <SelectTrigger className="h-9 w-36 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All requests</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Exam</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Decision</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReEvals.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="py-10 text-center text-[13px] text-muted-foreground">No re-evaluation requests.</TableCell></TableRow>
                ) : (
                  filteredReEvals.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs font-semibold">
                        {r.student?.full_name || "-"}
                        <div className="font-mono text-[10px] text-muted-foreground">{r.student?.enrollment_no}</div>
                      </TableCell>
                      <TableCell className="text-xs">{r.exam_session?.title || "-"}</TableCell>
                      <TableCell className="max-w-sm text-xs text-muted-foreground">{r.reason || "-"}</TableCell>
                      <TableCell><Badge variant={REQ_BADGE[r.status] || "slate"}>{r.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        {canUpdate && r.status === "pending" && (
                          <div className="inline-flex items-center gap-1">
                            <Button size="sm" variant="outline" className="h-7 px-2 text-xs text-emerald-700" disabled={busyId === `req:${r.id}`} onClick={() => decideReEval(r.id, "approved")}>
                              <Check className="size-3" />
                              Approve
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 px-2 text-xs text-red-600" disabled={busyId === `req:${r.id}`} onClick={() => decideReEval(r.id, "rejected")}>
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

      <ExamFormModal
        open={examModal.open}
        onOpenChange={(v) => setExamModal((p) => ({ ...p, open: v }))}
        exam={examModal.item}
        courses={courses}
        batches={batches}
        token={token}
        onSaved={(msg) => { flash("success", msg); loadAll(); }}
      />
    </div>
  );
}
