"use client";

import {
  BookOpen,
  CheckSquare,
  Layers,
  Link2,
  Loader2,
  Search,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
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

/**
 * CoDesk-animated Bulk Course Enrollment modal for a student.
 * Supports live search (name / code / program / Moodle ID), program & Moodle
 * filters, select-all-visible, shared defaults, and per-course batch/fee plan.
 */
export function BulkEnrollCoursesModal({
  open,
  onOpenChange,
  studentId,
  studentName,
  courses = [],
  batches = [],
  plans = [],
  enrolledCourseIds = [],
  token,
  onEnrolled,
}) {
  const searchId = useId();
  const dateId = useId();
  const welcomeId = useId();
  const hideEnrolledId = useId();

  const [query, setQuery] = useState("");
  const [programFilter, setProgramFilter] = useState("all");
  const [moodleFilter, setMoodleFilter] = useState("all");
  const [hideEnrolled, setHideEnrolled] = useState(false);

  const [enrolledOn, setEnrolledOn] = useState("");
  const [defaultPlanId, setDefaultPlanId] = useState("none");
  const [sendWelcome, setSendWelcome] = useState(true);

  // Map: courseId -> { batchId: string, planId: string }
  const [selected, setSelected] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const activeSet = useMemo(
    () => new Set(enrolledCourseIds || []),
    [enrolledCourseIds],
  );

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setProgramFilter("all");
    setMoodleFilter("all");
    setHideEnrolled(false);
    setEnrolledOn(new Date().toISOString().slice(0, 10));
    setDefaultPlanId("none");
    setSendWelcome(true);
    setSelected({});
    setError("");
  }, [open]);

  const programs = useMemo(() => {
    const map = new Map();
    for (const c of courses) {
      if (c.program?.id && !map.has(c.program.id)) {
        map.set(c.program.id, c.program.name);
      }
    }
    return [...map.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [courses]);

  const batchesByCourse = useMemo(() => {
    const map = new Map();
    for (const b of batches) {
      const key = b.course_id || "__global__";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(b);
    }
    return map;
  }, [batches]);

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      if (c.is_active === false) return false;
      if (hideEnrolled && activeSet.has(c.id)) return false;
      if (programFilter !== "all" && c.program?.id !== programFilter) {
        return false;
      }
      if (moodleFilter === "linked" && !c.moodle_course_id) return false;
      if (moodleFilter === "unlinked" && c.moodle_course_id) return false;
      if (!q) return true;
      const haystack = [
        c.name,
        c.code,
        c.program?.name,
        c.program?.code,
        c.moodle_course_id ? `moodle ${c.moodle_course_id}` : "",
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [courses, query, programFilter, moodleFilter, hideEnrolled, activeSet]);

  const selectableVisible = useMemo(
    () => filteredCourses.filter((c) => !activeSet.has(c.id)),
    [filteredCourses, activeSet],
  );

  const selectedIds = useMemo(() => Object.keys(selected), [selected]);
  const selectedCount = selectedIds.length;
  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((c) => Boolean(selected[c.id]));

  const toggleCourse = (courseId) => {
    if (activeSet.has(courseId)) return;
    setSelected((prev) => {
      if (prev[courseId]) {
        const next = { ...prev };
        delete next[courseId];
        return next;
      }
      const courseBatches = batchesByCourse.get(courseId) || [];
      return {
        ...prev,
        [courseId]: {
          batchId: courseBatches.length === 1 ? courseBatches[0].id : "none",
          planId: defaultPlanId,
        },
      };
    });
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelected((prev) => {
        const next = { ...prev };
        for (const c of selectableVisible) {
          delete next[c.id];
        }
        return next;
      });
      return;
    }
    setSelected((prev) => {
      const next = { ...prev };
      for (const c of selectableVisible) {
        if (!next[c.id]) {
          const courseBatches = batchesByCourse.get(c.id) || [];
          next[c.id] = {
            batchId: courseBatches.length === 1 ? courseBatches[0].id : "none",
            planId: defaultPlanId,
          };
        }
      }
      return next;
    });
  };

  const applyDefaultPlanToSelected = () => {
    setSelected((prev) => {
      const next = {};
      for (const [cid, cfg] of Object.entries(prev)) {
        next[cid] = { ...cfg, planId: defaultPlanId };
      }
      return next;
    });
  };

  const updateRowField = (courseId, field, value) => {
    setSelected((prev) => {
      if (!prev[courseId]) return prev;
      return {
        ...prev,
        [courseId]: { ...prev[courseId], [field]: value },
      };
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (selectedCount === 0) {
      setError("Select at least one course to enroll.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const items = selectedIds.map((courseId) => ({
        course_id: courseId,
        batch_id:
          selected[courseId]?.batchId === "none"
            ? null
            : selected[courseId]?.batchId || null,
        fee_plan_id:
          selected[courseId]?.planId === "none"
            ? null
            : selected[courseId]?.planId || null,
      }));
      const res = await api.post(
        "/enrollments/bulk",
        {
          student_id: studentId,
          enrolled_on: enrolledOn || undefined,
          send_welcome: sendWelcome,
          items,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = res.data?.data || {};
      const summary = data.summary || {};
      const parts = [`Enrolled in ${summary.enrolled_count || 0} course(s)`];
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
          type: summary.failed_count > 0 && !summary.enrolled_count ? "error" : "success",
          text: `${parts.join(" · ")}.`,
        });
      }
      onOpenChange(false);
    } catch (err) {
      setError(
        err.response?.data?.message || "Bulk enrollment failed. Please try again.",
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
                <Layers className="size-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-[18px] font-bold tracking-tight text-white">
                  Bulk Enroll Courses
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] text-white/75">
                  Search, filter, and enroll{" "}
                  <span className="font-semibold text-white">
                    {studentName || "this student"}
                  </span>{" "}
                  into multiple courses at once with optional batches and fee plans.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className={studioMotion.triLine} />
        </div>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          {/* Scrollable modal body */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {/* Search & Filters */}
            <div
              className={cn(
                studioMotion.in,
                "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_0.9fr]",
              )}
              style={{ "--i": 1 }}
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={searchId} className="whitespace-nowrap text-[12px]">
                  Search courses
                </Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id={searchId}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Name, code, program, or Moodle ID..."
                    className="pl-9 pr-8"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear course search"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[12px]">Program</Label>
                <Select value={programFilter} onValueChange={setProgramFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All programs" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All programs</SelectItem>
                    {programs.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[12px]">Moodle Sync</Label>
                <Select value={moodleFilter} onValueChange={setMoodleFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All courses</SelectItem>
                    <SelectItem value="linked">Moodle linked</SelectItem>
                    <SelectItem value="unlinked">Not linked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Defaults & Quick Actions Bar */}
            <div
              className={cn(
                studioMotion.in,
                "flex flex-col gap-3 rounded-xl border bg-muted/40 p-3.5",
              )}
              style={{ "--i": 2 }}
            >
              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[0.85fr_1.15fr_auto_auto]">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={dateId} className="whitespace-nowrap text-[12px]">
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

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[12px]">
                    Default Fee Plan
                  </Label>
                  <Select value={defaultPlanId} onValueChange={setDefaultPlanId}>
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

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 whitespace-nowrap bg-background"
                  onClick={applyDefaultPlanToSelected}
                  disabled={selectedCount === 0}
                >
                  <Sparkles className="size-3.5" />
                  Apply plan to selected
                </Button>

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

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 bg-background px-2.5 text-xs"
                    onClick={toggleSelectAllVisible}
                    disabled={selectableVisible.length === 0}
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
                      onClick={() => setSelected({})}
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
                <Badge variant={selectedCount > 0 ? "violet" : "outline"} className="tabular-nums">
                  {selectedCount} selected
                </Badge>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}

            {/* Course selection list */}
            <div
              className={cn(
                studioMotion.in,
                "overflow-hidden rounded-xl border bg-card",
              )}
              style={{ "--i": 3 }}
            >
              {filteredCourses.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                  <BookOpen className="size-7 text-muted-foreground/60" />
                  <p className="text-[13px] font-medium text-foreground">
                    No matching courses found
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Try clearing your search term or switching filters.
                  </p>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredCourses.map((c) => {
                    const isAlready = activeSet.has(c.id);
                    const isChecked = Boolean(selected[c.id]);
                    const courseBatches = batchesByCourse.get(c.id) || [];
                    const rowCfg = selected[c.id];

                    return (
                      <div
                        key={c.id}
                        className={cn(
                          "flex flex-col gap-3 px-4 py-3 transition-colors",
                          isAlready && "bg-muted/30 opacity-70",
                          isChecked && "bg-[#6a2ff0]/[0.05] dark:bg-[#6a2ff0]/10",
                          !isAlready && !isChecked && "hover:bg-muted/40",
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <label
                            htmlFor={`bulk-course-${c.id}`}
                            className={cn(
                              "flex min-w-0 flex-1 items-start gap-3",
                              isAlready ? "cursor-not-allowed" : "cursor-pointer",
                            )}
                          >
                            <Checkbox
                              id={`bulk-course-${c.id}`}
                              checked={isAlready || isChecked}
                              disabled={isAlready}
                              onCheckedChange={() => toggleCourse(c.id)}
                              className="mt-0.5"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-[13.5px] font-semibold text-foreground">
                                  {c.name}
                                </span>
                                {c.code && (
                                  <Badge
                                    variant="outline"
                                    className="font-mono text-[10px] tabular-nums"
                                  >
                                    {c.code}
                                  </Badge>
                                )}
                                {c.program?.name && (
                                  <Badge variant="slate" className="text-[10px]">
                                    {c.program.name}
                                  </Badge>
                                )}
                                {c.moodle_course_id && (
                                  <Badge
                                    variant="success"
                                    className="gap-1 text-[10px] tabular-nums"
                                  >
                                    <Link2 className="size-2.5" />
                                    Moodle #{c.moodle_course_id}
                                  </Badge>
                                )}
                                {isAlready && (
                                  <Badge variant="info" className="text-[10px]">
                                    Already enrolled
                                  </Badge>
                                )}
                              </div>
                              {c.credits ? (
                                <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                                  {c.credits} credit(s)
                                </p>
                              ) : null}
                            </div>
                          </label>
                        </div>

                        {isChecked && (
                          <div className="ml-7 grid grid-cols-1 items-end gap-2.5 sm:grid-cols-2">
                            <div className="flex min-w-0 flex-col gap-1">
                              <Label className="whitespace-nowrap text-[11px] text-muted-foreground">
                                Batch (optional)
                              </Label>
                              <Select
                                value={rowCfg?.batchId || "none"}
                                onValueChange={(v) =>
                                  updateRowField(c.id, "batchId", v)
                                }
                              >
                                <SelectTrigger className="h-8 bg-background text-xs">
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
                            <div className="flex min-w-0 flex-col gap-1">
                              <Label className="whitespace-nowrap text-[11px] text-muted-foreground">
                                Fee Plan (optional)
                              </Label>
                              <Select
                                value={rowCfg?.planId || "none"}
                                onValueChange={(v) =>
                                  updateRowField(c.id, "planId", v)
                                }
                              >
                                <SelectTrigger className="h-8 bg-background text-xs">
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
                          </div>
                        )}
                      </div>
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
                ? `${selectedCount} course${selectedCount === 1 ? "" : "s"} queued for enrollment`
                : `${filteredCourses.length} course${filteredCourses.length === 1 ? "" : "s"} shown`}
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
                  <Layers className="size-4" />
                )}
                {selectedCount > 0
                  ? `Enroll ${selectedCount} Course${selectedCount === 1 ? "" : "s"}`
                  : "Enroll Selected"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
