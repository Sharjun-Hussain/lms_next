"use client";

import {
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
  Users,
  UserX,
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
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role_ids: [],
  is_active: true,
};

const initials = (name) =>
  String(name || "U")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

function csvCell(val) {
  const raw = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export default function UsersPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const nameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const passwordId = useId();

  const canView = hasPermission("users:view");
  const canCreate = hasPermission("users:create");
  const canUpdate = hasPermission("users:update");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const fetchUsers = useCallback(
    async (pageNo = page) => {
      if (!token || !canView) return;
      setLoading(true);
      try {
        const res = await api.get(
          `/users?page=${pageNo}&size=25${search.trim() ? `&name=${encodeURIComponent(search.trim())}` : ""}`,
          auth(),
        );
        const payload = res.data?.data || {};
        setUsers(payload.data || []);
        setTotal(payload.pagination?.total || 0);
        setPages(Math.max(1, payload.pagination?.pages || 1));
      } catch (err) {
        flash("error", err.response?.data?.message || "Could not load users.");
      } finally {
        setLoading(false);
      }
    },
    [token, canView, page, search, auth, flash],
  );

  const fetchRoles = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const res = await api.get("/roles", auth());
      setRoles(res.data?.data?.data || []);
    } catch {
      setRoles([]);
    }
  }, [token, canView, auth]);

  useEffect(() => {
    fetchUsers(page);
  }, [fetchUsers, page]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchUsers(page), fetchRoles()]);
    setRefreshing(false);
  };

  const filteredUsers = useMemo(
    () =>
      users.filter((u) => {
        if (statusFilter === "active" && u.is_active === false) return false;
        if (statusFilter === "inactive" && u.is_active !== false) return false;
        if (roleFilter !== "all" && !(u.roles || []).some((r) => r.id === roleFilter)) return false;
        return true;
      }),
    [users, statusFilter, roleFilter],
  );

  const activeCount = users.filter((u) => u.is_active !== false).length;
  const inactiveCount = users.filter((u) => u.is_active === false).length;

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setDialogOpen(true);
  };

  const openEdit = (user) => {
    setEditing(user);
    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
      role_ids: (user.roles || []).map((r) => r.id),
      is_active: user.is_active !== false,
    });
    setFormError("");
    setDialogOpen(true);
  };

  const toggleRole = (roleId) => {
    setForm((prev) => ({
      ...prev,
      role_ids: prev.role_ids.includes(roleId)
        ? prev.role_ids.filter((id) => id !== roleId)
        : [...prev.role_ids, roleId],
    }));
  };

  const submitForm = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      if (editing) {
        const body = {
          name: form.name.trim(),
          phone: form.phone.trim(),
          role_ids: form.role_ids,
          is_active: form.is_active,
        };
        if (form.password) body.password = form.password;
        await api.put(`/users/${editing.id}`, body, auth());
        flash("success", "User updated.");
      } else {
        if (!form.password) {
          setFormError("Password is required for a new user.");
          setSaving(false);
          return;
        }
        await api.post(
          "/users",
          {
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            password: form.password,
            role_ids: form.role_ids,
            is_active: form.is_active,
          },
          auth(),
        );
        flash("success", "User created.");
      }
      setDialogOpen(false);
      await fetchUsers(page);
    } catch (err) {
      setFormError(err.response?.data?.message || "Could not save user.");
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const header = ["Name", "Email", "Phone", "Roles", "Status"];
    const lines = [
      header.map(csvCell).join(","),
      ...filteredUsers.map((u) =>
        [
          u.name,
          u.email,
          u.phone || "",
          (u.roles || []).map((r) => r.name).join("; "),
          u.is_active !== false ? "Active" : "Inactive",
        ].map(csvCell).join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!canView) {
    return (
      <AccessDenied errorMessage="You do not have permission to view users. Ask an administrator for the users:view permission." />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Access & Accounts"
        title="Users"
        subtitle="Manage staff, lecturers, counselors, role assignments, and account access states."
        icon={Users}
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
                New User
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard index={1} label="Total Users" value={String(total || users.length)} sub="System accounts" icon={Users} tone="violet" />
        <StudioKpiCard index={2} label="Active" value={String(activeCount)} sub="Can sign in" icon={UserCheck} tone="emerald" />
        <StudioKpiCard index={3} label="Inactive" value={String(inactiveCount)} sub="Access disabled" icon={UserX} tone={inactiveCount > 0 ? "orange" : "slate"} />
        <StudioKpiCard index={4} label="Roles" value={String(roles.length)} sub="Configured access policies" icon={Shield} tone="blue" />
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

      <StudioSection
        index={2}
        title="User Directory"
        icon={Users}
        tone="blue"
        noPadding
        actions={
          <Button size="sm" variant="outline" onClick={exportCsv} disabled={filteredUsers.length === 0}>
            <Download className="size-3.5" />
            Export CSV
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border bg-muted/20 px-5 py-3">
          <div className="relative min-w-52 flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 pl-9 text-[13px]"
              placeholder="Search user by name..."
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="h-9 w-40 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {roles.map((r) => (
                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-32 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Roles</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="py-10 text-center"><Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" /></TableCell></TableRow>
            ) : filteredUsers.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="py-10 text-center text-[13px] text-muted-foreground">No users match your filters.</TableCell></TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-[11px] font-bold text-blue-700 dark:bg-blue-400/15 dark:text-blue-300">
                        {initials(user.name)}
                      </span>
                      <span className="font-semibold">{user.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Mail className="size-3" />
                      {user.email}
                    </div>
                    {user.phone && (
                      <div className="mt-0.5 flex items-center gap-1.5 text-muted-foreground">
                        <Phone className="size-3" />
                        {user.phone}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(user.roles || []).length === 0 ? (
                        <span className="text-xs text-muted-foreground">No role</span>
                      ) : (
                        user.roles.map((r) => (
                          <Badge key={r.id} variant="outline" className="text-[11px]">
                            {r.name}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.is_active !== false ? "success" : "slate"}>
                      {user.is_active !== false ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="size-8" disabled={!canUpdate} onClick={() => openEdit(user)} title="Edit user">
                      <Pencil className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {!loading && pages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
            <span className="tabular-nums">Page {page} of {pages} ({total} total)</span>
            <div className="flex gap-1.5">
              <Button variant="outline" size="sm" className="h-8" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="outline" size="sm" className="h-8" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </StudioSection>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
          <div className={cn(studioMotion.hero, "shrink-0")}>
            {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
              <span key={color} aria-hidden="true" className={studioMotion.slat} style={{ "--slat": color, "--i": i }} />
            ))}
            <DialogHeader className="relative p-5 text-left">
              <div className="flex items-center gap-3.5 pr-8">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
                  <Users className="size-5" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div>
                  <DialogTitle className="text-lg font-semibold text-white">
                    {editing ? `Edit ${editing.name}` : "Create New User"}
                  </DialogTitle>
                  <DialogDescription className="text-[13px] text-[#cbc6df]">
                    Configure account details, password, and assigned RBAC roles.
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

              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={nameId} className="whitespace-nowrap text-[13px]">Full Name *</Label>
                  <Input id={nameId} required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Full name" />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={phoneId} className="whitespace-nowrap text-[13px]">Phone</Label>
                  <Input id={phoneId} value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+94 ..." />
                </div>
              </div>

              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={emailId} className="whitespace-nowrap text-[13px]">Email *</Label>
                  <Input id={emailId} type="email" required={!editing} disabled={Boolean(editing)} value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="name@institute.lk" />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={passwordId} className="whitespace-nowrap text-[13px]">
                    {editing ? "New Password (optional)" : "Password *"}
                  </Label>
                  <Input id={passwordId} type="password" required={!editing} value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} placeholder={editing ? "Leave blank to keep" : "Set password"} />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-[13px]">Assigned Roles</Label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {roles.map((role) => {
                    const checked = form.role_ids.includes(role.id);
                    return (
                      <label
                        key={role.id}
                        htmlFor={`u-role-${role.id}`}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-muted/20 px-3 py-2.5 text-[13px] transition-colors hover:border-[#6a2ff0]/40"
                      >
                        <Checkbox id={`u-role-${role.id}`} checked={checked} onCheckedChange={() => toggleRole(role.id)} />
                        <span className="font-medium">{role.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/20 px-4 py-3">
                <div>
                  <div className="text-[13px] font-medium">Account Active</div>
                  <div className="text-xs text-muted-foreground">Inactive users are blocked from signing in.</div>
                </div>
                <Switch checked={form.is_active} onCheckedChange={(checked) => setForm((p) => ({ ...p, is_active: checked }))} />
              </div>
            </div>

            <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin" />}
                {editing ? "Save Changes" : "Create User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
