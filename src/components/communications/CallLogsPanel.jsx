"use client";

import {
  Loader2,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  PhoneOutgoing,
  RefreshCw,
  Search,
  Trash2,
  Volume2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { toast } from "sonner";
import { StudioIconTile, StudioSection } from "@/components/design/StudioPrimitives";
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
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

const API_ORIGIN =
  (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1").replace(/\/api\/v1\/?$/, "");

function fmtDuration(sec) {
  const s = Math.max(0, Number(sec || 0));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

const STATUS_BADGE = {
  ringing: "info",
  accepted: "violet",
  completed: "success",
  missed: "destructive",
  rejected: "destructive",
  failed: "destructive",
};

export function CallLogsPanel({
  token,
  capabilities,
  onRefreshCapabilities,
  refreshingCaps,
  users = [],
  canUpdate = false,
  canDelete = false,
}) {
  const [calls, setCalls] = useState([]);
  const confirm = useConfirm();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [direction, setDirection] = useState("all");
  const [status, setStatus] = useState("all");
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteDraft, setNoteDraft] = useState("");

  const loadCalls = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ size: "50" });
      if (search.trim()) params.set("search", search.trim());
      if (direction !== "all") params.set("direction", direction);
      if (status !== "all") params.set("status", status);
      const res = await api.get(`/communications/calls?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCalls(res.data?.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, [token, search, direction, status]);

  useEffect(() => {
    loadCalls();
  }, [loadCalls]);

  const updateCall = async (id, patch) => {
    try {
      await api.patch(`/communications/calls/${id}`, patch, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEditingNoteId(null);
      toast.success("Call log updated.");
      loadCalls();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update call log.");
    }
  };

  const deleteCall = async (id) => {
    const ok = await confirm({
      title: "Delete call log?",
      description: "This call record and its reference will be removed permanently.",
      confirmLabel: "Delete call",
    });
    if (!ok) return;
    try {
      await api.delete(`/communications/calls/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Call log deleted.");
      loadCalls();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete call log.");
    }
  };

  const callingEnabled = Boolean(capabilities?.enabled);

  return (
    <div className="flex flex-col gap-4">
      {/* Meta Calling Capability Status Banner */}
      <StudioSection index={1} noPadding className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StudioIconTile
              icon={callingEnabled ? PhoneCall : PhoneOff}
              tone={callingEnabled ? "emerald" : "slate"}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[14px] font-semibold text-foreground">
                  WhatsApp Business Calling &amp; Recording
                </h3>
                <Badge variant={callingEnabled ? "success" : "slate"} className="text-[10px]">
                  {callingEnabled ? "Enabled in Meta" : capabilities?.status || "Disabled"}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {capabilities?.reason || "Check Meta Graph API status to enable or disable calling & recording for this WhatsApp number."}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={refreshingCaps}
            onClick={onRefreshCapabilities}
          >
            <RefreshCw className={cn("size-3.5", refreshingCaps && "animate-spin")} />
            Check Meta Status
          </Button>
        </div>
      </StudioSection>

      {/* Filters & Table */}
      <StudioSection index={2} noPadding>
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border p-3.5">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 pl-9 text-[13px]"
              placeholder="Search contact or call notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={direction} onValueChange={setDirection}>
            <SelectTrigger className="h-9 w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All directions</SelectItem>
              <SelectItem value="inbound">Inbound</SelectItem>
              <SelectItem value="outbound">Outbound</SelectItem>
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="missed">Missed</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="ringing">Ringing</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" variant="ghost" onClick={loadCalls}>
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
          </Button>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Contact</TableHead>
              <TableHead>Direction</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Recording</TableHead>
              <TableHead>Assigned</TableHead>
              <TableHead>Notes</TableHead>
              {canDelete && <TableHead className="text-right">Action</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={canDelete ? 8 : 7} className="py-10 text-center">
                  <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : calls.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canDelete ? 8 : 7} className="py-10 text-center text-[13px] text-muted-foreground">
                  {callingEnabled
                    ? "No WhatsApp calls recorded yet."
                    : "Calling is disabled in Meta for this number. Historical or webhook call records will appear here once enabled."}
                </TableCell>
              </TableRow>
            ) : (
              calls.map((c) => {
                const Icon =
                  c.status === "missed"
                    ? PhoneMissed
                    : c.direction === "inbound"
                      ? PhoneIncoming
                      : PhoneOutgoing;
                const audioSrc = c.recording_url
                  ? c.recording_url.startsWith("http")
                    ? c.recording_url
                    : `${API_ORIGIN}${c.recording_url}`
                  : null;
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="text-[13px] font-semibold">
                        {c.contact_name || c.lead?.name || c.contact}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">{c.contact}</div>
                      <div className="text-[10px] text-muted-foreground tabular-nums">
                        {new Date(c.created_at).toLocaleString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-xs capitalize">
                        <Icon className={cn("size-3.5", c.status === "missed" ? "text-red-500" : "text-emerald-600")} />
                        {c.direction}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE[c.status] || "slate"} className="capitalize text-[10px]">
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {fmtDuration(c.duration_seconds)}
                    </TableCell>
                    <TableCell className="min-w-[200px]">
                      {audioSrc ? (
                        <div className="flex items-center gap-1.5">
                          <Volume2 className="size-3.5 shrink-0 text-[#6a2ff0]" />
                          <audio controls preload="none" src={audioSrc} className="h-8 w-44">
                            <track kind="captions" />
                          </audio>
                        </div>
                      ) : c.recording_status === "pending" ? (
                        <Badge variant="info" className="text-[10px]">Processing...</Badge>
                      ) : c.recording_status === "failed" ? (
                        <Badge variant="destructive" className="text-[10px]">Download failed</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {canUpdate ? (
                        <Select
                          value={c.assigned_to || "none"}
                          onValueChange={(v) => updateCall(c.id, { assigned_to: v === "none" ? null : v })}
                        >
                          <SelectTrigger className="h-8 w-36 text-xs">
                            <SelectValue placeholder="Unassigned" />
                          </SelectTrigger>
                          <SelectContent searchable searchPlaceholder="Search teammate...">
                            <SelectItem value="none">Unassigned</SelectItem>
                            {users.map((u) => (
                              <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {c.assignee?.name || "Unassigned"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="min-w-[180px]">
                      {canUpdate && editingNoteId === c.id ? (
                        <div className="flex gap-1.5">
                          <Input
                            className="h-8 text-xs"
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Add note..."
                          />
                          <Button size="sm" className="h-8" onClick={() => updateCall(c.id, { notes: noteDraft })}>
                            Save
                          </Button>
                        </div>
                      ) : canUpdate ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(c.id);
                            setNoteDraft(c.notes || "");
                          }}
                          className="text-left text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          {c.notes || "+ Add note"}
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">{c.notes || "—"}</span>
                      )}
                    </TableCell>
                    {canDelete && (
                      <TableCell className="text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          title="Delete call log"
                          onClick={() => deleteCall(c.id)}
                        >
                          <Trash2 className="size-3.5 text-red-500" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </StudioSection>
    </div>
  );
}

