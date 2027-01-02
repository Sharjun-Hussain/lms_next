"use client";

import {
  Building2,
  Clock,
  ExternalLink,
  KeyRound,
  Loader2,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { StudioHeroBanner, StudioSection } from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { EnrollInstituteModal } from "@/components/super-admin/EnrollInstituteModal";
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
import { setInstituteIdClient } from "@/lib/institute-cookie";
import api from "@/lib/axios";

const STATUS_BADGE = {
  Active: "success",
  Trial: "violet",
  Expired: "warning",
  Suspended: "destructive",
};

export default function InstitutesDirectoryPage() {
  const { data: session, update } = useSession();
  const { isSuperAdmin } = usePermission();
  const confirm = useConfirm();
  const token = session?.accessToken || "";

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [modal, setModal] = useState({ open: false, institute: null });
  const [busyId, setBusyId] = useState(null);

  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const load = useCallback(async () => {
    if (!token || !isSuperAdmin) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: "1", size: "50" });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (typeFilter !== "all") params.set("type", typeFilter);
      const res = await api.get(`/institutes?${params.toString()}`, auth());
      setRows(res.data?.data?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load institutes.");
    } finally {
      setLoading(false);
    }
  }, [token, isSuperAdmin, search, statusFilter, typeFilter, auth]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const changeStatus = async (inst, nextStatus) => {
    if (nextStatus === "Suspended") {
      const ok = await confirm({
        title: `Suspend "${inst.name}"?`,
        description: "Non-Super Admin users in this institute will be blocked until it is reactivated.",
        confirmLabel: "Suspend institute",
      });
      if (!ok) return;
    }
    setBusyId(inst.id);
    try {
      await api.patch(`/institutes/${inst.id}/status`, { status: nextStatus }, auth());
      toast.success(`${inst.name} marked ${nextStatus}.`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update status.");
    } finally {
      setBusyId(null);
    }
  };

  const extendTrial = async (inst) => {
    setBusyId(inst.id);
    try {
      await api.patch(`/institutes/${inst.id}/extend-trial`, { days: 14 }, auth());
      toast.success(`Extended trial for ${inst.name} by 14 days.`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not extend trial.");
    } finally {
      setBusyId(null);
    }
  };

  const resetAdminPassword = async (inst) => {
    const ok = await confirm({
      title: `Reset admin password for "${inst.name}"?`,
      description: "Generates a new temporary password for the institute's Admin account.",
      confirmLabel: "Reset password",
    });
    if (!ok) return;
    setBusyId(inst.id);
    try {
      const res = await api.patch(`/institutes/${inst.id}/reset-admin-password`, {}, auth());
      const email = res.data?.data?.email || "Admin";
      const temp = res.data?.data?.temp_password;
      toast.success(
        temp ? `Reset for ${email}. Temp password: ${temp}` : `Password reset for ${email}.`,
        { duration: 12000 },
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reset admin password.");
    } finally {
      setBusyId(null);
    }
  };

  const openWorkspace = async (inst) => {
    setBusyId(inst.id);
    try {
      const res = await api.post(
        "/auth/switch-institute",
        { institute_id: inst.id },
        auth(),
      );
      const payload = res.data?.data || {};
      const userData = payload.user || {};
      const perms = new Set();
      for (const r of userData.roles || []) {
        for (const p of r.permissions || []) perms.add(p.name);
      }
      setInstituteIdClient(inst.id);
      await update({
        accessToken: payload.auth_token,
        activeInstituteId: inst.id,
        activeInstitute: payload.active_institute || inst,
        institutes: payload.institutes,
        roles: (userData.roles || []).map((r) => r.name),
        permissions: Array.from(perms),
      });
      toast.success(`Entered ${inst.name} workspace.`);
      window.location.href = "/dashboard";
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not enter workspace.");
    } finally {
      setBusyId(null);
    }
  };

  if (!isSuperAdmin) {
    return <AccessDenied message="Platform Super Admin access is required." />;
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Platform Tenants"
        title="Institutes Directory"
        subtitle="Enroll new institutes, manage subscriptions, reset tenant admin credentials, and jump into any workspace."
        meta={`${rows.length} institute(s) shown`}
        icon={Building2}
        actions={
          <Button
            size="sm"
            className="bg-[#6a2ff0] text-white hover:bg-[#5924d1] dark:bg-[#7c4dff] dark:text-white"
            onClick={() => setModal({ open: true, institute: null })}
          >
            <Plus className="size-4" />
            Enroll Institute
          </Button>
        }
      />

      <StudioSection
        index={1}
        title="Enrolled Institutes"
        description="Every institute runs with isolated data, roles, pipelines, Moodle, WhatsApp, Meta, and SMTP settings."
        icon={Building2}
        tone="violet"
        noPadding
      >
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 pl-9"
              placeholder="Search by institute name, slug, code, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="private_institute">Private Institutes</SelectItem>
              <SelectItem value="school">Schools (K–12)</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-40">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Trial">Trial</SelectItem>
              <SelectItem value="Expired">Expired</SelectItem>
              <SelectItem value="Suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Institute</TableHead>
              <TableHead>Plan & Status</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center">
                  <Loader2 className="mx-auto size-5 animate-spin text-[#6a2ff0]" />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                  No institutes found. Click &ldquo;Enroll Institute&rdquo; to create one.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((inst) => {
                const isSuspended = !inst.is_active || inst.subscription_status === "Suspended";
                const busy = busyId === inst.id;
                return (
                  <TableRow key={inst.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 font-medium">
                          <span>{inst.name}</span>
                          <Badge
                            variant={inst.institution_type === "school" ? "success" : "slate"}
                            className="text-[10px]"
                          >
                            {inst.institution_type === "school" ? "School" : "Institute"}
                          </Badge>
                          {inst.is_master && (
                            <Badge variant="violet" className="text-[10px]">
                              Master
                            </Badge>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {inst.slug}
                          {inst.code ? ` · ${inst.code}` : ""}
                          {inst.email ? ` · ${inst.email}` : ""}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={STATUS_BADGE[isSuspended ? "Suspended" : inst.subscription_status] || "slate"}>
                          {isSuspended ? "Suspended" : inst.subscription_status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{inst.subscription_tier}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs tabular-nums text-muted-foreground">
                      {inst.users_count ?? 0} staff · {inst.students_count ?? 0} students · {inst.courses_count ?? 0} courses
                    </TableCell>
                    <TableCell className="text-xs tabular-nums text-muted-foreground">
                      {inst.subscription_expiry_date
                        ? new Date(inst.subscription_expiry_date).toLocaleDateString()
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => openWorkspace(inst)}
                          title="Open workspace"
                        >
                          <ExternalLink className="size-3.5" />
                          Open
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => setModal({ open: true, institute: inst })}
                          title="Edit institute"
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => extendTrial(inst)}
                          title="Extend trial +14 days"
                        >
                          <Clock className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => resetAdminPassword(inst)}
                          title="Reset institute admin password"
                        >
                          <KeyRound className="size-4" />
                        </Button>
                        {!inst.is_master && (
                          isSuspended ? (
                            <Button
                              size="icon"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => changeStatus(inst, "Active")}
                              title="Activate institute"
                            >
                              <PlayCircle className="size-4 text-emerald-600" />
                            </Button>
                          ) : (
                            <Button
                              size="icon"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => changeStatus(inst, "Suspended")}
                              title="Suspend institute"
                            >
                              <PauseCircle className="size-4 text-red-500" />
                            </Button>
                          )
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </StudioSection>

      <EnrollInstituteModal
        open={modal.open}
        onOpenChange={(open) => setModal((m) => ({ ...m, open }))}
        institute={modal.institute}
        token={token}
        onSaved={load}
      />
    </div>
  );
}

