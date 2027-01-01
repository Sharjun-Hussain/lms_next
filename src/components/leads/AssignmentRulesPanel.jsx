"use client";

import { Loader2, Plus, Route, Search, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import api from "@/lib/axios";

export function AssignmentRulesPanel({ token, users = [] }) {
  const { hasPermission } = usePermission();
  const canEdit = hasPermission("leads:update");
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("source");
  const [sourceVal, setSourceVal] = useState("meta_ads");
  const [strategy, setStrategy] = useState("round_robin");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);

  const loadRules = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.get("/assignment-rules", auth());
      setRules(res.data?.data?.data || []);
    } catch (err) {
      setRules([]);
      toast.error(err.response?.data?.message || "Could not load assignment rules.");
    } finally {
      setLoading(false);
    }
  }, [token, auth]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const userMap = useMemo(() => {
    const map = new Map();
    for (const u of users) {
      if (u?.id) map.set(u.id, u);
    }
    return map;
  }, [users]);

  const availableUsers = useMemo(() => {
    const chosen = new Set(selectedUsers);
    return users
      .filter((u) => !chosen.has(u.id))
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  }, [users, selectedUsers]);

  const toggleUser = (id) => {
    setDirty(true);
    setSelectedUsers((prev) =>
      prev.includes(id) ? prev.filter((u) => u !== id) : [...prev, id],
    );
  };

  const createRule = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const config = {
        ...(trigger === "source" ? { source: sourceVal } : {}),
        ...(strategy === "round_robin"
          ? { assignee_ids: selectedUsers, last_index: -1 }
          : { user_id: selectedUsers[0] || null }),
      };
      await api.post(
        "/assignment-rules",
        { name: name.trim(), trigger, strategy, config, priority: rules.length * 10 + 10 },
        auth(),
      );
      setName("");
      setSelectedUsers([]);
      setDirty(false);
      toast.success("Assignment rule created.");
      await loadRules();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create assignment rule.");
    } finally {
      setSaving(false);
    }
  };

  const toggleRuleActive = async (rule) => {
    setTogglingId(rule.id);
    try {
      await api.put(
        `/assignment-rules/${rule.id}`,
        { is_active: !rule.is_active },
        auth(),
      );
      setRules((prev) =>
        prev.map((r) => (r.id === rule.id ? { ...r, is_active: !rule.is_active } : r)),
      );
      toast.success(`Rule "${rule.name}" ${rule.is_active ? "paused" : "activated"}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update rule status.");
    } finally {
      setTogglingId(null);
    }
  };

  const removeRule = async (id) => {
    const ok = await confirm({
      title: "Delete routing rule?",
      description: "New leads will no longer match this assignment rule.",
      confirmLabel: "Delete rule",
    });
    if (!ok) return;
    try {
      await api.delete(`/assignment-rules/${id}`, auth());
      toast.success("Assignment rule deleted.");
      await loadRules();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete assignment rule.");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {canEdit && (
        <StudioSection
          index={1}
          title="New Auto-Assignment Rule"
          description="Automatically route incoming Meta, WhatsApp, or Web Form leads to counselors."
          icon={Route}
          tone="violet"
        >
          <form onSubmit={createRule} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
              <StudioField label="Rule Name" required className="sm:col-span-2">
                <StudioIconInput
                  required
                  placeholder="e.g. Meta Ads Round-Robin"
                  value={name}
                  onChange={(e) => {
                    setDirty(true);
                    setName(e.target.value);
                  }}
                />
              </StudioField>
              <StudioField label="Trigger">
                <Select
                  value={trigger}
                  onValueChange={(v) => {
                    setDirty(true);
                    setTrigger(v);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="source">By source</SelectItem>
                    <SelectItem value="any">All leads</SelectItem>
                  </SelectContent>
                </Select>
              </StudioField>
              <StudioField label="Strategy">
                <Select
                  value={strategy}
                  onValueChange={(v) => {
                    setDirty(true);
                    setStrategy(v);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="round_robin">Round-robin</SelectItem>
                    <SelectItem value="specific">Specific person</SelectItem>
                  </SelectContent>
                </Select>
              </StudioField>
            </div>

            {trigger === "source" && (
              <StudioField label="Match Source" className="max-w-xs">
                <Select
                  value={sourceVal}
                  onValueChange={(v) => {
                    setDirty(true);
                    setSourceVal(v);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="meta_ads">Meta Ads</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="telegram">Telegram</SelectItem>
                    <SelectItem value="web_form">Web Form</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                  </SelectContent>
                </Select>
              </StudioField>
            )}

            <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-muted/20 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-foreground">
                  Counselors
                </span>
                <Badge variant="outline" className="shrink-0 tabular-nums text-[11px]">
                  {selectedUsers.length} selected
                </Badge>
              </div>
              <Select
                value=""
                onValueChange={(uid) => {
                  if (!uid) return;
                  if (strategy === "specific") {
                    setDirty(true);
                    setSelectedUsers([uid]);
                  } else if (!selectedUsers.includes(uid)) {
                    toggleUser(uid);
                  }
                }}
                disabled={availableUsers.length === 0}
              >
                <SelectTrigger className="bg-card dark:bg-[#222428]">
                  <div className="flex min-w-0 items-center gap-2">
                    <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <SelectValue
                      placeholder={
                        availableUsers.length > 0
                          ? "Search & add counselor..."
                          : "All staff users selected"
                      }
                    />
                  </div>
                </SelectTrigger>
                <SelectContent searchable emptyText="No matching staff users">
                  {availableUsers.map((u) => {
                    const roleText = (u.roles || []).map((r) => r.name).filter(Boolean).join(", ");
                    return (
                      <SelectItem
                        key={u.id}
                        value={u.id}
                        searchText={`${u.name || ""} ${u.email || ""} ${roleText}`}
                      >
                        <span className="flex min-w-0 items-center justify-between gap-2">
                          <span className="truncate font-medium">{u.name}</span>
                          {roleText && (
                            <span className="shrink-0 text-[10px] text-muted-foreground">
                              {roleText}
                            </span>
                          )}
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {selectedUsers.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  No counselors selected yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedUsers.map((uid) => {
                    const u = userMap.get(uid);
                    const label = u?.name || "Unknown user";
                    const initial = label.trim().charAt(0).toUpperCase();
                    return (
                      <Badge
                        key={uid}
                        variant="violet"
                        className="animate-in fade-in zoom-in-95 duration-150 gap-1.5 rounded-full py-1 pr-1.5 pl-1 text-xs font-medium"
                      >
                        <span
                          aria-hidden="true"
                          className="flex size-4 shrink-0 items-center justify-center rounded-full bg-[#6a2ff0]/15 text-[10px] font-semibold text-[#6a2ff0] dark:bg-[#a47bff]/25 dark:text-white"
                        >
                          {initial}
                        </span>
                        <span className="max-w-[180px] truncate">{label}</span>
                        <button
                          type="button"
                          onClick={() => toggleUser(uid)}
                          aria-label={`Remove ${label}`}
                          className="flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-black/15 dark:hover:bg-white/20"
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <Button type="submit" size="sm" disabled={saving || selectedUsers.length === 0}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                Save rule
              </Button>
            </div>
          </form>
        </StudioSection>
      )}

      <StudioSection
        index={2}
        title="Active Routing Rules"
        description="Evaluated in ascending priority order on every new unassigned lead."
        icon={Route}
        tone="orange"
        noPadding
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Priority</TableHead>
              <TableHead>Rule</TableHead>
              <TableHead>Trigger</TableHead>
              <TableHead>Strategy</TableHead>
              <TableHead>Pool</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center">
                  <Loader2 className="mx-auto size-5 animate-spin text-[#6a2ff0]" />
                </TableCell>
              </TableRow>
            ) : rules.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-[13px] text-muted-foreground">
                  No assignment rules yet — incoming leads stay unassigned until a rule is created.
                </TableCell>
              </TableRow>
            ) : (
              rules.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs tabular-nums">{r.priority}</TableCell>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell>
                    <Badge variant="violet">
                      {r.trigger}
                      {r.config?.source ? `: ${r.config.source}` : ""}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">{r.strategy}</TableCell>
                  <TableCell className="text-xs tabular-nums">
                    {r.strategy === "round_robin"
                      ? `${(r.config?.assignee_ids || []).length} counselor(s)`
                      : r.config?.user_id
                        ? userMap.get(r.config.user_id)?.name || "1 user"
                        : "-"}
                  </TableCell>
                  <TableCell>
                    {canEdit ? (
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={r.is_active !== false}
                          disabled={togglingId === r.id}
                          onCheckedChange={() => toggleRuleActive(r)}
                        />
                        <span className="text-xs text-muted-foreground">
                          {r.is_active !== false ? "Active" : "Paused"}
                        </span>
                      </div>
                    ) : (
                      <Badge variant={r.is_active !== false ? "success" : "slate"}>
                        {r.is_active !== false ? "Active" : "Paused"}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {canEdit && (
                      <Button size="icon" variant="ghost" onClick={() => removeRule(r.id)} aria-label="Delete rule">
                        <Trash2 className="size-4 text-red-500" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </StudioSection>
    </div>
  );
}
