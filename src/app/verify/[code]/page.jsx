"use client";

import { Award, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import {
  StudioHeroBanner,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

/**
 * Public certificate verification page (no auth, minimal PII).
 * Styled with the CoDesk tri-slat hero banner and live QR code.
 */
export default function VerifyCertificatePage() {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [verifyUrl, setVerifyUrl] = useState("");

  useEffect(() => {
    setVerifyUrl(window.location.href);
  }, []);

  useEffect(() => {
    if (!code) return;
    let active = true;
    (async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await fetch(
          `${API_BASE}/certificates/${encodeURIComponent(String(code))}/verify`,
        );
        if (!res.ok) {
          if (active) setNotFound(true);
          return;
        }
        const json = await res.json();
        if (active) setData(json.data || null);
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [code]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 sm:p-6">
      <div className="w-full max-w-xl flex flex-col gap-4">
        <StudioHeroBanner
          eyebrow="Public Credential Registry"
          title="Certificate Verification"
          subtitle={`Code: ${String(code || "").toUpperCase()}`}
          icon={Award}
        />

        <div
          style={{ "--i": 2 }}
          className={cn(
            studioMotion.in,
            studioMotion.card,
            "rounded-2xl border border-border bg-card p-6",
          )}
        >
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="size-6 animate-spin text-[#6a2ff0]" />
            </div>
          ) : notFound || !data ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300">
                <XCircle className="size-6" />
              </span>
              <p className="text-base font-semibold text-foreground">
                Certificate not found
              </p>
              <p className="text-[13px] text-muted-foreground">
                No credential matches code{" "}
                <code className="font-mono">{String(code)}</code>.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge
                  variant={data.valid ? "success" : "destructive"}
                  className="gap-1.5 px-3 py-1 text-xs"
                >
                  {data.valid ? (
                    <CheckCircle2 className="size-3.5" />
                  ) : (
                    <XCircle className="size-3.5" />
                  )}
                  {data.valid ? "VALID CERTIFICATE" : "VOIDED"}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">
                  {data.certificate_no}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <dl className="flex flex-col gap-2.5 text-[13px]">
                  <div className="flex justify-between gap-4 border-b border-border/70 pb-2">
                    <dt className="text-muted-foreground">Holder</dt>
                    <dd className="font-semibold text-foreground">
                      {data.holder_name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-border/70 pb-2">
                    <dt className="text-muted-foreground">Course</dt>
                    <dd className="text-right font-medium text-foreground">
                      {data.course_name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-border/70 pb-2">
                    <dt className="text-muted-foreground">Issued On</dt>
                    <dd className="font-mono tabular-nums text-foreground">
                      {data.issued_on}
                    </dd>
                  </div>
                  {data.issuer_name && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Issued By</dt>
                      <dd className="text-foreground">
                        {data.issuer_name}
                        {data.issuer_title ? ` (${data.issuer_title})` : ""}
                      </dd>
                    </div>
                  )}
                </dl>

                {verifyUrl && (
                  <div className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-white p-3">
                    <QRCodeSVG value={verifyUrl} size={96} />
                    <span className="text-[11px] text-slate-500">
                      Scan to verify
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
