"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Ban,
  BookOpen,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  GraduationCap,
  History,
  Loader2,
  Printer,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useId, useState } from "react";
import { toast } from "sonner";
import {
  StudioIconTile,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { PageHeader } from "@/components/general/page-header";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { usePermission } from "@/hooks/use-permission";
import {
  downloadCertificatePdf,
  extractDownloadError,
} from "@/lib/certificateDownloads";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

function formatDate(value, fallback = "—") {
  if (!value) return fallback;
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatDateTime(value, fallback = "—") {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function initials(name) {
  return String(name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function DetailItem({ label, mono = false, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span
        className={cn(
          "truncate text-[13px] font-medium text-foreground",
          mono && "font-mono text-xs tabular-nums",
        )}
      >
        {children}
      </span>
    </div>
  );
}

export default function CertificateDetailPage() {
  const { id } = useParams();
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const voidReasonId = useId();

  const canView = hasPermission("certificates:view");
  const canUpdate = hasPermission("certificates:update");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [origin, setOrigin] = useState("");
  const [voidOpen, setVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [voiding, setVoiding] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const loadCertificate = useCallback(async () => {
    if (!token || !canView || !id) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/certificates/${id}`, auth());
      setCert(res.data?.data || null);
    } catch (err) {
      const status = err.response?.status;
      setCert(null);
      if (status === 404) {
        setError("This certificate could not be found in your institute registry.");
      } else if (status === 403) {
        setError(
          err.response?.data?.message ||
            "You do not have access to this certificate's course.",
        );
      } else {
        setError(
          err.response?.data?.message || "Could not load certificate details.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [token, canView, id, auth]);

  useEffect(() => {
    loadCertificate();
  }, [loadCertificate]);

  const verifyUrl =
    cert?.code && origin ? `${origin}/verify/${cert.code}` : "";

  const copyVerifyLink = async () => {
    const url = cert?.code ? `${window.location.origin}/verify/${cert.code}` : "";
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Verification link copied.");
    } catch {
      toast.error("Could not copy the verification link.");
    }
  };

  const printCert = async () => {
    if (!cert) return;
    setPrinting(true);
    try {
      const res = await api.get(`/certificates/${cert.id}/print`, {
        ...auth(),
        responseType: "text",
      });
      const blob = new Blob([res.data], {
        type: "text/html;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Could not open printable view.",
      );
    } finally {
      setPrinting(false);
    }
  };

  const downloadPdf = async () => {
    if (!cert) return;
    setDownloadingPdf(true);
    try {
      const filename = await downloadCertificatePdf(cert, auth());
      toast.success(`Downloaded ${filename}.`);
    } catch (err) {
      toast.error(
        await extractDownloadError(err, "Could not download certificate PDF."),
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const submitVoid = async (e) => {
    e.preventDefault();
    if (!cert) return;
    setVoiding(true);
    try {
      await api.patch(
        `/certificates/${cert.id}/void`,
        { reason: voidReason.trim() || "Voided by administrator" },
        auth(),
      );
      toast.success("Certificate voided.");
      setVoidOpen(false);
      setVoidReason("");
      await loadCertificate();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Could not void certificate.",
      );
    } finally {
      setVoiding(false);
    }
  };

  if (!canView) {
    return (
      <AccessDenied message="You need certificates:view permission to access certificate details." />
    );
  }

  const student = cert?.student;
  const course = cert?.course;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={cert ? cert.certificate_no : "Certificate Details"}
        subtitle={
          cert
            ? `Issued to ${student?.full_name || "Unknown student"} for ${course?.name || "Unknown course"}`
            : "View credential, holder, course, and verification details."
        }
        icon={Award}
        badge={
          cert ? (
            <Badge
              variant={cert.valid ? "success" : "destructive"}
              className="gap-1"
            >
              {cert.valid ? (
                <ShieldCheck className="size-3" />
              ) : (
                <Ban className="size-3" />
              )}
              {cert.valid ? "Valid" : "Voided"}
            </Badge>
          ) : null
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" asChild className="h-9">
              <Link href="/certificates">
                <ArrowLeft className="size-3.5" />
                Back to Registry
              </Link>
            </Button>
            {cert && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9"
                  onClick={copyVerifyLink}
                >
                  <Copy className="size-3.5" />
                  Copy Verify Link
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  asChild
                  className="h-9"
                >
                  <Link href={`/verify/${cert.code}`} target="_blank">
                    <ExternalLink className="size-3.5" />
                    Public Verify
                  </Link>
                </Button>
                <Button
                  size="sm"
                  className="h-9 bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                  onClick={downloadPdf}
                  disabled={downloadingPdf}
                >
                  {downloadingPdf ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <FileDown className="size-3.5" />
                  )}
                  Download PDF
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9"
                  onClick={printCert}
                  disabled={printing}
                >
                  {printing ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Printer className="size-3.5" />
                  )}
                  Print
                </Button>
              </>
            )}
          </div>
        }
      />

      {loading ? (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-[#6a2ff0]" />
            Loading credential record...
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
            <div className="h-72 animate-pulse rounded-2xl border border-border bg-card" />
          </div>
        </div>
      ) : error || !cert ? (
        <StudioSection index={1} className="py-14 text-center">
          <div className="mx-auto flex max-w-md flex-col items-center gap-3">
            <StudioIconTile icon={AlertTriangle} tone="red" size="lg" />
            <h2 className="text-base font-semibold">
              Unable to load certificate
            </h2>
            <p className="text-[13px] text-muted-foreground">
              {error || "Certificate not found."}
            </p>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-9"
                onClick={loadCertificate}
              >
                <RotateCcw className="size-3.5" />
                Try again
              </Button>
              <Button size="sm" asChild className="h-9">
                <Link href="/certificates">Back to Certificates</Link>
              </Button>
            </div>
          </div>
        </StudioSection>
      ) : (
        <>
          {!cert.valid && (
            <div
              style={{ "--i": 1 }}
              className={cn(
                studioMotion.in,
                "flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/[0.06] px-4 py-3.5 text-[13px]",
              )}
            >
              <StudioIconTile icon={Ban} tone="red" size="sm" />
              <div className="min-w-0">
                <div className="font-semibold text-red-700 dark:text-red-400">
                  This certificate has been voided
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  Voided on {formatDateTime(cert.voided_at)}
                  {cert.void_reason ? ` — ${cert.void_reason}` : ""}. Public
                  verification will report this credential as voided.
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            {/* Left: certificate preview + records */}
            <div className="flex min-w-0 flex-col gap-5">
              <div
                style={{ "--i": 1 }}
                className={cn(
                  studioMotion.in,
                  studioMotion.card,
                  "rounded-2xl border border-border bg-card p-4 sm:p-6",
                )}
              >
                <div className="relative overflow-hidden rounded-2xl border-[3px] border-double border-emerald-700/50 bg-white p-6 text-center text-slate-900 shadow-[0_18px_45px_-25px_rgba(15,23,42,0.45)] sm:p-10">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(4,120,87,0.10),transparent_50%),radial-gradient(circle_at_bottom_right,rgba(202,138,4,0.12),transparent_50%)]"
                  />
                  <div className="relative flex flex-col items-center gap-3.5">
                    <span className="flex size-11 items-center justify-center rounded-full border border-emerald-700/25 bg-emerald-700/10 text-emerald-800">
                      <Award className="size-5" strokeWidth={1.85} />
                    </span>
                    {cert.institute?.name && (
                      <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">
                        {cert.institute.name}
                      </div>
                    )}
                    <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-emerald-700">
                      Certificate of Completion
                    </div>
                    <p className="font-serif text-sm italic text-slate-500">
                      This certifies that
                    </p>
                    <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-[42px]">
                      {student?.full_name || "Unknown student"}
                    </h2>
                    <div className="h-px w-36 bg-gradient-to-r from-transparent via-emerald-700/60 to-transparent" />
                    <p className="text-[13px] text-slate-500">
                      has successfully completed
                    </p>
                    <h3 className="font-serif text-xl font-semibold text-emerald-800 sm:text-2xl">
                      {course?.name || "Course"}
                    </h3>
                    {course?.code && (
                      <span className="rounded-full border border-emerald-700/20 bg-emerald-700/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                        {course.code}
                      </span>
                    )}
                    <div className="mt-6 grid w-full grid-cols-1 items-end gap-6 border-t border-slate-200 pt-6 sm:grid-cols-3">
                      <div className="flex flex-col items-center gap-1 sm:items-start sm:text-left">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Certificate No
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                          {cert.certificate_no}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Issued {formatDate(cert.issued_on)}
                        </span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <span className="font-serif text-lg italic text-slate-800">
                          {cert.template?.issuer_name ||
                            cert.institute?.name ||
                            "Institute Director"}
                        </span>
                        <span className="h-px w-36 bg-slate-300" />
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          {cert.template?.issuer_title ||
                            "Authorized Signatory"}
                        </span>
                      </div>
                      <div className="flex flex-col items-center gap-1.5 sm:items-end">
                        {verifyUrl && (
                          <span className="rounded-lg border border-slate-200 bg-white p-1.5">
                            <QRCodeSVG value={verifyUrl} size={68} />
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-slate-500">
                          {cert.code}
                        </span>
                      </div>
                    </div>
                  </div>
                  {!cert.valid && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center bg-red-950/10"
                    >
                      <span className="-rotate-12 rounded-xl border-4 border-red-600/70 px-6 py-2 text-3xl font-black uppercase tracking-[0.25em] text-red-600/70 sm:text-5xl">
                        Voided
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <StudioSection
                  index={2}
                  title="Student"
                  description="Certificate holder record"
                  icon={GraduationCap}
                  tone="violet"
                  actions={
                    student?.id ? (
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                        className="h-8 text-xs"
                      >
                        <Link href={`/students/${student.id}`}>
                          <GraduationCap className="size-3.5" />
                          Profile
                        </Link>
                      </Button>
                    ) : null
                  }
                >
                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#6a2ff0]/10 text-sm font-bold text-[#6a2ff0] dark:text-[#c3a6ff]">
                        {initials(student?.full_name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-semibold">
                          {student?.full_name || "Unknown student"}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          {student?.enrollment_no || "—"}
                        </div>
                      </div>
                      {student?.status && (
                        <Badge variant="slate" className="shrink-0 capitalize">
                          {student.status}
                        </Badge>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <DetailItem label="Email">
                        {student?.email || "—"}
                      </DetailItem>
                      <DetailItem label="Phone">
                        {student?.phone || "—"}
                      </DetailItem>
                      <DetailItem label="NIC / ID" mono>
                        {student?.nic || "—"}
                      </DetailItem>
                      <DetailItem label="Enrollment No" mono>
                        {student?.enrollment_no || "—"}
                      </DetailItem>
                    </div>
                  </div>
                </StudioSection>

                <StudioSection
                  index={3}
                  title="Course"
                  description="Program completed"
                  icon={BookOpen}
                  tone="blue"
                >
                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-start gap-3">
                      <StudioIconTile icon={BookOpen} tone="blue" size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold">
                          {course?.name || "Unknown course"}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {course?.code && (
                            <Badge variant="violet" className="font-mono">
                              {course.code}
                            </Badge>
                          )}
                          <Badge
                            variant={
                              course?.is_active === false ? "slate" : "success"
                            }
                          >
                            {course?.is_active === false
                              ? "Inactive"
                              : "Active"}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <DetailItem label="Course Code" mono>
                        {course?.code || "—"}
                      </DetailItem>
                      <DetailItem label="Credits">
                        {course?.credits ?? "—"}
                      </DetailItem>
                    </div>
                  </div>
                </StudioSection>

                <StudioSection
                  index={4}
                  title="Issuance Details"
                  description="Complete credential metadata"
                  icon={FileText}
                  tone="emerald"
                  className="md:col-span-2"
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                    <DetailItem label="Certificate No" mono>
                      {cert.certificate_no}
                    </DetailItem>
                    <DetailItem label="Verify Code" mono>
                      {cert.code}
                    </DetailItem>
                    <DetailItem label="Issued On">
                      {formatDate(cert.issued_on)}
                    </DetailItem>
                    <DetailItem label="Template">
                      {cert.template?.name || "Default template"}
                    </DetailItem>
                    <DetailItem label="Issued By">
                      {cert.issuer?.name ||
                        cert.issuer?.email ||
                        cert.template?.issuer_name ||
                        "System"}
                    </DetailItem>
                    <DetailItem label="Issuer Email">
                      {cert.issuer?.email || "—"}
                    </DetailItem>
                    <DetailItem label="Record Created">
                      {formatDateTime(cert.created_at)}
                    </DetailItem>
                    <DetailItem label="Exam Session" mono>
                      {cert.exam_session_id || "Not linked"}
                    </DetailItem>
                    <DetailItem label="Record ID" mono>
                      {cert.id}
                    </DetailItem>
                  </div>
                </StudioSection>
              </div>
            </div>

            {/* Right: verification, lifecycle, revocation */}
            <div className="flex min-w-0 flex-col gap-4">
              <div
                style={{ "--i": 2 }}
                className={cn(
                  studioMotion.in,
                  studioMotion.card,
                  "flex flex-col gap-4 rounded-2xl border p-5",
                  cert.valid
                    ? "border-emerald-500/30 bg-emerald-500/[0.04]"
                    : "border-red-500/30 bg-red-500/[0.04]",
                )}
              >
                <div className="flex items-center gap-3">
                  <StudioIconTile
                    icon={cert.valid ? ShieldCheck : Ban}
                    tone={cert.valid ? "emerald" : "red"}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold">
                      {cert.valid ? "Valid Credential" : "Voided Credential"}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {cert.valid
                        ? "Public verification confirms this certificate as active."
                        : "Public verification will report this certificate as voided."}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Public Verification URL
                  </div>
                  <div className="mt-1 truncate font-mono text-xs text-foreground">
                    {origin ? `${origin}/verify/${cert.code}` : `/verify/${cert.code}`}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <Button
                    asChild
                    className="h-9 bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
                  >
                    <Link href={`/verify/${cert.code}`} target="_blank">
                      <ExternalLink className="size-3.5" />
                      Open Public Verify Page
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    className="h-9"
                    onClick={copyVerifyLink}
                  >
                    <Copy className="size-3.5" />
                    Copy Verification Link
                  </Button>
                </div>
              </div>

              <StudioSection
                index={3}
                title="Lifecycle"
                description="Issuance and revocation history"
                icon={History}
                tone="slate"
              >
                <ol className="relative flex flex-col gap-4 border-l border-border pl-5">
                  <li className="relative">
                    <span className="absolute -left-[27px] top-0.5 flex size-3.5 items-center justify-center rounded-full border-2 border-emerald-500 bg-card" />
                    <div className="text-[13px] font-semibold">
                      Certificate issued
                    </div>
                    <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {formatDate(cert.issued_on)}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      Issued to {student?.full_name || "student"} for{" "}
                      {course?.name || "course"}.
                    </div>
                  </li>
                  <li className="relative">
                    <span className="absolute -left-[27px] top-0.5 flex size-3.5 items-center justify-center rounded-full border-2 border-[#6a2ff0] bg-card" />
                    <div className="text-[13px] font-semibold">
                      Registry record created
                    </div>
                    <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {formatDateTime(cert.created_at)}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      Certificate {cert.certificate_no} with verify code{" "}
                      {cert.code}.
                    </div>
                  </li>
                  {cert.voided_at ? (
                    <li className="relative">
                      <span className="absolute -left-[27px] top-0.5 flex size-3.5 items-center justify-center rounded-full border-2 border-red-500 bg-card" />
                      <div className="text-[13px] font-semibold text-red-700 dark:text-red-400">
                        Certificate voided
                      </div>
                      <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                        {formatDateTime(cert.voided_at)}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {cert.void_reason || "No reason recorded."}
                      </div>
                    </li>
                  ) : (
                    <li className="relative">
                      <span className="absolute -left-[27px] top-0.5 flex size-3.5 items-center justify-center rounded-full border-2 border-emerald-500 bg-card">
                        <CheckCircle2 className="size-2.5 text-emerald-600" />
                      </span>
                      <div className="text-[13px] font-semibold">
                        Active &amp; verifiable
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        No revocation on record. QR verification is live.
                      </div>
                    </li>
                  )}
                </ol>
              </StudioSection>

              {canUpdate && cert.valid && (
                <div
                  style={{ "--i": 4 }}
                  className={cn(
                    studioMotion.in,
                    studioMotion.card,
                    "rounded-2xl border border-red-500/25 bg-red-500/[0.04] p-5",
                  )}
                >
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-red-700 dark:text-red-400">
                    <Ban className="size-4" />
                    Void this certificate
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Voiding immediately revokes the credential. Public
                    verification will report it as voided and it cannot be
                    un-voided from the registry.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 h-9 border-red-500/30 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    onClick={() => setVoidOpen(true)}
                  >
                    <Ban className="size-3.5" />
                    Void Certificate
                  </Button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Void certificate modal */}
      <Dialog open={voidOpen} onOpenChange={setVoidOpen}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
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
                  <Ban className="size-5" strokeWidth={1.85} />
                </span>
                <div>
                  <DialogTitle className="text-lg font-semibold text-white">
                    Void Certificate
                  </DialogTitle>
                  <DialogDescription className="text-[13px] text-[#cbc6df]">
                    Revoke {cert?.certificate_no || "this certificate"} — public
                    verification will show it as voided.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>
          <div className={cn(studioMotion.triLine, "shrink-0")} />
          <form
            onSubmit={submitVoid}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-3.5 py-3 text-xs text-muted-foreground">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>
                  This action cannot be undone from the registry. The holder
                  and public verifiers will see the credential as voided.
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={voidReasonId} className="text-[13px]">
                  Reason (optional)
                </Label>
                <Textarea
                  id={voidReasonId}
                  rows={3}
                  maxLength={255}
                  placeholder="e.g. Issued in error, duplicate credential, holder request..."
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setVoidOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={voiding}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                {voiding && <Loader2 className="size-4 animate-spin" />}
                Void Certificate
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
