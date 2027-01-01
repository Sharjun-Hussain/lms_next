"use client";

import {
  Activity,
  CheckCircle2,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
  Zap,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AutomationRuleModal } from "@/components/automations/AutomationRuleModal";
import { CampaignsPanel } from "@/components/automations/CampaignsPanel";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import {
  StudioHeroBanner,
  StudioKpiCard,
  StudioSection,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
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
import { Switch } from "@/components/ui/switch";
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
import api from "@/lib/axios";

const RUN_BADGE = {
  success: "success",
  partial: "warning",
  failed: "destructive",
  skipped: "slate",
};

export default function AutomationsPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const confirm = useConfirm();
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const canView = hasPermission("automations:view");
  const canCreate = hasPermission("automations:create");
  const canUpdate = hasPermission("automations:update");
  const canDelete = hasPermission("automations:delete");

  const [tab, setTab] = useState("rules");
  const [meta, setMeta] = useState({ triggers: [], action_types: [], templates: [] });
  const [rules, setRules] = useState([]);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [triggerFilter, setTriggerFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modal, setModal] = useState({ open: false, rule: null });
  const [busyId, setBusyId] = useState(null);

  const loadAll = useCallback(async () => {
    if (!token || !canView) return;
    setLoading(true);
    try {
      const [mRes, rRes, runRes] = await Promise.all([
        api.get("/automations/meta", auth()).catch(() => null),
        api.get("/automations", auth()),
        api.get("/automations/runs?limit=50", auth()).catch(() => null),
      ]);
      if (mRes?.data?.data) setMeta(mRes.data.data);
      setRules(rRes.data?.data?.data || []);
      setRuns(runRes?.data?.data?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load automations.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, auth]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const triggerLabel = useMemo(() => {
    const map = {};
    for (const t of meta.triggers || []) map[t.key] = t.label;
    return map;
  }, [meta.triggers]);

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (triggerFilter !== "all" && r.trigger_event !== triggerFilter) return false;
      if (statusFilter === "active" && !r.is_active) return false;
      if (statusFilter === "paused" && r.is_active) return false;
      if (q && !r.name.toLowerCase().includes(q) && !(r.description || "").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [rules, search, triggerFilter, statusFilter]);

  const toggleRule = async (rule) => {
    setBusyId(rule.id);
    try {
      await api.patch(`/automations/${rule.id}/toggle`, {}, auth());
      setRules((prev) =>
        prev.map((r) => (r.id === rule.id ? { ...r, is_active: !r.is_active } : r)),
      );
      toast.success(`"${rule.name}" ${rule.is_active ? "paused" : "activated"}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not toggle rule.");
    } finally {
      setBusyId(null);
    }
  };

  const testRule = async (rule) => {
    setBusyId(rule.id);
    try {
      const res = await api.post(`/automations/${rule.id}/test`, {}, auth());
      const st = res.data?.data?.status || "done";
      if (st === "failed") toast.error(`Test finished with errors (${st}). Check Run History.`);
      else toast.success(`Test run finished (${st}).`);
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Test run failed.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteRule = async (rule) => {
    const ok = await confirm({
      title: `Delete "${rule.name}"?`,
      description: "All run history for this automation rule will also be deleted.",
      confirmLabel: "Delete rule",
    });
    if (!ok) return;
    setBusyId(rule.id);
    try {
      await api.delete(`/automations/${rule.id}`, auth());
      setRules((prev) => prev.filter((r) => r.id !== rule.id));
      toast.success("Automation rule deleted.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete rule.");
    } finally {
      setBusyId(null);
    }
  };

  if (!canView) {
    return <AccessDenied message="You need automations:view permission to access Automations." />;
  }

  const activeCount = rules.filter((r) => r.is_active).length;
  const totalRuns = rules.reduce((sum, r) => sum + Number(r.run_count || 0), 0);
  const failedRuns = runs.filter((r) => r.status === "failed").length;

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Workflow Engine"
        title="Automations & Auto-Replies"
        subtitle="Automate WhatsApp keyword & after-hours replies, welcome SMS/emails, follow-up tasks, and staff alerts — isolated per institute."
        meta={`${activeCount} of ${rules.length} rule(s) active`}
        icon={Zap}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="border-white/20 bg-white/10 text-white hover:bg-white/20"
              onClick={loadAll}
              disabled={loading}
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            {canCreate && (
              <Button
                size="sm"
                className="bg-[#6a2ff0] text-white hover:bg-[#5924d1] dark:bg-[#7c4dff] dark:text-white"
                onClick={() => setModal({ open: true, rule: null })}
              >
                <Plus className="size-4" />
                New Rule
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StudioKpiCard index={1} label="Active Rules" value={activeCount} subtitle={`${rules.length} total`} icon={Zap} tone="violet" />
        <StudioKpiCard index={2} label="Total Runs" value={totalRuns} subtitle="All time executions" icon={Activity} tone="blue" />
        <StudioKpiCard index={3} label="Recent Success" value={runs.filter((r) => r.status === "success").length} subtitle="Last 50 logs" icon={CheckCircle2} tone="emerald" />
        <StudioKpiCard index={4} label="Recent Failed" value={failedRuns} subtitle="Needs attention" icon={XCircle} tone="pink" />
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-4">
        <TabsList className="w-fit">
          <TabsTrigger value="rules">Rules ({rules.length})</TabsTrigger>
          <TabsTrigger value="campaigns">Bulk Campaigns</TabsTrigger>
          <TabsTrigger value="runs">Run History ({runs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="mt-0">
          <StudioSection
            index={5}
            title="Automation Rules"
            description="Triggered automatically in priority order with per-contact cooldown and opt-out protection."
            icon={Zap}
            tone="violet"
            noPadding
          >
            <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="h-9 pl-9"
                  placeholder="Search rules..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={triggerFilter} onValueChange={setTriggerFilter}>
                <SelectTrigger className="h-9 w-52">
                  <SelectValue placeholder="All triggers" />
                </SelectTrigger>
                <SelectContent searchable>
                  <SelectItem value="all">All triggers</SelectItem>
                  {(meta.triggers || []).map((t) => (
                    <SelectItem key={t.key} value={t.key}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rule</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Actions</TableHead>
                  <TableHead>Runs</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Manage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center">
                      <Loader2 className="mx-auto size-5 animate-spin text-[#6a2ff0]" />
                    </TableCell>
                  </TableRow>
                ) : filteredRules.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                      No automation rules yet. Click &ldquo;New Rule&rdquo; to set up WhatsApp auto-replies or SMS alerts.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{rule.name}</span>
                          {rule.description && (
                            <span className="text-xs text-muted-foreground truncate max-w-xs">
                              {rule.description}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="violet">
                          {triggerLabel[rule.trigger_event] || rule.trigger_event}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {(rule.actions || []).length} action(s)
                        {rule.cooldown_minutes > 0 ? ` · ${rule.cooldown_minutes}m cooldown` : ""}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {rule.run_count || 0}
                      </TableCell>
                      <TableCell>
                        {canUpdate ? (
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={Boolean(rule.is_active)}
                              disabled={busyId === rule.id}
                              onCheckedChange={() => toggleRule(rule)}
                            />
                            <span className="text-xs text-muted-foreground">
                              {rule.is_active ? "Active" : "Paused"}
                            </span>
                          </div>
                        ) : (
                          <Badge variant={rule.is_active ? "success" : "slate"}>
                            {rule.is_active ? "Active" : "Paused"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canUpdate && (
                            <>
                              <Button size="icon" variant="ghost" disabled={busyId === rule.id} onClick={() => testRule(rule)} title="Run test">
                                <Play className="size-4 text-emerald-600" />
                              </Button>
                              <Button size="icon" variant="ghost" disabled={busyId === rule.id} onClick={() => setModal({ open: true, rule })} title="Edit rule">
                                <Pencil className="size-4" />
                              </Button>
                            </>
                          )}
                          {canDelete && (
                            <Button size="icon" variant="ghost" disabled={busyId === rule.id} onClick={() => deleteRule(rule)} title="Delete rule">
                              <Trash2 className="size-4 text-red-500" />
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

        <TabsContent value="campaigns" className="mt-0">
          <CampaignsPanel token={token} templates={meta.templates || []} />
        </TabsContent>

        <TabsContent value="runs" className="mt-0">
          <StudioSection
            index={5}
            title="Recent Execution Log"
            description="Latest 50 automation runs and test executions."
            icon={Activity}
            tone="blue"
            noPadding
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Rule</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                      No executions recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  runs.map((run) => (
                    <TableRow key={run.id}>
                      <TableCell className="text-xs tabular-nums whitespace-nowrap">
                        {new Date(run.executed_at).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {run.rule?.name || "Rule"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {run.trigger_event}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {run.contact_key || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={RUN_BADGE[run.status] || "slate"}>
                          {run.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                        {run.error || run.summary?.reason || "OK"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </StudioSection>
        </TabsContent>
      </Tabs>

      <AutomationRuleModal
        open={modal.open}
        onOpenChange={(open) => setModal((m) => ({ ...m, open }))}
        rule={modal.rule}
        meta={meta}
        token={token}
        onSaved={loadAll}
      />
    </div>
  );
}

