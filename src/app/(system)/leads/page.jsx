"use client";

import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Download,
  FileSpreadsheet,
  Flame,
  KanbanSquare,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Route,
  Search,
  Share2,
  Sparkles,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { QRCodeSVG } from "qrcode.react";
import { memo, useCallback, useEffect, useState } from "react";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { toast } from "sonner";
import {
  StudioHeroBanner,
  StudioKpiCard,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import { AccessDenied } from "@/components/general/access-denied";
import { LeadFormModal } from "@/components/leads/LeadFormModal";
import { LeadImportModal } from "@/components/leads/LeadImportModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const STATUS_BADGE = {
  new: "violet",
  contacted: "info",
  qualified: "success",
  won: "default",
  lost: "destructive",
};

const PRIORITY_BADGE = {
  low: "slate",
  medium: "violet",
  high: "orange",
  urgent: "destructive",
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

/**
 * Memoized row so changing one lead's status or counselor ONLY updates and
 * re-renders that single row — zero full-table fetch, zero flash.
 */
const LeadTableRow = memo(function LeadTableRow({
  lead,
  selected,
  users,
  canUpdate,
  canDelete,
  onToggleSelect,
  onStatusChange,
  onAssignChange,
  onEdit,
  onDelete,
}) {
  return (
    <TableRow>
      <TableCell>
        <Checkbox
          checked={selected}
          onCheckedChange={() => onToggleSelect(lead.id)}
          aria-label={`Select ${lead.name}`}
        />
      </TableCell>
      <TableCell>
        <Link
          href={`/leads/${lead.id}`}
          className="font-semibold text-foreground hover:text-[#6a2ff0] dark:hover:text-[#c3a6ff]"
        >
          {lead.name}
        </Link>
        <div className="text-xs text-muted-foreground">
          {lead.course_interest_text || lead.campaign || "-"}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-col gap-0.5 text-xs">
          {lead.phone && (
            <span className="flex items-center gap-1 font-mono">
              <Phone className="size-3 text-emerald-600" />
              {lead.phone}
            </span>
          )}
          {lead.email && (
            <span className="flex items-center gap-1 text-muted-foreground">
              <Mail className="size-3" />
              {lead.email}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline">{lead.source}</Badge>
      </TableCell>
      <TableCell>
        {canUpdate ? (
          <Select
            value={lead.status}
            onValueChange={(v) => onStatusChange(lead.id, v)}
          >
            <SelectTrigger className="h-8 w-32 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="contacted">Contacted</SelectItem>
              <SelectItem value="qualified">Qualified</SelectItem>
              <SelectItem value="won">Won</SelectItem>
              <SelectItem value="lost">Lost</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <Badge variant={STATUS_BADGE[lead.status] || "outline"}>
            {lead.status}
          </Badge>
        )}
      </TableCell>
      <TableCell>
        <Badge variant={PRIORITY_BADGE[lead.priority] || "slate"}>
          {lead.priority}
        </Badge>
      </TableCell>
      <TableCell>
        {canUpdate ? (
          <Select
            value={lead.assignee_id || "unassigned"}
            onValueChange={(v) => onAssignChange(lead.id, v)}
          >
            <SelectTrigger className="h-8 w-48 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent searchable searchPlaceholder="Search counselor...">
              <SelectItem value="unassigned">Unassigned</SelectItem>
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="text-xs">{lead.assignee?.name || "Unassigned"}</span>
        )}
      </TableCell>
      <TableCell className="text-right">
        <div className="inline-flex items-center gap-0.5">
          {lead.phone && (
            <Button size="icon" variant="ghost" asChild aria-label="WhatsApp">
              <a
                href={`https://wa.me/${lead.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle className="size-4 text-emerald-600" />
              </a>
            </Button>
          )}
          {canUpdate && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onEdit(lead)}
              aria-label="Edit lead"
            >
              <Pencil className="size-4" />
            </Button>
          )}
          {canDelete && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onDelete(lead.id)}
              aria-label="Delete lead"
            >
              <Trash2 className="size-4 text-red-500" />
            </Button>
          )}
          <Button size="icon" variant="ghost" asChild aria-label="Open lead">
            <Link href={`/leads/${lead.id}`}>
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
});

export default function LeadsPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const confirm = useConfirm();

  const canView = hasPermission("leads:view");
  const canCreate = hasPermission("leads:create");
  const canUpdate = hasPermission("leads:update");
  const canDelete = hasPermission("leads:delete");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [tab, setTab] = useState("leads");
  const [viewMode, setViewMode] = useState("table"); // table | grid

  const [stats, setStats] = useState(null);
  const [channelStatus, setChannelStatus] = useState(null);
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Debounce search so typing does not fire a DB query on every keystroke
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const [selectedIds, setSelectedIds] = useState([]);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Landing form UTM builder
  const [utmCampaign, setUtmCampaign] = useState("jan-2027-intake");
  const [utmSource, setUtmSource] = useState("meta_ads");
  const [copiedForm, setCopiedForm] = useState(false);
  const [origin, setOrigin] = useState("http://localhost:3000");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const flash = (msg) => {
    if (msg) toast.success(msg);
  };

  const fetchStats = useCallback(async () => {
    if (!token || !canView) return;
    const statsRes = await api.get("/leads/stats", auth()).catch(() => ({ data: { data: null } }));
    if (statsRes?.data?.data) setStats(statsRes.data.data);
  }, [token, canView, auth]);

  const fetchLeads = useCallback(
    async (pageNo = 1) => {
      if (!token || !canView) return;
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          page: String(pageNo),
          size: String(pageSize),
          sort: sortBy,
        });
        if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
        if (statusFilter !== "all") params.set("status", statusFilter);
        if (sourceFilter !== "all") params.set("source", sourceFilter);
        if (priorityFilter !== "all") params.set("priority", priorityFilter);
        if (assigneeFilter !== "all") params.set("assignee_id", assigneeFilter);

        const leadsRes = await api.get(`/leads?${params.toString()}`, auth());
        const payload = leadsRes.data?.data || {};
        const nextTotal = Number(payload.pagination?.total ?? 0);
        const nextPages = Math.max(1, Number(payload.pagination?.pages ?? Math.ceil(nextTotal / pageSize)));
        setLeads(payload.data || []);
        setTotal(nextTotal);
        setPages(nextPages);
        if (pageNo > nextPages) setPage(nextPages);
        setSelectedIds([]);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load leads.");
      } finally {
        setLoading(false);
      }
    },
    [token, canView, pageSize, sortBy, debouncedSearch, statusFilter, sourceFilter, priorityFilter, assigneeFilter, auth],
  );

  useEffect(() => {
    fetchLeads(page);
  }, [fetchLeads, page]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (!token || !canView) return;
    Promise.all([
      api.get("/users?page=1&size=100", auth()).catch(() => ({ data: { data: { data: [] } } })),
      api.get("/courses", auth()).catch(() => ({ data: { data: { data: [] } } })),
      api.get("/integrations/status", auth()).catch(() => ({ data: { data: null } })),
    ]).then(([uRes, cRes, stRes]) => {
      setUsers(uRes.data?.data?.data || []);
      setCourses(cRes.data?.data?.data || []);
      setChannelStatus(stRes.data?.data || null);
    });
  }, [token, canView, auth]);

  const toggleSelect = useCallback((id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelectedIds((prev) =>
      prev.length === leads.length ? [] : leads.map((l) => l.id),
    );
  }, [leads]);

  const handleEditLead = useCallback((lead) => {
    setEditingLead(lead);
    setFormModalOpen(true);
  }, []);

  const runBulk = async (action, value = null) => {
    if (!selectedIds.length) return;
    try {
      await api.post("/leads/bulk", { ids: selectedIds, action, value }, auth());
      flash(`Updated ${selectedIds.length} lead(s).`);
      await Promise.all([fetchLeads(page), fetchStats()]);
    } catch (err) {
      toast.error(err.response?.data?.message || "Bulk action failed.");
    }
  };

  // Single-row optimistic status update — NO full-table refetch or spinner
  const inlineStatus = useCallback(
    async (leadId, status) => {
      let prevLead = null;
      setLeads((prev) =>
        prev.map((l) => {
          if (l.id !== leadId) return l;
          prevLead = l;
          return { ...l, status };
        }),
      );
      try {
        await api.patch(`/leads/${leadId}/status`, { status }, auth());
        toast.success(`Status updated to ${status}.`, { id: `status-${leadId}` });
        fetchStats();
      } catch (err) {
        if (prevLead) {
          setLeads((prev) => prev.map((l) => (l.id === leadId ? prevLead : l)));
        }
        toast.error(err.response?.data?.message || "Could not update status.");
      }
    },
    [auth, fetchStats],
  );

  // Single-row optimistic counselor assignment — NO full-table refetch or spinner
  const inlineAssign = useCallback(
    async (leadId, assigneeId) => {
      const nextId = assigneeId === "unassigned" ? null : assigneeId;
      const nextUser = nextId ? users.find((u) => u.id === nextId) || null : null;
      let prevLead = null;
      setLeads((prev) =>
        prev.map((l) => {
          if (l.id !== leadId) return l;
          prevLead = l;
          return {
            ...l,
            assignee_id: nextId,
            assignee: nextUser ? { id: nextUser.id, name: nextUser.name } : null,
          };
        }),
      );
      try {
        await api.put(`/leads/${leadId}`, { assignee_id: nextId }, auth());
        toast.success(
          nextUser ? `Assigned to ${nextUser.name}.` : "Lead unassigned.",
          { id: `assign-${leadId}` },
        );
        fetchStats();
      } catch (err) {
        if (prevLead) {
          setLeads((prev) => prev.map((l) => (l.id === leadId ? prevLead : l)));
        }
        toast.error(err.response?.data?.message || "Could not assign lead.");
      }
    },
    [auth, users, fetchStats],
  );

  const deleteLead = useCallback(
    async (id) => {
      const ok = await confirm({
        title: "Delete lead?",
        description: "This lead will be moved to deleted records. Active conversations remain stored.",
        confirmLabel: "Delete lead",
      });
      if (!ok) return;
      let removed = null;
      setLeads((prev) => {
        removed = prev.find((l) => l.id === id) || null;
        return prev.filter((l) => l.id !== id);
      });
      setTotal((t) => Math.max(0, t - 1));
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      try {
        await api.delete(`/leads/${id}`, auth());
        toast.success("Lead deleted.");
        fetchStats();
      } catch (err) {
        if (removed) {
          setLeads((prev) => [removed, ...prev]);
          setTotal((t) => t + 1);
        }
        toast.error(err.response?.data?.message || "Could not delete lead.");
      }
    },
    [auth, fetchStats, confirm],
  );

  const exportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (sourceFilter !== "all") params.set("source", sourceFilter);
      const res = await fetch(`${API_BASE}/leads/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "leads-export.csv";
      a.click();
      URL.revokeObjectURL(url);
      flash("CSV exported.");
    } catch {
      setError("Could not export CSV.");
    }
  };

  const landingUrl = `${origin}/l?src=${encodeURIComponent(utmSource)}&utm_source=${encodeURIComponent(utmSource)}&utm_campaign=${encodeURIComponent(utmCampaign)}`;

  if (!canView) {
    return (
      <AccessDenied message="You need leads:view permission to access Leads CRM." />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Admissions CRM"
        title="Leads & Acquisition Hub"
        subtitle="Capture from Meta Lead Ads, Pixel/CAPI, WhatsApp, Telegram & spreadsheets — manage, route, and convert in one place."
        icon={UserPlus}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              onClick={exportCsv}
            >
              <Download className="size-4" />
              Export
            </Button>
            {canCreate && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  onClick={() => setImportModalOpen(true)}
                >
                  <FileSpreadsheet className="size-4" />
                  Import CSV/Excel
                </Button>
                <Button
                  size="sm"
                  className="bg-[#6a2ff0] text-white hover:bg-[#5a22db] dark:bg-[#7c4dff] dark:text-white dark:hover:bg-[#6d3cf5]"
                  onClick={() => {
                    setEditingLead(null);
                    setFormModalOpen(true);
                  }}
                >
                  <Plus className="size-4" />
                  New Lead
                </Button>
              </>
            )}
          </div>
        }
      />

      {error && (
        <div className="animate-page-enter rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-[13px] text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Animated KPI cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        <StudioKpiCard
          index={1}
          label="Total Leads"
          value={stats?.total ?? total}
          sub={`${stats?.today ?? 0} today`}
          icon={Users}
          tone="violet"
        />
        <StudioKpiCard
          index={2}
          label="Qualified"
          value={stats?.qualified ?? 0}
          sub="Ready for pipeline"
          icon={Sparkles}
          tone="emerald"
        />
        <StudioKpiCard
          index={3}
          label="Conversion"
          value={`${stats?.conversion_rate ?? 0}%`}
          sub={`${stats?.won ?? 0} won`}
          icon={TrendingUp}
          tone="blue"
        />
        <StudioKpiCard
          index={4}
          label="Hot / Urgent"
          value={stats?.hot ?? 0}
          sub="High priority"
          icon={Flame}
          tone="orange"
        />
        <StudioKpiCard
          index={5}
          label="Unassigned"
          value={stats?.unassigned ?? 0}
          sub="Needs routing"
          icon={Route}
          tone="pink"
        />
        <StudioKpiCard
          index={6}
          label="Meta Ads"
          value={stats?.by_source?.meta_ads ?? 0}
          sub={`WA: ${stats?.by_source?.whatsapp ?? 0}`}
          icon={Share2}
          tone="blue"
        />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="leads">
              <Users className="size-3.5" />
              All Leads ({total})
            </TabsTrigger>
            <TabsTrigger value="form">
              <Sparkles className="size-3.5" />
              Landing Form & QR
            </TabsTrigger>
          </TabsList>

          {/* Live channel status pills — click to manage inside Settings */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href="/settings?tab=channels">
              <Badge variant={channelStatus?.meta_leads?.configured ? "success" : "slate"} className="cursor-pointer hover:opacity-85">
                Meta {channelStatus?.meta_leads?.configured ? "●" : "○"}
              </Badge>
            </Link>
            <Link href="/settings?tab=channels">
              <Badge variant={channelStatus?.meta_pixel?.configured ? "success" : "slate"} className="cursor-pointer hover:opacity-85">
                Pixel {channelStatus?.meta_pixel?.configured ? "●" : "○"}
              </Badge>
            </Link>
            <Link href="/settings?tab=channels">
              <Badge variant={channelStatus?.whatsapp?.configured ? "success" : "slate"} className="cursor-pointer hover:opacity-85">
                WhatsApp {channelStatus?.whatsapp?.configured ? "●" : "○"}
              </Badge>
            </Link>
            <Button size="sm" variant="outline" asChild className="ml-1 h-7 rounded-lg text-xs">
              <Link href="/settings?tab=routing">
                <Route className="size-3" />
                Routing rules
              </Link>
            </Button>
          </div>
        </div>

        <TabsContent value="leads" className="mt-4 flex flex-col gap-4">
          {/* Advanced Filter Bar */}
          <div
            style={{ "--i": 1 }}
            className={cn(
              studioMotion.in,
              "flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card p-3",
            )}
          >
            <StudioIconInput
              icon={Search}
              wrapperClassName="flex-1 min-w-56"
              placeholder="Search name, phone, email, course, campaign..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setPage(1);
                setStatusFilter(v);
              }}
            >
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="contacted">Contacted</SelectItem>
                <SelectItem value="qualified">Qualified</SelectItem>
                <SelectItem value="won">Won</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={sourceFilter}
              onValueChange={(v) => {
                setPage(1);
                setSourceFilter(v);
              }}
            >
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sources</SelectItem>
                <SelectItem value="meta_ads">Meta Ads</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="telegram">Telegram</SelectItem>
                <SelectItem value="web_form">Web Form</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
                <SelectItem value="referral">Referral</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={priorityFilter}
              onValueChange={(v) => {
                setPage(1);
                setPriorityFilter(v);
              }}
            >
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All priorities</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={assigneeFilter}
              onValueChange={(v) => {
                setPage(1);
                setAssigneeFilter(v);
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Counselor" />
              </SelectTrigger>
              <SelectContent searchable searchPlaceholder="Search counselor...">
                <SelectItem value="all">All counselors</SelectItem>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sortBy}
              onValueChange={(v) => {
                setPage(1);
                setSortBy(v);
              }}
            >
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="name_asc">Name A–Z</SelectItem>
                <SelectItem value="name_desc">Name Z–A</SelectItem>
                <SelectItem value="priority">Priority</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center rounded-xl border border-border bg-muted/30 p-1">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg cursor-pointer transition-colors",
                  viewMode === "table"
                    ? "bg-[#6a2ff0] text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
                aria-label="Table view"
              >
                <List className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg cursor-pointer transition-colors",
                  viewMode === "grid"
                    ? "bg-[#6a2ff0] text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
                aria-label="Card grid view"
              >
                <LayoutGrid className="size-4" />
              </button>
            </div>

            <Button variant="outline" size="sm" asChild>
              <Link href="/pipeline">
                <KanbanSquare className="size-4" />
                Pipeline
              </Link>
            </Button>
          </div>

          {/* Floating Bulk Actions Bar */}
          {selectedIds.length > 0 && canUpdate && (
            <div className="animate-page-enter flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#6a2ff0]/30 bg-[#6a2ff0]/[0.06] px-4 py-2.5">
              <Badge>{selectedIds.length} selected</Badge>
              <Select onValueChange={(v) => runBulk("status", v)}>
                <SelectTrigger className="w-40 h-8 bg-background">
                  <SelectValue placeholder="Set status..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="qualified">Qualified</SelectItem>
                  <SelectItem value="won">Won</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                </SelectContent>
              </Select>
              <Select onValueChange={(v) => runBulk("priority", v)}>
                <SelectTrigger className="w-40 h-8 bg-background">
                  <SelectValue placeholder="Set priority..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
              <Select onValueChange={(v) => runBulk("assign", v === "unassigned" ? null : v)}>
                <SelectTrigger className="w-44 h-8 bg-background">
                  <SelectValue placeholder="Assign counselor..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {canDelete && (
                <Button size="sm" variant="destructive" onClick={() => runBulk("delete")}>
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              )}
              <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSelectedIds([])}>
                Clear
              </Button>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="size-6 animate-spin text-[#6a2ff0]" />
            </div>
          ) : viewMode === "table" ? (
            <div
              style={{ "--i": 2 }}
              className={cn(
                studioMotion.in,
                studioMotion.card,
                "overflow-hidden rounded-2xl border border-border bg-card",
              )}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={leads.length > 0 && selectedIds.length === leads.length}
                        onCheckedChange={toggleSelectAll}
                        aria-label="Select all leads"
                      />
                    </TableHead>
                    <TableHead>Lead</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Counselor</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leads.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="py-12 text-center text-[13px] text-muted-foreground">
                        No leads match your filters. Click <strong>New Lead</strong> or <strong>Import CSV/Excel</strong> to get started.
                      </TableCell>
                    </TableRow>
                  ) : (
                    leads.map((lead) => (
                      <LeadTableRow
                        key={lead.id}
                        lead={lead}
                        selected={selectedIds.includes(lead.id)}
                        users={users}
                        canUpdate={canUpdate}
                        canDelete={canDelete}
                        onToggleSelect={toggleSelect}
                        onStatusChange={inlineStatus}
                        onAssignChange={inlineAssign}
                        onEdit={handleEditLead}
                        onDelete={deleteLead}
                      />
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {leads.map((lead, idx) => (
                <div
                  key={lead.id}
                  style={{ "--i": Math.min(idx + 1, 10) }}
                  className={cn(
                    studioMotion.in,
                    studioMotion.card,
                    studioMotion.interactive,
                    "flex flex-col gap-3 rounded-2xl border border-border bg-card p-4",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/leads/${lead.id}`}
                        className="text-[15px] font-semibold hover:text-[#6a2ff0]"
                      >
                        {lead.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {lead.course_interest_text || lead.campaign || lead.source}
                      </p>
                    </div>
                    <Badge variant={STATUS_BADGE[lead.status] || "outline"}>
                      {lead.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {lead.phone && <span className="font-mono">{lead.phone}</span>}
                    {lead.email && <span>{lead.email}</span>}
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-border/70 pt-3">
                    <Badge variant={PRIORITY_BADGE[lead.priority] || "slate"}>
                      {lead.priority}
                    </Badge>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/leads/${lead.id}`}>Open</Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Server-side Pagination Bar */}
          {total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
                <span>
                  Showing{" "}
                  <strong className="font-semibold text-foreground">
                    {((page - 1) * pageSize + 1).toLocaleString()}–
                    {Math.min(page * pageSize, total).toLocaleString()}
                  </strong>{" "}
                  of{" "}
                  <strong className="font-semibold text-foreground">
                    {total.toLocaleString()}
                  </strong>{" "}
                  leads
                </span>
                <div className="flex items-center gap-1.5">
                  <span>Rows:</span>
                  <Select
                    value={String(pageSize)}
                    onValueChange={(v) => {
                      setPageSize(Number(v));
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className="h-7 w-[72px] text-xs tabular-nums">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15</SelectItem>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  size="icon"
                  variant="outline"
                  className="size-8"
                  aria-label="First page"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage(1)}
                >
                  <ChevronsLeft className="size-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="size-8"
                  aria-label="Previous page"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-4" />
                </Button>

                {Array.from({ length: pages }, (_, i) => i + 1)
                  .filter(
                    (n) =>
                      n === 1 || n === pages || Math.abs(n - page) <= 1,
                  )
                  .reduce((acc, n, i, arr) => {
                    if (i > 0 && n - arr[i - 1] > 1) acc.push(`gap-${n}`);
                    acc.push(n);
                    return acc;
                  }, [])
                  .map((item) =>
                    typeof item === "string" ? (
                      <span
                        key={item}
                        className="px-1.5 text-xs text-muted-foreground"
                      >
                        …
                      </span>
                    ) : (
                      <Button
                        key={item}
                        size="sm"
                        variant={item === page ? "default" : "outline"}
                        disabled={loading}
                        className="h-8 min-w-8 px-2 text-xs tabular-nums"
                        onClick={() => setPage(item)}
                      >
                        {item}
                      </Button>
                    ),
                  )}

                <Button
                  size="icon"
                  variant="outline"
                  className="size-8"
                  aria-label="Next page"
                  disabled={page >= pages || loading}
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                >
                  <ChevronRight className="size-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="size-8"
                  aria-label="Last page"
                  disabled={page >= pages || loading}
                  onClick={() => setPage(pages)}
                >
                  <ChevronsRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="form" className="mt-4">
          <StudioSection
            index={1}
            title="Public Lead Capture Link & QR Code"
            description="Share this link in Meta Ads, Instagram bio, WhatsApp status, or print the QR code on flyers. Browser Meta Pixel + CAPI fire automatically."
            icon={Sparkles}
            tone="pink"
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_auto] md:items-center">
              <div className="flex flex-col gap-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <StudioField label="UTM Source">
                    <StudioIconInput
                      value={utmSource}
                      onChange={(e) => setUtmSource(e.target.value)}
                    />
                  </StudioField>
                  <StudioField label="UTM Campaign">
                    <StudioIconInput
                      value={utmCampaign}
                      onChange={(e) => setUtmCampaign(e.target.value)}
                    />
                  </StudioField>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2.5 text-xs">
                  <code className="min-w-0 flex-1 truncate font-mono">{landingUrl}</code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(landingUrl);
                      setCopiedForm(true);
                      setTimeout(() => setCopiedForm(false), 1800);
                    }}
                  >
                    {copiedForm ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                    {copiedForm ? "Copied" : "Copy link"}
                  </Button>
                </div>
              </div>
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-white p-4">
                <QRCodeSVG value={landingUrl} size={120} />
                <span className="text-xs font-medium text-slate-600">Scan to inquire</span>
              </div>
            </div>
          </StudioSection>
        </TabsContent>
      </Tabs>

      <LeadFormModal
        open={formModalOpen}
        onOpenChange={setFormModalOpen}
        lead={editingLead}
        token={token}
        users={users}
        courses={courses}
        onSaved={() => {
          flash(editingLead ? "Lead updated." : "Lead created.");
          fetchLeads(page);
        }}
      />

      <LeadImportModal
        open={importModalOpen}
        onOpenChange={setImportModalOpen}
        token={token}
        onImported={() => {
          flash("Leads imported successfully.");
          fetchLeads(1);
        }}
      />
    </div>
  );
}
