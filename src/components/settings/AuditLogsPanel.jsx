"use client";

import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePermission } from "@/hooks/use-permission";
import api from "@/lib/axios";

/**
 * Audit Logs & Tamper-Evident SHA-256 Hash Chain Verifier.
 * Reads live from /api/v1/audit-logs and /api/v1/audit-logs/verify.
 */
export function AuditLogsPanel({ token }) {
  const { hasPermission } = usePermission();
  const canView = hasPermission("audit:view");
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  const loadLogs = useCallback(async () => {
    if (!token || !canView) return;
    setLoading(true);
    try {
      const res = await api.get("/audit-logs?page=1&size=20", auth());
      setLogs(res.data?.data?.data || []);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [token, canView, auth]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const verifyChain = async () => {
    setVerifying(true);
    try {
      const res = await api.get("/audit-logs/verify", auth());
      setVerifyResult(res.data?.data || null);
    } catch (err) {
      setVerifyResult({
        ok: false,
        message: err.response?.data?.message || "Verification failed.",
      });
    } finally {
      setVerifying(false);
    }
  };

  if (!canView) {
    return (
      <StudioSection index={1} title="Audit Logs" icon={ShieldCheck} tone="violet">
        <p className="text-[13px] text-muted-foreground">
          You need <code>audit:view</code> permission to inspect security audit logs.
        </p>
      </StudioSection>
    );
  }

  return (
    <StudioSection
      index={1}
      title="Audit Trail & Hash-Chain Integrity"
      description="Immutable SHA-256 chained log of logins, settings changes, and mutations."
      icon={ShieldCheck}
      tone="emerald"
      noPadding
      actions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={verifyChain} disabled={verifying}>
            {verifying ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
            Verify chain
          </Button>
          <Button size="sm" variant="ghost" onClick={loadLogs} disabled={loading}>
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      }
    >
      {verifyResult && (
        <div
          className={`m-4 mb-0 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] ${
            verifyResult.ok
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-300"
          }`}
        >
          {verifyResult.ok ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
          <span>
            {verifyResult.message}
            {verifyResult.total !== undefined ? ` (${verifyResult.total} event(s) checked)` : ""}
          </span>
        </div>
      )}

      <div className="mt-3">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Resource</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center">
                  <Loader2 className="mx-auto size-5 animate-spin text-[#6a2ff0]" />
                </TableCell>
              </TableRow>
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-[13px] text-muted-foreground">
                  No audit events logged yet.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-xs tabular-nums whitespace-nowrap">
                    {new Date(row.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Badge variant="violet">{row.action}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    {row.resolved_resource || row.entity_type || "-"}
                  </TableCell>
                  <TableCell className="max-w-md truncate text-xs">
                    {row.description || "-"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.status === "failure" ? "destructive" : "success"}>
                      {row.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </StudioSection>
  );
}

