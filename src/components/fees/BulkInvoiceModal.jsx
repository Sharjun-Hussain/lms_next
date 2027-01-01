"use client";

import {
  AlertTriangle,
  Banknote,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Layers,
  Loader2,
  Receipt,
  Search,
  Users,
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
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const todayIso = () => new Date().toISOString().slice(0, 10);
const addDaysIso = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const fmtMoney = (amount, currency = "LKR") =>
  `${currency} ${Number(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

function toggleId(list, id, checked) {
  if (checked) return list.includes(id) ? list : [...list, id];
  return list.filter((item) => item !== id);
}

/**
 * CoDesk-animated Bulk Invoice Generator.
 * Course-wise or student-wise billing that creates one invoice series per
 * enrollment, so students enrolled in multiple courses are billed per course.
 */
export function BulkInvoiceModal({ open, onOpenChange, plans = [], token, onSaved }) {
  const searchId = useId();
  const baseDateId = useId();
  const descId = useId();
  const amountId = useId();
  const dueDateId = useId();
  const skipId = useId();

  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState("");

  const [scope, setScope] = useState("courses");
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [enrollmentStatus, setEnrollmentStatus] = useState("active");

  const [billingMode, setBillingMode] = useState("plan");
  const [feePlanId, setFeePlanId] = useState("");
  const [baseDate, setBaseDate] = useState(todayIso());
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(addDaysIso(14));
  const [skipExisting, setSkipExisting] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const auth = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  // Reset transient form state each time the modal opens.
  useEffect(() => {
    if (!open) return;
    setScope("courses");
    setSelectedCourseIds([]);
    setSelectedStudentIds([]);
    setSearch("");
    setCourseFilter("all");
    setEnrollmentStatus("active");
    setBillingMode("plan");
    setBaseDate(todayIso());
    setDescription("");
    setAmount("");
    setDueDate(addDaysIso(14));
    setSkipExisting(true);
    setSaving(false);
    setError("");
    setResult(null);
  }, [open]);

  // Load courses + enrollments (with student & course) for pickers and preview.
  useEffect(() => {
    if (!open || !token) return;
    let cancelled = false;
    setOptionsLoading(true);
    setOptionsError("");
    api
      .get("/fees/invoices/bulk-options", auth)
      .then((res) => {
        if (cancelled) return;
        const data = res.data?.data || {};
        setCourses(Array.isArray(data.courses) ? data.courses : []);
        setEnrollments(Array.isArray(data.enrollments) ? data.enrollments : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setOptionsError(
          err.response?.data?.message || "Could not load courses and enrollments for bulk billing.",
        );
      })
      .finally(() => {
        if (!cancelled) setOptionsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, token, auth]);

  // Keep a valid fee plan selected whenever plans load/change.
  useEffect(() => {
    if (!open || plans.length === 0) return;
    if (!plans.some((p) => p.id === feePlanId)) {
      setFeePlanId(plans[0].id);
    }
  }, [open, plans, feePlanId]);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === feePlanId) || null,
    [plans, feePlanId],
  );

  const statusFilteredEnrollments = useMemo(() => {
    if (enrollmentStatus === "all") return enrollments;
    return enrollments.filter((e) => e.status === "active");
  }, [enrollments, enrollmentStatus]);

  // Student picker rows, grouped by student so multi-course learners are explicit.
  const studentOptions = useMemo(() => {
    const map = new Map();
    for (const en of statusFilteredEnrollments) {
      if (!en.student_id) continue;
      if (!map.has(en.student_id)) {
        map.set(en.student_id, {
          id: en.student_id,
          name: en.student?.full_name || "Unknown student",
          enrollment_no: en.student?.enrollment_no || "—",
          enrollments: [],
          courseIds: new Set(),
        });
      }
      const row = map.get(en.student_id);
      row.enrollments.push(en);
      if (en.course_id) row.courseIds.add(en.course_id);
    }
    return [...map.values()]
      .map((row) => ({
        ...row,
        courseCount: row.courseIds.size,
        courseNames: [
          ...new Set(row.enrollments.map((en) => en.course?.name).filter(Boolean)),
        ],
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [statusFilteredEnrollments]);

  const courseOptions = useMemo(() => {
    const activeCounts = new Map();
    const totalCounts = new Map();
    for (const en of enrollments) {
      if (!en.course_id) continue;
      totalCounts.set(en.course_id, (totalCounts.get(en.course_id) || 0) + 1);
      if (en.status === "active") {
        activeCounts.set(en.course_id, (activeCounts.get(en.course_id) || 0) + 1);
      }
    }
    return courses
      .map((course) => ({
        ...course,
        activeCount: activeCounts.get(course.id) || 0,
        totalCount: totalCounts.get(course.id) || 0,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [courses, enrollments]);

  const query = search.trim().toLowerCase();

  const visibleCourses = useMemo(() => {
    if (!query) return courseOptions;
    return courseOptions.filter((c) =>
      `${c.name} ${c.code || ""}`.toLowerCase().includes(query),
    );
  }, [courseOptions, query]);

  const visibleStudents = useMemo(() => {
    let rows = studentOptions;
    if (scope === "students" && courseFilter !== "all") {
      rows = rows.filter((s) => s.courseIds.has(courseFilter));
    }
    if (!query) return rows;
    return rows.filter((s) =>
      `${s.name} ${s.enrollment_no} ${s.courseNames.join(" ")}`.toLowerCase().includes(query),
    );
  }, [studentOptions, scope, courseFilter, query]);

  // Enrollments that will be billed with the current selection.
  const matchingEnrollments = useMemo(() => {
    if (scope === "courses") {
      const chosen = new Set(selectedCourseIds);
      return statusFilteredEnrollments.filter((en) => chosen.has(en.course_id));
    }
    const chosen = new Set(selectedStudentIds);
    return statusFilteredEnrollments.filter(
      (en) =>
        chosen.has(en.student_id) &&
        (courseFilter === "all" || en.course_id === courseFilter),
    );
  }, [scope, selectedCourseIds, selectedStudentIds, statusFilteredEnrollments, courseFilter]);

  const planInstallments = selectedPlan?.installments || [];

  const preview = useMemo(() => {
    const enrollmentCount = matchingEnrollments.length;
    const students = new Set(matchingEnrollments.map((en) => en.student_id));

    let invoicesPerEnrollment = 1;
    let amountPerEnrollment = 0;
    let currency = "LKR";

    if (billingMode === "plan") {
      currency = selectedPlan?.currency || "LKR";
      if (selectedPlan) {
        if (planInstallments.length > 0) {
          invoicesPerEnrollment = planInstallments.length;
          amountPerEnrollment = planInstallments.reduce(
            (sum, inst) => sum + Number(inst.amount || 0),
            0,
          );
        } else {
          invoicesPerEnrollment = 1;
          amountPerEnrollment = Number(selectedPlan.total_amount || 0);
        }
      } else {
        invoicesPerEnrollment = 0;
      }
    } else {
      invoicesPerEnrollment = Number(amount) > 0 ? 1 : 0;
      amountPerEnrollment = Number(amount) || 0;
    }

    return {
      studentCount: students.size,
      enrollmentCount,
      invoicesPerEnrollment,
      invoiceCount: enrollmentCount * invoicesPerEnrollment,
      total: enrollmentCount * amountPerEnrollment,
      currency,
      sample: matchingEnrollments.slice(0, 4),
    };
  }, [matchingEnrollments, billingMode, selectedPlan, planInstallments, amount]);

  const stepSummary = (() => {
    if (billingMode === "plan" && selectedPlan) {
      if (planInstallments.length > 0) {
        return `${planInstallments.length} installment${planInstallments.length === 1 ? "" : "s"} per enrollment · due dates follow the schedule offsets from the start date.`;
      }
      return "Lump-sum plan — one invoice per enrollment, due on the schedule start date.";
    }
    if (billingMode === "custom") {
      return "One invoice per enrollment using your custom description, amount, and due date.";
    }
    return "Choose a fee plan to preview the installment schedule.";
  })();

  const toggleCourse = (id, checked) =>
    setSelectedCourseIds((prev) => toggleId(prev, id, checked));
  const toggleStudent = (id, checked) =>
    setSelectedStudentIds((prev) => toggleId(prev, id, checked));

  const selectAllVisible = () => {
    if (scope === "courses") {
      setSelectedCourseIds((prev) => [
        ...new Set([...prev, ...visibleCourses.map((c) => c.id)]),
      ]);
    } else {
      setSelectedStudentIds((prev) => [
        ...new Set([...prev, ...visibleStudents.map((s) => s.id)]),
      ]);
    }
  };

  const clearSelection = () => {
    if (scope === "courses") setSelectedCourseIds([]);
    else setSelectedStudentIds([]);
  };

  const selectedVisibleCount =
    scope === "courses"
      ? visibleCourses.filter((c) => selectedCourseIds.includes(c.id)).length
      : visibleStudents.filter((s) => selectedStudentIds.includes(s.id)).length;
  const allVisibleSelected =
    selectedVisibleCount > 0 &&
    selectedVisibleCount === (scope === "courses" ? visibleCourses.length : visibleStudents.length);

  const activeSelectionCount =
    scope === "courses" ? selectedCourseIds.length : selectedStudentIds.length;

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (scope === "courses" && selectedCourseIds.length === 0) {
      setError("Select at least one course to bill.");
      return;
    }
    if (scope === "students" && selectedStudentIds.length === 0) {
      setError("Select at least one student to bill.");
      return;
    }
    if (matchingEnrollments.length === 0) {
      setError("No enrollments match the current selection and filters.");
      return;
    }
    if (billingMode === "plan") {
      if (!selectedPlan) {
        setError("Choose a fee plan, or switch to a custom amount.");
        return;
      }
      if (!baseDate) {
        setError("Choose a schedule start date.");
        return;
      }
    } else {
      if (!(Number(amount) > 0)) {
        setError("Enter an invoice amount greater than zero.");
        return;
      }
      if (!dueDate) {
        setError("Choose a due date.");
        return;
      }
    }

    const payload = {
      scope,
      course_ids: scope === "courses" ? selectedCourseIds : courseFilter === "all" ? [] : [courseFilter],
      student_ids: scope === "students" ? selectedStudentIds : [],
      billing_mode: billingMode,
      enrollment_status: enrollmentStatus,
      skip_existing: skipExisting,
    };
    if (billingMode === "plan") {
      payload.fee_plan_id = selectedPlan.id;
      payload.base_date = baseDate;
    } else {
      payload.description = description.trim();
      payload.amount = Number(amount);
      payload.due_date = dueDate;
    }

    setSaving(true);
    try {
      const res = await api.post("/fees/invoices/bulk", payload, auth);
      const summary = res.data?.data || null;
      setResult(summary);
      const created = summary?.created_count ?? 0;
      const skipped = summary?.skipped_count ?? 0;
      onSaved?.(
        created > 0
          ? `${created} invoice${created === 1 ? "" : "s"} generated${skipped > 0 ? ` · ${skipped} skipped` : ""}.`
          : `No new invoices generated${skipped > 0 ? ` · ${skipped} duplicate${skipped === 1 ? "" : "s"} skipped` : ""}.`,
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate bulk invoices.");
    } finally {
      setSaving(false);
    }
  };

  const successSummary = result;
  const currency = successSummary?.currency || "LKR";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
        <div className={cn(studioMotion.hero, "shrink-0")}>
          {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
            <span
              key={color}
              aria-hidden="true"
              className={studioMotion.slat}
              style={{ "--slat": color, "--i": i }}
            />
          ))}
          <DialogHeader className="relative p-5 text-left">
            <div className="flex items-center gap-3.5 pr-8">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
                <Receipt className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  Bulk Invoice Generator
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  Generate invoices course-wise or student-wise — every course enrollment is
                  billed separately, even for multi-course students.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />
        {successSummary ? (
          <>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6">
              <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <CheckCircle2 className="size-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-emerald-900 dark:text-emerald-200">
                    Bulk run complete
                  </h3>
                  <p className="mt-0.5 text-[13px] text-emerald-800/80 dark:text-emerald-200/80">
                    {successSummary.created_count > 0
                      ? `${successSummary.created_count} invoice${successSummary.created_count === 1 ? "" : "s"} issued across ${successSummary.enrollments_count} enrollment${successSummary.enrollments_count === 1 ? "" : "s"}.`
                      : "No new invoices were issued because matches were already billed."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Invoices Created", value: successSummary.created_count },
                  { label: "Already Billed / Skipped", value: successSummary.skipped_count },
                  { label: "Students / Enrollments", value: `${successSummary.students_count} / ${successSummary.enrollments_count}` },
                  { label: "Total Billed", value: fmtMoney(successSummary.total_billed, currency) },
                ].map((item, idx) => (
                  <div
                    key={item.label}
                    style={{ "--i": idx + 1 }}
                    className={cn(
                      studioMotion.in,
                      "rounded-xl border border-border bg-muted/25 p-3.5",
                    )}
                  >
                    <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      {item.label}
                    </div>
                    <div className="mt-1 truncate text-[17px] font-semibold tabular-nums">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>

              {successSummary.skipped?.length > 0 && (
                <div className="rounded-xl border border-border bg-card">
                  <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                    <span className="text-[13px] font-semibold">Skipped duplicates</span>
                    <Badge variant="slate" className="text-[10px] tabular-nums">
                      {successSummary.skipped_count}
                    </Badge>
                  </div>
                  <div className="max-h-44 overflow-y-auto p-2">
                    {successSummary.skipped.slice(0, 30).map((row, idx) => (
                      <div
                        key={`${row.enrollment_id}-${row.description}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-xs hover:bg-muted/40"
                      >
                        <div className="min-w-0">
                          <span className="font-medium">{row.student_name || "Student"}</span>
                          <span className="text-muted-foreground"> · {row.course_name || "Course"}</span>
                          <div className="truncate text-[11px] text-muted-foreground">
                            {row.description}
                          </div>
                        </div>
                        <Badge variant="outline" className="shrink-0 text-[10px] capitalize">
                          {row.reason}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              </div>
            </div>
            <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
              <Button type="button" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </>
          ) : (
            <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
                {optionsError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    {optionsError}
                  </div>
                )}
                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    {error}
                  </div>
                )}

                {/* 1 · Scope */}
                <div style={{ "--i": 1 }} className={cn(studioMotion.in, "flex flex-col gap-2")}>
                  <div className="text-[13px] font-semibold">1 · Who should be billed?</div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {[
                      {
                        value: "courses",
                        title: "Course-wise",
                        subtitle: "Bill every enrollment in the selected courses",
                        Icon: BookOpen,
                      },
                      {
                        value: "students",
                        title: "Student-wise",
                        subtitle: "Pick students and bill each of their enrollments",
                        Icon: Users,
                      },
                    ].map(({ value, title, subtitle, Icon }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setScope(value)}
                        aria-pressed={scope === value}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-200",
                          scope === value
                            ? "border-[#6a2ff0] bg-[#6a2ff0]/10 ring-2 ring-[#6a2ff0]/15"
                            : "border-border bg-card hover:border-[#6a2ff0]/40 hover:bg-muted/40",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-lg",
                            scope === value
                              ? "bg-[#6a2ff0] text-white"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          <Icon className="size-4.5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold">{title}</span>
                          <span className="block text-[11px] leading-4 text-muted-foreground">
                            {subtitle}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2 · Picker */}
                <div style={{ "--i": 2 }} className={cn(studioMotion.in, "flex flex-col gap-2")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[13px] font-semibold">
                      <span>2 · {scope === "courses" ? "Select courses" : "Select students"}</span>
                      {activeSelectionCount > 0 && (
                        <Badge variant="violet" className="text-[10px] tabular-nums">
                          {activeSelectionCount} selected
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2.5 text-[11px]"
                        onClick={selectAllVisible}
                        disabled={optionsLoading || (scope === "courses" ? visibleCourses.length : visibleStudents.length) === 0 || allVisibleSelected}
                      >
                        Select all
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2.5 text-[11px]"
                        onClick={clearSelection}
                        disabled={activeSelectionCount === 0}
                      >
                        Clear
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative min-w-48 flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id={searchId}
                        aria-label={scope === "courses" ? "Search courses" : "Search students"}
                        className="h-9 pl-9 text-[13px]"
                        placeholder={
                          scope === "courses"
                            ? "Search course name or code…"
                            : "Search student, enrollment no, or course…"
                        }
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>
                    {scope === "students" && (
                      <Select value={courseFilter} onValueChange={setCourseFilter}>
                        <SelectTrigger className="h-9 w-48 text-xs" aria-label="Filter student enrollments by course">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All courses</SelectItem>
                          {courseOptions.map((course) => (
                            <SelectItem key={course.id} value={course.id}>
                              {course.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  <div className="max-h-56 overflow-y-auto rounded-xl border border-border bg-card">
                    {optionsLoading ? (
                      <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Loading courses and enrollments…
                      </div>
                    ) : scope === "courses" ? (
                      visibleCourses.length === 0 ? (
                        <div className="flex flex-col items-center gap-1.5 px-4 py-9 text-center">
                          <BookOpen className="size-5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {courseOptions.length === 0
                              ? "No courses found for this institute."
                              : "No courses match your search."}
                          </span>
                        </div>
                      ) : (
                        <div className="divide-y divide-border">
                          {visibleCourses.map((course) => {
                            const checked = selectedCourseIds.includes(course.id);
                            const inputId = `bulk-course-${course.id}`;
                            return (
                              <div
                                key={course.id}
                                className={cn(
                                  "flex items-center gap-3 px-3.5 py-2.5 transition-colors",
                                  checked ? "bg-[#6a2ff0]/5" : "hover:bg-muted/40",
                                )}
                              >
                                <Checkbox
                                  id={inputId}
                                  checked={checked}
                                  onCheckedChange={(value) => toggleCourse(course.id, value === true)}
                                />
                                <label htmlFor={inputId} className="min-w-0 flex-1 cursor-pointer">
                                  <span className="flex flex-wrap items-center gap-2">
                                    <span className="truncate text-[13px] font-medium">
                                      {course.name}
                                    </span>
                                    {course.code && (
                                      <Badge variant="outline" className="text-[10px] font-mono">
                                        {course.code}
                                      </Badge>
                                    )}
                                  </span>
                                  <span className="mt-0.5 block text-[11px] text-muted-foreground tabular-nums">
                                    {course.activeCount} active · {course.totalCount} total enrollment
                                    {course.totalCount === 1 ? "" : "s"}
                                  </span>
                                </label>
                              </div>
                            );
                          })}
                        </div>
                      )
                    ) : visibleStudents.length === 0 ? (
                      <div className="flex flex-col items-center gap-1.5 px-4 py-9 text-center">
                        <Users className="size-5 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {studentOptions.length === 0
                            ? "No student enrollments found."
                            : "No students match your search or course filter."}
                        </span>
                      </div>
                    ) : (
                      <div className="divide-y divide-border">
                        {visibleStudents.map((student) => {
                          const checked = selectedStudentIds.includes(student.id);
                          const inputId = `bulk-student-${student.id}`;
                          return (
                            <div
                              key={student.id}
                              className={cn(
                                "flex items-center gap-3 px-3.5 py-2.5 transition-colors",
                                checked ? "bg-[#6a2ff0]/6" : "hover:bg-muted/40",
                              )}
                            >
                              <Checkbox
                                id={inputId}
                                checked={checked}
                                onCheckedChange={(value) => toggleStudent(student.id, value === true)}
                              />
                              <label htmlFor={inputId} className="min-w-0 flex-1 cursor-pointer">
                                <span className="flex flex-wrap items-center gap-2">
                                  <span className="truncate text-[13px] font-medium">
                                    {student.name}
                                  </span>
                                  <span className="font-mono text-[10px] text-muted-foreground">
                                    {student.enrollment_no}
                                  </span>
                                  <Badge
                                    variant={student.courseCount > 1 ? "violet" : "slate"}
                                    className="text-[10px] tabular-nums"
                                  >
                                    {student.courseCount} course{student.courseCount === 1 ? "" : "s"}
                                  </Badge>
                                </span>
                                <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                                  {student.courseNames.join(", ") || "No course linked"}
                                </span>
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* 3 · Billing mode */}
                <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-3 rounded-xl border border-border bg-muted/15 p-4")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[13px] font-semibold">3 · Billing details</div>
                    <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
                      {[
                        { value: "plan", label: "Fee Plan" },
                        { value: "custom", label: "Custom Amount" },
                      ].map((mode) => (
                        <button
                          key={mode.value}
                          type="button"
                          onClick={() => setBillingMode(mode.value)}
                          aria-pressed={billingMode === mode.value}
                          className={cn(
                            "rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200",
                            billingMode === mode.value
                              ? "bg-[#6a2ff0] text-white shadow-sm"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {billingMode === "plan" ? (
                    plans.length === 0 ? (
                      <div className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3.5 py-3 text-xs text-muted-foreground">
                        <AlertTriangle className="size-4 shrink-0" />
                        No fee plans yet. Create a plan first, or switch to a custom amount.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1.4fr_1fr]">
                        <div className="flex min-w-0 flex-col gap-1.5">
                          <Label className="whitespace-nowrap text-[13px]">Fee Plan *</Label>
                          <Select value={selectedPlan?.id || ""} onValueChange={setFeePlanId}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a fee plan" />
                            </SelectTrigger>
                            <SelectContent>
                              {plans.map((plan) => {
                                const count = plan.installments?.length || 0;
                                return (
                                  <SelectItem key={plan.id} value={plan.id}>
                                    {plan.name} · {plan.currency || "LKR"}{" "}
                                    {Number(plan.total_amount || 0).toLocaleString()} (
                                    {count > 0 ? `${count} installment${count === 1 ? "" : "s"}` : "lump sum"})
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex min-w-0 flex-col gap-1.5">
                          <Label htmlFor={baseDateId} className="whitespace-nowrap text-[13px]">
                            Schedule Start Date *
                          </Label>
                          <div className="relative flex items-center">
                            <CalendarDays className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                            <Input
                              id={baseDateId}
                              type="date"
                              className="pl-9 tabular-nums"
                              value={baseDate}
                              onChange={(e) => setBaseDate(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1.5fr_1fr_1fr]">
                      <div className="flex min-w-0 flex-col gap-1.5">
                        <Label htmlFor={descId} className="whitespace-nowrap text-[13px]">
                          Description
                        </Label>
                        <Input
                          id={descId}
                          maxLength={120}
                          placeholder="e.g. Semester Fee / Exam Fee"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                        />
                      </div>
                      <div className="flex min-w-0 flex-col gap-1.5">
                        <Label htmlFor={amountId} className="whitespace-nowrap text-[13px]">
                          Amount (LKR) *
                        </Label>
                        <div className="relative flex items-center">
                          <Banknote className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                          <Input
                            id={amountId}
                            type="number"
                            min="1"
                            step="0.01"
                            className="pl-9 tabular-nums"
                            placeholder="15000"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex min-w-0 flex-col gap-1.5">
                        <Label htmlFor={dueDateId} className="whitespace-nowrap text-[13px]">
                          Due Date *
                        </Label>
                        <Input
                          id={dueDateId}
                          type="date"
                          className="tabular-nums"
                          value={dueDate}
                          onChange={(e) => setDueDate(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {billingMode === "plan" && selectedPlan && planInstallments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {planInstallments.map((inst) => (
                        <span
                          key={inst.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-muted-foreground"
                        >
                          <Layers className="size-3 text-[#6a2ff0]" />
                          <span className="font-medium text-foreground">{inst.label}</span>
                          <span className="font-mono tabular-nums">
                            {selectedPlan.currency || "LKR"} {Number(inst.amount || 0).toLocaleString()}
                          </span>
                          <span className="tabular-nums">+{inst.due_offset_days || 0}d</span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Label className="whitespace-nowrap text-xs text-muted-foreground">
                          Enrollments
                        </Label>
                        <Select value={enrollmentStatus} onValueChange={setEnrollmentStatus}>
                          <SelectTrigger className="h-8 w-36 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Active only</SelectItem>
                            <SelectItem value="all">All statuses</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <label
                        htmlFor={skipId}
                        className="flex cursor-pointer items-center gap-2 text-xs"
                      >
                        <Checkbox
                          id={skipId}
                          checked={skipExisting}
                          onCheckedChange={(value) => setSkipExisting(value === true)}
                        />
                        <span>Skip already-billed invoices / installments</span>
                      </label>
                    </div>
                    <span className="text-[11px] text-muted-foreground">{stepSummary}</span>
                  </div>
                </div>

                {/* 4 · Preview */}
                <div
                  style={{ "--i": 4 }}
                  className={cn(
                    studioMotion.in,
                    "flex flex-col gap-3 rounded-2xl border border-[#6a2ff0]/20 bg-gradient-to-br from-[#6a2ff0]/10 via-transparent to-[#ef2fb8]/10 p-4",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[13px] font-semibold">
                      <span className="flex size-6 items-center justify-center rounded-md bg-[#6a2ff0]/12 text-[#6a2ff0]">
                        <Receipt className="size-3.5" />
                      </span>
                      4 · Generation preview
                    </div>
                    <Badge variant="violet" className="text-[10px] tabular-nums">
                      {preview.invoiceCount} invoice{preview.invoiceCount === 1 ? "" : "s"}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {[
                      { label: "Students", value: preview.studentCount, Icon: GraduationCap },
                      { label: "Enrollments", value: preview.enrollmentCount, Icon: BookOpen },
                      { label: "Invoices", value: preview.invoiceCount, Icon: Receipt },
                      {
                        label: "Total Value",
                        value: fmtMoney(preview.total, preview.currency),
                        Icon: Banknote,
                      },
                    ].map(({ label, value, Icon }) => (
                      <div
                        key={label}
                        className="rounded-xl border border-border/70 bg-card/80 px-3 py-2.5"
                      >
                        <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          <Icon className="size-3" />
                          {label}
                        </div>
                        <div className="mt-1 truncate text-[16px] font-semibold tabular-nums">
                          {value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {preview.sample.length > 0 ? (
                    <div className="overflow-hidden rounded-xl border border-border/70 bg-card/80">
                      <div className="grid grid-cols-[1.2fr_1.4fr_auto] gap-2 border-b border-border/70 bg-muted/35 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        <span>Student</span>
                        <span>Course Enrollment</span>
                        <span className="text-right">Invoices</span>
                      </div>
                      <div className="divide-y divide-border/60">
                        {preview.sample.map((en) => (
                          <div
                            key={en.id}
                            className="grid grid-cols-[1.2fr_1.4fr_auto] items-center gap-2 px-3 py-2 text-xs"
                          >
                            <span className="truncate font-medium">
                              {en.student?.full_name || "Unknown student"}
                            </span>
                            <span className="truncate text-muted-foreground">
                              {en.course?.name || "Course"}
                              {en.status !== "active" && (
                                <span className="ml-1.5 text-[10px] capitalize">({en.status})</span>
                              )}
                            </span>
                            <span className="text-right font-mono text-[11px] tabular-nums">
                              {preview.invoicesPerEnrollment}
                            </span>
                          </div>
                        ))}
                      </div>
                      {matchingEnrollments.length > preview.sample.length && (
                        <div className="border-t border-border/60 px-3 py-1.5 text-[11px] text-muted-foreground">
                          + {matchingEnrollments.length - preview.sample.length} more enrollment
                          {matchingEnrollments.length - preview.sample.length === 1 ? "" : "s"} will
                          be included
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-border/80 px-3.5 py-4 text-center text-xs text-muted-foreground">
                      Select {scope === "courses" ? "one or more courses" : "one or more students"} above to
                      preview the invoices that will be generated.
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving || preview.invoiceCount === 0 || optionsLoading}
                  className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Receipt className="size-4" />
                  )}
                  {saving
                    ? "Generating…"
                    : `Generate ${preview.invoiceCount || ""} Invoice${preview.invoiceCount === 1 ? "" : "s"}`}
                </Button>
              </DialogFooter>
            </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
