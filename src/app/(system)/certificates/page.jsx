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
  Eye,
  FileDown,
  FileText,
  FolderTree,
  GraduationCap,
  LayoutTemplate,
  Loader2,
  Pencil,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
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
import {
  downloadCertificatePdf,
  downloadCertificatesZip,
  extractDownloadError,
  resolveUploadUrl,
} from "@/lib/certificateDownloads";
import { summarizeTemplateLayout } from "@/lib/certificateTemplates";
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

  // PDF / ZIP downloads + selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [folderBy, setFolderBy] = useState("student_course");
  const [downloadingId, setDownloadingId] = useState("");
  const [zipping, setZipping] = useState(false);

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
      const certRows = cRes.data?.data?.data || [];
      setCerts(certRows);
      const rowIds = new Set(certRows.map((row) => row.id));
      setSelectedIds((prev) => prev.filter((id) => rowIds.has(id)));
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

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested && ["issued", "templates"].includes(requested)) {
      setTab(requested);
    }
  }, []);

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

  const filteredIds = useMemo(() => filteredCerts.map((cert) => cert.id), [filteredCerts]);
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedIdSet.has(id));
  const someFilteredSelected = filteredIds.some((id) => selectedIdSet.has(id));

  const toggleSelectAll = (checked) => {
    setSelectedIds((prev) => {
      if (checked) return [...new Set([...prev, ...filteredIds])];
      const remove = new Set(filteredIds);
      return prev.filter((id) => !remove.has(id));
    });
  };

  const toggleSelectCert = (id, checked) => {
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id),
    );
  };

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

  const downloadPdf = async (cert) => {
    setDownloadingId(cert.id);
    try {
      const filename = await downloadCertificatePdf(cert, auth());
      flash("success", `Downloaded ${filename}.`);
    } catch (err) {
      flash("error", await extractDownloadError(err, "Could not download certificate PDF."));
    } finally {
      setDownloadingId("");
    }
  };

  const downloadZip = async () => {
    if (selectedIds.length === 0 || zipping) return;
    setZipping(true);
    try {
      const filename = await downloadCertificatesZip(selectedIds, folderBy, auth());
      flash(
        "success",
        `Downloaded ${filename} (${selectedIds.length} certificate${selectedIds.length === 1 ? "" : "s"}).`,
      );
    } catch (err) {
      flash("error", await extractDownloadError(err, "Could not build the ZIP archive."));
    } finally {
      setZipping(false);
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
        subtitle="Issue verifiable completion credentials, design image-based A4 templates, and download single PDFs or organized ZIP archives."
        icon={Award}
        actions={
          <>
            {tab === "templates" && canCreate && (
              <Button asChild size="sm" className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                <Link href="/certificates/templates/new">
                  <Plus className="size-4" />
                  New Template
                </Link>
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

            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#6a2ff0]/20 bg-[#6a2ff0]/[0.045] px-5 py-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="violet" className="tabular-nums">
                    {selectedIds.length} selected
                  </Badge>
                  <span className="hidden text-muted-foreground sm:inline">
                    Server-rendered A4 PDFs bundled into one ZIP with organized folders
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-[11px]"
                    onClick={() => setSelectedIds([])}
                  >
                    Clear selection
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={folderBy} onValueChange={setFolderBy}>
                    <SelectTrigger className="h-8 w-[238px] text-xs">
                      <FolderTree className="size-3.5 shrink-0 text-muted-foreground" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student_course">By student → course folder</SelectItem>
                      <SelectItem value="student">By student folder only</SelectItem>
                      <SelectItem value="course">By course folder only</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    className="h-8 bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                    onClick={downloadZip}
                    disabled={zipping}
                  >
                    {zipping ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <FileDown className="size-3.5" />
                    )}
                    {zipping ? "Preparing ZIP..." : `Download ZIP (${selectedIds.length})`}
                  </Button>
                </div>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10 pr-0">
                    <Checkbox
                      checked={allFilteredSelected ? true : someFilteredSelected ? "indeterminate" : false}
                      onCheckedChange={(checked) => toggleSelectAll(Boolean(checked))}
                      aria-label="Select all filtered certificates"
                      disabled={filteredCerts.length === 0}
                    />
                  </TableHead>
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
                  <TableRow><TableCell colSpan={8} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
                ) : filteredCerts.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="py-10 text-center text-[13px] text-muted-foreground">No certificates match your filters.</TableCell></TableRow>
                ) : (
                  filteredCerts.map((cert) => (
                    <TableRow key={cert.id} data-state={selectedIdSet.has(cert.id) ? "selected" : undefined}>
                      <TableCell className="w-10 pr-0">
                        <Checkbox
                          checked={selectedIdSet.has(cert.id)}
                          onCheckedChange={(checked) => toggleSelectCert(cert.id, Boolean(checked))}
                          aria-label={`Select certificate ${cert.certificate_no}`}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        <Link
                          href={`/certificates/${cert.id}`}
                          className="font-semibold text-foreground transition-colors hover:text-[#6a2ff0] hover:underline"
                        >
                          {cert.certificate_no}
                        </Link>
                      </TableCell>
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
                          <Button size="icon" variant="ghost" className="size-8" asChild title="View certificate details">
                            <Link href={`/certificates/${cert.id}`}><Eye className="size-3.5" /></Link>
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="Download A4 PDF"
                            onClick={() => downloadPdf(cert)}
                            disabled={downloadingId === cert.id}
                          >
                            {downloadingId === cert.id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <FileDown className="size-3.5" />
                            )}
                          </Button>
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

        <TabsContent value="templates" className="flex flex-col gap-4">
          <div
            style={{ "--i": 1 }}
            className={cn(
              studioMotion.in,
              "flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-muted/25 px-4 py-3 text-xs text-muted-foreground",
            )}
          >
            <StudioIconTile icon={LayoutTemplate} tone="violet" size="sm" />
            <span className="min-w-0 flex-1 leading-relaxed">
              <strong className="font-semibold text-foreground">How templates work:</strong>{" "}
              upload an A4 background image and an optional border overlay, drag variables like
              student name, student code, course, certificate no, issued date and QR code into
              place, then choose the template when issuing. Every single PDF and bulk ZIP is
              rendered on the server from this layout.
            </span>
            {canCreate && (
              <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                <Link href="/certificates/templates/new">
                  <Plus className="size-3.5" />
                  Design Template
                </Link>
              </Button>
            )}
          </div>

          {templates.length === 0 ? (
            <StudioSection index={2} className="py-12 text-center">
              <div className="flex flex-col items-center gap-2.5">
                <StudioIconTile icon={FileText} tone="slate" size="lg" />
                <p className="text-[14px] font-semibold">No certificate templates yet</p>
                <p className="max-w-md text-[13px] text-muted-foreground">
                  Design a branded A4 certificate: upload a background and border image, place
                  variable fields and a QR code, and download certificates as server-rendered
                  PDFs.
                </p>
                {canCreate && (
                  <Button asChild size="sm" className="mt-1 h-9 bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                    <Link href="/certificates/templates/new">
                      <Plus className="size-4" />
                      Design your first template
                    </Link>
                  </Button>
                )}
              </div>
            </StudioSection>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {templates.map((t, idx) => {
                const summary = summarizeTemplateLayout(t);
                return (
                  <div
                    key={t.id}
                    style={{ "--i": Math.min(idx + 1, 9) }}
                    className={cn(
                      studioMotion.in,
                      studioMotion.card,
                      "flex flex-col overflow-hidden rounded-2xl border border-border bg-card",
                    )}
                  >
                    <div className="relative aspect-[297/180] w-full overflow-hidden border-b border-border bg-slate-100">
                      {t.background_url ? (
                        // biome-ignore lint/performance/noImgElement: uploaded template preview served from the API origin
                        <img
                          src={resolveUploadUrl(t.background_url)}
                          alt={`${t.name} background preview`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-white p-4">
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1 border-[3px] border-double border-emerald-700/45 bg-[radial-gradient(circle_at_top_left,rgba(4,120,87,0.10),transparent_50%),radial-gradient(circle_at_bottom_right,rgba(202,138,4,0.12),transparent_50%)] text-center">
                            <Award className="size-6 text-emerald-700/75" />
                            <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-emerald-700/85">
                              Certificate of Completion
                            </span>
                            <span className="font-serif text-sm font-semibold text-slate-800">
                              Student Name
                            </span>
                            <span className="text-[10px] text-slate-500">Course Name</span>
                          </div>
                        </div>
                      )}
                      <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="violet"
                          className="border border-white/40 bg-white/90 text-[10px] text-slate-800 backdrop-blur-sm dark:bg-slate-900/85 dark:text-slate-100"
                        >
                          {summary.orientation === "portrait" ? "A4 Portrait" : "A4 Landscape"}
                        </Badge>
                        {summary.hasBackground ? (
                          <Badge variant="success" className="border border-white/40 bg-white/90 text-[10px] backdrop-blur-sm">
                            Image background
                          </Badge>
                        ) : (
                          <Badge variant="slate" className="border border-white/40 bg-white/90 text-[10px] backdrop-blur-sm">
                            Default frame
                          </Badge>
                        )}
                        {summary.hasBorder && (
                          <Badge variant="info" className="border border-white/40 bg-white/90 text-[10px] backdrop-blur-sm">
                            Border image
                          </Badge>
                        )}
                      </div>
                      {canCreate && (
                        <Button
                          asChild
                          size="sm"
                          className="absolute right-3 top-3 h-7 bg-white/90 px-2.5 text-[11px] text-slate-900 shadow-sm backdrop-blur-sm hover:bg-white dark:bg-slate-900/85 dark:text-white dark:hover:bg-slate-900"
                        >
                          <Link href={`/certificates/templates/${t.id}`}>
                            <Pencil className="size-3" />
                            Edit
                          </Link>
                        </Button>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-[14px] font-semibold">{t.name}</div>
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">
                            Issuer: {t.issuer_name || "Default"} · {t.issuer_title || "—"}
                          </div>
                        </div>
                        {canDelete && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 shrink-0 text-red-500 hover:bg-red-500/10 hover:text-red-600"
                            title="Delete template"
                            onClick={() => deleteTemplate(t.id)}
                          >
                            <Trash2 className="size-3.5" />
                            <span className="sr-only">Delete template</span>
                          </Button>
                        )}
                      </div>

                      <div className="mt-auto flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary" className="tabular-nums">
                          {summary.fieldCount} variable{summary.fieldCount === 1 ? "" : "s"}
                        </Badge>
                        {summary.hasQr && (
                          <Badge variant="outline" className="gap-1">
                            <QrCode className="size-3" /> QR verify
                          </Badge>
                        )}
                        <Badge variant="outline" className="tabular-nums">
                          {summary.orientation === "portrait" ? "210 × 297 mm" : "297 × 210 mm"}
                        </Badge>
                        {canCreate && (
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="ml-auto h-7 text-[11px]"
                          >
                            <Link href={`/certificates/templates/${t.id}`}>
                              <Pencil className="size-3" />
                              Customize
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Issue Certificates Modal — full-width issuance sheet */}
      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent className="flex h-[92dvh] max-h-[92dvh] w-[96vw] max-w-[1400px] flex-col gap-0 overflow-hidden p-0 sm:max-w-[1400px] [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
          <div className={cn(studioMotion.hero, "shrink-0")}>
            {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
              <span key={color} aria-hidden="true" className={studioMotion.slat} style={{ "--slat": color, "--i": i }} />
            ))}
            <DialogHeader className="relative px-5 py-4 text-left sm:px-7 sm:py-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 pr-8">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm sm:size-12">
                    <Award className="size-5 sm:size-5.5" strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <div>
                    <DialogTitle className="text-lg font-semibold text-white sm:text-xl">
                      {issueResults ? "Issuance Summary" : "Issue Certificates"}
                    </DialogTitle>
                    <DialogDescription className="text-[13px] text-[#cbc6df]">
                      {issueResults
                        ? "Review the outcome of this issuance batch."
                        : "Issue verifiable certificates to one or many students — by student or by course."}
                    </DialogDescription>
                  </div>
                </div>
                {!issueResults && (
                  <div className="hidden items-center gap-2 pr-8 text-[11px] font-medium text-white/85 lg:flex">
                    <span className="rounded-lg bg-white/10 px-2.5 py-1.5 tabular-nums ring-1 ring-white/15 backdrop-blur-sm">
                      {students.length} students
                    </span>
                    <span className="rounded-lg bg-white/10 px-2.5 py-1.5 tabular-nums ring-1 ring-white/15 backdrop-blur-sm">
                      {courses.length} courses
                    </span>
                    <span className="rounded-lg bg-white/10 px-2.5 py-1.5 tabular-nums ring-1 ring-white/15 backdrop-blur-sm">
                      {certs.filter((c) => !c.voided_at).length} issued
                    </span>
                  </div>
                )}
              </div>
            </DialogHeader>
          </div>
          <div className={cn(studioMotion.triLine, "shrink-0")} />

          {issueResults ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5 sm:p-6 lg:gap-5 lg:p-7">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                  <div
                    className={cn(studioMotion.in, "flex items-center gap-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 sm:flex-col sm:items-start sm:p-5")}
                    style={{ "--i": 1 }}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="size-5" />
                    </span>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">Issued</div>
                      <div className="mt-0.5 text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{issueResults.issued}</div>
                      <div className="text-[11px] text-muted-foreground">Newly minted certificates</div>
                    </div>
                  </div>
                  <div
                    className={cn(studioMotion.in, "flex items-center gap-4 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 sm:flex-col sm:items-start sm:p-5")}
                    style={{ "--i": 2 }}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400">
                      <RotateCcw className="size-5" />
                    </span>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">Already issued</div>
                      <div className="mt-0.5 text-3xl font-bold tabular-nums text-amber-700 dark:text-amber-400">{issueResults.skipped}</div>
                      <div className="text-[11px] text-muted-foreground">Skipped idempotently</div>
                    </div>
                  </div>
                  <div
                    className={cn(studioMotion.in, "flex items-center gap-4 rounded-2xl border border-red-500/25 bg-red-500/5 p-4 sm:flex-col sm:items-start sm:p-5")}
                    style={{ "--i": 3 }}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-700 dark:text-red-400">
                      <AlertTriangle className="size-5" />
                    </span>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-red-700 dark:text-red-400">Failed</div>
                      <div className="mt-0.5 text-3xl font-bold tabular-nums text-red-700 dark:text-red-400">{issueResults.failed}</div>
                      <div className="text-[11px] text-muted-foreground">Need attention</div>
                    </div>
                  </div>
                </div>

                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card">
                  <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/30 px-4 py-3 sm:px-5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Batch Results</span>
                    <Badge variant="slate" className="tabular-nums">{issueResults.total} total</Badge>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
                    {(issueResults.results || []).length === 0 ? (
                      <div className="px-4 py-12 text-center text-[13px] text-muted-foreground">No results returned for this batch.</div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
                        {(issueResults.results || []).map((row, idx) => {
                          const student = studentById.get(row.student_id);
                          const course = courseById.get(row.course_id);
                          const tone = row.status === "issued" ? "emerald" : row.status === "failed" ? "red" : "amber";
                          return (
                            <div
                              key={`${row.student_id}:${row.course_id}:${idx}`}
                              className={cn(
                                studioMotion.in,
                                "flex items-start justify-between gap-3 rounded-xl border border-border bg-background/60 px-4 py-3",
                                tone === "emerald" && "border-emerald-500/20",
                                tone === "amber" && "border-amber-500/20",
                                tone === "red" && "border-red-500/20",
                              )}
                              style={{ "--i": Math.min(idx + 1, 9) }}
                            >
                              <div className="flex min-w-0 items-start gap-3">
                                <span
                                  className={cn(
                                    "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                                    tone === "emerald" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                                    tone === "amber" && "bg-amber-500/10 text-amber-700 dark:text-amber-400",
                                    tone === "red" && "bg-red-500/10 text-red-700 dark:text-red-400",
                                  )}
                                >
                                  {row.status === "issued" ? (
                                    <CheckCircle2 className="size-4" />
                                  ) : row.status === "failed" ? (
                                    <AlertTriangle className="size-4" />
                                  ) : (
                                    <RotateCcw className="size-4" />
                                  )}
                                </span>
                                <div className="min-w-0">
                                  <div className="truncate text-[13px] font-semibold">{student?.full_name || "Unknown student"}</div>
                                  <div className="truncate text-xs text-muted-foreground">{course?.name || "Unknown course"}</div>
                                  <div className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                                    {row.status === "failed"
                                      ? (row.reason || "Issuance failed")
                                      : row.certificate_no
                                        ? `${row.certificate_no} · ${row.code || "—"}`
                                        : "Certificate already exists"}
                                  </div>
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
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <DialogFooter className="shrink-0 border-t border-border bg-card px-5 py-4 sm:px-6 lg:px-7">
                <Button type="button" variant="outline" onClick={() => setIssueOpen(false)}>Close</Button>
                <Button type="button" onClick={issueMore} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                  <RotateCcw className="size-4" />
                  Issue More
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={issueCert} className="flex min-h-0 flex-1 flex-col">
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5 sm:p-6 lg:gap-5 lg:p-7">
                {/* Mode switch */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => changeIssueMode("student")}
                    className={cn(
                      "flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all",
                      issueMode === "student"
                        ? "border-[#6a2ff0] bg-[#6a2ff0]/8 ring-2 ring-[#6a2ff0]/20"
                        : "border-border bg-card hover:border-[#6a2ff0]/40 hover:bg-muted/40",
                    )}
                  >
                    <span className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      issueMode === "student" ? "bg-[#6a2ff0] text-white" : "bg-muted text-muted-foreground",
                    )}>
                      <GraduationCap className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">By Student</span>
                      <span className="block truncate text-xs text-muted-foreground">Pick one student, then issue to one or many courses</span>
                    </span>
                    <span className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      issueMode === "student" ? "border-[#6a2ff0] bg-[#6a2ff0] text-white" : "border-muted-foreground/30",
                    )}>
                      {issueMode === "student" && <Check className="size-3" />}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => changeIssueMode("course")}
                    className={cn(
                      "flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all",
                      issueMode === "course"
                        ? "border-[#6a2ff0] bg-[#6a2ff0]/8 ring-2 ring-[#6a2ff0]/20"
                        : "border-border bg-card hover:border-[#6a2ff0]/40 hover:bg-muted/40",
                    )}
                  >
                    <span className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      issueMode === "course" ? "bg-[#6a2ff0] text-white" : "bg-muted text-muted-foreground",
                    )}>
                      <BookOpen className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">By Course</span>
                      <span className="block truncate text-xs text-muted-foreground">Pick one course, then issue to one or many students</span>
                    </span>
                    <span className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      issueMode === "course" ? "border-[#6a2ff0] bg-[#6a2ff0] text-white" : "border-muted-foreground/30",
                    )}>
                      {issueMode === "course" && <Check className="size-3" />}
                    </span>
                  </button>
                </div>

                {issueMode === "student" ? (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-5">
                    {/* Single student selector */}
                    <div className="flex min-w-0 flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold">
                          <GraduationCap className="size-3.5 text-muted-foreground" /> 1. Select Student *
                        </Label>
                        <span className="truncate text-[11px] text-muted-foreground tabular-nums">
                          {studentSearchResults.length} available
                        </span>
                      </div>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          className="h-10 pl-9 text-[13px]"
                          placeholder="Search name, enrollment no, email..."
                          value={issueStudentQuery}
                          onChange={(e) => setIssueStudentQuery(e.target.value)}
                        />
                      </div>
                      <div className="h-64 space-y-0.5 overflow-y-auto rounded-2xl border border-border bg-card p-2 sm:h-80 lg:h-[42vh] lg:max-h-[440px] lg:min-h-[220px]">
                        {studentSearchResults.length === 0 ? (
                          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                            <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                              <GraduationCap className="size-5" />
                            </span>
                            <span className="text-[13px] font-semibold">No students found</span>
                            <span className="text-xs text-muted-foreground">Try a different name, enrollment number, or email.</span>
                          </div>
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
                                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                                  active ? "bg-[#6a2ff0]/10 text-[#6a2ff0]" : "hover:bg-muted/60",
                                )}
                              >
                                <span className={cn(
                                  "flex size-4 shrink-0 items-center justify-center rounded-full border",
                                  active ? "border-[#6a2ff0] bg-[#6a2ff0] text-white" : "border-muted-foreground/40",
                                )}>
                                  {active && <Check className="size-3" />}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[13px] font-medium">{s.full_name}</span>
                                  <span className="block truncate text-xs text-muted-foreground">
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
                        <Label className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold">
                          <BookOpen className="size-3.5 text-muted-foreground" /> 2. Select Courses *
                          {issueCourseIds.length > 0 && (
                            <Badge variant="violet" className="tabular-nums">{issueCourseIds.length} selected</Badge>
                          )}
                        </Label>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[11px]"
                            disabled={!issueStudentId || eligibleCourseIdsForStudent.length === 0}
                            onClick={() => setIssueCourseIds(eligibleCourseIdsForStudent)}
                          >
                            <Check className="size-3" /> Select all
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[11px]"
                            disabled={issueCourseIds.length === 0}
                            onClick={() => setIssueCourseIds([])}
                          >
                            Clear
                          </Button>
                        </div>
                      </div>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          className="h-10 pl-9 text-[13px]"
                          placeholder="Search course name or code..."
                          value={issueCourseQuery}
                          onChange={(e) => setIssueCourseQuery(e.target.value)}
                        />
                      </div>
                      <div className="h-64 space-y-0.5 overflow-y-auto rounded-2xl border border-border bg-card p-2 sm:h-80 lg:h-[42vh] lg:max-h-[440px] lg:min-h-[220px]">
                        {!issueStudentId ? (
                          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                            <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                              <BookOpen className="size-5" />
                            </span>
                            <span className="text-[13px] font-semibold">Choose a student first</span>
                            <span className="text-xs text-muted-foreground">Once a student is selected, eligible courses appear here.</span>
                          </div>
                        ) : courseSearchResults.length === 0 ? (
                          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                            <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                              <BookOpen className="size-5" />
                            </span>
                            <span className="text-[13px] font-semibold">No courses found</span>
                            <span className="text-xs text-muted-foreground">Try a different course name or code.</span>
                          </div>
                        ) : (
                          courseSearchResults.map((c) => {
                            const already = issuedPairKeys.has(`${issueStudentId}:${c.id}`);
                            const checked = issueCourseIds.includes(c.id);
                            return (
                              <div
                                key={c.id}
                                className={cn(
                                  "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                                  checked && !already && "bg-[#6a2ff0]/8",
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
                                  <span className="block truncate text-xs text-muted-foreground">{c.code}</span>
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
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-5">
                    {/* Single course selector */}
                    <div className="flex min-w-0 flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold">
                          <BookOpen className="size-3.5 text-muted-foreground" /> 1. Select Course *
                        </Label>
                        <span className="truncate text-[11px] text-muted-foreground tabular-nums">
                          {courseSearchResults.length} available
                        </span>
                      </div>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          className="h-10 pl-9 text-[13px]"
                          placeholder="Search course name or code..."
                          value={issueCourseQuery}
                          onChange={(e) => setIssueCourseQuery(e.target.value)}
                        />
                      </div>
                      <div className="h-64 space-y-0.5 overflow-y-auto rounded-2xl border border-border bg-card p-2 sm:h-80 lg:h-[42vh] lg:max-h-[440px] lg:min-h-[220px]">
                        {courseSearchResults.length === 0 ? (
                          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                            <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                              <BookOpen className="size-5" />
                            </span>
                            <span className="text-[13px] font-semibold">No courses found</span>
                            <span className="text-xs text-muted-foreground">Try a different course name or code.</span>
                          </div>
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
                                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                                  active ? "bg-[#6a2ff0]/10 text-[#6a2ff0]" : "hover:bg-muted/60",
                                )}
                              >
                                <span className={cn(
                                  "flex size-4 shrink-0 items-center justify-center rounded-full border",
                                  active ? "border-[#6a2ff0] bg-[#6a2ff0] text-white" : "border-muted-foreground/40",
                                )}>
                                  {active && <Check className="size-3" />}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[13px] font-medium">{c.name}</span>
                                  <span className="block truncate text-xs text-muted-foreground">{c.code}</span>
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
                        <Label className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold">
                          <Users className="size-3.5 text-muted-foreground" /> 2. Select Students *
                          {issueStudentIds.length > 0 && (
                            <Badge variant="violet" className="tabular-nums">{issueStudentIds.length} selected</Badge>
                          )}
                        </Label>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[11px]"
                            disabled={!issueCourseId || eligibleStudentIdsForCourse.length === 0}
                            onClick={() => setIssueStudentIds(eligibleStudentIdsForCourse)}
                          >
                            <Check className="size-3" /> Select all
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[11px]"
                            disabled={issueStudentIds.length === 0}
                            onClick={() => setIssueStudentIds([])}
                          >
                            Clear
                          </Button>
                        </div>
                      </div>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          className="h-10 pl-9 text-[13px]"
                          placeholder="Search name, enrollment no, email..."
                          value={issueStudentQuery}
                          onChange={(e) => setIssueStudentQuery(e.target.value)}
                        />
                      </div>
                      <div className="h-64 space-y-0.5 overflow-y-auto rounded-2xl border border-border bg-card p-2 sm:h-80 lg:h-[42vh] lg:max-h-[440px] lg:min-h-[220px]">
                        {!issueCourseId ? (
                          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                            <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                              <Users className="size-5" />
                            </span>
                            <span className="text-[13px] font-semibold">Choose a course first</span>
                            <span className="text-xs text-muted-foreground">Once a course is selected, eligible students appear here.</span>
                          </div>
                        ) : studentSearchResults.length === 0 ? (
                          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                            <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                              <Users className="size-5" />
                            </span>
                            <span className="text-[13px] font-semibold">No students found</span>
                            <span className="text-xs text-muted-foreground">Try a different name, enrollment number, or email.</span>
                          </div>
                        ) : (
                          studentSearchResults.map((s) => {
                            const already = issuedPairKeys.has(`${s.id}:${issueCourseId}`);
                            const checked = issueStudentIds.includes(s.id);
                            return (
                              <div
                                key={s.id}
                                className={cn(
                                  "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                                  checked && !already && "bg-[#6a2ff0]/8",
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
                                  <span className="block truncate text-xs text-muted-foreground">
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

                {/* Template, date + summary */}
                <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.7fr)_minmax(0,1.5fr)]">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px] font-semibold">Template (optional)</Label>
                    <Select value={issueTemplateId} onValueChange={setIssueTemplateId}>
                      <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Default template</SelectItem>
                        {templates.map((t) => (
                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px] font-semibold">Issue Date</Label>
                    <Input
                      type="date"
                      className="h-10 text-[13px] tabular-nums"
                      value={issueIssuedOn}
                      onChange={(e) => setIssueIssuedOn(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col justify-center gap-1.5 rounded-xl border border-border bg-muted/30 px-4 py-3 sm:col-span-2 lg:col-span-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge variant={issueTargets.pairs.length > 0 ? "violet" : "outline"} className="tabular-nums">
                        {issueTargets.pairs.length} ready
                      </Badge>
                      {issueTargets.skippedCount > 0 && (
                        <Badge variant="warning" className="tabular-nums">
                          {issueTargets.skippedCount} already issued
                        </Badge>
                      )}
                      <span className="truncate font-medium text-foreground">
                        {issueMode === "student"
                          ? (issueStudentId ? `For ${studentById.get(issueStudentId)?.full_name || "selected student"}` : "Pick one student")
                          : (issueCourseId ? `For ${courseById.get(issueCourseId)?.name || "selected course"}` : "Pick one course")}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {issueTargets.pairs.length > 0
                        ? `${issueTargets.pairs.length} certificate${issueTargets.pairs.length === 1 ? "" : "s"} will be generated in this batch.`
                        : "Select the required student and at least one course to continue."}
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter className="shrink-0 border-t border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-7">
                <div className="hidden text-xs text-muted-foreground sm:block">
                  {issueTargets.pairs.length > 0
                    ? <>Ready to issue <strong className="font-semibold text-foreground tabular-nums">{issueTargets.pairs.length}</strong> certificate{issueTargets.pairs.length === 1 ? "" : "s"}.</>
                    : "No certificates selected yet."}
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button type="button" variant="outline" onClick={() => setIssueOpen(false)} className="h-10">Cancel</Button>
                  <Button
                    type="submit"
                    disabled={issuing || issueTargets.pairs.length === 0}
                    className="h-10 bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                  >
                    {issuing && <Loader2 className="size-4 animate-spin" />}
                    {issueTargets.pairs.length > 1
                      ? `Issue ${issueTargets.pairs.length} Certificates`
                      : "Issue Certificate"}
                  </Button>
                </div>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
