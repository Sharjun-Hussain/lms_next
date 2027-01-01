"use client";

import { Loader2, Plus, Route, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import { StudioSection } from "@/components/design/StudioPrimitives";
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
import { usePermission } from "@/hooks/use-permission";
import api from "@/lib/axios";

export function AssignmentRulesPanel({ token, users = [] }) {
  const { hasPermission } = usePermission();
  const canEdit = hasPermission("leads:update");
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [rules, setRules] = useState([]);
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("source");
  const [sourceVal, setSourceVal] = useState("meta_ads");
  const [strategy, setStrategy] = useState("round_robin");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadRules = useCallback(async () => {
    if (!token) return;
    const res = await api.get("/assignment-rules", auth()).catch(() => ({ data: { data: { data: [] } } }));
    setRules(res.data?.data?.data || []);
  }, [token, auth]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const toggleUser = (id) => {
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
      await loadRules();
    } finally {
      setSaving(false);
    }
  };

  const removeRule = async (id) => {
    const ok = await confirm({
      title: "Delete routing rule?",
      description: "New leads will no longer match this assignment rule.",
      confirmLabel: "Delete rule",
    });
    if (!ok) return;
    await api.delete(`/assignment-rules/${id}`, auth());
    await loadRules();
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
                  onChange={(e) => setName(e.target.value)}
                />
              </StudioField>
              <StudioField label="Trigger">
                <Select value={trigger} onValueChange={setTrigger}>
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
                <Select value={strategy} onValueChange={setStrategy}>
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
                <Select value={sourceVal} onValueChange={setSourceVal}>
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

            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-medium">
                Select Counselors ({selectedUsers.length} selected)
              </span>
              <div className="flex flex-wrap gap-2">
                {users.length === 0 ? (
                  <span className="text-xs text-muted-foreground">No staff users loaded.</span>
                ) : (
                  users.map((u) => (
                    <label
                      key={u.id}
                      htmlFor={`rule-user-${u.id}`}
                      className="flex items-center gap-2 rounded-xl border border-border bg-muted/20 px-3 py-2 text-[13px] cursor-pointer hover:border-[#6a2ff0]/40"
                    >
                      <Checkbox
                        id={`rule-user-${u.id}`}
                        checked={selectedUsers.includes(u.id)}
                        onCheckedChange={() => toggleUser(u.id)}
                      />
                      <span>{u.name}</span>
                    </label>
                  ))
                )}
              </div>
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
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-[13px] text-muted-foreground">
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
                        ? users.find((u) => u.id === r.config.user_id)?.name || "1 user"
                        : "-"}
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
