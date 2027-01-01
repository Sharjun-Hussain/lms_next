"use client";

import {
  AlertTriangle,
  Award,
  Ban,
  CheckCircle2,
  Copy,
  Loader2,
  Printer,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  StudioHeroBanner,
  StudioIconTile,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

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

function SummaryRow({ label, children, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-2.5 text-[13px] last:border-b-0 last:pb-0">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span
        className={cn(
          "min-w-0 text-right font-medium text-foreground",
          mono && "font-mono text-xs tabular-nums",
        )}
      >
        {children}
      </span>
    </div>
  );
}

/**
 * Public certificate verification page (no auth, minimal PII).
 * Full-width credential sheet with live QR verification and registry checks.
 */
export default function VerifyCertificatePage() {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [verifyUrl, setVerifyUrl] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setVerifyUrl(window.location.href);
  }, []);

  useEffect(() => {
    if (!code) return;
    let active = true;
    (async () => {
      setLoading(true);
      setNotFound(false);
      setLoadError("");
      if (reloadKey > 0) setData(null);
      try {
        const res = await fetch(
          `${API_BASE}/certificates/${encodeURIComponent(String(code))}/verify`,
        );
        if (!res.ok) {
          if (!active) return;
          if (res.status === 404) setNotFound(true);
          else setLoadError("The verification service returned an error. Please try again shortly.");
          return;
        }
        const json = await res.json();
        if (active) setData(json.data || null);
      } catch {
        if (active) setLoadError("Could not reach the verification service. Check your connection and retry.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [code, reloadKey]);

  const copyLink = useCallback(async () => {
    const url = verifyUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Verification link copied.");
    } catch {
      toast.error("Could not copy the verification link.");
    }
  }, [verifyUrl]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(106,47,240,0.08),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.08),transparent_45%)]"
      />
      <div className="relative mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 sm:p-6 lg:p-8">
        <StudioHeroBanner
          className="print:hidden"
          eyebrow="Public Credential Registry"
          title="Certificate Verification"
          subtitle={`Verification code: ${String(code || "").toUpperCase()}`}
          icon={Award}
          actions={
            data ? (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={copyLink}
                  className="h-9 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <Copy className="size-3.5" />
                  Copy Link
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.print()}
                  className="h-9 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <Printer className="size-3.5" />
                  Print
                </Button>
              </div>
            ) : null
          }
        />

        {loading ? (
          <div
            style={{ "--i": 1 }}
            className={cn(
              studioMotion.in,
              studioMotion.card,
              "flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card px-6 py-16 text-center",
            )}
          >
            <Loader2 className="size-7 animate-spin text-[#6a2ff0]" />
            <div className="text-sm font-semibold">Verifying credential...</div>
            <div className="text-xs text-muted-foreground">
              Checking code {String(code || "").toUpperCase()} against the registry
            </div>
          </div>
        ) : loadError ? (
          <StudioSection index={1} className="py-14 text-center">
            <div className="mx-auto flex max-w-md flex-col items-center gap-3">
              <StudioIconTile icon={AlertTriangle} tone="orange" size="lg" />
              <h2 className="text-base font-semibold">Verification unavailable</h2>
              <p className="text-[13px] text-muted-foreground">{loadError}</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-1 h-9"
                onClick={() => setReloadKey((k) => k + 1)}
              >
                <RotateCcw className="size-3.5" />
                Retry verification
              </Button>
            </div>
          </StudioSection>
        ) : notFound || !data ? (
          <StudioSection index={1} className="py-14 text-center">
            <div className="mx-auto flex max-w-md flex-col items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-xl bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300">
                <XCircle className="size-6" />
              </span>
              <h2 className="text-base font-semibold">Certificate not found</h2>
              <p className="text-[13px] text-muted-foreground">
                No credential matches code{" "}
                <code className="font-mono">{String(code)}</code>. Check the
                code or scan the QR printed on the certificate.
              </p>
            </div>
          </StudioSection>
        ) : (
          <>
            <div
              style={{ "--i": 1 }}
              className={cn(
                studioMotion.in,
                studioMotion.card,
                "flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 print:hidden",
                data.valid
                  ? "border-emerald-500/30 bg-emerald-500/[0.05]"
                  : "border-red-500/30 bg-red-500/[0.05]",
              )}
            >
              <div className="flex items-center gap-3.5">
                <StudioIconTile
                  icon={data.valid ? ShieldCheck : Ban}
                  tone={data.valid ? "emerald" : "red"}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="text-base font-bold">
                    {data.valid
                      ? "Verified Valid Certificate"
                      : "Certificate Has Been Voided"}
                  </div>
                  <div className="mt-0.5 text-[13px] text-muted-foreground">
                    {data.valid
                      ? "This credential is active and matches the issuing institute registry."
                      : `This credential was revoked${data.voided_at ? ` on ${formatDateTime(data.voided_at)}` : ""}. It is no longer valid.`}
                  </div>
                </div>
              </div>
              <Badge
                variant={data.valid ? "success" : "destructive"}
                className="gap-1.5 px-3 py-1.5 text-xs"
              >
                {data.valid ? (
                  <CheckCircle2 className="size-3.5" />
                ) : (
                  <XCircle className="size-3.5" />
                )}
                {data.valid ? "VALID CERTIFICATE" : "VOIDED"}
              </Badge>
            </div>

            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              {/* Certificate visual sheet */}
              <div
                style={{ "--i": 2 }}
                className={cn(
                  studioMotion.in,
                  studioMotion.card,
                  "rounded-2xl border border-border bg-card p-4 sm:p-6 print:border-0 print:p-0 print:shadow-none",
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
                    <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-emerald-700">
                      Certificate of Completion
                    </div>
                    <p className="font-serif text-sm italic text-slate-500">
                      This certifies that
                    </p>
                    <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-[42px]">
                      {data.holder_name}
                    </h2>
                    <div className="h-px w-36 bg-gradient-to-r from-transparent via-emerald-700/60 to-transparent" />
                    <p className="text-[13px] text-slate-500">
                      has successfully completed
                    </p>
                    <h3 className="font-serif text-xl font-semibold text-emerald-800 sm:text-2xl">
                      {data.course_name}
                    </h3>
                    {data.course_code && (
                      <span className="rounded-full border border-emerald-700/20 bg-emerald-700/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                        {data.course_code}
                      </span>
                    )}
                    <div className="mt-6 grid w-full grid-cols-1 items-end gap-6 border-t border-slate-200 pt-6 sm:grid-cols-3">
                      <div className="flex flex-col items-center gap-1 sm:items-start sm:text-left">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Certificate No
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                          {data.certificate_no}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Issued {formatDate(data.issued_on)}
                        </span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <span className="font-serif text-lg italic text-slate-800">
                          {data.issuer_name || "Institute Director"}
                        </span>
                        <span className="h-px w-36 bg-slate-300" />
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          {data.issuer_title || "Authorized Signatory"}
                        </span>
                      </div>
                      <div className="flex flex-col items-center gap-1.5 sm:items-end">
                        {verifyUrl && (
                          <span className="rounded-lg border border-slate-200 bg-white p-1.5">
                            <QRCodeSVG value={verifyUrl} size={68} />
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-slate-500">
                          {data.code}
                        </span>
                      </div>
                    </div>
                  </div>
                  {!data.valid && (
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

              {/* Registry details + authenticity checks */}
              <div className="flex flex-col gap-4 print:hidden">
                <StudioSection
                  index={3}
                  title="Verification Details"
                  description="Registry-confirmed credential data"
                  icon={ShieldCheck}
                  tone="emerald"
                >
                  <div className="flex flex-col gap-2.5">
                    <SummaryRow label="Credential Holder">
                      {data.holder_name}
                    </SummaryRow>
                    <SummaryRow label="Course">{data.course_name}</SummaryRow>
                    <SummaryRow label="Course Code">
                      {data.course_code || "—"}
                    </SummaryRow>
                    <SummaryRow label="Issued On">
                      {formatDate(data.issued_on)}
                    </SummaryRow>
                    <SummaryRow label="Issued By">
                      {data.issuer_name
                        ? `${data.issuer_name}${data.issuer_title ? ` (${data.issuer_title})` : ""}`
                        : "Institute registry"}
                    </SummaryRow>
                    <SummaryRow label="Certificate No" mono>
                      {data.certificate_no}
                    </SummaryRow>
                    <SummaryRow label="Verify Code" mono>
                      {data.code}
                    </SummaryRow>
                    <SummaryRow label="Status">
                      <Badge
                        variant={data.valid ? "success" : "destructive"}
                      >
                        {data.valid ? "Valid" : "Voided"}
                      </Badge>
                    </SummaryRow>
                  </div>

                  {verifyUrl && (
                    <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-border bg-muted/25 p-4 text-center">
                      <span className="rounded-lg border border-border bg-white p-2">
                        <QRCodeSVG value={verifyUrl} size={116} />
                      </span>
                      <div className="text-xs font-semibold">
                        Scan to verify instantly
                      </div>
                      <div className="max-w-full truncate font-mono text-[10px] text-muted-foreground">
                        {verifyUrl}
                      </div>
                    </div>
                  )}
                </StudioSection>

                <StudioSection
                  index={4}
                  title="Authenticity Checks"
                  description="Automated registry validation"
                  icon={CheckCircle2}
                  tone="blue"
                >
                  <ul className="flex flex-col gap-3">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                      <div>
                        <div className="text-[13px] font-medium">
                          Registry match confirmed
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          Code {data.code} matches certificate{" "}
                          {data.certificate_no}.
                        </div>
                      </div>
                    </li>
                    <li className="flex items-start gap-2.5">
                      {data.valid ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" />
                      )}
                      <div>
                        <div className="text-[13px] font-medium">
                          {data.valid
                            ? "Credential is active"
                            : "Credential has been revoked"}
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {data.valid
                            ? "No revocation is recorded against this certificate."
                            : `Voided on ${formatDateTime(data.voided_at)}. This certificate is no longer valid.`}
                        </div>
                      </div>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                      <div>
                        <div className="text-[13px] font-medium">
                          Authorized issuance
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {data.issuer_name
                            ? `Signed by ${data.issuer_name}${data.issuer_title ? `, ${data.issuer_title}` : ""}.`
                            : "Issued through the institute registry."}
                        </div>
                      </div>
                    </li>
                  </ul>
                </StudioSection>
              </div>
            </div>

            <p className="text-center text-[11px] text-muted-foreground print:hidden">
              This public verification page displays minimal holder information
              for privacy. Contact the issuing institute for official
              transcripts or records.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
