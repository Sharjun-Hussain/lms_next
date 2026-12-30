"use client";

import {
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  XCircle,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  StudioHeroBanner,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const EMPTY_FORM = {
  name: "",
  description: "",
  permission_ids: [],
};

export default function RolesPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const roleNameId = useId();
  const roleDescId = useId();

  const canView = hasPermission("roles:view");
  const canCreate = hasPermission("roles:create");
  const canUpdate = hasPermission("roles:update");
  const canDelete = hasPermission("roles:delete");

  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState("");
  const [permSearch, setPermSearch] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const fetchAll = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const [rolesRes, permsRes] = await Promise.all([
        api.get("/roles", auth()),
        api.get("/roles/permissions", auth()),
      ]);
      setRoles(rolesRes.data?.data?.data || []);
      setPermissions(permsRes.data?.data?.data || []);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load roles.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, auth, flash]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  };

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles.filter(
      (r) => !q || r.name?.toLowerCase().includes(q) || r.description?.toLowerCase().includes(q),
    );
  }, [roles, search]);

  const groupedPermissions = useMemo(() => {
    const pq = permSearch.trim().toLowerCase();
    const groups = {};
    for (const perm of permissions) {
      if (pq && !perm.name?.toLowerCase().includes(pq) && !perm.group_name?.toLowerCase().includes(pq)) {
        continue;
      }
      const key = perm.group_name || "General";
      if (!groups[key]) groups[key] = [];
      groups[key].push(perm);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [permissions, permSearch]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setPermSearch("");
    setDialogOpen(true);
  };

  const openEdit = (role) => {
    setEditing(role);
    setForm({
      name: role.name || "",
      description: role.description || "",
      permission_ids: (role.permissions || []).map((p) => p.id),
    });
    setFormError("");
    setPermSearch("");
    setDialogOpen(true);
  };

  const togglePermission = (id) => {
    setForm((prev) => ({
      ...prev,
      permission_ids: prev.permission_ids.includes(id)
        ? prev.permission_ids.filter((pid) => pid !== id)
        : [...prev.permission_ids, id],
    }));
  };

  const toggleGroup = (items) => {
    const assignableIds = items.filter((p) => p.can_assign !== false).map((p) => p.id);
    if (assignableIds.length === 0) return;
    const allSelected = assignableIds.every((id) => form.permission_ids.includes(id));
    setForm((prev) => ({
      ...prev,
      permission_ids: allSelected
        ? prev.permission_ids.filter((id) => !assignableIds.includes(id))
        : [...new Set([...prev.permission_ids, ...assignableIds])],
    }));
  };

  const submitForm = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        permission_ids: form.permission_ids,
      };
      if (editing) {
        await api.put(`/roles/${editing.id}`, payload, auth());
        flash("success", "Role updated.");
      } else {
        await api.post("/roles", payload, auth());
        flash("success", "Role created.");
      }
      setDialogOpen(false);
      await fetchAll();
    } catch (err) {
      setFormError(err.response?.data?.message || "Could not save role.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (role) => {
    setDeletingId(role.id);
    try {
      await api.delete(`/roles/${role.id}`, auth());
      flash("success", `Deleted ${role.name}.`);
      await fetchAll();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not delete role.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!canView) {
    return (
      <AccessDenied message="You need roles:view permission to access Roles & Permissions." />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Security & RBAC"
        title="Roles & Permissions"
        subtitle="Configure fine-grained module:action access policies and protect privileged system roles."
        icon={Shield}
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
            {canCreate && (
              <Button size="sm" onClick={openCreate} className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
                <Plus className="size-4" />
                New Role
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StudioKpiCard index={1} label="Total Roles" value={String(roles.length)} sub="System + custom roles" icon={Shield} tone="violet" />
        <StudioKpiCard index={2} label="Permission Keys" value={String(permissions.length)} sub="Granular module:action rules" icon={KeyRound} tone="blue" />
        <StudioKpiCard index={3} label="Protected Roles" value={String(roles.filter((r) => r.name === "Super Admin").length)} sub="Locked system safeguards" icon={Lock} tone="emerald" />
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

      <StudioSection index={2} title="Access Roles" icon={Shield} tone="violet" noPadding>
        <div className="border-b border-border bg-muted/20 px-5 py-3">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="h-9 pl-9 text-[13px]" placeholder="Search role name or description..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Role</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Permissions</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
            ) : filteredRoles.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="py-10 text-center text-[13px] text-muted-foreground">No roles match your search.</TableCell></TableRow>
            ) : (
              filteredRoles.map((role) => {
                const isProtected = role.name === "Super Admin";
                const perms = role.permissions || [];
                return (
                  <TableRow key={role.id}>
                    <TableCell className="font-semibold">
                      <div className="flex items-center gap-2">
                        <span>{role.name}</span>
                        {isProtected && <Badge variant="secondary" className="text-[10px]">System</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{role.description || "-"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="tabular-nums">
                        {perms.some((p) => p.name === "*") ? "All (*)" : `${perms.length} permission(s)`}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        {canUpdate && !isProtected && (
                          <Button size="icon" variant="ghost" className="size-8" onClick={() => openEdit(role)} aria-label={`Edit ${role.name}`}>
                            <Pencil className="size-3.5" />
                          </Button>
                        )}
                        {canDelete && !isProtected && (
                          <Button size="icon" variant="ghost" className="size-8" onClick={() => handleDelete(role)} disabled={deletingId === role.id} aria-label={`Delete ${role.name}`}>
                            {deletingId === role.id ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5 text-red-500" />}
                          </Button>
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
          <div className={cn(studioMotion.hero, "shrink-0")}>
            {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
              <span key={color} aria-hidden="true" className={studioMotion.slat} style={{ "--slat": color, "--i": i }} />
            ))}
            <DialogHeader className="relative p-5 text-left">
              <div className="flex items-center gap-3.5 pr-8">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
                  <Shield className="size-5" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div>
                  <DialogTitle className="text-lg font-semibold text-white">
                    {editing ? `Edit ${editing.name}` : "Create Role"}
                  </DialogTitle>
                  <DialogDescription className="text-[13px] text-[#cbc6df]">
                    Grant granular module permissions with privilege-escalation guards.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
          </div>
          <div className={cn(studioMotion.triLine, "shrink-0")} />

          <form onSubmit={submitForm} className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={roleNameId} className="text-[13px]">Role Name *</Label>
                  <Input id={roleNameId} required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Admissions Lead" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={roleDescId} className="text-[13px]">Description</Label>
                  <Textarea id={roleDescId} rows={1} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Optional summary..." />
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-[13px]">Permissions ({form.permission_ids.length} selected)</Label>
                  <div className="relative w-56">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input className="h-8 pl-8 text-xs" placeholder="Filter permissions..." value={permSearch} onChange={(e) => setPermSearch(e.target.value)} />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {groupedPermissions.map(([group, items]) => {
                    const assignable = items.filter((p) => p.can_assign !== false);
                    const allChecked = assignable.length > 0 && assignable.every((p) => form.permission_ids.includes(p.id));
                    return (
                      <div key={group} className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{group}</span>
                          {assignable.length > 0 && (
                            <button type="button" onClick={() => toggleGroup(items)} className="text-[11px] font-medium text-[#6a2ff0] hover:underline dark:text-[#c3a6ff] cursor-pointer">
                              {allChecked ? "Clear" : "Select all"}
                            </button>
                          )}
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {items.map((perm) => {
                            const disabled = perm.can_assign === false;
                            const checked = form.permission_ids.includes(perm.id);
                            return (
                              <label key={perm.id} htmlFor={`perm-${perm.id}`} className={cn("flex items-start gap-2 text-xs", disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer")}>
                                <Checkbox id={`perm-${perm.id}`} checked={checked} disabled={disabled} onCheckedChange={() => togglePermission(perm.id)} />
                                <span className="flex flex-col">
                                  <span className="font-mono text-foreground">{perm.name}</span>
                                  {perm.description && <span className="text-[11px] text-muted-foreground">{perm.description}</span>}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
