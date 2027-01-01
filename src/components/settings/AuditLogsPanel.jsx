"use client";

import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { usePermission } from "@/hooks/use-permission";
import api from "@/lib/axios";

const PAGE_SIZE = 20;

/**
 * Audit Logs & Tamper-Evident SHA-256 Hash Chain Verifier.
 * Reads live from /api/v1/audit-logs, /api/v1/audit-logs/stats, and /api/v1/audit-logs/verify.
 */
export function AuditLogsPanel({ token }) {
  const { hasPermission } = usePermission();
  const canView = hasPermission("audit:view");
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_SIZE });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadStats = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const res = await api.get("/audit-logs/stats", auth());
      setStats(res.data?.data || null);
    } catch {
      setStats(null);
    }
  }, [token, canView, auth]);

  const loadLogs = useCallback(async () => {
    if (!token || !canView) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        size: String(PAGE_SIZE),
      });
      if (search) params.set("search", search);
      if (actionFilter !== "all") params.set("action", actionFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await api.get(`/audit-logs?${params.toString()}`, auth());
      const payload = res.data?.data || {};
      setLogs(payload.data || []);
      setPagination({
        total: Number(payload.total ?? payload.pagination?.total ?? 0),
        page: Number(payload.page ?? payload.pagination?.page ?? page),
        limit: Number(payload.limit ?? payload.pagination?.limit ?? PAGE_SIZE),
      });
    } catch (err) {
      setLogs([]);
      toast.error(err.response?.data?.message || "Could not load audit logs.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, auth, page, search, actionFilter, statusFilter]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const verifyChain = async () => {
    setVerifying(true);
    try {
      const res = await api.get("/audit-logs/verify", auth());
      const data = res.data?.data || null;
      setVerifyResult(data);
      if (data?.ok) toast.success(data.message || "Audit hash chain verified.");
      else toast.error(data?.message || "Audit hash chain verification failed.");
    } catch (err) {
      const message = err.response?.data?.message || "Verification failed.";
      setVerifyResult({ ok: false, message });
      toast.error(message);
    } finally {
      setVerifying(false);
    }
  };

  const actionOptions = useMemo(() => {
    const raw = stats?.actionStats || [];
    return raw
      .map((item) => item.action)
      .filter(Boolean)
      .sort((a, b) => String(a).localeCompare(String(b)));
  }, [stats]);

  const summary = useMemo(() => {
    const statusMap = {};
    for (const row of stats?.statusStats || []) {
      const key = String(row.status || "unknown").toLowerCase();
      statusMap[key] = Number(row.count || 0);
    }
    const successCount = statusMap.success || 0;
    const failureCount = statusMap.failure || 0;
    const totalFromStats = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
    const topActionRow = [...(stats?.actionStats || [])].sort(
      (a, b) => Number(b.count || 0) - Number(a.count || 0),
    )[0];
    return {
      total: totalFromStats || pagination.total,
      success: successCount,
      failure: failureCount,
      topAction: topActionRow?.action || "-",
    };
  }, [stats, pagination.total]);

  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));
  const startRow = pagination.total === 0 ? 0 : (page - 1) * pagination.limit + 1;
  const endRow = Math.min(pagination.total, page * pagination.limit);
  const hasFilters = Boolean(searchInput.trim()) || actionFilter !== "all" || statusFilter !== "all";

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
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              loadStats();
              loadLogs();
            }}
            disabled={loading}
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      }
    >
      {/* Compact stats strip */}
      <div className="grid grid-cols-2 gap-3 border-b border-border bg-muted/15 p-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-muted-foreground">Total Events</div>
          <div className="mt-0.5 text-lg font-semibold text-foreground tabular-nums">
            {summary.total.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-muted-foreground">Success</div>
          <div className="mt-0.5 text-lg font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {summary.success.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-muted-foreground">Failures</div>
          <div className="mt-0.5 text-lg font-semibold text-red-600 dark:text-red-400 tabular-nums">
            {summary.failure.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-muted-foreground">Top Action</div>
          <div className="mt-1 truncate text-[13px] font-semibold text-[#6a2ff0] dark:text-[#c3a6ff]">
            {summary.topAction}
          </div>
        </div>
      </div>

      {verifyResult && (
        <div
          className={`m-4 mb-0 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] ${
            verifyResult.ok
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-300"
          }`}
        >
          {verifyResult.ok ? <CheckCircle2 className="size-4 shrink-0" /> : <XCircle className="size-4 shrink-0" />}
          <span>
            {verifyResult.message}
            {verifyResult.total !== undefined ? ` (${verifyResult.total} event(s) checked)` : ""}
          </span>
        </div>
      )}

      {/* Search & filter toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-border p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search audit description..."
            className="h-9 pl-9"
          />
        </div>
        <Select
          value={actionFilter}
          onValueChange={(v) => {
            setActionFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-9 w-48">
            <SelectValue placeholder="All actions" />
          </SelectTrigger>
          <SelectContent searchable emptyText="No matching actions">
            <SelectItem value="all">All actions</SelectItem>
            {actionOptions.map((act) => (
              <SelectItem key={act} value={act}>
                {act}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-9 w-36">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="success">Success</SelectItem>
            <SelectItem value="failure">Failure</SelectItem>
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button
            size="sm"
            variant="ghost"
            className="h-9"
            onClick={() => {
              setSearchInput("");
              setSearch("");
              setActionFilter("all");
              setStatusFilter("all");
              setPage(1);
            }}
          >
            <X className="size-3.5" />
            Clear
          </Button>
        )}
      </div>

      <div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Resource</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center">
                  <Loader2 className="mx-auto size-5 animate-spin text-[#6a2ff0]" />
                </TableCell>
              </TableRow>
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-[13px] text-muted-foreground">
                  {hasFilters ? "No audit events match your filters." : "No audit events logged yet."}
                </TableCell>
              </TableRow>
            ) : (
              logs.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-xs tabular-nums whitespace-nowrap">
                    {new Date(row.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell className="max-w-[160px] truncate text-xs text-muted-foreground">
                    {row.user?.name || row.user?.email || "System"}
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

      {/* Pagination footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <span className="tabular-nums">
          {pagination.total === 0
            ? "0 events"
            : `Showing ${startRow}–${endRow} of ${pagination.total.toLocaleString()} events`}
        </span>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-8"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="size-3.5" />
            Prev
          </Button>
          <span className="px-1 font-medium text-foreground tabular-nums">
            Page {page} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            className="h-8"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </StudioSection>
  );
}
