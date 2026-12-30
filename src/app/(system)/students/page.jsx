"use client";

import {
  ArrowRight,
  CheckCircle2,
  Download,
  GraduationCap,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import {
  StudioHeroBanner,
  StudioIconTile,
  StudioKpiCard,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { StudentFormModal } from "@/components/students/StudentFormModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const STATUS_BADGE = {
  applying: "violet",
  active: "success",
  suspended: "destructive",
  completed: "info",
  alumni: "slate",
};

const initials = (name) =>
  String(name || "S")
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

export default function StudentsPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();

  const canView = hasPermission("students:view");
  const canCreate = hasPermission("students:create");
  const canUpdate = hasPermission("students:update");
  const canDelete = hasPermission("students:delete");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);

  // Filters & views
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [moodleFilter, setMoodleFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [viewMode, setViewMode] = useState("table"); // table | grid
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState("active");
  const [bulkBusy, setBulkBusy] = useState(false);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const fetchStats = useCallback(async () => {
    if (!token || !canView) return;
    try {
      const res = await api.get("/students/stats", auth());
      setStats(res.data?.data || null);
    } catch {
      // ignore non-fatal stats failure
    }
  }, [token, canView, auth]);

  const fetchStudents = useCallback(async () => {
    if (!token || !canView) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        size: "24",
        sort,
      });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (moodleFilter !== "all") params.set("moodle", moodleFilter);
      const res = await api.get(`/students?${params}`, auth());
      const payload = res.data?.data || {};
      const rows = payload.data || [];
      const pagination = payload.pagination || {};
      setStudents(rows);
      setTotal(pagination.total ?? rows.length);
      setPages(Math.max(1, pagination.pages ?? Math.ceil((pagination.total ?? rows.length) / 24)));
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load students.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, page, sort, search, statusFilter, moodleFilter, auth, flash]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchStats(), fetchStudents()]);
    setRefreshing(false);
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === students.length && students.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(students.map((s) => s.id));
    }
  };

  const applyBulkStatus = async () => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await api.patch(
        "/students/bulk-status",
        { ids: selectedIds, status: bulkStatus },
        auth(),
      );
      flash("success", `Updated ${selectedIds.length} student(s) to ${bulkStatus}.`);
      setSelectedIds([]);
      await Promise.all([fetchStats(), fetchStudents()]);
    } catch (err) {
      flash("error", err.response?.data?.message || "Bulk update failed.");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDelete = async (st) => {
    try {
      await api.delete(`/students/${st.id}`, auth());
      setSelectedIds((prev) => prev.filter((x) => x !== st.id));
      flash("success", `Deleted ${st.full_name}.`);
      await Promise.all([fetchStats(), fetchStudents()]);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not delete student.");
    }
  };

  const exportCsv = () => {
    const header = [
      "Enrollment No",
      "Full Name",
      "Status",
      "Phone",
      "Email",
      "NIC",
      "DOB",
      "Guardian Name",
      "Guardian Phone",
      "Moodle User ID",
    ];
    const lines = [
      header.map(csvCell).join(","),
      ...students.map((s) =>
        [
          s.enrollment_no,
          s.full_name,
          s.status,
          s.phone || "",
          s.email || "",
          s.nic || "",
          s.dob || "",
          s.guardian_name || "",
          s.guardian_phone || "",
          s.moodle_user_id || "",
        ]
          .map(csvCell)
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `students-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!canView) {
    return (
      <AccessDenied message="You need students:view permission to access Students." />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Student Management"
        title="Students"
        subtitle="Manage student profiles, enrollment numbers, statuses, guardian info, and Moodle account links."
        icon={GraduationCap}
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
              <Button
                size="sm"
                onClick={() => {
                  setEditingStudent(null);
                  setModalOpen(true);
                }}
                className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
              >
                <Plus className="size-4" />
                New Student
              </Button>
            )}
          </>
        }
      >
        <div className="relative flex flex-wrap items-center gap-2 border-t border-white/10 px-5 py-2.5 sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Active: {stats?.active ?? 0}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            <Link2 className="size-3" />
            Moodle Linked: {stats?.moodle_linked ?? 0}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
            Total Records: {stats?.total ?? total}
          </span>
        </div>
      </StudioHeroBanner>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard
          index={1}
          label="Total Students"
          value={stats ? stats.total.toLocaleString() : "—"}
          sub={
            stats
              ? `${stats.completed} completed · ${stats.alumni} alumni`
              : "All enrolled records"
          }
          icon={Users}
          tone="violet"
        />
        <StudioKpiCard
          index={2}
          label="Active Students"
          value={stats ? stats.active.toLocaleString() : "—"}
          sub={
            stats
              ? `${stats.suspended} suspended`
              : "Currently studying"
          }
          icon={UserCheck}
          tone="emerald"
        />
        <StudioKpiCard
          index={3}
          label="Moodle Linked"
          value={stats ? stats.moodle_linked.toLocaleString() : "—"}
          sub={
            stats
              ? `${stats.moodle_unlinked} unlinked`
              : "Synced with LMS"
          }
          icon={Link2}
          tone="blue"
        />
        <StudioKpiCard
          index={4}
          label="Applying / Pending"
          value={stats ? stats.applying.toLocaleString() : "—"}
          sub="Awaiting activation"
          icon={GraduationCap}
          tone="orange"
        />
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
          {notice.type === "error" ? (
            <XCircle className="size-4 shrink-0" />
          ) : (
            <CheckCircle2 className="size-4 shrink-0" />
          )}
          {notice.text}
        </div>
      )}

      {/* Search, Filters, Sorting & View Switch */}
      <div
        style={{ "--i": 2 }}
        className={cn(
          studioMotion.in,
          "flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card p-3.5",
        )}
      >
        <div className="relative min-w-56 flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-9 pl-9 text-[13px]"
            placeholder="Search name, enrollment no, NIC, email..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setPage(1);
            setStatusFilter(v);
          }}
        >
          <SelectTrigger className="h-9 w-36 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="applying">Applying</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="alumni">Alumni</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={moodleFilter}
          onValueChange={(v) => {
            setPage(1);
            setMoodleFilter(v);
          }}
        >
          <SelectTrigger className="h-9 w-36 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Moodle</SelectItem>
            <SelectItem value="linked">Linked</SelectItem>
            <SelectItem value="unlinked">Unlinked</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="h-9 w-36 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest first</SelectItem>
            <SelectItem value="oldest">Oldest first</SelectItem>
            <SelectItem value="name_asc">Name A → Z</SelectItem>
            <SelectItem value="name_desc">Name Z → A</SelectItem>
            <SelectItem value="enrollment_asc">Enrollment No</SelectItem>
            <SelectItem value="status">Status</SelectItem>
          </SelectContent>
        </Select>

        <div className="ml-auto flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-9"
            onClick={exportCsv}
            disabled={students.length === 0}
          >
            <Download className="size-3.5" />
            Export
          </Button>
          <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              className={cn(
                "flex size-7 items-center justify-center rounded-md cursor-pointer",
                viewMode === "table"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <List className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Card view"
              className={cn(
                "flex size-7 items-center justify-center rounded-md cursor-pointer",
                viewMode === "grid"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bulk action bar */}
      {canUpdate && selectedIds.length > 0 && (
        <div
          className={cn(
            studioMotion.in,
            "flex flex-wrap items-center gap-3 rounded-2xl border border-[#6a2ff0]/30 bg-[#6a2ff0]/5 px-4 py-2.5 dark:border-[#a47bff]/35 dark:bg-[#a47bff]/10",
          )}
        >
          <span className="text-[13px] font-semibold text-foreground tabular-nums">
            {selectedIds.length} selected
          </span>
          <Select value={bulkStatus} onValueChange={setBulkStatus}>
            <SelectTrigger className="h-8 w-36 bg-background text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Set Active</SelectItem>
              <SelectItem value="applying">Set Applying</SelectItem>
              <SelectItem value="suspended">Set Suspended</SelectItem>
              <SelectItem value="completed">Set Completed</SelectItem>
              <SelectItem value="alumni">Set Alumni</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" className="h-8" onClick={applyBulkStatus} disabled={bulkBusy}>
            {bulkBusy && <Loader2 className="size-3.5 animate-spin" />}
            Apply Status
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto h-8"
            onClick={() => setSelectedIds([])}
          >
            <X className="size-3.5" />
            Clear
          </Button>
        </div>
      )}

      {/* Main content */}
      {loading ? (
        <div className="flex justify-center py-14">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : students.length === 0 ? (
        <StudioSection index={3} className="py-12 text-center">
          <div className="flex flex-col items-center gap-2.5">
            <StudioIconTile icon={GraduationCap} tone="slate" size="lg" />
            <h3 className="text-[15px] font-semibold text-foreground">
              No students match your filters
            </h3>
            <p className="max-w-sm text-[13px] text-muted-foreground">
              Register a new student directly or admit a won deal from the Pipelines board.
            </p>
          </div>
        </StudioSection>
      ) : viewMode === "table" ? (
        <StudioSection index={3} noPadding>
          <Table>
            <TableHeader>
              <TableRow>
                {canUpdate && (
                  <TableHead className="w-10">
                    <Checkbox
                      checked={students.length > 0 && selectedIds.length === students.length}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Select all students"
                    />
                  </TableHead>
                )}
                <TableHead>Student</TableHead>
                <TableHead>Enrollment No</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Moodle</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((st) => (
                <TableRow key={st.id}>
                  {canUpdate && (
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.includes(st.id)}
                        onCheckedChange={() => toggleSelect(st.id)}
                        aria-label={`Select ${st.full_name}`}
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#6a2ff0]/10 text-[11px] font-bold text-[#6a2ff0] dark:bg-[#a47bff]/15 dark:text-[#c3a6ff]">
                        {initials(st.full_name)}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/students/${st.id}`}
                          className="block truncate font-semibold text-foreground hover:text-[#6a2ff0] dark:hover:text-[#c3a6ff]"
                        >
                          {st.full_name}
                        </Link>
                        {st.nic && (
                          <div className="font-mono text-[11px] text-muted-foreground">
                            NIC: {st.nic}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {st.enrollment_no}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div>{st.phone || "-"}</div>
                    <div className="text-muted-foreground">{st.email || ""}</div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={st.moodle_user_id ? "success" : "outline"}
                      className="text-[10px] tabular-nums"
                    >
                      {st.moodle_user_id ? `#${st.moodle_user_id}` : "Unlinked"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_BADGE[st.status] || "slate"}>
                      {st.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button size="icon" variant="ghost" className="size-8" asChild title="Open profile">
                        <Link href={`/students/${st.id}`}>
                          <ArrowRight className="size-4" />
                        </Link>
                      </Button>
                      {canUpdate && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          title="Edit student"
                          onClick={() => {
                            setEditingStudent(st);
                            setModalOpen(true);
                          }}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          title="Delete student"
                          onClick={() => handleDelete(st)}
                        >
                          <Trash2 className="size-3.5 text-red-500" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {pages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Page {page} of {pages} ({total} total)
              </span>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  disabled={page >= pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </StudioSection>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((st, idx) => (
            <div
              key={st.id}
              style={{ "--i": Math.min(idx + 1, 9) }}
              className={cn(
                studioMotion.in,
                studioMotion.card,
                "flex flex-col gap-3 rounded-2xl border border-border bg-card p-4",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#6a2ff0]/10 text-[13px] font-bold text-[#6a2ff0] dark:bg-[#a47bff]/15 dark:text-[#c3a6ff]">
                    {initials(st.full_name)}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/students/${st.id}`}
                      className="block truncate text-[14px] font-semibold text-foreground hover:text-[#6a2ff0]"
                    >
                      {st.full_name}
                    </Link>
                    <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {st.enrollment_no}
                    </div>
                  </div>
                </div>
                <Badge variant={STATUS_BADGE[st.status] || "slate"}>
                  {st.status}
                </Badge>
              </div>

              <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                {st.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="size-3.5" />
                    <span>{st.phone}</span>
                  </div>
                )}
                {st.email && (
                  <div className="flex items-center gap-1.5 truncate">
                    <Mail className="size-3.5 shrink-0" />
                    <span className="truncate">{st.email}</span>
                  </div>
                )}
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-border pt-2.5">
                <Badge
                  variant={st.moodle_user_id ? "success" : "outline"}
                  className="text-[10px] tabular-nums"
                >
                  {st.moodle_user_id ? `Moodle #${st.moodle_user_id}` : "Unlinked"}
                </Badge>
                <div className="flex items-center gap-1">
                  {canUpdate && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      onClick={() => {
                        setEditingStudent(st);
                        setModalOpen(true);
                      }}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" asChild>
                    <Link href={`/students/${st.id}`}>
                      Open
                      <ArrowRight className="size-3" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <StudentFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        student={editingStudent}
        token={token}
        onSaved={(_row, isEdit) => {
          flash("success", isEdit ? "Student updated." : "Student registered.");
          Promise.all([fetchStats(), fetchStudents()]);
        }}
      />
    </div>
  );
}
