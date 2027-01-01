"use client";

import {
  Loader2,
  Megaphone,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { CampaignFormModal } from "@/components/automations/CampaignFormModal";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

const STATUS_BADGE = {
  draft: "slate",
  running: "violet",
  completed: "success",
  partial: "warning",
  failed: "destructive",
};

export function CampaignsPanel({ token, templates = [] }) {
  const { hasPermission } = usePermission();
  const confirm = useConfirm();
  const canCreate = hasPermission("automations:create");
  const canUpdate = hasPermission("automations:update");
  const canDelete = hasPermission("automations:delete");

  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.get("/automations/campaigns", auth());
      setCampaigns(res.data?.data?.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load campaigns.");
    } finally {
      setLoading(false);
    }
  }, [token, auth]);

  useEffect(() => {
    load();
  }, [load]);

  const sendNow = async (c) => {
    setBusyId(c.id);
    try {
      await api.post(`/automations/campaigns/${c.id}/send`, {}, auth());
      toast.success(`Launching "${c.name}"...`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not start campaign.");
    } finally {
      setBusyId(null);
    }
  };

  const retryFailed = async (c) => {
    setBusyId(c.id);
    try {
      await api.post(`/automations/campaigns/${c.id}/retry`, {}, auth());
      toast.success(`Retrying failed recipients in "${c.name}"...`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not retry campaign.");
    } finally {
      setBusyId(null);
    }
  };

  const removeCampaign = async (c) => {
    const ok = await confirm({
      title: `Delete "${c.name}"?`,
      description: "Campaign stats and recipient delivery logs will be permanently removed.",
      confirmLabel: "Delete campaign",
    });
    if (!ok) return;
    setBusyId(c.id);
    try {
      await api.delete(`/automations/campaigns/${c.id}`, auth());
      setCampaigns((prev) => prev.filter((item) => item.id !== c.id));
      toast.success("Campaign deleted.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete campaign.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <StudioSection
        index={5}
        title="Bulk Broadcast Campaigns"
        description="Send throttled WhatsApp templates, Text.lk SMS, or Brevo emails to filtered leads or students."
        icon={Megaphone}
        tone="orange"
        noPadding
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={load} disabled={loading}>
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            {canCreate && (
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="size-4" />
                New Campaign
              </Button>
            )}
          </div>
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Campaign</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead>Audience</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center">
                  <Loader2 className="mx-auto size-5 animate-spin text-[#6a2ff0]" />
                </TableCell>
              </TableRow>
            ) : campaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                  No bulk campaigns yet. Click &ldquo;New Campaign&rdquo; to broadcast to filtered leads or students.
                </TableCell>
              </TableRow>
            ) : (
              campaigns.map((c) => {
                const total = Math.max(1, Number(c.total_count || 0));
                const done = Number(c.sent_count || 0) + Number(c.failed_count || 0);
                const pct = Math.min(100, Math.round((done / total) * 100));
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{c.name}</span>
                        <span className="text-[11px] text-muted-foreground">
                          {c.template_key ? `Template: ${c.template_key}` : "Custom message"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="violet" className="uppercase text-[10px]">
                        {c.channel}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs capitalize tabular-nums">
                      {c.audience_type} · {c.total_count}
                    </TableCell>
                    <TableCell className="min-w-[160px]">
                      <div className="flex flex-col gap-1">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-[#6a2ff0] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] tabular-nums text-muted-foreground">
                          {c.sent_count} sent · {c.failed_count} failed
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE[c.status] || "slate"}>
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canUpdate && c.status === "draft" && (
                          <Button size="icon" variant="ghost" disabled={busyId === c.id} onClick={() => sendNow(c)} title="Send now">
                            <Send className="size-4 text-emerald-600" />
                          </Button>
                        )}
                        {canUpdate && Number(c.failed_count || 0) > 0 && c.status !== "running" && (
                          <Button size="icon" variant="ghost" disabled={busyId === c.id} onClick={() => retryFailed(c)} title="Retry failed">
                            <RotateCcw className="size-4 text-amber-600" />
                          </Button>
                        )}
                        {canDelete && c.status !== "running" && (
                          <Button size="icon" variant="ghost" disabled={busyId === c.id} onClick={() => removeCampaign(c)} title="Delete campaign">
                            <Trash2 className="size-4 text-red-500" />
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

      <CampaignFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        templates={templates}
        token={token}
        onSaved={load}
      />
    </>
  );
}

