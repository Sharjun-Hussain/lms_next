"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  defaultDropAnimationSideEffects,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  Building,
  CalendarDays,
  GraduationCap,
  Kanban,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Trash2,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { createPortal } from "react-dom";
import studioMotion from "@/components/design/lms-motion.module.css";
import { AccessDenied } from "@/components/general/access-denied";
import { DataTable } from "@/components/general/data-table";
import { PageHeader } from "@/components/general/page-header";
import { DealFormModal } from "@/components/leads/DealFormModal";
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
import { usePermission } from "@/hooks/use-permission";
import { compareCells } from "@/lib/table-filters";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const fmtShortDate = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const initials = (name) =>
  String(name || "U")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const PRIORITY_DOT = {
  urgent: "bg-red-500",
  high: "bg-amber-500",
  medium: "bg-slate-400",
  low: "bg-slate-300",
};

const DROP_ANIMATION = {
  duration: 240,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  sideEffects: defaultDropAnimationSideEffects({
    styles: {
      active: {
        opacity: "0.35",
      },
    },
  }),
};

function DealCard({
  deal,
  canUpdate,
  canDelete,
  canAdmit,
  admittingId,
  onEdit,
  onDelete,
  onAdmit,
  dragAttrs = {},
  isOverlay = false,
  justDropped = false,
}) {
  const contactLabel = deal.contact_name || deal.lead?.name || "";
  const orgLabel = deal.organization || deal.course?.name || "";

  return (
    <article
      {...dragAttrs}
      className={cn(
        "group relative select-none rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-[border-color,box-shadow,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-[#2e3035] dark:bg-[#1a1b1e]",
        canUpdate && !isOverlay && "cursor-grab active:cursor-grabbing hover:border-slate-300 hover:shadow-md dark:hover:border-slate-600",
        isOverlay && "rotate-[0.6deg] scale-[1.02] border-slate-400 shadow-2xl shadow-black/25 dark:border-slate-500",
        justDropped && "animate-in fade-in-0 zoom-in-[0.98] duration-250 border-slate-400/70 shadow-md dark:border-slate-500/70",
      )}
    >
      {canUpdate && !isOverlay && (
        <button
          type="button"
          onClick={() => onEdit(deal)}
          aria-label={`Open deal ${deal.title}`}
          className="absolute inset-0 z-0 rounded-lg cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        />
      )}
      {/* Header Row: Title & Status Badge */}
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <h4 className="line-clamp-2 text-[14px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
          {deal.title}
        </h4>
        <div className="flex shrink-0 items-center gap-1">
          {deal.status === "won" && (
            <span className="rounded border border-emerald-300 bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
              Won
            </span>
          )}
          {deal.status === "lost" && (
            <span className="rounded border border-rose-300 bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400">
              Lost
            </span>
          )}
          {deal.priority && deal.status === "open" && (
            <span
              title={`Priority: ${deal.priority}`}
              className={cn("size-2 rounded-full", PRIORITY_DOT[deal.priority] || PRIORITY_DOT.medium)}
            />
          )}
        </div>
      </div>

      {/* Course / Org pill + Contact */}
      {(orgLabel || contactLabel) && (
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          {orgLabel && (
            <span className="inline-flex max-w-full items-center gap-1 truncate rounded border border-slate-200/70 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-[#33363e] dark:bg-[#25272c] dark:text-slate-300">
              {deal.course?.name && !deal.organization ? (
                <GraduationCap className="size-3 shrink-0 text-slate-400" />
              ) : (
                <Building className="size-3 shrink-0 text-slate-400" />
              )}
              <span className="truncate">{orgLabel}</span>
            </span>
          )}
          {contactLabel && (
            <span className="inline-flex items-center gap-1 truncate text-[11.5px] text-slate-500 dark:text-slate-400">
              <User className="size-3 shrink-0 text-slate-400" />
              <span className="truncate">{contactLabel}</span>
            </span>
          )}
        </div>
      )}

      {/* Tags */}
      {Array.isArray(deal.tags) && deal.tags.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-1">
          {deal.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:bg-[#25272c] dark:text-slate-300"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* One-click admit when won & unlinked */}
      {canAdmit && deal.status === "won" && !deal.student_id && !isOverlay && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAdmit(deal.id);
          }}
          disabled={admittingId === deal.id}
          className="relative z-10 mb-2.5 flex w-full items-center justify-center gap-1.5 rounded-md border border-emerald-300/80 bg-emerald-50 py-1.5 text-[11.5px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 cursor-pointer"
        >
          {admittingId === deal.id ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <GraduationCap className="size-3.5" />
          )}
          Admit as Student
        </button>
      )}

      {/* Footer: Value, Expected Close, Owner Avatar & Hover Delete */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-[#26282e]">
        <span className="text-[13px] font-bold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
          <span className="mr-1 text-[11px] font-medium text-slate-400">
            {deal.currency || "LKR"}
          </span>
          {Number(deal.value || 0).toLocaleString()}
        </span>

        <div className="flex items-center gap-2">
          {deal.expected_close && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              <CalendarDays className="size-3 text-slate-400" />
              {fmtShortDate(deal.expected_close)}
            </span>
          )}
          {canDelete && !isOverlay && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(deal.id);
              }}
              aria-label="Delete deal"
              className="relative z-10 hidden size-6 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 group-hover:inline-flex dark:hover:bg-red-950/40 cursor-pointer"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
          <span
            title={deal.assignee?.name || "Unassigned"}
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-white ring-2 ring-white dark:bg-slate-200 dark:text-slate-900 dark:ring-[#1a1b1e]"
          >
            {deal.assignee ? initials(deal.assignee.name) : "?"}
          </span>
        </div>
      </div>
    </article>
  );
}

function DraggableDeal({ deal, justDropped, ...rest }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: deal.id,
    disabled: !rest.canUpdate,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn("touch-none transition-opacity duration-200 ease-out", isDragging && "opacity-25")}
    >
      <DealCard
        deal={deal}
        justDropped={justDropped}
        {...rest}
        dragAttrs={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

function StageColumn({ stage, index, onQuickAdd, children }) {
  const { isOver, setNodeRef } = useDroppable({ id: stage.id });
  return (
    <div
      ref={setNodeRef}
      style={{ "--i": Math.min(index + 2, 10) }}
      className={cn(
        studioMotion.in,
        "flex h-full w-[320px] shrink-0 flex-col rounded-t-md border border-transparent bg-[#f5f6f8] transition-[border-color,background-color,box-shadow] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-[#16171a]",
        isOver && "border-slate-400/60 bg-slate-100/90 shadow-[inset_0_0_0_1px_rgba(100,116,139,0.2)] dark:border-slate-600 dark:bg-[#1e2025]",
      )}
    >
      <div className="group/head px-3.5 pb-2.5 pt-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-[13.5px] font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {stage.name}
          </h3>
          <button
            type="button"
            onClick={() => onQuickAdd(stage.id)}
            title={`Add deal to ${stage.name}`}
            className="flex size-6 shrink-0 items-center justify-center rounded text-slate-400 opacity-0 transition-all hover:bg-slate-200 hover:text-slate-900 group-hover/head:opacity-100 focus:opacity-100 dark:hover:bg-slate-700 dark:hover:text-white cursor-pointer"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <div className="mt-0.5 text-[11.5px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
          LKR {Number(stage.total_value || 0).toLocaleString()} · {stage.count} deal
          {stage.count !== 1 ? "s" : ""}
        </div>
      </div>
      <div className="h-px w-full shrink-0 bg-black/[0.06] dark:bg-white/[0.06]" />
      <div className="flex-1 space-y-2.5 overflow-y-auto px-2.5 pb-6 pt-2.5 thin-scrollbar">
        {children}
      </div>
    </div>
  );
}

/**
 * Clean, full-width, multi-pipeline Kanban & List view modeled directly
 * after sibling ERP /crm/deals — ZERO stats cards, ZERO loud top banners.
 */
export default function PipelinePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const confirm = useConfirm();

  const canView = hasPermission("leads:view");
  const canCreate = hasPermission("leads:create");
  const canUpdate = hasPermission("leads:update");
  const canDelete = hasPermission("leads:delete");
  const canAdmit = hasPermission("students:create");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  const [pipeline, setPipeline] = useState(null);
  const [pipelines, setPipelines] = useState([]);
  const [allPipelinesFull, setAllPipelinesFull] = useState([]);
  const [columns, setColumns] = useState([]);
  const [users, setUsers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters & sorting
  const [pipelineId, setPipelineId] = useState("");
  const [viewMode, setViewMode] = useState("board"); // board | list
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [minVal, setMinVal] = useState("");
  const [maxVal, setMaxVal] = useState("");
  const [closeFrom, setCloseFrom] = useState("");
  const [closeTo, setCloseTo] = useState("");
  const [sort, setSort] = useState("newest");

  // Drag + modals
  const [activeDeal, setActiveDeal] = useState(null);
  const [justDroppedId, setJustDroppedId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);
  const [defaultStageId, setDefaultStageId] = useState("");
  const [admittingId, setAdmittingId] = useState(null);
  const [newStageName, setNewStageName] = useState("");
  const [addingStage, setAddingStage] = useState(false);

  const activeFilterCount = [
    courseFilter !== "all",
    assigneeFilter !== "all",
    statusFilter !== "all",
    priorityFilter !== "all",
    sourceFilter !== "all",
    Boolean(minVal),
    Boolean(maxVal),
    Boolean(closeFrom),
    Boolean(closeTo),
  ].filter(Boolean).length;

  const clearFilters = () => {
    setCourseFilter("all");
    setAssigneeFilter("all");
    setStatusFilter("all");
    setPriorityFilter("all");
    setSourceFilter("all");
    setMinVal("");
    setMaxVal("");
    setCloseFrom("");
    setCloseTo("");
    setSearch("");
  };

  const fetchBoard = useCallback(async () => {
    if (!token || !canView) return;
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (pipelineId) qs.set("pipeline_id", pipelineId);
      if (search.trim()) qs.set("search", search.trim());
      if (courseFilter !== "all") qs.set("course_id", courseFilter);
      if (assigneeFilter !== "all") qs.set("assignee_id", assigneeFilter);
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (priorityFilter !== "all") qs.set("priority", priorityFilter);
      if (sourceFilter !== "all") qs.set("source", sourceFilter);
      if (minVal) qs.set("min_value", minVal);
      if (maxVal) qs.set("max_value", maxVal);
      if (closeFrom) qs.set("close_from", closeFrom);
      if (closeTo) qs.set("close_to", closeTo);
      if (sort) qs.set("sort", sort);

      const res = await api.get(`/deals/board?${qs.toString()}`, auth());
      const data = res.data?.data || {};
      setPipeline(data.pipeline || null);
      setPipelines(data.pipelines || []);
      setColumns(data.columns || []);
      if (!pipelineId && data.pipeline?.id) setPipelineId(data.pipeline.id);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load pipeline.");
    } finally {
      setLoading(false);
    }
  }, [
    token,
    canView,
    pipelineId,
    search,
    courseFilter,
    assigneeFilter,
    statusFilter,
    priorityFilter,
    sourceFilter,
    minVal,
    maxVal,
    closeFrom,
    closeTo,
    sort,
    auth,
  ]);

  useEffect(() => {
    fetchBoard();
  }, [fetchBoard]);

  const loadRefs = useCallback(async () => {
    if (!token || !canView) return;
    const [pRes, uRes, lRes, cRes] = await Promise.all([
      api.get("/pipelines", auth()).catch(() => ({ data: { data: { data: [] } } })),
      api.get("/users?page=1&size=100", auth()).catch(() => ({ data: { data: { data: [] } } })),
      api.get("/leads?page=1&size=100", auth()).catch(() => ({ data: { data: { data: [] } } })),
      api.get("/courses", auth()).catch(() => ({ data: { data: { data: [] } } })),
    ]);
    setAllPipelinesFull(pRes.data?.data?.data || []);
    setUsers(uRes.data?.data?.data || []);
    setLeads(lRes.data?.data?.data || []);
    setCourses(cRes.data?.data?.data || []);
  }, [token, canView, auth]);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const flatDeals = useMemo(
    () =>
      columns.flatMap((col) =>
        (col.items || []).map((d) => ({ ...d, _stageName: col.name })),
      ),
    [columns],
  );

  const moveDeal = async (dealId, targetStageId) => {
    const sourceCol = columns.find((c) => c.items.some((d) => d.id === dealId));
    if (!sourceCol || sourceCol.id === targetStageId) return;
    const movingDeal = sourceCol.items.find((d) => d.id === dealId);
    if (!movingDeal) return;

    // Optimistic column update
    setColumns((prev) =>
      prev.map((col) => {
        if (col.id === sourceCol.id) {
          const items = col.items.filter((d) => d.id !== dealId);
          return {
            ...col,
            items,
            count: items.length,
            total_value: items.reduce((s, d) => s + Number(d.value || 0), 0),
          };
        }
        if (col.id === targetStageId) {
          const updated = {
            ...movingDeal,
            stage_id: col.id,
            status: col.stage_type,
            probability: col.probability,
          };
          const items = [updated, ...col.items];
          return {
            ...col,
            items,
            count: items.length,
            total_value: items.reduce((s, d) => s + Number(d.value || 0), 0),
          };
        }
        return col;
      }),
    );

    try {
      await api.patch(`/deals/${dealId}/stage`, { stage_id: targetStageId }, auth());
    } catch (err) {
      setError(err.response?.data?.message || "Could not move deal.");
      await fetchBoard();
    }
  };

  const handleAddStage = async (e) => {
    e.preventDefault();
    if (!pipeline?.id || !newStageName.trim()) return;
    setAddingStage(true);
    try {
      await api.post(
        `/pipelines/${pipeline.id}/stages`,
        { name: newStageName.trim(), probability: 50, stage_type: "open" },
        auth(),
      );
      setNewStageName("");
      await Promise.all([fetchBoard(), loadRefs()]);
    } catch (err) {
      setError(err.response?.data?.message || "Could not add stage.");
    } finally {
      setAddingStage(false);
    }
  };

  const handleDelete = useCallback(async (dealId) => {
    const ok = await confirm({
      title: "Delete deal?",
      description: "This deal will be removed from the pipeline board.",
      confirmLabel: "Delete deal",
    });
    if (!ok) return;
    try {
      await api.delete(`/deals/${dealId}`, auth());
      await fetchBoard();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete deal.");
    }
  }, [auth, fetchBoard, confirm]);

  const handleAdmit = useCallback(async (dealId) => {
    setAdmittingId(dealId);
    try {
      const res = await api.post(`/students/from-deal/${dealId}`, {}, auth());
      const st = res.data?.data;
      if (st?.id) router.push(`/students/${st.id}`);
      else await fetchBoard();
    } catch (err) {
      setError(err.response?.data?.message || "Could not admit student.");
    } finally {
      setAdmittingId(null);
    }
  }, [auth, fetchBoard, router]);

  const [tableSorting, setTableSorting] = useState([]);

  const dealTableColumns = useMemo(
    () => [
      {
        id: "name",
        accessorKey: "title",
        header: "Deal",
        size: 260,
        minSize: 200,
        cell: ({ row }) => {
          const d = row.original;
          return (
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  PRIORITY_DOT[d.priority] || PRIORITY_DOT.medium,
                )}
                title={`Priority: ${d.priority || "medium"}`}
              />
              <span className="truncate font-semibold text-foreground">
                {d.title}
              </span>
              {d.status === "won" && (
                <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">
                  WON
                </Badge>
              )}
              {d.status === "lost" && (
                <Badge variant="destructive" className="shrink-0 px-1.5 py-0 text-[10px]">
                  LOST
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        id: "stage",
        accessorKey: "_stageName",
        header: "Stage",
        size: 160,
        cell: ({ row }) => <Badge variant="outline">{row.original._stageName}</Badge>,
      },
      {
        id: "course",
        accessorFn: (row) => row.course?.name || "",
        header: "Course",
        size: 190,
        cell: ({ row }) => (
          <span className="truncate text-foreground/90">
            {row.original.course?.name || "—"}
          </span>
        ),
      },
      {
        id: "contact",
        accessorFn: (row) => row.contact_name || row.lead?.name || "",
        header: "Contact",
        size: 170,
        cell: ({ row }) => (
          <span className="truncate">
            {row.original.contact_name || row.original.lead?.name || "—"}
          </span>
        ),
      },
      {
        id: "value",
        accessorFn: (row) => Number(row.value || 0),
        header: "Value",
        size: 140,
        cell: ({ row }) => {
          const d = row.original;
          return (
            <span className="font-mono font-medium tabular-nums">
              {d.currency || "LKR"} {Number(d.value || 0).toLocaleString()}
            </span>
          );
        },
      },
      {
        id: "probability",
        accessorFn: (row) => Number(row.probability ?? 0),
        header: "Prob %",
        size: 90,
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {Number(row.original.probability ?? 0)}%
          </span>
        ),
      },
      {
        id: "expected_close",
        accessorKey: "expected_close",
        header: "Close Date",
        size: 120,
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {fmtShortDate(row.original.expected_close) || "—"}
          </span>
        ),
      },
      {
        id: "owner",
        accessorFn: (row) => row.assignee?.name || "",
        header: "Owner",
        size: 170,
        cell: ({ row }) => {
          const name = row.original.assignee?.name;
          if (!name) return <span className="text-muted-foreground">Unassigned</span>;
          return (
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-foreground">
                {initials(name)}
              </span>
              <span className="truncate">{name}</span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        enableResizing: false,
        size: 140,
        cell: ({ row }) => {
          const d = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              {canAdmit && d.status === "won" && !d.student_id && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-[11px]"
                  disabled={admittingId === d.id}
                  onClick={() => handleAdmit(d.id)}
                >
                  {admittingId === d.id ? "..." : "Admit"}
                </Button>
              )}
              {canUpdate && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  aria-label={`Edit ${d.title}`}
                  onClick={() => {
                    setEditingDeal(d);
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
                  className="size-7 text-red-600 hover:bg-red-500/10 hover:text-red-700"
                  aria-label={`Delete ${d.title}`}
                  onClick={() => handleDelete(d.id)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [canUpdate, canDelete, canAdmit, admittingId, handleAdmit, handleDelete],
  );

  const dealsTable = useReactTable({
    data: flatDeals,
    columns: dealTableColumns,
    state: { sorting: tableSorting },
    onSortingChange: setTableSorting,
    defaultColumn: { sortingFn: compareCells },
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  if (!canView) {
    return (
      <AccessDenied message="You need leads:view permission to access Pipelines." />
    );
  }

  return (
    <div className="-mx-3 -my-4 flex h-[calc(100vh-56px)] flex-col bg-background sm:-mx-5">
      {/* Clean neutral animated page heading (no rainbow hero, no stats cards) */}
      <div className="border-b border-border/70 bg-card px-4 py-3.5 sm:px-5">
        <PageHeader
          title={pipeline?.name || "Pipelines"}
          subtitle="Track admissions deals across customizable stages, filters, and views."
          icon={Kanban}
          iconBg="bg-muted border-border"
          iconColor="text-foreground"
          className="pb-0"
          badge={
            !loading && (
              <Badge variant="outline" className="font-medium tabular-nums">
                {flatDeals.length} deal{flatDeals.length !== 1 ? "s" : ""} · {columns.length} stage{columns.length !== 1 ? "s" : ""}
              </Badge>
            )
          }
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                className={cn(studioMotion.trigger, "h-9")}
                asChild
              >
                <Link href="/settings?tab=pipelines">
                  <span className={cn(studioMotion.gear, "inline-flex")}>
                    <Settings className="size-4" />
                  </span>
                  Pipeline Settings
                </Link>
              </Button>
              {canCreate && (
                <Button
                  size="sm"
                  className="h-9"
                  onClick={() => {
                    setEditingDeal(null);
                    setDefaultStageId(columns[0]?.id || "");
                    setModalOpen(true);
                  }}
                >
                  <Plus className="size-4" />
                  New Deal
                </Button>
              )}
            </>
          }
        />
      </div>

      {/* Clean single-row neutral toolbar (ERP /crm/deals style) */}
      <header
        style={{ "--i": 1 }}
        className={cn(
          studioMotion.in,
          "flex flex-wrap items-center gap-2 border-b border-border bg-card/80 px-4 py-2.5 sm:px-5",
        )}
      >
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("board")}
            title="Board view"
            className={cn(
              "flex size-7 items-center justify-center rounded-md transition-colors cursor-pointer",
              viewMode === "board"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Kanban className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            title="List view"
            className={cn(
              "flex size-7 items-center justify-center rounded-md transition-colors cursor-pointer",
              viewMode === "list"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <List className="size-4" />
          </button>
        </div>

        {/* Multi-pipeline switcher */}
        <Select value={pipelineId || pipeline?.id || ""} onValueChange={setPipelineId}>
          <SelectTrigger className="w-56 font-semibold">
            <SelectValue placeholder="Select pipeline" />
          </SelectTrigger>
          <SelectContent>
            {pipelines.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Search */}
        <div className="relative min-w-48 flex-1 max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search deals, course, contact..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Sort selector */}
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-48">
            <ArrowUpDown className="size-3.5 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Sort: Newest</SelectItem>
            <SelectItem value="oldest">Sort: Oldest</SelectItem>
            <SelectItem value="value_desc">Value: High → Low</SelectItem>
            <SelectItem value="value_asc">Value: Low → High</SelectItem>
            <SelectItem value="close_asc">Close Date: Soonest</SelectItem>
            <SelectItem value="prob_desc">Probability: High → Low</SelectItem>
            <SelectItem value="course_asc">Course: A → Z</SelectItem>
            <SelectItem value="title_asc">Title: A → Z</SelectItem>
          </SelectContent>
        </Select>

        {/* Advanced Filters toggle */}
        <Button
          size="sm"
          variant={showFilters || activeFilterCount > 0 ? "secondary" : "outline"}
          className="ml-auto h-10 rounded-xl px-4"
          onClick={() => setShowFilters((s) => !s)}
        >
          <SlidersHorizontal className="size-3.5" />
          Filters
          {activeFilterCount > 0 && (
            <Badge variant="default" className="ml-0.5 px-1.5 py-0 text-[10px] tabular-nums">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      </header>

      {/* Collapsible Advanced Filter Bar */}
      {showFilters && (
        <div className="animate-page-enter flex flex-wrap items-end gap-3 border-b border-border bg-muted/25 px-4 py-3.5">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">Course</span>
            <Select value={courseFilter} onValueChange={setCourseFilter}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All courses</SelectItem>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">Owner</span>
            <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All owners</SelectItem>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">Status</span>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="won">Won</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">Priority</span>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">Source</span>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="meta_ads">Meta Ads</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="telegram">Telegram</SelectItem>
                <SelectItem value="web_form">Web Form</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
                <SelectItem value="referral">Referral</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">Min / Max Value</span>
            <div className="flex items-center gap-2">
              <Input type="number" placeholder="Min" className="w-28" value={minVal} onChange={(e) => setMinVal(e.target.value)} />
              <Input type="number" placeholder="Max" className="w-28" value={maxVal} onChange={(e) => setMaxVal(e.target.value)} />
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">Close Date</span>
            <div className="flex items-center gap-2">
              <Input type="date" className="w-40" value={closeFrom} onChange={(e) => setCloseFrom(e.target.value)} />
              <Input type="date" className="w-40" value={closeTo} onChange={(e) => setCloseTo(e.target.value)} />
            </div>
          </div>
          {activeFilterCount > 0 && (
            <Button size="sm" variant="ghost" className="h-10 rounded-xl px-3 text-[13px]" onClick={clearFilters}>
              <X className="size-4" />
              Clear
            </Button>
          )}
        </div>
      )}

      {error && (
        <div className="mx-4 mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-[13px] text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Main workspace: Full-height wide horizontal board OR clean sortable list */}
      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : viewMode === "board" ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={({ active }) => {
            setActiveDeal(flatDeals.find((d) => d.id === active.id) || null);
          }}
          onDragCancel={() => setActiveDeal(null)}
          onDragEnd={({ active, over }) => {
            setActiveDeal(null);
            if (!over) return;
            if (columns.some((c) => c.id === over.id)) {
              setJustDroppedId(active.id);
              setTimeout(() => {
                setJustDroppedId((curr) => (curr === active.id ? null : curr));
              }, 380);
              moveDeal(active.id, over.id);
            }
          }}
        >
          <div className="flex-1 overflow-x-auto overflow-y-hidden px-4 pb-0 pt-3">
            <div className="flex h-full min-w-max items-start gap-2.5">
              {columns.map((stage, idx) => (
                <StageColumn
                  key={stage.id}
                  stage={stage}
                  index={idx}
                  onQuickAdd={(sid) => {
                    setEditingDeal(null);
                    setDefaultStageId(sid);
                    setModalOpen(true);
                  }}
                >
                  {(stage.items || []).map((deal) => (
                    <DraggableDeal
                      key={deal.id}
                      deal={deal}
                      justDropped={justDroppedId === deal.id}
                      canUpdate={canUpdate}
                      canDelete={canDelete}
                      canAdmit={canAdmit}
                      admittingId={admittingId}
                      onEdit={(d) => {
                        setEditingDeal(d);
                        setModalOpen(true);
                      }}
                      onDelete={handleDelete}
                      onAdmit={handleAdmit}
                    />
                  ))}
                </StageColumn>
              ))}

              {/* Inline quick + Add stage column */}
              {canUpdate && pipeline && (
                <form
                  onSubmit={handleAddStage}
                  style={{ "--i": Math.min(columns.length + 2, 10) }}
                  className={cn(
                    studioMotion.in,
                    "flex w-[260px] shrink-0 flex-col gap-2 rounded-lg border border-dashed border-border bg-muted/20 p-3",
                  )}
                >
                  <span className="text-xs font-semibold text-muted-foreground">
                    Add stage
                  </span>
                  <Input
                    className="h-9 bg-background"
                    placeholder="Stage name..."
                    value={newStageName}
                    onChange={(e) => setNewStageName(e.target.value)}
                  />
                  <Button type="submit" size="sm" variant="outline" disabled={addingStage || !newStageName.trim()}>
                    <Plus className="size-3.5" />
                    Add column
                  </Button>
                </form>
              )}
            </div>
          </div>

          {typeof document !== "undefined" &&
            createPortal(
              <DragOverlay dropAnimation={DROP_ANIMATION}>
                {activeDeal ? (
                  <div className="w-[300px] pointer-events-none">
                    <DealCard
                      deal={activeDeal}
                      canUpdate={false}
                      canDelete={false}
                      canAdmit={false}
                      isOverlay
                    />
                  </div>
                ) : null}
              </DragOverlay>,
              document.body,
            )}
        </DndContext>
      ) : (
        <div className="flex-1 overflow-hidden p-4">
          <DataTable
            table={dealsTable}
            columns={dealTableColumns}
            isLoading={loading}
            emptyMessage="No deals match your filters"
            density="comfortable"
            showPagination
            maxHeight="max-h-[calc(100vh-280px)]"
            onRowClick={
              canUpdate
                ? (deal) => {
                    setEditingDeal(deal);
                    setModalOpen(true);
                  }
                : undefined
            }
          />
        </div>
      )}

      <DealFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        deal={editingDeal}
        defaultPipelineId={pipeline?.id || pipelineId}
        defaultStageId={defaultStageId}
        pipelines={allPipelinesFull}
        token={token}
        users={users}
        leads={leads}
        courses={courses}
        onSaved={() => fetchBoard()}
      />
    </div>
  );
}
