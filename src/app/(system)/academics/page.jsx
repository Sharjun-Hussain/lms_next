"use client";

import {
  BookOpen,
  Calendar,
  CheckCircle2,
  FolderKanban,
  Layers,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  XCircle,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BatchFormModal,
  BatchSessionsModal,
  CourseFormModal,
  ProgramFormModal,
} from "@/components/academics/AcademicsModals";
import { BulkEnrollStudentsModal } from "@/components/academics/BulkEnrollStudentsModal";
import {
  StudioHeroBanner,
  StudioIconTile,
  StudioKpiCard,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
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

const BATCH_BADGE = {
  planned: "violet",
  active: "success",
  completed: "info",
  cancelled: "destructive",
};

export default function AcademicsPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();

  const canView =
    hasPermission("programs:view") ||
    hasPermission("courses:view") ||
    hasPermission("batches:view");
  const canCreateProg = hasPermission("programs:create");
  const canUpdateProg = hasPermission("programs:update");
  const canDeleteProg = hasPermission("programs:delete");
  const canCreateCourse = hasPermission("courses:create");
  const canUpdateCourse = hasPermission("courses:update");
  const canDeleteCourse = hasPermission("courses:delete");
  const canCreateBatch = hasPermission("batches:create");
  const canUpdateBatch = hasPermission("batches:update");
  const canDeleteBatch = hasPermission("batches:delete");
  const canSyncMoodle = hasPermission("moodle:sync");
  const canViewUsers = hasPermission("users:view");
  const canEnroll =
    hasPermission("enrollments:create") && hasPermission("students:view");

  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [tab, setTab] = useState("courses");
  const [programs, setPrograms] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [plans, setPlans] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [pushingId, setPushingId] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [courseProgramFilter, setCourseProgramFilter] = useState("all");
  const [moodleFilter, setMoodleFilter] = useState("all");
  const [batchCourseFilter, setBatchCourseFilter] = useState("all");
  const [batchStatusFilter, setBatchStatusFilter] = useState("all");
  const [courseView, setCourseView] = useState("table");

  // Modals
  const [progModal, setProgModal] = useState({ open: false, item: null });
  const [courseModal, setCourseModal] = useState({ open: false, item: null });
  const [batchModal, setBatchModal] = useState({ open: false, item: null });
  const [sessionsModal, setSessionsModal] = useState({ open: false, batch: null });
  const [bulkEnrollModal, setBulkEnrollModal] = useState({
    open: false,
    course: null,
    batchId: "none",
  });

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const [pRes, cRes, bRes, uRes, fpRes] = await Promise.all([
        api.get("/programs", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/courses", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/batches", auth()).catch(() => ({ data: { data: { data: [] } } })),
        canViewUsers
          ? api.get("/users?page=1&size=100", auth()).catch(() => ({ data: { data: { data: [] } } }))
          : Promise.resolve({ data: { data: { data: [] } } }),
        canEnroll
          ? api.get("/fees/plans", auth()).catch(() => ({ data: { data: { data: [] } } }))
          : Promise.resolve({ data: { data: { data: [] } } }),
      ]);
      setPrograms(pRes.data?.data?.data || []);
      setCourses(cRes.data?.data?.data || []);
      setBatches(bRes.data?.data?.data || []);
      setUsers(uRes.data?.data?.data || []);
      setPlans(fpRes.data?.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, [token, canView, canViewUsers, canEnroll, auth]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const q = search.trim().toLowerCase();

  const filteredPrograms = useMemo(
    () =>
      programs.filter(
        (p) =>
          !q ||
          p.name?.toLowerCase().includes(q) ||
          p.code?.toLowerCase().includes(q),
      ),
    [programs, q],
  );

  const filteredCourses = useMemo(
    () =>
      courses.filter((c) => {
        if (courseProgramFilter !== "all" && c.program_id !== courseProgramFilter) return false;
        if (moodleFilter === "linked" && !c.moodle_course_id) return false;
        if (moodleFilter === "unlinked" && c.moodle_course_id) return false;
        if (q && !c.name?.toLowerCase().includes(q) && !c.code?.toLowerCase().includes(q)) return false;
        return true;
      }),
    [courses, courseProgramFilter, moodleFilter, q],
  );

  const filteredBatches = useMemo(
    () =>
      batches.filter((b) => {
        if (batchCourseFilter !== "all" && b.course_id !== batchCourseFilter) return false;
        if (batchStatusFilter !== "all" && b.status !== batchStatusFilter) return false;
        if (q && !b.name?.toLowerCase().includes(q) && !b.course?.name?.toLowerCase().includes(q)) return false;
        return true;
      }),
    [batches, batchCourseFilter, batchStatusFilter, q],
  );

  const moodleLinkedCount = courses.filter((c) => c.moodle_course_id).length;
  const activeBatchCount = batches.filter((b) => b.status === "active").length;

  const pushToMoodle = async (courseId) => {
    setPushingId(courseId);
    try {
      await api.post(`/courses/${courseId}/push-moodle`, {}, auth());
      flash("success", "Course created in Moodle and linked.");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not push course to Moodle.");
    } finally {
      setPushingId(null);
    }
  };

  const deleteItem = async (path, label) => {
    try {
      await api.delete(path, auth());
      flash("success", `${label} deleted.`);
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || `Could not delete ${label.toLowerCase()}.`);
    }
  };

  if (!canView) {
    return (
      <AccessDenied message="You need academics permissions to access this page." />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Academics & Curriculum"
        title="Academics"
        subtitle="Manage programs, Moodle-synced courses, student batches, lecturers, and class session schedules."
        icon={BookOpen}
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
            {tab === "programs" && canCreateProg && (
              <Button size="sm" onClick={() => setProgModal({ open: true, item: null })} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                <Plus className="size-4" />
                New Program
              </Button>
            )}
            {tab === "courses" && canCreateCourse && (
              <Button size="sm" onClick={() => setCourseModal({ open: true, item: null })} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                <Plus className="size-4" />
                New Course
              </Button>
            )}
            {tab === "batches" && canCreateBatch && (
              <Button size="sm" onClick={() => setBatchModal({ open: true, item: null })} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                <Plus className="size-4" />
                New Batch
              </Button>
            )}
          </>
        }
      >
        <div className="relative flex flex-wrap items-center gap-2 border-t border-white/10 px-5 py-2.5 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            Programs: {programs.length}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            <Link2 className="size-3" />
            Moodle Linked: {moodleLinkedCount}/{courses.length}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            Active Batches: {activeBatchCount}
          </span>
        </div>
      </StudioHeroBanner>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard index={1} label="Programs" value={String(programs.length)} sub="Academic pathways" icon={FolderKanban} tone="violet" />
        <StudioKpiCard index={2} label="Total Courses" value={String(courses.length)} sub={`${moodleLinkedCount} synced with Moodle`} icon={BookOpen} tone="blue" />
        <StudioKpiCard index={3} label="Active Batches" value={String(activeBatchCount)} sub={`${batches.length} total batches`} icon={Layers} tone="emerald" />
        <StudioKpiCard index={4} label="Unlinked Courses" value={String(Math.max(0, courses.length - moodleLinkedCount))} sub="Pending Moodle push" icon={Link2} tone="orange" />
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="programs" className="gap-1.5">
              <FolderKanban className="size-3.5" />
              Programs ({programs.length})
            </TabsTrigger>
            <TabsTrigger value="courses" className="gap-1.5">
              <BookOpen className="size-3.5" />
              Courses ({courses.length})
            </TabsTrigger>
            <TabsTrigger value="batches" className="gap-1.5">
              <Layers className="size-3.5" />
              Batches ({batches.length})
            </TabsTrigger>
          </TabsList>

          <div className="relative min-w-52 flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 pl-9 text-[13px]"
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* ── PROGRAMS ────────────────────────────────────────────────── */}
        <TabsContent value="programs">
          <StudioSection index={2} title="Academic Programs" icon={FolderKanban} tone="violet" noPadding>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Courses</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                ) : filteredPrograms.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="py-10 text-center text-[13px] text-muted-foreground">No programs found.</TableCell></TableRow>
                ) : (
                  filteredPrograms.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.code}</TableCell>
                      <TableCell>
                        <div className="font-semibold">{p.name}</div>
                        {p.description && <div className="max-w-sm truncate text-xs text-muted-foreground">{p.description}</div>}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">{p.duration_months ? `${p.duration_months} mo` : "-"}</TableCell>
                      <TableCell className="text-xs tabular-nums">{(p.courses || []).length}</TableCell>
                      <TableCell><Badge variant={p.is_active !== false ? "success" : "slate"}>{p.is_active !== false ? "Active" : "Paused"}</Badge></TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          {canUpdateProg && (
                            <Button size="icon" variant="ghost" className="size-8" onClick={() => setProgModal({ open: true, item: p })}>
                              <Pencil className="size-3.5" />
                            </Button>
                          )}
                          {canDeleteProg && (
                            <Button size="icon" variant="ghost" className="size-8" onClick={() => deleteItem(`/programs/${p.id}`, "Program")}>
                              <Trash2 className="size-3.5 text-red-500" />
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
        </TabsContent>

        {/* ── COURSES ─────────────────────────────────────────────────── */}
        <TabsContent value="courses" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card p-3">
            <Select value={courseProgramFilter} onValueChange={setCourseProgramFilter}>
              <SelectTrigger className="h-9 w-48 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All programs</SelectItem>
                {programs.map((pr) => (
                  <SelectItem key={pr.id} value={pr.id}>{pr.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={moodleFilter} onValueChange={setMoodleFilter}>
              <SelectTrigger className="h-9 w-36 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Moodle</SelectItem>
                <SelectItem value="linked">Linked</SelectItem>
                <SelectItem value="unlinked">Unlinked</SelectItem>
              </SelectContent>
            </Select>
            <div className="ml-auto flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
              <button type="button" onClick={() => setCourseView("table")} aria-label="Table view" className={cn("flex size-7 items-center justify-center rounded-md cursor-pointer", courseView === "table" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground")}>
                <List className="size-3.5" />
              </button>
              <button type="button" onClick={() => setCourseView("cards")} aria-label="Card view" className={cn("flex size-7 items-center justify-center rounded-md cursor-pointer", courseView === "cards" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground")}>
                <LayoutGrid className="size-3.5" />
              </button>
            </div>
          </div>

          {courseView === "table" ? (
            <StudioSection index={2} title="Courses Catalog" icon={BookOpen} tone="blue" noPadding>
              <Table>
                <TableHeader>
                  <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead>Lecturers</TableHead>
                  <TableHead>Credits</TableHead>
                  <TableHead>Moodle</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                ) : filteredCourses.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center text-[13px] text-muted-foreground">No courses match your filters.</TableCell></TableRow>
                ) : (
                  filteredCourses.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-xs">{c.code}</TableCell>
                      <TableCell>
                        <div className="font-semibold">{c.name}</div>
                        {c.description && <div className="max-w-xs truncate text-xs text-muted-foreground">{c.description}</div>}
                      </TableCell>
                      <TableCell className="text-xs">{c.program?.name || "Standalone"}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(c.lecturers || []).length === 0 ? (
                            <span className="text-xs text-muted-foreground">Unassigned</span>
                          ) : (
                            c.lecturers.map((l) => (
                              <Badge key={l.id} variant="violet" className="text-[10px]">
                                {l.name}
                              </Badge>
                            ))
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">{c.credits ?? "-"}</TableCell>
                        <TableCell>
                          <Badge variant={c.moodle_course_id ? "success" : "outline"} className="text-[10px] tabular-nums">
                            {c.moodle_course_id ? `#${c.moodle_course_id}` : "Unlinked"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            {canEnroll && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2.5 text-xs"
                                onClick={() =>
                                  setBulkEnrollModal({
                                    open: true,
                                    course: c,
                                    batchId: "none",
                                  })
                                }
                              >
                                <UserPlus className="size-3" />
                                Enroll
                              </Button>
                            )}
                            {!c.moodle_course_id && canSyncMoodle && (
                              <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" disabled={pushingId === c.id} onClick={() => pushToMoodle(c.id)}>
                                {pushingId === c.id ? <Loader2 className="size-3 animate-spin" /> : <Link2 className="size-3" />}
                                Push
                              </Button>
                            )}
                            {canUpdateCourse && (
                              <Button size="icon" variant="ghost" className="size-8" onClick={() => setCourseModal({ open: true, item: c })}>
                                <Pencil className="size-3.5" />
                              </Button>
                            )}
                            {canDeleteCourse && (
                              <Button size="icon" variant="ghost" className="size-8" onClick={() => deleteItem(`/courses/${c.id}`, "Course")}>
                                <Trash2 className="size-3.5 text-red-500" />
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
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredCourses.map((c, idx) => (
                <div
                  key={c.id}
                  style={{ "--i": Math.min(idx + 1, 9) }}
                  className={cn(studioMotion.in, studioMotion.card, "flex flex-col gap-3 rounded-2xl border border-border bg-card p-4")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <StudioIconTile icon={BookOpen} tone="blue" size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-[14px] font-semibold">{c.name}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">{c.code}</div>
                      </div>
                    </div>
                    <Badge variant={c.moodle_course_id ? "success" : "outline"} className="text-[10px]">
                      {c.moodle_course_id ? `Moodle #${c.moodle_course_id}` : "Unlinked"}
                    </Badge>
                  </div>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{c.description || "No description added."}</p>
                  <div className="mt-auto flex items-center justify-between border-t border-border pt-2.5">
                    <span className="text-xs text-muted-foreground">{c.program?.name || "Standalone"}</span>
                    <div className="flex items-center gap-1">
                      {canEnroll && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs"
                          onClick={() =>
                            setBulkEnrollModal({
                              open: true,
                              course: c,
                              batchId: "none",
                            })
                          }
                        >
                          <UserPlus className="size-3" />
                          Enroll
                        </Button>
                      )}
                      {!c.moodle_course_id && canSyncMoodle && (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={pushingId === c.id} onClick={() => pushToMoodle(c.id)}>
                          Push
                        </Button>
                      )}
                      {canUpdateCourse && (
                        <Button size="icon" variant="ghost" className="size-7" onClick={() => setCourseModal({ open: true, item: c })}>
                          <Pencil className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── BATCHES ─────────────────────────────────────────────────── */}
        <TabsContent value="batches" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card p-3">
            <Select value={batchCourseFilter} onValueChange={setBatchCourseFilter}>
              <SelectTrigger className="h-9 w-48 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All courses</SelectItem>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={batchStatusFilter} onValueChange={setBatchStatusFilter}>
              <SelectTrigger className="h-9 w-36 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="planned">Planned</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <StudioSection index={2} title="Student Batches" icon={Layers} tone="emerald" noPadding>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Lecturer</TableHead>
                  <TableHead>Schedule / Dates</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                ) : filteredBatches.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center text-[13px] text-muted-foreground">No batches match your filters.</TableCell></TableRow>
                ) : (
                  filteredBatches.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-semibold">{b.name}</TableCell>
                      <TableCell className="text-xs">{b.course?.name || "-"}</TableCell>
                      <TableCell className="text-xs">{b.lecturer?.name || "-"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div>{b.schedule || "-"}</div>
                        {(b.start_date || b.end_date) && (
                          <div className="tabular-nums text-[11px]">{b.start_date || "?"} → {b.end_date || "?"}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">{b.capacity ?? "-"}</TableCell>
                      <TableCell><Badge variant={BATCH_BADGE[b.status] || "slate"}>{b.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          {canEnroll && b.course && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs"
                              onClick={() =>
                                setBulkEnrollModal({
                                  open: true,
                                  course:
                                    courses.find((c) => c.id === b.course_id) ||
                                    b.course,
                                  batchId: b.id,
                                })
                              }
                            >
                              <UserPlus className="size-3" />
                              Enroll
                            </Button>
                          )}
                          <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setSessionsModal({ open: true, batch: b })}>
                            <Calendar className="size-3" />
                            Sessions
                          </Button>
                          {canUpdateBatch && (
                            <Button size="icon" variant="ghost" className="size-8" onClick={() => setBatchModal({ open: true, item: b })}>
                              <Pencil className="size-3.5" />
                            </Button>
                          )}
                          {canDeleteBatch && (
                            <Button size="icon" variant="ghost" className="size-8" onClick={() => deleteItem(`/batches/${b.id}`, "Batch")}>
                              <Trash2 className="size-3.5 text-red-500" />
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
        </TabsContent>
      </Tabs>

      <ProgramFormModal
        open={progModal.open}
        onOpenChange={(v) => setProgModal((p) => ({ ...p, open: v }))}
        program={progModal.item}
        token={token}
        onSaved={(msg) => { flash("success", msg); loadAll(); }}
      />
      <CourseFormModal
        open={courseModal.open}
        onOpenChange={(v) => setCourseModal((p) => ({ ...p, open: v }))}
        course={courseModal.item}
        programs={programs}
        users={users}
        canAssignLecturers={canCreateCourse}
        token={token}
        onSaved={(msg) => { flash("success", msg); loadAll(); }}
      />
      <BatchFormModal
        open={batchModal.open}
        onOpenChange={(v) => setBatchModal((p) => ({ ...p, open: v }))}
        batch={batchModal.item}
        courses={courses}
        users={users}
        token={token}
        onSaved={(msg) => { flash("success", msg); loadAll(); }}
      />
      <BatchSessionsModal
        open={sessionsModal.open}
        onOpenChange={(v) => setSessionsModal((p) => ({ ...p, open: v }))}
        batch={sessionsModal.batch}
        token={token}
        canUpdate={canUpdateBatch}
      />
      <BulkEnrollStudentsModal
        open={bulkEnrollModal.open}
        onOpenChange={(v) => setBulkEnrollModal((p) => ({ ...p, open: v }))}
        course={bulkEnrollModal.course}
        initialBatchId={bulkEnrollModal.batchId}
        batches={batches}
        plans={plans}
        token={token}
        onEnrolled={async ({ type, text }) => {
          flash(type, text);
          await loadAll();
        }}
      />
    </div>
  );
}
