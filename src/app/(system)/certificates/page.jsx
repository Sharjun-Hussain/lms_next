"use client";

import {
  AlertTriangle,
  Award,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { toast } from "sonner";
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

export default function CertificatesPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const confirm = useConfirm();
  const tplNameId = useId();
  const issuerNameId = useId();
  const issuerTitleId = useId();

  const canView = hasPermission("certificates:view");
  const canIssue = hasPermission("certificates:issue");
  const canCreate = hasPermission("certificates:create");
  const canUpdate = hasPermission("certificates:update");
  const canDelete = hasPermission("certificates:delete");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [tab, setTab] = useState("issued");
  const [certs, setCerts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [courseFilter, setCourseFilter] = useState("all");

  // Issue modal (single + bulk, student-wise or course-wise)
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueMode, setIssueMode] = useState("student"); // student | course
  const [issueStudentId, setIssueStudentId] = useState("");
  const [issueCourseId, setIssueCourseId] = useState("");
  const [issueCourseIds, setIssueCourseIds] = useState([]);
  const [issueStudentIds, setIssueStudentIds] = useState([]);
  const [issueTemplateId, setIssueTemplateId] = useState("none");
  const [issueIssuedOn, setIssueIssuedOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [issueStudentQuery, setIssueStudentQuery] = useState("");
  const [issueCourseQuery, setIssueCourseQuery] = useState("");
  const [issueResults, setIssueResults] = useState(null);
  const [issuing, setIssuing] = useState(false);

  // Template modal
  const [tplOpen, setTplOpen] = useState(false);
  const [tplName, setTplName] = useState("");
  const [issuerName, setIssuerName] = useState("");
  const [issuerTitle, setIssuerTitle] = useState("");
  const [savingTpl, setSavingTpl] = useState(false);

  const flash = useCallback((type, text) => {
    if (!text) return;
    if (type === "error") toast.error(text);
    else toast.success(text);
  }, []);

  const fetchAllStudents = useCallback(async () => {
    const collected = [];
    let page = 1;
    let totalPages = 1;
    do {
      const res = await api.get(`/students?page=${page}&size=100&sort=name_asc`, auth());
      const payload = res.data?.data || {};
      collected.push(...(payload.data || []));
      totalPages = Math.max(1, Number(payload.pagination?.pages || 1));
      page += 1;
    } while (page <= totalPages && page <= 10);
    return collected;
  }, [auth]);

  const loadAll = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const [cRes, tRes, studentRows, coRes] = await Promise.all([
        api.get("/certificates?size=100", auth()),
        api.get("/certificates/templates", auth()),
        fetchAllStudents().catch(() => []),
        api.get("/courses", auth()).catch(() => ({ data: { data: { data: [] } } })),
      ]);
      setCerts(cRes.data?.data?.data || []);
      setTemplates(tRes.data?.data?.data || []);
      setStudents(studentRows || []);
      setCourses(coRes.data?.data?.data || []);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load certificates.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, auth, flash, fetchAllStudents]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const validCount = certs.filter((c) => !c.voided_at).length;
  const voidedCount = certs.filter((c) => Boolean(c.voided_at)).length;

  const filteredCerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certs.filter((cert) => {
      if (statusFilter === "valid" && cert.voided_at) return false;
      if (statusFilter === "voided" && !cert.voided_at) return false;
      if (courseFilter !== "all" && cert.course_id !== courseFilter) return false;
      if (q) {
        const hay = `${cert.certificate_no} ${cert.code} ${cert.student?.full_name || ""} ${cert.course?.name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [certs, search, statusFilter, courseFilter]);

  const issuedPairKeys = useMemo(() => {
    const keys = new Set();
    for (const cert of certs) {
      if (!cert.voided_at && cert.student_id && cert.course_id) {
        keys.add(`${cert.student_id}:${cert.course_id}`);
      }
    }
    return keys;
  }, [certs]);

  const studentById = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const studentSearchResults = useMemo(() => {
    const q = issueStudentQuery.trim().toLowerCase();
    return [...students]
      .filter((s) => !q || `${s.full_name || ""} ${s.enrollment_no || ""} ${s.email || ""} ${s.phone || ""}`.toLowerCase().includes(q))
      .sort((a, b) => String(a.full_name || "").localeCompare(String(b.full_name || "")));
  }, [students, issueStudentQuery]);

  const courseSearchResults = useMemo(() => {
    const q = issueCourseQuery.trim().toLowerCase();
    return [...courses]
      .filter((c) => !q || `${c.name || ""} ${c.code || ""}`.toLowerCase().includes(q))
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  }, [courses, issueCourseQuery]);

  const eligibleCourseIdsForStudent = useMemo(() => {
    if (!issueStudentId) return [];
    return courseSearchResults
      .filter((c) => !issuedPairKeys.has(`${issueStudentId}:${c.id}`))
      .map((c) => c.id);
  }, [courseSearchResults, issueStudentId, issuedPairKeys]);

  const eligibleStudentIdsForCourse = useMemo(() => {
    if (!issueCourseId) return [];
    return studentSearchResults
      .filter((s) => !issuedPairKeys.has(`${s.id}:${issueCourseId}`))
      .map((s) => s.id);
  }, [studentSearchResults, issueCourseId, issuedPairKeys]);

  const issueTargets = useMemo(() => {
    const targetStudents = issueMode === "student"
      ? (issueStudentId ? [issueStudentId] : [])
      : issueStudentIds;
    const targetCourses = issueMode === "student"
      ? issueCourseIds
      : (issueCourseId ? [issueCourseId] : []);
    const pairs = [];
    for (const studentId of targetStudents) {
      for (const courseId of targetCourses) {
        if (!issuedPairKeys.has(`${studentId}:${courseId}`)) {
          pairs.push({ student_id: studentId, course_id: courseId });
        }
      }
    }
    const selectedCount = targetStudents.length * targetCourses.length;
    return { pairs, selectedCount, skippedCount: selectedCount - pairs.length };
  }, [issueMode, issueStudentId, issueStudentIds, issueCourseId, issueCourseIds, issuedPairKeys]);

  const toggleCourseId = (courseId) => {
    if (!issueStudentId || issuedPairKeys.has(`${issueStudentId}:${courseId}`)) return;
    setIssueCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId],
    );
  };

  const toggleStudentId = (studentId) => {
    if (!issueCourseId || issuedPairKeys.has(`${studentId}:${issueCourseId}`)) return;
    setIssueStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId],
    );
  };

  const resetIssueForm = useCallback((mode = "student") => {
    setIssueMode(mode);
    setIssueStudentId("");
    setIssueCourseId("");
    setIssueCourseIds([]);
    setIssueStudentIds([]);
    setIssueTemplateId("none");
    setIssueIssuedOn(new Date().toISOString().slice(0, 10));
    setIssueStudentQuery("");
    setIssueCourseQuery("");
    setIssueResults(null);
  }, []);

  const openIssueModal = () => {
    resetIssueForm("student");
    setIssueOpen(true);
  };

  const changeIssueMode = (mode) => {
    if (mode === issueMode) return;
    resetIssueForm(mode);
  };

  const issueMore = () => {
    setIssueStudentId("");
    setIssueCourseId("");
    setIssueCourseIds([]);
    setIssueStudentIds([]);
    setIssueStudentQuery("");
    setIssueCourseQuery("");
    setIssueResults(null);
  };

  const issueCert = async (e) => {
    e.preventDefault();
    const pairs = issueTargets.pairs;
    if (pairs.length === 0) return;
    setIssuing(true);
    try {
      const res = await api.post(
        "/certificates/issue-bulk",
        {
          student_ids: [...new Set(pairs.map((p) => p.student_id))],
          course_ids: [...new Set(pairs.map((p) => p.course_id))],
          template_id: issueTemplateId === "none" ? null : issueTemplateId,
          issued_on: issueIssuedOn || undefined,
        },
        auth(),
      );
      const summary = res.data?.data || {
        total: pairs.length,
        issued: 0,
        skipped: 0,
        failed: 0,
        results: [],
      };
      setIssueResults(summary);
      if (summary.failed > 0 && summary.issued === 0) {
        flash("error", `${summary.failed} certificate(s) failed${summary.skipped ? ` · ${summary.skipped} already issued` : ""}.`);
      } else if (summary.issued > 0) {
        flash(
          "success",
          `${summary.issued} certificate${summary.issued === 1 ? "" : "s"} issued${summary.skipped ? ` · ${summary.skipped} already existed` : ""}.`,
        );
      } else {
        flash("success", "No new certificates issued — selected certificates already exist.");
      }
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not issue certificates.");
    } finally {
      setIssuing(false);
    }
  };

  const printCert = async (id) => {
    try {
      const res = await api.get(`/certificates/${id}/print`, {
        ...auth(),
        responseType: "text",
      });
      const blob = new Blob([res.data], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not open printable view.");
    }
  };

  const voidCert = async (id) => {
    try {
      await api.patch(`/certificates/${id}/void`, { reason: "Voided by administrator" }, auth());
      flash("success", "Certificate voided.");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not void certificate.");
    }
  };

  const createTemplate = async (e) => {
    e.preventDefault();
    if (!tplName.trim()) return;
    setSavingTpl(true);
    try {
      await api.post(
        "/certificates/templates",
        {
          name: tplName.trim(),
          issuer_name: issuerName.trim() || null,
          issuer_title: issuerTitle.trim() || null,
        },
        auth(),
      );
      flash("success", "Template created.");
      setTplOpen(false);
      setTplName("");
      setIssuerName("");
      setIssuerTitle("");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not create template.");
    } finally {
      setSavingTpl(false);
    }
  };

  const deleteTemplate = async (id) => {
    const ok = await confirm({
      title: "Delete certificate template?",
      description: "This template will be removed permanently. Issued certificates remain valid.",
      confirmLabel: "Delete template",
    });
    if (!ok) return;
    try {
      await api.delete(`/certificates/templates/${id}`, auth());
      flash("success", "Template deleted.");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not delete template.");
    }
  };

  const exportCsv = () => {
    const header = ["Certificate No", "Verify Code", "Student", "Course", "Issued On", "Status"];
    const lines = [
      header.map(csvCell).join(","),
      ...filteredCerts.map((c) =>
        [
          c.certificate_no,
          c.code,
          c.student?.full_name || "",
          c.course?.name || "",
          c.issued_on,
          c.voided_at ? "Voided" : "Valid",
        ].map(csvCell).join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `certificates-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!canView) {
    return (
      <AccessDenied message="You need certificates:view permission to access Certificates." />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Credentials Registry"
        title="Certificates"
        subtitle="Issue verifiable completion credentials with public QR verification, printable HTML views, and templates."
        icon={Award}
        actions={
          <>
            {tab === "templates" && canCreate && (
              <Button size="sm" onClick={() => setTplOpen(true)} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                <Plus className="size-4" />
                New Template
              </Button>
            )}
            {tab === "issued" && canIssue && (
              <Button size="sm" onClick={openIssueModal} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                <Award className="size-4" />
                Issue Certificates
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard index={1} label="Total Issued" value={String(certs.length)} sub="All registry entries" icon={Award} tone="violet" />
        <StudioKpiCard index={2} label="Valid Credentials" value={String(validCount)} sub="Publicly verifiable" icon={ShieldCheck} tone="emerald" />
        <StudioKpiCard index={3} label="Voided" value={String(voidedCount)} sub="Revoked credentials" icon={Ban} tone={voidedCount > 0 ? "red" : "slate"} />
        <StudioKpiCard index={4} label="Templates" value={String(templates.length)} sub="Configured layouts" icon={FileText} tone="blue" />
      </div>

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="issued" className="gap-1.5">
              <Award className="size-3.5" />
              Issued Registry ({certs.length})
            </TabsTrigger>
            <TabsTrigger value="templates" className="gap-1.5">
              <FileText className="size-3.5" />
              Templates ({templates.length})
            </TabsTrigger>
          </TabsList>

          {tab === "issued" && (
            <Button size="sm" variant="outline" onClick={exportCsv} disabled={filteredCerts.length === 0}>
              <Download className="size-3.5" />
              Export CSV
            </Button>
          )}
        </div>

        <TabsContent value="issued">
          <StudioSection index={2} title="Issued Certificates" icon={Award} tone="violet" noPadding>
            <div className="flex flex-wrap items-center gap-2.5 border-b border-border bg-muted/20 px-5 py-3">
              <div className="relative min-w-52 flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="h-9 pl-9 text-[13px]" placeholder="Search code, cert no, student, course..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <Select value={courseFilter} onValueChange={setCourseFilter}>
                <SelectTrigger className="h-9 w-44 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All courses</SelectItem>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 w-32 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="valid">Valid</SelectItem>
                  <SelectItem value="voided">Voided</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Certificate No</TableHead>
                  <TableHead>Verify Code</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                ) : filteredCerts.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="py-10 text-center text-[13px] text-muted-foreground">No certificates match your filters.</TableCell></TableRow>
                ) : (
                  filteredCerts.map((cert) => (
                    <TableRow key={cert.id}>
                      <TableCell className="font-mono text-xs tabular-nums">{cert.certificate_no}</TableCell>
                      <TableCell className="font-mono text-xs">{cert.code}</TableCell>
                      <TableCell className="font-semibold">
                        {cert.student ? (
                          <Link href={`/students/${cert.student.id}`} className="hover:text-[#6a2ff0]">
                            {cert.student.full_name}
                          </Link>
                        ) : "-"}
                      </TableCell>
                      <TableCell className="text-xs">{cert.course?.name || "-"}</TableCell>
                      <TableCell className="text-xs tabular-nums">{cert.issued_on}</TableCell>
                      <TableCell>
                        <Badge variant={cert.voided_at ? "destructive" : "success"}>
                          {cert.voided_at ? "Voided" : "Valid"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="icon" variant="ghost" className="size-8" asChild title="Public verify page">
                            <Link href={`/verify/${cert.code}`} target="_blank"><ExternalLink className="size-3.5" /></Link>
                          </Button>
                          <Button size="icon" variant="ghost" className="size-8" title="Print certificate" onClick={() => printCert(cert.id)}>
                            <Printer className="size-3.5" />
                          </Button>
                          {canUpdate && !cert.voided_at && (
                            <Button size="icon" variant="ghost" className="size-8" title="Void certificate" onClick={() => voidCert(cert.id)}>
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

        <TabsContent value="templates">
          {templates.length === 0 ? (
            <StudioSection index={2} className="py-12 text-center">
              <div className="flex flex-col items-center gap-2.5">
                <StudioIconTile icon={FileText} tone="slate" size="lg" />
                <p className="text-[14px] font-semibold">No certificate templates yet</p>
                <p className="max-w-sm text-[13px] text-muted-foreground">Create branded signer templates for diplomas, short courses, and awards.</p>
              </div>
            </StudioSection>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {templates.map((t, idx) => (
                <div
                  key={t.id}
                  style={{ "--i": Math.min(idx + 1, 9) }}
                  className={cn(studioMotion.in, studioMotion.card, "flex flex-col gap-3 rounded-2xl border border-border bg-card p-5")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <StudioIconTile icon={FileText} tone="blue" size="sm" />
                      <div>
                        <div className="text-[14px] font-semibold">{t.name}</div>
                        <div className="text-xs text-muted-foreground">Certificate layout</div>
                      </div>
                    </div>
                    {canDelete && (
                      <Button size="icon" variant="ghost" className="size-8" onClick={() => deleteTemplate(t.id)}>
                        <Trash2 className="size-3.5 text-red-500" />
                      </Button>
                    )}
                  </div>
                  <div className="rounded-xl bg-muted/35 p-3 text-xs text-muted-foreground">
                    <div><strong className="text-foreground">Issuer:</strong> {t.issuer_name || "Default"}</div>
                    <div><strong className="text-foreground">Title:</strong> {t.issuer_title || "—"}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Issue Certificates Modal */}
      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
          <div className={cn(studioMotion.hero, "shrink-0")}>
            {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
              <span key={color} aria-hidden="true" className={studioMotion.slat} style={{ "--slat": color, "--i": i }} />
            ))}
            <DialogHeader className="relative p-5 text-left">
              <div className="flex items-center gap-3.5 pr-8">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
                  <Award className="size-5" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div>
                  <DialogTitle className="text-lg font-semibold text-white">
                    {issueResults ? "Issuance Summary" : "Issue Certificates"}
                  </DialogTitle>
                  <DialogDescription className="text-[13px] text-[#cbc6df]">
                    {issueResults
                      ? "Review the outcome of this issuance batch."
                      : "Issue verifiable certificates to one or many students by student or by course."}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>
          <div className={cn(studioMotion.triLine, "shrink-0")} />

          {issueResults ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
                <div className="grid grid-cols-3 gap-3">
                  <div className={cn(studioMotion.in, "rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3")} style={{ "--i": 1 }}>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="size-3.5" /> Issued
                    </div>
                    <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{issueResults.issued}</div>
                  </div>
                  <div className={cn(studioMotion.in, "rounded-xl border border-amber-500/25 bg-amber-500/5 p-3")} style={{ "--i": 2 }}>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                      <RotateCcw className="size-3.5" /> Already issued
                    </div>
                    <div className="mt-1 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">{issueResults.skipped}</div>
                  </div>
                  <div className={cn(studioMotion.in, "rounded-xl border border-red-500/25 bg-red-500/5 p-3")} style={{ "--i": 3 }}>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-red-700 dark:text-red-400">
                      <AlertTriangle className="size-3.5" /> Failed
                    </div>
                    <div className="mt-1 text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">{issueResults.failed}</div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-border">
                  <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Results</span>
                    <Badge variant="slate" className="tabular-nums">{issueResults.total} total</Badge>
                  </div>
                  <div className="max-h-72 divide-y divide-border overflow-y-auto">
                    {(issueResults.results || []).length === 0 ? (
                      <div className="px-4 py-8 text-center text-[13px] text-muted-foreground">No results returned for this batch.</div>
                    ) : (
                      (issueResults.results || []).map((row, idx) => {
                        const student = studentById.get(row.student_id);
                        const course = courseById.get(row.course_id);
                        return (
                          <div
                            key={`${row.student_id}:${row.course_id}:${idx}`}
                            className={cn(studioMotion.in, "flex items-start justify-between gap-3 px-4 py-2.5")}
                            style={{ "--i": Math.min(idx + 1, 9) }}
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-semibold">
                                {student?.full_name || "Unknown student"}
                                <span className="font-normal text-muted-foreground"> · {course?.name || "Unknown course"}</span>
                              </div>
                              <div className="mt-0.5 truncate text-xs text-muted-foreground">
                                {row.status === "failed"
                                  ? (row.reason || "Issuance failed")
                                  : row.certificate_no
                                    ? `Cert no ${row.certificate_no} · Code ${row.code || "—"}`
                                    : "Certificate already exists"}
                              </div>
                            </div>
                            <Badge
                              variant={row.status === "issued" ? "success" : row.status === "failed" ? "destructive" : "warning"}
                              className="shrink-0"
                            >
                              {row.status === "issued" ? "Issued" : row.status === "failed" ? "Failed" : "Already issued"}
                            </Badge>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
              <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
                <Button type="button" variant="outline" onClick={() => setIssueOpen(false)}>Close</Button>
                <Button type="button" onClick={issueMore} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                  <RotateCcw className="size-4" />
                  Issue More
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={issueCert} className="flex min-h-0 flex-1 flex-col">
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
                {/* Mode switch */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => changeIssueMode("student")}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                      issueMode === "student"
                        ? "border-[#6a2ff0] bg-[#6a2ff0]/8 ring-2 ring-[#6a2ff0]/20"
                        : "border-border bg-card hover:border-[#6a2ff0]/40 hover:bg-muted/40",
                    )}
                  >
                    <span className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg",
                      issueMode === "student" ? "bg-[#6a2ff0] text-white" : "bg-muted text-muted-foreground",
                    )}>
                      <GraduationCap className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold">By Student</span>
                      <span className="block truncate text-xs text-muted-foreground">One student, many courses</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => changeIssueMode("course")}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                      issueMode === "course"
                        ? "border-[#6a2ff0] bg-[#6a2ff0]/8 ring-2 ring-[#6a2ff0]/20"
                        : "border-border bg-card hover:border-[#6a2ff0]/40 hover:bg-muted/40",
                    )}
                  >
                    <span className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg",
                      issueMode === "course" ? "bg-[#6a2ff0] text-white" : "bg-muted text-muted-foreground",
                    )}>
                      <BookOpen className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold">By Course</span>
                      <span className="block truncate text-xs text-muted-foreground">One course, many students</span>
                    </span>
                  </button>
                </div>

                {issueMode === "student" ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Single student selector */}
                    <div className="flex min-w-0 flex-col gap-2">
                      <Label className="text-[13px]">1. Select Student *</Label>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          className="h-9 pl-8 text-[13px]"
                          placeholder="Search name, enrollment no, email..."
                          value={issueStudentQuery}
                          onChange={(e) => setIssueStudentQuery(e.target.value)}
                        />
                      </div>
                      <div className="max-h-52 overflow-y-auto rounded-xl border border-border bg-card p-1.5">
                        {studentSearchResults.length === 0 ? (
                          <div className="px-3 py-6 text-center text-xs text-muted-foreground">No students match your search.</div>
                        ) : (
                          studentSearchResults.map((s) => {
                            const active = issueStudentId === s.id;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => {
                                  setIssueStudentId(active ? "" : s.id);
                                  setIssueCourseIds([]);
                                }}
                                className={cn(
                                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                                  active ? "bg-[#6a2ff0]/10 text-[#6a2ff0]" : "hover:bg-muted/60",
                                )}
                              >
                                <span className={cn(
                                  "flex size-4 shrink-0 items-center justify-center rounded-full border",
                                  active ? "border-[#6a2ff0] bg-[#6a2ff0] text-white" : "border-muted-foreground/40",
                                )}>
                                  {active && <Check className="size-3" />}
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate text-[13px] font-medium">{s.full_name}</span>
                                  <span className="block truncate text-[11px] text-muted-foreground">
                                    {s.enrollment_no}{s.email ? ` · ${s.email}` : ""}
                                  </span>
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Multi course checklist */}
                    <div className="flex min-w-0 flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="whitespace-nowrap text-[13px]">2. Select Courses *</Label>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[11px]"
                            disabled={!issueStudentId || eligibleCourseIdsForStudent.length === 0}
                            onClick={() => setIssueCourseIds(eligibleCourseIdsForStudent)}
                          >
                            <Check className="size-3" /> Select all
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[11px]"
                            disabled={issueCourseIds.length === 0}
                            onClick={() => setIssueCourseIds([])}
                          >
                            Clear
                          </Button>
                        </div>
                      </div>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          className="h-9 pl-8 text-[13px]"
                          placeholder="Search course name or code..."
                          value={issueCourseQuery}
                          onChange={(e) => setIssueCourseQuery(e.target.value)}
                        />
                      </div>
                      <div className="max-h-52 overflow-y-auto rounded-xl border border-border bg-card p-1.5">
                        {!issueStudentId ? (
                          <div className="px-3 py-6 text-center text-xs text-muted-foreground">Select a student first to choose courses.</div>
                        ) : courseSearchResults.length === 0 ? (
                          <div className="px-3 py-6 text-center text-xs text-muted-foreground">No courses match your search.</div>
                        ) : (
                          courseSearchResults.map((c) => {
                            const already = issuedPairKeys.has(`${issueStudentId}:${c.id}`);
                            const checked = issueCourseIds.includes(c.id);
                            return (
                              <div
                                key={c.id}
                                className={cn(
                                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors",
                                  already ? "cursor-not-allowed opacity-60" : "hover:bg-muted/60",
                                )}
                              >
                                <Checkbox
                                  checked={already || checked}
                                  disabled={already}
                                  onCheckedChange={() => toggleCourseId(c.id)}
                                  aria-label={`Select ${c.name}`}
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[13px] font-medium">{c.name}</span>
                                  <span className="block truncate text-[11px] text-muted-foreground">{c.code}</span>
                                </span>
                                {already && <Badge variant="secondary" className="shrink-0 text-[10px]">Issued</Badge>}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Single course selector */}
                    <div className="flex min-w-0 flex-col gap-2">
                      <Label className="text-[13px]">1. Select Course *</Label>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          className="h-9 pl-8 text-[13px]"
                          placeholder="Search course name or code..."
                          value={issueCourseQuery}
                          onChange={(e) => setIssueCourseQuery(e.target.value)}
                        />
                      </div>
                      <div className="max-h-52 overflow-y-auto rounded-xl border border-border bg-card p-1.5">
                        {courseSearchResults.length === 0 ? (
                          <div className="px-3 py-6 text-center text-xs text-muted-foreground">No courses match your search.</div>
                        ) : (
                          courseSearchResults.map((c) => {
                            const active = issueCourseId === c.id;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  setIssueCourseId(active ? "" : c.id);
                                  setIssueStudentIds([]);
                                }}
                                className={cn(
                                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                                  active ? "bg-[#6a2ff0]/10 text-[#6a2ff0]" : "hover:bg-muted/60",
                                )}
                              >
                                <span className={cn(
                                  "flex size-4 shrink-0 items-center justify-center rounded-full border",
                                  active ? "border-[#6a2ff0] bg-[#6a2ff0] text-white" : "border-muted-foreground/40",
                                )}>
                                  {active && <Check className="size-3" />}
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate text-[13px] font-medium">{c.name}</span>
                                  <span className="block truncate text-[11px] text-muted-foreground">{c.code}</span>
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Multi student checklist */}
                    <div className="flex min-w-0 flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="flex items-center gap-1.5 whitespace-nowrap text-[13px]">
                          <Users className="size-3.5 text-muted-foreground" /> 2. Select Students *
                        </Label>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[11px]"
                            disabled={!issueCourseId || eligibleStudentIdsForCourse.length === 0}
                            onClick={() => setIssueStudentIds(eligibleStudentIdsForCourse)}
                          >
                            <Check className="size-3" /> Select all
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[11px]"
                            disabled={issueStudentIds.length === 0}
                            onClick={() => setIssueStudentIds([])}
                          >
                            Clear
                          </Button>
                        </div>
                      </div>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          className="h-9 pl-8 text-[13px]"
                          placeholder="Search name, enrollment no, email..."
                          value={issueStudentQuery}
                          onChange={(e) => setIssueStudentQuery(e.target.value)}
                        />
                      </div>
                      <div className="max-h-52 overflow-y-auto rounded-xl border border-border bg-card p-1.5">
                        {!issueCourseId ? (
                          <div className="px-3 py-6 text-center text-xs text-muted-foreground">Select a course first to choose students.</div>
                        ) : studentSearchResults.length === 0 ? (
                          <div className="px-3 py-6 text-center text-xs text-muted-foreground">No students match your search.</div>
                        ) : (
                          studentSearchResults.map((s) => {
                            const already = issuedPairKeys.has(`${s.id}:${issueCourseId}`);
                            const checked = issueStudentIds.includes(s.id);
                            return (
                              <div
                                key={s.id}
                                className={cn(
                                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors",
                                  already ? "cursor-not-allowed opacity-60" : "hover:bg-muted/60",
                                )}
                              >
                                <Checkbox
                                  checked={already || checked}
                                  disabled={already}
                                  onCheckedChange={() => toggleStudentId(s.id)}
                                  aria-label={`Select ${s.full_name}`}
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[13px] font-medium">{s.full_name}</span>
                                  <span className="block truncate text-[11px] text-muted-foreground">
                                    {s.enrollment_no}{s.email ? ` · ${s.email}` : ""}
                                  </span>
                                </span>
                                {already && <Badge variant="secondary" className="shrink-0 text-[10px]">Issued</Badge>}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Template + date */}
                <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px]">Template (optional)</Label>
                    <Select value={issueTemplateId} onValueChange={setIssueTemplateId}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Default template</SelectItem>
                        {templates.map((t) => (
                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px]">Issue Date</Label>
                    <Input
                      type="date"
                      className="h-9 text-[13px] tabular-nums"
                      value={issueIssuedOn}
                      onChange={(e) => setIssueIssuedOn(e.target.value)}
                    />
                  </div>
                </div>

                {/* Summary strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant={issueTargets.pairs.length > 0 ? "violet" : "outline"} className="tabular-nums">
                      {issueTargets.pairs.length} ready
                    </Badge>
                    {issueTargets.skippedCount > 0 && (
                      <Badge variant="warning" className="tabular-nums">
                        {issueTargets.skippedCount} already issued
                      </Badge>
                    )}
                    <span>
                      {issueMode === "student"
                        ? (issueStudentId ? `For ${studentById.get(issueStudentId)?.full_name || "selected student"}` : "Pick one student")
                        : (issueCourseId ? `For ${courseById.get(issueCourseId)?.name || "selected course"}` : "Pick one course")}
                    </span>
                  </div>
                  {issueTargets.pairs.length === 0 && (
                    <span className="text-[11px] text-muted-foreground">Select the required student and at least one course.</span>
                  )}
                </div>
              </div>
              <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
                <Button type="button" variant="outline" onClick={() => setIssueOpen(false)}>Cancel</Button>
                <Button
                  type="submit"
                  disabled={issuing || issueTargets.pairs.length === 0}
                  className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                >
                  {issuing && <Loader2 className="size-4 animate-spin" />}
                  {issueTargets.pairs.length > 1
                    ? `Issue ${issueTargets.pairs.length} Certificates`
                    : "Issue Certificate"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Template Modal */}
      <Dialog open={tplOpen} onOpenChange={setTplOpen}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
          <div className={cn(studioMotion.hero, "shrink-0")}>
            {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
              <span key={color} aria-hidden="true" className={studioMotion.slat} style={{ "--slat": color, "--i": i }} />
            ))}
            <DialogHeader className="relative p-5 text-left">
              <div className="flex items-center gap-3.5 pr-8">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
                  <FileText className="size-5" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div>
                  <DialogTitle className="text-lg font-semibold text-white">Create Certificate Template</DialogTitle>
                  <DialogDescription className="text-[13px] text-[#cbc6df]">Configure template name and authorized signatory details.</DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>
          <div className={cn(studioMotion.triLine, "shrink-0")} />
          <form onSubmit={createTemplate} className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={tplNameId} className="text-[13px]">Template Name *</Label>
                <Input id={tplNameId} required placeholder="e.g. Diploma Certificate" value={tplName} onChange={(e) => setTplName(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 items-end gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={issuerNameId} className="whitespace-nowrap text-[13px]">Issuer Name</Label>
                  <Input id={issuerNameId} placeholder="Dr. A. Perera" value={issuerName} onChange={(e) => setIssuerName(e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={issuerTitleId} className="whitespace-nowrap text-[13px]">Issuer Title</Label>
                  <Input id={issuerTitleId} placeholder="Director" value={issuerTitle} onChange={(e) => setIssuerTitle(e.target.value)} />
                </div>
              </div>
            </div>
            <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setTplOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={savingTpl}>
                {savingTpl && <Loader2 className="size-4 animate-spin" />}
                Save Template
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
