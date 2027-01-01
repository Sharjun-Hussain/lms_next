"use client";

import {
  ArrowLeft,
  Award,
  Ban,
  Banknote,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronsUpDown,
  ClipboardCheck,
  ExternalLink,
  Eye,
  FileDown,
  FilePlus2,
  GraduationCap,
  IdCard,
  Layers,
  Link2,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Printer,
  Receipt,
  Search,
  Send,
  Shield,
  Trash2,
  User,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { ComposeMessageModal } from "@/components/communications/ComposeMessageModal";
import {
  StudioHeroBanner,
  StudioIconTile,
  StudioKpiCard,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { BulkEnrollCoursesModal } from "@/components/students/BulkEnrollCoursesModal";
import {
  CreateInvoiceModal,
  RecordPaymentModal,
} from "@/components/students/FeeActionsModals";
import { StudentFormModal } from "@/components/students/StudentFormModal";
import { WithdrawEnrollmentModal } from "@/components/students/WithdrawEnrollmentModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import {
  downloadCertificatePdf,
  extractDownloadError,
} from "@/lib/certificateDownloads";

const STATUS_BADGE = {
  applying: "violet",
  active: "success",
  suspended: "destructive",
  completed: "info",
  alumni: "slate",
};

const INVOICE_BADGE = {
  paid: "success",
  partial: "orange",
  unpaid: "violet",
  overdue: "destructive",
  void: "slate",
};

const initials = (name) =>
  String(name || "S")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const fmtMoney = (n) => `LKR ${Number(n || 0).toLocaleString()}`;

export default function StudentDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const confirm = useConfirm();

  const canView = hasPermission("students:view");
  const canUpdate = hasPermission("students:update");
  const canDelete = hasPermission("students:delete");
  const canEnroll = hasPermission("enrollments:create");
  const canUpdateEnrollment = hasPermission("enrollments:update");
  const canCreateFee = hasPermission("fees:create");
  const canUpdateFee = hasPermission("fees:update");
  const canIssueCert = hasPermission("certificates:issue");
  const canVoidCert = hasPermission("certificates:update");
  const canMessage = hasPermission("communications:create");

  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [student, setStudent] = useState(null);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [plans, setPlans] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  // Enroll form
  const [courseId, setCourseId] = useState("");
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);
  const [batchId, setBatchId] = useState("none");
  const [planId, setPlanId] = useState("none");
  const [enrolling, setEnrolling] = useState(false);
  const [enrollmentQuery, setEnrollmentQuery] = useState("");
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState("all");

  // Issue certificate quick form
  const [certCourseId, setCertCourseId] = useState("");
  const [issuingCert, setIssuingCert] = useState(false);
  const [downloadingCertId, setDownloadingCertId] = useState("");

  // Expandable invoice payments
  const [expandedInvId, setExpandedInvId] = useState(null);

  // Modals
  const [editOpen, setEditOpen] = useState(false);
  const [bulkEnrollOpen, setBulkEnrollOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [payInvoice, setPayInvoice] = useState(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(null);
  const [retryingId, setRetryingId] = useState(null);

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4500);
  }, []);

  const loadAll = useCallback(async () => {
    if (!token || !canView || !id) return;
    try {
      const [stRes, cRes, bRes, pRes, tRes] = await Promise.all([
        api.get(`/students/${id}`, auth()),
        api.get("/courses", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/batches", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/fees/plans", auth()).catch(() => ({ data: { data: { data: [] } } })),
        canMessage
          ? api.get("/communications/templates", auth()).catch(() => ({ data: { data: { data: [] } } }))
          : Promise.resolve({ data: { data: { data: [] } } }),
      ]);
      setStudent(stRes.data?.data || null);
      setCourses(cRes.data?.data?.data || []);
      setBatches(bRes.data?.data?.data || []);
      setPlans(pRes.data?.data?.data || []);
      setTemplates(tRes.data?.data?.data || []);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load student profile.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, id, auth, canMessage, flash]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const progressByCourse = useMemo(() => {
    const map = {};
    for (const p of student?.course_progress || []) {
      map[p.course_id] = Number(p.progress_pct || 0);
    }
    return map;
  }, [student]);

  const filteredBatches = useMemo(
    () => (courseId ? batches.filter((b) => !b.course_id || b.course_id === courseId) : batches),
    [batches, courseId],
  );

  const activeEnrolledCourseIds = useMemo(
    () =>
      (student?.enrollments || [])
        .filter((e) => e.status === "active")
        .map((e) => e.course_id),
    [student],
  );

  const activeEnrolledCourseSet = useMemo(
    () => new Set(activeEnrolledCourseIds),
    [activeEnrolledCourseIds],
  );

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === courseId) || null,
    [courses, courseId],
  );

  const filteredEnrollments = useMemo(() => {
    const q = enrollmentQuery.trim().toLowerCase();
    return (student?.enrollments || []).filter((en) => {
      if (
        enrollmentStatusFilter !== "all" &&
        en.status !== enrollmentStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        en.enrollment_no,
        en.course?.name,
        en.course?.code,
        en.batch?.name,
        en.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [student, enrollmentQuery, enrollmentStatusFilter]);

  const changeStatus = async (nextStatus) => {
    if (!student || nextStatus === student.status) return;
    try {
      await api.put(`/students/${id}`, { status: nextStatus }, auth());
      setStudent((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      flash("success", `Status updated to ${nextStatus}.`);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not update status.");
    }
  };

  const enrollStudent = async (e) => {
    e.preventDefault();
    if (!courseId) return;
    setEnrolling(true);
    try {
      const res = await api.post(
        "/enrollments",
        {
          student_id: id,
          course_id: courseId,
          batch_id: batchId === "none" ? null : batchId,
          fee_plan_id: planId === "none" ? null : planId,
        },
        auth(),
      );
      const result = res.data?.data || {};
      const moodleMsg = result.moodle_sync?.ok
        ? "Moodle synced."
        : result.moodle_sync?.reason || result.moodle_sync?.error || "";
      flash(
        "success",
        `Enrolled (${result.invoices_created || 0} invoice(s) generated). ${moodleMsg}`,
      );
      setCourseId("");
      setBatchId("none");
      setPlanId("none");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Enrollment failed.");
    } finally {
      setEnrolling(false);
    }
  };

  const reportWithdrawal = async (result) => {
    if (result.moodle_access_remains) {
      const why = result.moodle_sync?.error || result.moodle_sync?.reason || "unknown reason";
      flash("error", `Withdrawn, but Moodle access was not removed: ${why}`);
    } else {
      const voided = result.invoices_voided ? ` ${result.invoices_voided} invoice(s) voided.` : "";
      flash("success", `Enrollment withdrawn.${voided}`);
    }
    await loadAll();
  };

  // The withdraw endpoint retries the Moodle removal when it failed earlier.
  const retryMoodleRemoval = async (enrollmentId) => {
    setRetryingId(enrollmentId);
    try {
      const res = await api.patch(`/enrollments/${enrollmentId}/withdraw`, {}, auth());
      await reportWithdrawal(res.data?.data || {});
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not remove Moodle access.");
    } finally {
      setRetryingId(null);
    }
  };

  const voidInvoice = async (inv) => {
    try {
      await api.patch(`/fees/invoices/${inv.id}/void`, {}, auth());
      flash("success", `Invoice ${inv.number} voided.`);
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not void invoice.");
    }
  };

  const issueCertificate = async (e) => {
    e.preventDefault();
    if (!certCourseId) return;
    setIssuingCert(true);
    try {
      await api.post(
        "/certificates/issue",
        { student_id: id, course_id: certCourseId },
        auth(),
      );
      flash("success", "Certificate issued.");
      setCertCourseId("");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not issue certificate.");
    } finally {
      setIssuingCert(false);
    }
  };

  const voidCertificate = async (certId) => {
    try {
      await api.patch(`/certificates/${certId}/void`, {}, auth());
      flash("success", "Certificate voided.");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not void certificate.");
    }
  };

  const downloadCertificate = async (cert) => {
    setDownloadingCertId(cert.id);
    try {
      const filename = await downloadCertificatePdf(cert, auth());
      flash("success", `Downloaded ${filename}.`);
    } catch (err) {
      flash(
        "error",
        await extractDownloadError(err, "Could not download certificate PDF."),
      );
    } finally {
      setDownloadingCertId("");
    }
  };

  const printCertificate = async (certId) => {
    try {
      const res = await api.get(`/certificates/${certId}/print`, {
        ...auth(),
        responseType: "text",
      });
      const blob = new Blob([res.data], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load printable certificate.");
    }
  };

  const deleteStudent = async () => {
    const ok = await confirm({
      title: "Delete this student?",
      description: `This will archive "${student?.full_name || "this student"}" and return you to the Students list.`,
      confirmLabel: "Delete student",
    });
    if (!ok) return;
    try {
      await api.delete(`/students/${id}`, auth());
      router.push("/students");
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not delete student.");
    }
  };

  if (!canView) {
    return (
      <AccessDenied message="You need students:view permission to view student profiles." />
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!student) {
    return (
      <StudioSection index={0} className="mx-auto max-w-lg py-12 text-center">
        <div className="flex flex-col items-center gap-3">
          <StudioIconTile icon={GraduationCap} tone="slate" size="lg" />
          <p className="text-[15px] font-semibold text-foreground">Student not found</p>
          <Button variant="outline" size="sm" asChild>
            <Link href="/students">
              <ArrowLeft className="size-4" />
              Back to Students
            </Link>
          </Button>
        </div>
      </StudioSection>
    );
  }

  const summary = student.summary || {
    total_billed: 0,
    total_paid: 0,
    balance_due: 0,
    overdue_count: 0,
    active_enrollments: (student.enrollments || []).filter((e) => e.status === "active").length,
    avg_progress: 0,
    exams_taken: (student.exam_results || []).length,
    exams_passed: 0,
    certificates_count: (student.certificates || []).filter((c) => !c.voided_at).length,
  };

  const enrollments = student.enrollments || [];
  const invoices = student.invoices || [];
  const examResults = student.exam_results || [];
  const certificates = student.certificates || [];

  return (
    <div className="flex flex-col gap-5">
      {/* Animated CoDesk Student 360° Hero */}
      <StudioHeroBanner
        eyebrow="Student 360° Profile"
        title={student.full_name}
        subtitle={`${student.enrollment_no}${student.phone ? ` · ${student.phone}` : ""}${student.email ? ` · ${student.email}` : ""}`}
        icon={GraduationCap}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              asChild
              className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/students">
                <ArrowLeft className="size-4" />
                Students
              </Link>
            </Button>
            {canMessage && (student.phone || student.email) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setComposeOpen(true)}
                className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <Send className="size-4" />
                Message
              </Button>
            )}
            {canUpdate && (
              <Button
                size="sm"
                onClick={() => setEditOpen(true)}
                className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
              >
                <Pencil className="size-4" />
                Edit Profile
              </Button>
            )}
          </>
        }
      >
        <div className="relative flex flex-wrap items-center gap-2 border-t border-white/10 px-5 py-2.5 sm:px-6">
          <span className="inline-flex size-6 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold text-white">
            {initials(student.full_name)}
          </span>
          {canUpdate ? (
            <Select value={student.status} onValueChange={changeStatus}>
              <SelectTrigger className="h-7 w-32 rounded-full border-white/20 bg-white/10 px-2.5 text-[11px] font-medium text-white hover:bg-white/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="applying">Applying</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="alumni">Alumni</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Badge variant={STATUS_BADGE[student.status] || "violet"}>
              {student.status}
            </Badge>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 tabular-nums">
            <Link2 className="size-3" />
            {student.moodle_user_id ? `Moodle #${student.moodle_user_id}` : "Moodle not linked"}
          </span>
          {student.source_deal && (
            <Link
              href="/pipeline"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#ffd640] hover:bg-white/20"
            >
              From Deal: {student.source_deal.title}
            </Link>
          )}
        </div>
      </StudioHeroBanner>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard
          index={1}
          label="Active Enrollments"
          value={String(summary.active_enrollments)}
          sub={`Avg progress: ${summary.avg_progress}%`}
          icon={BookOpen}
          tone="violet"
        />
        <StudioKpiCard
          index={2}
          label="Total Paid"
          value={fmtMoney(summary.total_paid)}
          sub={`of ${fmtMoney(summary.total_billed)} billed`}
          icon={Wallet}
          tone="emerald"
        />
        <StudioKpiCard
          index={3}
          label="Balance Due"
          value={fmtMoney(summary.balance_due)}
          sub={
            summary.overdue_count > 0
              ? `${summary.overdue_count} overdue invoice(s)`
              : "No overdue invoices"
          }
          icon={Banknote}
          tone={summary.overdue_count > 0 ? "red" : "orange"}
        />
        <StudioKpiCard
          index={4}
          label="Exams & Certs"
          value={`${summary.exams_passed}/${summary.exams_taken}`}
          sub={`${summary.certificates_count} valid certificate(s)`}
          icon={Award}
          tone="blue"
        />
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
          {notice.type === "error" ? (
            <XCircle className="size-4 shrink-0" />
          ) : (
            <CheckCircle2 className="size-4 shrink-0" />
          )}
          {notice.text}
        </div>
      )}

      {/* 5-Tab Student 360° Workspace */}
      <Tabs defaultValue="enrollments" className="gap-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="enrollments" className="gap-1.5">
            <BookOpen className="size-3.5" />
            Enrollments ({enrollments.length})
          </TabsTrigger>
          <TabsTrigger value="fees" className="gap-1.5">
            <Receipt className="size-3.5" />
            Fees & Invoices ({invoices.length})
          </TabsTrigger>
          <TabsTrigger value="exams" className="gap-1.5">
            <ClipboardCheck className="size-3.5" />
            Exams ({examResults.length})
          </TabsTrigger>
          <TabsTrigger value="certificates" className="gap-1.5">
            <Award className="size-3.5" />
            Certificates ({certificates.length})
          </TabsTrigger>
          <TabsTrigger value="info" className="gap-1.5">
            <User className="size-3.5" />
            Profile & Guardian
          </TabsTrigger>
        </TabsList>

        {/* ── TAB 1: ENROLLMENTS & PROGRESS ───────────────────────────── */}
        <TabsContent value="enrollments" className="flex flex-col gap-4">
          {canEnroll && (
            <StudioSection
              index={1}
              title="Enroll in Course"
              description="Search and assign a course, optional batch, and fee plan — or use Bulk Enroll for multiple courses at once."
              icon={Plus}
              tone="violet"
              actions={
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setBulkEnrollOpen(true)}
                  className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                >
                  <Layers className="size-4" />
                  Bulk Enroll
                </Button>
              }
            >
              <form
                onSubmit={enrollStudent}
                className="grid grid-cols-1 items-end gap-3.5 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto]"
              >
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[13px]">Course *</Label>
                  <Popover
                    open={coursePickerOpen}
                    onOpenChange={setCoursePickerOpen}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        aria-expanded={coursePickerOpen}
                        className={cn(
                          "h-10 w-full justify-between px-3 font-normal",
                          !selectedCourse && "text-muted-foreground",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2 truncate">
                          <span className="truncate">
                            {selectedCourse
                              ? selectedCourse.name
                              : "Search & pick course..."}
                          </span>
                          {selectedCourse?.code && (
                            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                              {selectedCourse.code}
                            </span>
                          )}
                        </span>
                        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-0"
                    >
                      <Command>
                        <CommandInput placeholder="Search by course name, code, or program..." />
                        <CommandList>
                          <CommandEmpty>No matching courses found.</CommandEmpty>
                          <CommandGroup>
                            {courses.map((c) => {
                              const already = activeEnrolledCourseSet.has(c.id);
                              const searchVal = [
                                c.name,
                                c.code,
                                c.program?.name,
                                c.moodle_course_id
                                  ? `moodle ${c.moodle_course_id}`
                                  : "",
                              ]
                                .filter(Boolean)
                                .join(" ");
                              return (
                                <CommandItem
                                  key={c.id}
                                  value={searchVal}
                                  onSelect={() => {
                                    setCourseId(c.id);
                                    setBatchId("none");
                                    setCoursePickerOpen(false);
                                  }}
                                  className="flex items-center justify-between gap-2 py-2"
                                >
                                  <div className="flex min-w-0 items-start gap-2">
                                    <Check
                                      className={cn(
                                        "mt-0.5 size-4 shrink-0 text-[#6a2ff0]",
                                        courseId === c.id
                                          ? "opacity-100"
                                          : "opacity-0",
                                      )}
                                    />
                                    <div className="min-w-0">
                                      <p className="truncate text-[13px] font-medium">
                                        {c.name}
                                      </p>
                                      <p className="truncate text-[11px] text-muted-foreground">
                                        {[
                                          c.code,
                                          c.program?.name,
                                          c.moodle_course_id
                                            ? `Moodle #${c.moodle_course_id}`
                                            : null,
                                        ]
                                          .filter(Boolean)
                                          .join(" · ") || "No code"}
                                      </p>
                                    </div>
                                  </div>
                                  {already && (
                                    <Badge
                                      variant="info"
                                      className="shrink-0 text-[10px]"
                                    >
                                      Enrolled
                                    </Badge>
                                  )}
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[13px]">Batch (optional)</Label>
                  <Select value={batchId} onValueChange={setBatchId}>
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No batch</SelectItem>
                      {filteredBatches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[13px]">Fee Plan (optional)</Label>
                  <Select value={planId} onValueChange={setPlanId}>
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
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
                <Button type="submit" className="h-10" disabled={enrolling || !courseId}>
                  {enrolling ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  Enroll
                </Button>
              </form>
            </StudioSection>
          )}

          <StudioSection
            index={2}
            title="Course Enrollments"
            icon={BookOpen}
            tone="blue"
            noPadding
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-52">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={enrollmentQuery}
                    onChange={(e) => setEnrollmentQuery(e.target.value)}
                    placeholder="Search enrolled courses..."
                    className="h-8 pl-8 pr-7 text-xs"
                  />
                  {enrollmentQuery && (
                    <button
                      type="button"
                      onClick={() => setEnrollmentQuery("")}
                      aria-label="Clear enrollment search"
                      className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>
                <Select
                  value={enrollmentStatusFilter}
                  onValueChange={setEnrollmentStatusFilter}
                >
                  <SelectTrigger className="h-8 w-28 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="withdrawn">Withdrawn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            }
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Enrollment No</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Moodle</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEnrollments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-[13px] text-muted-foreground">
                      {enrollments.length === 0
                        ? "No course enrollments yet."
                        : "No enrollments match your search or status filter."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEnrollments.map((en) => {
                    const pct = Math.round(progressByCourse[en.course_id] ?? 0);
                    return (
                      <TableRow key={en.id}>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {en.enrollment_no}
                        </TableCell>
                        <TableCell className="font-medium">{en.course?.name || "-"}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {en.batch?.name || "-"}
                        </TableCell>
                        <TableCell className="min-w-32">
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-[#6a2ff0] transition-all duration-300"
                                style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                              />
                            </div>
                            <span className="w-9 text-right text-[11px] font-medium tabular-nums">
                              {pct}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              !en.moodle_enrolled_at
                                ? "outline"
                                : en.status === "withdrawn"
                                  ? "destructive"
                                  : "success"
                            }
                            className="text-[10px]"
                          >
                            {en.status === "withdrawn"
                              ? en.moodle_enrolled_at
                                ? "Still has access"
                                : "No access"
                              : en.moodle_enrolled_at
                                ? "Synced"
                                : "Pending"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={en.status === "withdrawn" ? "slate" : "violet"}>
                            {en.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {canUpdateEnrollment && en.status === "active" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                              onClick={() => setWithdrawing(en)}
                            >
                              Withdraw
                            </Button>
                          )}
                          {canUpdateEnrollment && en.status === "withdrawn" && en.moodle_enrolled_at && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs"
                              disabled={retryingId === en.id}
                              onClick={() => retryMoodleRemoval(en.id)}
                            >
                              {retryingId === en.id && <Loader2 className="size-3.5 animate-spin" />}
                              Remove Moodle access
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>

        {/* ── TAB 2: FEES & INVOICES ──────────────────────────────────── */}
        <TabsContent value="fees">
          <StudioSection
            index={1}
            title="Invoices & Payment Ledger"
            description="Click any invoice row to expand recorded payments. Cash, bank transfer, and card payments supported."
            icon={Receipt}
            tone="emerald"
            noPadding
            actions={
              canCreateFee ? (
                <Button size="sm" onClick={() => setInvoiceOpen(true)}>
                  <FilePlus2 className="size-4" />
                  New Invoice
                </Button>
              ) : null
            }
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-[13px] text-muted-foreground">
                      No invoices issued yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((inv) => {
                    const remaining = Math.max(
                      0,
                      Number(inv.amount || 0) - Number(inv.paid_amount || 0),
                    );
                    const isExpanded = expandedInvId === inv.id;
                    const payments = inv.payments || [];
                    return (
                      <Fragment key={inv.id}>
                        <TableRow
                          className="cursor-pointer"
                          onClick={() =>
                            setExpandedInvId((cur) => (cur === inv.id ? null : inv.id))
                          }
                        >
                          <TableCell className="font-mono text-xs tabular-nums">
                            {inv.number}
                          </TableCell>
                          <TableCell className="text-xs">{inv.description}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">
                            {fmtMoney(inv.amount)}
                          </TableCell>
                          <TableCell className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                            {fmtMoney(inv.paid_amount)}
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">
                            {inv.due_date || "-"}
                          </TableCell>
                          <TableCell>
                            <Badge variant={INVOICE_BADGE[inv.status] || "slate"}>
                              {inv.status}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className="text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              {canCreateFee && inv.status !== "paid" && inv.status !== "void" && remaining > 0 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2.5 text-xs"
                                  onClick={() => setPayInvoice(inv)}
                                >
                                  <Banknote className="size-3" />
                                  Pay
                                </Button>
                              )}
                              {canUpdateFee && inv.status !== "void" && Number(inv.paid_amount || 0) === 0 && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="size-7"
                                  title="Void invoice"
                                  onClick={() => voidInvoice(inv)}
                                >
                                  <Ban className="size-3.5 text-red-500" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow className="bg-muted/25">
                            <TableCell colSpan={7} className="px-6 py-3.5 text-xs">
                              {payments.length === 0 ? (
                                <span className="text-muted-foreground">
                                  No payments recorded against {inv.number} yet.
                                </span>
                              ) : (
                                <div className="flex flex-col gap-1.5">
                                  <div className="font-semibold text-foreground">
                                    Recorded Payments ({payments.length})
                                  </div>
                                  {payments.map((pay) => (
                                    <div
                                      key={pay.id}
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2"
                                    >
                                      <div className="flex items-center gap-2">
                                        <Badge variant="outline" className="uppercase text-[10px]">
                                          {pay.method}
                                        </Badge>
                                        <span className="font-mono font-semibold tabular-nums">
                                          {fmtMoney(pay.amount)}
                                        </span>
                                        {pay.reference && (
                                          <span className="text-muted-foreground">
                                            Ref: {pay.reference}
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-muted-foreground tabular-nums">
                                        {pay.paid_at
                                          ? new Date(pay.paid_at).toLocaleString()
                                          : new Date(pay.created_at).toLocaleString()}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>

        {/* ── TAB 3: EXAMS & RESULTS ──────────────────────────────────── */}
        <TabsContent value="exams">
          <StudioSection
            index={1}
            title="Exam Results"
            description="Grades synced from Moodle quizzes and published exam sessions."
            icon={ClipboardCheck}
            tone="orange"
            noPadding
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exam</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Outcome</TableHead>
                  <TableHead>Published</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {examResults.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-[13px] text-muted-foreground">
                      No exam results recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  examResults.map((er) => {
                    const max = Number(er.grade_max || 100);
                    const pct = er.grade !== null && max > 0 ? Math.round((Number(er.grade) / max) * 100) : null;
                    return (
                      <TableRow key={er.id}>
                        <TableCell className="font-medium">
                          {er.exam_session?.title || "Exam"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {er.exam_session?.course?.name || "-"}
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {er.grade !== null ? `${Number(er.grade)} / ${max}` : "-"}
                          {pct !== null && (
                            <span className="ml-1.5 text-muted-foreground">({pct}%)</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{er.status}</Badge>
                        </TableCell>
                        <TableCell>
                          {er.status === "graded" ? (
                            <Badge variant={er.passed ? "success" : "destructive"}>
                              {er.passed ? "Passed" : "Failed"}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">Pending</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs tabular-nums text-muted-foreground">
                          {er.published_at ? new Date(er.published_at).toLocaleDateString() : "-"}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>

        {/* ── TAB 4: CERTIFICATES ─────────────────────────────────────── */}
        <TabsContent value="certificates" className="flex flex-col gap-4">
          {canIssueCert && (
            <StudioSection
              index={1}
              title="Issue Certificate"
              description="Generate a verifiable certificate with unique QR verification code."
              icon={Award}
              tone="violet"
            >
              <form
                onSubmit={issueCertificate}
                className="flex flex-wrap items-end gap-3"
              >
                <div className="flex min-w-60 flex-1 max-w-sm flex-col gap-1.5">
                  <Label className="text-[13px]">Course *</Label>
                  <Select value={certCourseId} onValueChange={setCertCourseId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select course" />
                    </SelectTrigger>
                    <SelectContent>
                      {courses.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="h-10" disabled={issuingCert || !certCourseId}>
                  {issuingCert ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Award className="size-4" />
                  )}
                  Issue Certificate
                </Button>
              </form>
            </StudioSection>
          )}

          <StudioSection index={2} title="Issued Certificates" icon={Award} tone="blue" noPadding>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Certificate No</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Verify Code</TableHead>
                  <TableHead>Issued On</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {certificates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-[13px] text-muted-foreground">
                      No certificates issued yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  certificates.map((cert) => (
                    <TableRow key={cert.id}>
                      <TableCell className="font-mono text-xs tabular-nums">
                        <Link
                          href={`/certificates/${cert.id}`}
                          className="font-semibold text-foreground transition-colors hover:text-[#6a2ff0] hover:underline"
                        >
                          {cert.certificate_no}
                        </Link>
                      </TableCell>
                      <TableCell className="font-medium">{cert.course?.name || "-"}</TableCell>
                      <TableCell className="font-mono text-xs">{cert.code}</TableCell>
                      <TableCell className="text-xs tabular-nums">{cert.issued_on}</TableCell>
                      <TableCell>
                        <Badge variant={cert.voided_at ? "destructive" : "success"}>
                          {cert.voided_at ? "Voided" : "Valid"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="View certificate details"
                            asChild
                          >
                            <Link href={`/certificates/${cert.id}`}>
                              <Eye className="size-3.5" />
                            </Link>
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="Download A4 PDF"
                            onClick={() => downloadCertificate(cert)}
                            disabled={downloadingCertId === cert.id}
                          >
                            {downloadingCertId === cert.id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <FileDown className="size-3.5" />
                            )}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="Public verification page"
                            asChild
                          >
                            <Link href={`/verify/${cert.code}`} target="_blank">
                              <ExternalLink className="size-3.5" />
                            </Link>
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="Print certificate"
                            onClick={() => printCertificate(cert.id)}
                          >
                            <Printer className="size-3.5" />
                          </Button>
                          {canVoidCert && !cert.voided_at && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-8"
                              title="Void certificate"
                              onClick={() => voidCertificate(cert.id)}
                            >
                              <Ban className="size-3.5 text-red-500" />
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

        {/* ── TAB 5: PROFILE & GUARDIAN ───────────────────────────────── */}
        <TabsContent value="info">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <StudioSection
              index={1}
              title="Identity & Academic"
              icon={IdCard}
              tone="violet"
              actions={
                canUpdate ? (
                  <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
                    <Pencil className="size-3.5" />
                    Edit
                  </Button>
                ) : null
              }
            >
              <dl className="grid grid-cols-2 gap-4 text-[13px]">
                <div>
                  <dt className="text-xs text-muted-foreground">Full Name</dt>
                  <dd className="mt-0.5 font-medium">{student.full_name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Enrollment No</dt>
                  <dd className="mt-0.5 font-mono text-xs">{student.enrollment_no}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">NIC / ID</dt>
                  <dd className="mt-0.5 font-mono text-xs">{student.nic || "-"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Date of Birth</dt>
                  <dd className="mt-0.5 tabular-nums">{student.dob || "-"}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-muted-foreground">Prior Education</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap">{student.prior_education || "-"}</dd>
                </div>
              </dl>
            </StudioSection>

            <StudioSection index={2} title="Contact & Guardian" icon={Shield} tone="emerald">
              <div className="flex flex-col gap-3 text-[13px]">
                <div className="flex items-center gap-2.5">
                  <Phone className="size-4 text-muted-foreground" />
                  <span>{student.phone || "No phone recorded"}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="size-4 text-muted-foreground" />
                  <span>{student.email || "No email recorded"}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span className="whitespace-pre-wrap">
                    {student.address || "No address recorded"}
                  </span>
                </div>
                <div className="mt-1 border-t border-border pt-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Guardian / Emergency Contact
                  </div>
                  <div className="mt-1.5 font-medium">
                    {student.guardian_name || "-"}
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {student.guardian_phone || "-"}
                  </div>
                </div>
              </div>
            </StudioSection>

            <StudioSection index={3} title="Portal & Moodle Link" icon={Link2} tone="blue">
              <dl className="grid grid-cols-2 gap-4 text-[13px]">
                <div>
                  <dt className="text-xs text-muted-foreground">Moodle User ID</dt>
                  <dd className="mt-0.5 font-mono">
                    {student.moodle_user_id ? `#${student.moodle_user_id}` : "Not provisioned"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Portal Login</dt>
                  <dd className="mt-0.5">
                    {student.user ? student.user.email : "No portal account linked"}
                  </dd>
                </div>
              </dl>
            </StudioSection>

            {canDelete && (
              <StudioSection
                index={4}
                title="Danger Zone"
                description="Soft-deleting removes the student from active lists while keeping historical records intact."
                icon={Trash2}
                tone="red"
              >
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={deleteStudent}
                >
                  <Trash2 className="size-4" />
                  Delete Student Record
                </Button>
              </StudioSection>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <StudentFormModal
        open={editOpen}
        onOpenChange={setEditOpen}
        student={student}
        token={token}
        onSaved={() => {
          flash("success", "Student profile updated.");
          loadAll();
        }}
      />

      <BulkEnrollCoursesModal
        open={bulkEnrollOpen}
        onOpenChange={setBulkEnrollOpen}
        studentId={id}
        studentName={student.full_name}
        courses={courses}
        batches={batches}
        plans={plans}
        enrolledCourseIds={activeEnrolledCourseIds}
        token={token}
        onEnrolled={async ({ type, text }) => {
          flash(type, text);
          await loadAll();
        }}
      />

      <WithdrawEnrollmentModal
        open={Boolean(withdrawing)}
        onOpenChange={(v) => {
          if (!v) setWithdrawing(null);
        }}
        enrollment={withdrawing}
        invoices={student.invoices || []}
        canVoidInvoices={canUpdateFee}
        token={token}
        onDone={reportWithdrawal}
      />

      <CreateInvoiceModal
        open={invoiceOpen}
        onOpenChange={setInvoiceOpen}
        studentId={id}
        studentName={student.full_name}
        enrollments={enrollments}
        token={token}
        onSaved={(msg) => {
          flash("success", msg);
          loadAll();
        }}
      />

      <RecordPaymentModal
        open={Boolean(payInvoice)}
        onOpenChange={(v) => {
          if (!v) setPayInvoice(null);
        }}
        invoice={payInvoice}
        token={token}
        onSaved={(msg) => {
          flash("success", msg);
          loadAll();
        }}
      />

      <ComposeMessageModal
        open={composeOpen}
        onOpenChange={setComposeOpen}
        token={token}
        templates={templates}
        initialChannel={student.phone ? "whatsapp" : "email"}
        initialTo={student.phone || student.email || ""}
        onSent={(msg) => flash("success", msg)}
      />
    </div>
  );
}
