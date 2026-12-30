"use client";

import {
  CheckCircle2,
  Loader2,
  Plug,
  RefreshCw,
  Save,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useState } from "react";
import {
  StudioIconTile,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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

const MASK = "********";

const INITIAL_FORM = {
  base_url: "",
  ws_token: "",
  sso_secret: "",
  enabled: false,
  sso_enabled: false,
  student_role_id: "5",
  teacher_role_id: "3",
};

export function MoodleIntegrationCard() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const baseUrlId = useId();
  const wsTokenId = useId();
  const ssoSecretId = useId();
  const studentRoleId = useId();
  const teacherRoleId = useId();
  const enabledId = useId();
  const ssoEnabledId = useId();

  const canManage = hasPermission("settings:integrations");
  const canViewSync = canManage || hasPermission("moodle:view");
  const canSync = canManage || hasPermission("moodle:sync");
  const token = session?.accessToken || "";

  const [form, setForm] = useState(INITIAL_FORM);
  const [status, setStatus] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [notice, setNotice] = useState(null);

  const authHeaders = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const loadAll = useCallback(async () => {
    if (!token || (!canManage && !canViewSync)) return;
    setLoading(true);
    try {
      const requests = [api.get("/moodle/sync-status", authHeaders())];
      if (canViewSync) {
        requests.push(api.get("/moodle/logs?page=1&size=10", authHeaders()));
      }
      if (canManage) {
        requests.push(api.get("/settings/category/moodle", authHeaders()));
      }
      const results = await Promise.all(requests);
      const statusData = results[0].data?.data || null;
      setStatus(statusData);

      let idx = 1;
      if (canViewSync) {
        setLogs(results[idx]?.data?.data?.data || []);
        idx += 1;
      }
      if (canManage) {
        const map = results[idx]?.data?.data || {};
        setForm({
          base_url: map["moodle.base_url"] || "",
          ws_token: map["moodle.ws_token"] || "",
          sso_secret: map["moodle.sso_secret"] || "",
          enabled: Boolean(map["moodle.enabled"]),
          sso_enabled: Boolean(map["moodle.sso_enabled"]),
          student_role_id: String(map["moodle.student_role_id"] ?? "5"),
          teacher_role_id: String(map["moodle.teacher_role_id"] ?? "3"),
        });
      }
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Could not load Moodle status.",
      });
    } finally {
      setLoading(false);
    }
  }, [token, canManage, canViewSync, authHeaders]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const upsertKey = async (key, value, isEncrypted = false) => {
    await api.put(
      `/settings/${key}`,
      { value, category: "moodle", is_encrypted: isEncrypted },
      authHeaders(),
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await upsertKey("moodle.base_url", form.base_url.trim(), false);
      await upsertKey("moodle.ws_token", form.ws_token.trim() || MASK, true);
      await upsertKey("moodle.sso_secret", form.sso_secret.trim() || MASK, true);
      await upsertKey("moodle.enabled", form.enabled, false);
      await upsertKey("moodle.sso_enabled", form.sso_enabled, false);
      await upsertKey(
        "moodle.student_role_id",
        parseInt(form.student_role_id, 10) || 5,
        false,
      );
      await upsertKey(
        "moodle.teacher_role_id",
        parseInt(form.teacher_role_id, 10) || 3,
        false,
      );
      setNotice({
        type: "success",
        text: "Moodle settings saved securely (secrets encrypted with AES-256-GCM).",
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Could not save Moodle settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setNotice(null);
    try {
      const res = await api.post("/moodle/test-connection", {}, authHeaders());
      const info = res.data?.data || {};
      setNotice({
        type: "success",
        text: `Connected to ${info.sitename || info.siteurl} (Moodle ${info.release || info.version || ""}, ${info.functions_count || 0} functions enabled).`,
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Moodle connection failed.",
      });
      await loadAll();
    } finally {
      setTesting(false);
    }
  };

  const handleReconcile = async () => {
    setReconciling(true);
    setNotice(null);
    try {
      const res = await api.post("/moodle/reconcile", {}, authHeaders());
      const data = res.data?.data || {};
      setNotice({
        type: "success",
        text: `Reconcile complete — ${data.courses_seen ?? 0} Moodle course(s) discovered.`,
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Reconcile failed.",
      });
      await loadAll();
    } finally {
      setReconciling(false);
    }
  };

  if (!canManage && !canViewSync) {
    return (
      <div className="rounded-2xl bg-white dark:bg-card border border-slate-200/80 dark:border-slate-800 p-5 text-sm text-slate-500">
        You need <code>settings:integrations</code> or <code>moodle:view</code>{" "}
        permission to manage Moodle.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 max-w-4xl">
      <div
        style={{ "--i": 1 }}
        className={cn(
          studioMotion.in,
          studioMotion.card,
          "rounded-2xl bg-card border border-border p-5 flex flex-col gap-4",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StudioIconTile icon={Plug} tone="violet" />
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Moodle LMS Bridge
              </h2>
              <p className="text-[13px] text-muted-foreground">
                REST Web Services client + HS256 JWT SSO launch
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant={status?.configured ? "default" : "secondary"}
              className="gap-1"
            >
              {status?.configured ? (
                <CheckCircle2 className="size-3" />
              ) : (
                <XCircle className="size-3" />
              )}
              {status?.configured ? "Configured" : "Not configured"}
            </Badge>
            {status?.sso_enabled && (
              <Badge variant="outline" className="gap-1">
                <ShieldCheck className="size-3" />
                SSO Ready
              </Badge>
            )}
          </div>
        </div>

        {notice && (
          <div
            className={`rounded-xl border px-3 py-2 text-sm flex items-center gap-2 ${
              notice.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300"
                : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <XCircle className="size-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {status && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">Allow-list</div>
              <div className="text-lg font-semibold">
                {status.allowed_functions_count ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">24h OK</div>
              <div className="text-lg font-semibold text-emerald-600">
                {status.stats?.last_24h_ok ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">24h Failed</div>
              <div className="text-lg font-semibold text-red-600">
                {status.stats?.last_24h_failed ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">Total Logs</div>
              <div className="text-lg font-semibold">
                {status.stats?.total_logs ?? 0}
              </div>
            </div>
          </div>
        )}

        {canManage && (
          <form onSubmit={handleSave} className="flex flex-col gap-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor={baseUrlId}>Moodle Base URL</Label>
                <Input
                  id={baseUrlId}
                  placeholder="https://learn.institute.lk"
                  value={form.base_url}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, base_url: e.target.value }))
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={wsTokenId}>
                  Web Service Token (encrypted)
                </Label>
                <Input
                  id={wsTokenId}
                  type="password"
                  placeholder="Leave ******** to keep existing token"
                  value={form.ws_token}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ws_token: e.target.value }))
                  }
                  autoComplete="new-password"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={ssoSecretId}>
                  JWT SSO Shared Secret (encrypted)
                </Label>
                <Input
                  id={ssoSecretId}
                  type="password"
                  placeholder="Leave ******** to keep existing secret"
                  value={form.sso_secret}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, sso_secret: e.target.value }))
                  }
                  autoComplete="new-password"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={studentRoleId}>Student Role ID</Label>
                <Input
                  id={studentRoleId}
                  type="number"
                  min={1}
                  value={form.student_role_id}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      student_role_id: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={teacherRoleId}>Teacher Role ID</Label>
                <Input
                  id={teacherRoleId}
                  type="number"
                  min={1}
                  value={form.teacher_role_id}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      teacher_role_id: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <div className="flex items-center gap-2">
                <Switch
                  id={enabledId}
                  checked={form.enabled}
                  onCheckedChange={(checked) =>
                    setForm((prev) => ({ ...prev, enabled: checked }))
                  }
                />
                <Label htmlFor={enabledId}>Enable Moodle sync</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id={ssoEnabledId}
                  checked={form.sso_enabled}
                  onCheckedChange={(checked) =>
                    setForm((prev) => ({ ...prev, sso_enabled: checked }))
                  }
                />
                <Label htmlFor={ssoEnabledId}>Enable JWT SSO launch</Label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="submit" size="sm" disabled={saving || loading}>
                {saving ? (
                  <Loader2 className="size-4 mr-1 animate-spin" />
                ) : (
                  <Save className="size-4 mr-1" />
                )}
                Save Moodle settings
              </Button>
              {canSync && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleTestConnection}
                    disabled={testing || !status?.configured}
                  >
                    {testing ? (
                      <Loader2 className="size-4 mr-1 animate-spin" />
                    ) : (
                      <Plug className="size-4 mr-1" />
                    )}
                    Test connection
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleReconcile}
                    disabled={reconciling || !status?.configured}
                  >
                    {reconciling ? (
                      <Loader2 className="size-4 mr-1 animate-spin" />
                    ) : (
                      <RefreshCw className="size-4 mr-1" />
                    )}
                    Run reconcile
                  </Button>
                </>
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={loadAll}
                disabled={loading}
              >
                <RefreshCw
                  className={`size-4 mr-1 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </div>
          </form>
        )}
      </div>

      {canViewSync && (
        <div className="rounded-2xl bg-white dark:bg-card border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Moodle sync logs
            </h3>
            <span className="text-xs text-slate-400">Latest 10 calls</span>
          </div>

          {logs.length === 0 ? (
            <p className="text-xs text-slate-500">
              No Moodle sync calls recorded yet. Save credentials and click Test
              connection.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Direction</TableHead>
                    <TableHead>Function</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Error</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {log.at ? new Date(log.at).toLocaleString() : "-"}
                      </TableCell>
                      <TableCell className="text-xs">{log.direction}</TableCell>
                      <TableCell className="text-xs font-mono">
                        {log.wsfunction}
                      </TableCell>
                      <TableCell className="text-xs">
                        {log.entity}
                        {log.entity_id ? ` (${log.entity_id})` : ""}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={log.ok ? "default" : "destructive"}
                          className="text-[10px]"
                        >
                          {log.ok ? "OK" : "FAIL"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {log.duration_ms != null ? `${log.duration_ms}ms` : "-"}
                      </TableCell>
                      <TableCell className="text-xs text-red-600 max-w-xs truncate">
                        {log.error || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
