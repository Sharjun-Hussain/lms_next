"use client";

import {
  CheckSquare,
  Link2,
  Loader2,
  Search,
  Square,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import studioMotion from "@/components/design/lms-motion.module.css";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Switch } from "@/components/ui/switch";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

const STATUS_BADGE = {
  applying: "violet",
  active: "success",
  suspended: "destructive",
  completed: "info",
  alumni: "slate",
};

const initials = (name) =>
  String(name || "S")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

/**
 * CoDesk-animated Bulk Enroll Students modal scoped to a single course
 * (and optional pre-selected batch). Uses debounced server-side search so
 * institutes with large student directories can filter cleanly.
 */
export function BulkEnrollStudentsModal({
  open,
  onOpenChange,
  course,
  initialBatchId = "none",
  batches = [],
  plans = [],
  token,
  onEnrolled,
}) {
  const searchId = useId();
  const dateId = useId();
  const welcomeId = useId();
  const hideEnrolledId = useId();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [moodleFilter, setMoodleFilter] = useState("all");
  const [hideEnrolled, setHideEnrolled] = useState(false);

  const [batchId, setBatchId] = useState("none");
  const [planId, setPlanId] = useState("none");
  const [enrolledOn, setEnrolledOn] = useState("");
  const [sendWelcome, setSendWelcome] = useState(true);

  const [students, setStudents] = useState([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [enrolledMap, setEnrolledMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  // Reset form state when modal opens for a course/batch
  useEffect(() => {
    if (!open) return;
    setQuery("");
    setDebouncedQuery("");
    setStatusFilter("all");
    setMoodleFilter("all");
    setHideEnrolled(false);
    setBatchId(initialBatchId || "none");
    setPlanId("none");
    setEnrolledOn(new Date().toISOString().slice(0, 10));
    setSendWelcome(true);
    setSelectedIds([]);
    setError("");
  }, [open, initialBatchId]);

  // Debounce server-side student search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  // Fetch existing active enrollments for this course so already-enrolled students are marked
  useEffect(() => {
    if (!open || !course?.id || !token) return;
    let cancelled = false;
    api
      .get(`/enrollments?course_id=${course.id}&status=active&size=500`, auth())
      .then((res) => {
        if (cancelled) return;
        const rows = res.data?.data?.data || res.data?.data || [];
        const map = {};
        for (const row of rows) {
          if (row.student_id) {
            map[row.student_id] = row.batch?.name || "Active";
          }
        }
        setEnrolledMap(map);
      })
      .catch(() => {
        if (!cancelled) setEnrolledMap({});
      });
    return () => {
      cancelled = true;
    };
  }, [open, course?.id, token, auth]);

  // Fetch students from server with search/status/moodle filters
  useEffect(() => {
    if (!open || !token) return;
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({ page: "1", size: "100" });
    if (debouncedQuery) params.set("search", debouncedQuery);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (moodleFilter !== "all") params.set("moodle", moodleFilter);

    api
      .get(`/students?${params.toString()}`, auth())
      .then((res) => {
        if (cancelled) return;
        const rows = res.data?.data?.data || res.data?.data || [];
        const total = res.data?.data?.pagination?.total ?? rows.length;
        setStudents(rows);
        setTotalStudents(total);
      })
      .catch((err) => {
        if (cancelled) return;
        setStudents([]);
        setError(err.response?.data?.message || "Could not load students.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, token, debouncedQuery, statusFilter, moodleFilter, auth]);

  const courseBatches = useMemo(
    () =>
      course?.id
        ? batches.filter((b) => !b.course_id || b.course_id === course.id)
        : [],
    [batches, course?.id],
  );

  const visibleStudents = useMemo(
    () =>
      hideEnrolled ? students.filter((s) => !enrolledMap[s.id]) : students,
    [students, hideEnrolled, enrolledMap],
  );

  const selectableVisible = useMemo(
    () => visibleStudents.filter((s) => !enrolledMap[s.id]),
    [visibleStudents, enrolledMap],
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedCount = selectedIds.length;
  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((s) => selectedSet.has(s.id));

  const toggleStudent = (studentId) => {
    if (enrolledMap[studentId]) return;
    setSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId],
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleIds = new Set(selectableVisible.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
      return;
    }
    setSelectedIds((prev) => {
      const merged = new Set(prev);
      for (const s of selectableVisible) {
        if (merged.size >= 100) break;
        merged.add(s.id);
      }
      return [...merged];
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!course?.id || selectedCount === 0) {
      setError("Select at least one student to enroll.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await api.post(
        "/enrollments/bulk-students",
        {
          course_id: course.id,
          batch_id: batchId === "none" ? null : batchId,
          fee_plan_id: planId === "none" ? null : planId,
          enrolled_on: enrolledOn || undefined,
          send_welcome: sendWelcome,
          student_ids: selectedIds,
        },
        auth(),
      );
      const summary = res.data?.data?.summary || {};
      const parts = [
        `Enrolled ${summary.enrolled_count || 0} student(s) in ${course.name}`,
      ];
      if (summary.invoices_created) {
        parts.push(`${summary.invoices_created} invoice(s) generated`);
      }
      if (summary.moodle_synced) {
        parts.push(`${summary.moodle_synced} Moodle synced`);
      }
      if (summary.skipped_count) {
        parts.push(`${summary.skipped_count} skipped`);
      }
      if (summary.failed_count) {
        parts.push(`${summary.failed_count} failed`);
      }

      if (onEnrolled) {
        await onEnrolled({
          type:
            summary.failed_count > 0 && !summary.enrolled_count
              ? "error"
              : "success",
          text: `${parts.join(" · ")}.`,
        });
      }
      onOpenChange(false);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Bulk student enrollment failed. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
        {/* Animated CoDesk modal hero */}
        <div className={cn(studioMotion.hero, "shrink-0")}>
          {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
            <span
              key={color}
              aria-hidden="true"
              className={studioMotion.slat}
              style={{ "--slat": color, "--i": i }}
            />
          ))}
          <DialogHeader className="relative px-6 py-5 text-left">
            <div className="flex items-start gap-3.5 pr-8">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white ring-1 ring-white/20">
                <UserPlus className="size-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-[18px] font-bold tracking-tight text-white">
                  Bulk Enroll Students
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] text-white/75">
                  Enroll multiple students into{" "}
                  <span className="font-semibold text-white">
                    {course?.name || "this course"}
                  </span>
                  {course?.code ? ` (${course.code})` : ""} with optional batch,
                  fee plan, and automatic Moodle sync.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className={studioMotion.triLine} />
        </div>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          {/* Scrollable modal body */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {/* Enrollment config defaults */}
            <div
              className={cn(
                studioMotion.in,
                "grid grid-cols-1 items-end gap-3 rounded-xl border bg-muted/40 p-3.5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.85fr_auto]",
              )}
              style={{ "--i": 1 }}
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[12px]">
                  Batch (optional)
                </Label>
                <Select value={batchId} onValueChange={setBatchId}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="No batch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No batch</SelectItem>
                    {courseBatches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[12px]">
                  Fee Plan (optional)
                </Label>
                <Select value={planId} onValueChange={setPlanId}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="No fee plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No fee plan</SelectItem>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label
                  htmlFor={dateId}
                  className="whitespace-nowrap text-[12px]"
                >
                  Enrollment Date
                </Label>
                <Input
                  id={dateId}
                  type="date"
                  value={enrolledOn}
                  onChange={(e) => setEnrolledOn(e.target.value)}
                  className="bg-background tabular-nums"
                />
              </div>

              <div className="flex h-9 items-center gap-2 rounded-lg border bg-background px-3">
                <Switch
                  id={welcomeId}
                  checked={sendWelcome}
                  onCheckedChange={setSendWelcome}
                />
                <Label
                  htmlFor={welcomeId}
                  className="cursor-pointer whitespace-nowrap text-[12px]"
                >
                  Welcome email
                </Label>
              </div>
            </div>

            {/* Search & Student filters */}
            <div
              className={cn(studioMotion.in, "space-y-3")}
              style={{ "--i": 2 }}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_0.9fr]">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label
                    htmlFor={searchId}
                    className="whitespace-nowrap text-[12px]"
                  >
                    Search students
                  </Label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id={searchId}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Name, enrollment no, email, or phone..."
                      className="pl-9 pr-8"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Clear student search"
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[12px]">Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="applying">Applying</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="alumni">Alumni</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[12px]">
                    Moodle Account
                  </Label>
                  <Select value={moodleFilter} onValueChange={setMoodleFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All students</SelectItem>
                      <SelectItem value="linked">Linked</SelectItem>
                      <SelectItem value="unlinked">Not linked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    onClick={toggleSelectAllVisible}
                    disabled={selectableVisible.length === 0 || loading}
                  >
                    {allVisibleSelected ? (
                      <Square className="size-3.5" />
                    ) : (
                      <CheckSquare className="size-3.5" />
                    )}
                    {allVisibleSelected
                      ? "Unselect visible"
                      : `Select all visible (${selectableVisible.length})`}
                  </Button>
                  {selectedCount > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => setSelectedIds([])}
                    >
                      Clear selection
                    </Button>
                  )}
                  <label
                    htmlFor={hideEnrolledId}
                    className="ml-1 inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground"
                  >
                    <Checkbox
                      id={hideEnrolledId}
                      checked={hideEnrolled}
                      onCheckedChange={(v) => setHideEnrolled(Boolean(v))}
                    />
                    Hide already enrolled
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  {totalStudents > students.length && (
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      Showing {students.length} of {totalStudents} (refine search)
                    </span>
                  )}
                  <Badge
                    variant={selectedCount > 0 ? "violet" : "outline"}
                    className="tabular-nums"
                  >
                    {selectedCount} / 100 max
                  </Badge>
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}

            {/* Student selection list */}
            <div
              className={cn(
                studioMotion.in,
                "overflow-hidden rounded-xl border bg-card",
              )}
              style={{ "--i": 3 }}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Loading students...
                </div>
              ) : visibleStudents.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                  <Users className="size-7 text-muted-foreground/60" />
                  <p className="text-[13px] font-medium text-foreground">
                    No matching students found
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Try adjusting your search query or filters.
                  </p>
                </div>
              ) : (
                <div className="divide-y">
                  {visibleStudents.map((s) => {
                    const enrolledBatch = enrolledMap[s.id];
                    const isAlready = Boolean(enrolledBatch);
                    const isChecked = selectedSet.has(s.id);
                    const inputId = `bulk-student-${s.id}`;

                    return (
                      <label
                        key={s.id}
                        htmlFor={inputId}
                        className={cn(
                          "flex items-center gap-3 px-4 py-2.5 transition-colors",
                          isAlready
                            ? "cursor-not-allowed bg-muted/30 opacity-70"
                            : "cursor-pointer hover:bg-muted/40",
                          isChecked && "bg-[#6a2ff0]/[0.05] dark:bg-[#6a2ff0]/10",
                        )}
                      >
                        <Checkbox
                          id={inputId}
                          checked={isAlready || isChecked}
                          disabled={isAlready}
                          onCheckedChange={() => toggleStudent(s.id)}
                        />
                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#6a2ff0]/10 text-[11px] font-bold text-[#6a2ff0] dark:bg-[#6a2ff0]/20 dark:text-[#b99aff]">
                          {initials(s.full_name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-[13.5px] font-semibold text-foreground">
                              {s.full_name}
                            </span>
                            <Badge
                              variant="outline"
                              className="font-mono text-[10px] tabular-nums"
                            >
                              {s.enrollment_no}
                            </Badge>
                            <Badge
                              variant={STATUS_BADGE[s.status] || "slate"}
                              className="text-[10px]"
                            >
                              {s.status}
                            </Badge>
                            {s.moodle_user_id && (
                              <Badge
                                variant="success"
                                className="gap-1 text-[10px] tabular-nums"
                              >
                                <Link2 className="size-2.5" />
                                Moodle #{s.moodle_user_id}
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                            {[s.email, s.phone].filter(Boolean).join(" · ") ||
                              "No contact info"}
                          </p>
                        </div>
                        {isAlready && (
                          <Badge
                            variant="info"
                            className="shrink-0 text-[10px]"
                          >
                            {enrolledBatch === "Active"
                              ? "Already enrolled"
                              : `Enrolled · ${enrolledBatch}`}
                          </Badge>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Pinned footer */}
          <DialogFooter className="shrink-0 items-center justify-between gap-3 border-t bg-muted/30 px-6 py-4 sm:justify-between">
            <p className="text-xs text-muted-foreground tabular-nums">
              {selectedCount > 0
                ? `${selectedCount} student${selectedCount === 1 ? "" : "s"} selected for ${course?.name || "course"}`
                : `${Object.keys(enrolledMap).length} already enrolled in this course`}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || selectedCount === 0}>
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <UserPlus className="size-4" />
                )}
                {selectedCount > 0
                  ? `Enroll ${selectedCount} Student${selectedCount === 1 ? "" : "s"}`
                  : "Enroll Selected"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

