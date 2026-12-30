"use client";

import {
  Award,
  Ban,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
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
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [courseFilter, setCourseFilter] = useState("all");

  // Issue modal
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueStudentId, setIssueStudentId] = useState("");
  const [issueCourseId, setIssueCourseId] = useState("");
  const [issueTemplateId, setIssueTemplateId] = useState("none");
  const [issuing, setIssuing] = useState(false);

  // Template modal
  const [tplOpen, setTplOpen] = useState(false);
  const [tplName, setTplName] = useState("");
  const [issuerName, setIssuerName] = useState("");
  const [issuerTitle, setIssuerTitle] = useState("");
  const [savingTpl, setSavingTpl] = useState(false);

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const [cRes, tRes, sRes, coRes] = await Promise.all([
        api.get("/certificates?size=100", auth()),
        api.get("/certificates/templates", auth()),
        api.get("/students?size=100", auth()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/courses", auth()).catch(() => ({ data: { data: { data: [] } } })),
      ]);
      setCerts(cRes.data?.data?.data || []);
      setTemplates(tRes.data?.data?.data || []);
      setStudents(sRes.data?.data?.data || []);
      setCourses(coRes.data?.data?.data || []);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load certificates.");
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

  const issueCert = async (e) => {
    e.preventDefault();
    if (!issueStudentId || !issueCourseId) return;
    setIssuing(true);
    try {
      await api.post(
        "/certificates/issue",
        {
          student_id: issueStudentId,
          course_id: issueCourseId,
          template_id: issueTemplateId === "none" ? null : issueTemplateId,
        },
        auth(),
      );
      flash("success", "Certificate issued.");
      setIssueOpen(false);
      setIssueStudentId("");
      setIssueCourseId("");
      setIssueTemplateId("none");
      await loadAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not issue certificate.");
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
            {tab === "templates" && canCreate && (
              <Button size="sm" onClick={() => setTplOpen(true)} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                <Plus className="size-4" />
                New Template
              </Button>
            )}
            {tab === "issued" && canIssue && (
              <Button size="sm" onClick={() => setIssueOpen(true)} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                <Award className="size-4" />
                Issue Certificate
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

      {/* Issue Certificate Modal */}
      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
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
                  <DialogTitle className="text-lg font-semibold text-white">Issue Certificate</DialogTitle>
                  <DialogDescription className="text-[13px] text-[#cbc6df]">Mint a verifiable completion certificate with unique QR code.</DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>
          <div className={cn(studioMotion.triLine, "shrink-0")} />
          <form onSubmit={issueCert} className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Student *</Label>
                <Select value={issueStudentId} onValueChange={setIssueStudentId}>
                  <SelectTrigger><SelectValue placeholder="Pick student" /></SelectTrigger>
                  <SelectContent>
                    {students.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.full_name} ({s.enrollment_no})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Course *</Label>
                <Select value={issueCourseId} onValueChange={setIssueCourseId}>
                  <SelectTrigger><SelectValue placeholder="Pick course" /></SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Template (optional)</Label>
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
            </div>
            <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setIssueOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={issuing || !issueStudentId || !issueCourseId}>
                {issuing && <Loader2 className="size-4 animate-spin" />}
                Issue Certificate
              </Button>
            </DialogFooter>
          </form>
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
