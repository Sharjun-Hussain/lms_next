"use client";

import { Loader2, Plus, Trash2, Zap } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import studioMotion from "@/components/design/lms-motion.module.css";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const EMPTY_ACTION = (type = "send_whatsapp") => ({
  type,
  template_key: "",
  subject: "",
  body:
    type === "send_whatsapp"
      ? "Hi {{name}}, thanks for reaching out! Our admissions team will assist you shortly."
      : type === "send_sms"
        ? "Hi {{name}}, thank you for your inquiry. We will contact you shortly."
        : type === "create_task"
          ? "Follow up with {{name}} ({{phone}})"
          : "",
  due_hours: 24,
});

export function AutomationRuleModal({
  open,
  onOpenChange,
  rule = null,
  meta = { triggers: [], action_types: [], templates: [] },
  token,
  onSaved,
}) {
  const isEdit = Boolean(rule);
  const nameId = useId();
  const descId = useId();
  const coolId = useId();
  const prioId = useId();
  const kwId = useId();
  const startId = useId();
  const endId = useId();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [triggerEvent, setTriggerEvent] = useState("whatsapp.keyword");
  const [source, setSource] = useState("any");
  const [status, setStatus] = useState("any");
  const [stage, setStage] = useState("");
  const [keywords, setKeywords] = useState("fees, price, cost");
  const [matchMode, setMatchMode] = useState("contains");
  const [workStart, setWorkStart] = useState("9");
  const [workEnd, setWorkEnd] = useState("18");
  const [cooldown, setCooldown] = useState("60");
  const [priority, setPriority] = useState("100");
  const [isActive, setIsActive] = useState(true);
  const [actions, setActions] = useState([EMPTY_ACTION("send_whatsapp")]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (rule) {
      const c = rule.conditions || {};
      setName(rule.name || "");
      setDescription(rule.description || "");
      setTriggerEvent(rule.trigger_event || "whatsapp.keyword");
      setSource(c.source || "any");
      setStatus(c.status || "any");
      setStage(c.stage || "");
      setKeywords(Array.isArray(c.keywords) ? c.keywords.join(", ") : c.keywords || "");
      setMatchMode(c.match_mode === "exact" ? "exact" : "contains");
      setWorkStart(String(c.work_start_hour ?? 9));
      setWorkEnd(String(c.work_end_hour ?? 18));
      setCooldown(String(rule.cooldown_minutes ?? 0));
      setPriority(String(rule.priority ?? 100));
      setIsActive(rule.is_active !== false);
      setActions(
        Array.isArray(rule.actions) && rule.actions.length > 0
          ? rule.actions.map((a) => ({ ...EMPTY_ACTION(a.type), ...a }))
          : [EMPTY_ACTION("send_whatsapp")],
      );
    } else {
      setName("");
      setDescription("");
      setTriggerEvent("whatsapp.keyword");
      setSource("any");
      setStatus("any");
      setStage("");
      setKeywords("fees, price, cost");
      setMatchMode("contains");
      setWorkStart("9");
      setWorkEnd("18");
      setCooldown("60");
      setPriority("100");
      setIsActive(true);
      setActions([EMPTY_ACTION("send_whatsapp")]);
    }
  }, [open, rule]);

  const updateAction = (idx, patch) => {
    setActions((prev) =>
      prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)),
    );
  };

  const removeAction = (idx) => {
    setActions((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a rule name.");
      return;
    }
    setSaving(true);
    try {
      const conditions = {};
      if (triggerEvent.startsWith("lead.") && source !== "any") {
        conditions.source = source;
      }
      if (triggerEvent === "lead.status_changed" && status !== "any") {
        conditions.status = status;
      }
      if (triggerEvent === "deal.stage_changed" && stage.trim()) {
        conditions.stage = stage.trim();
      }
      if (triggerEvent === "whatsapp.keyword") {
        conditions.keywords = keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean);
        conditions.match_mode = matchMode;
      }
      if (triggerEvent === "whatsapp.after_hours") {
        conditions.work_start_hour = Number(workStart) || 9;
        conditions.work_end_hour = Number(workEnd) || 18;
      }

      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        trigger_event: triggerEvent,
        conditions,
        actions: actions.map((a) => ({
          type: a.type,
          ...(a.template_key ? { template_key: a.template_key } : {}),
          ...(a.subject ? { subject: a.subject } : {}),
          ...(a.body ? { body: a.body } : {}),
          ...(a.type === "create_task" ? { due_hours: Number(a.due_hours) || 24 } : {}),
        })),
        cooldown_minutes: Math.max(0, Number(cooldown) || 0),
        priority: Number(priority) || 100,
        is_active: isActive,
      };
      const headers = { Authorization: `Bearer ${token}` };
      if (isEdit) await api.put(`/automations/${rule.id}`, payload, { headers });
      else await api.post("/automations", payload, { headers });
      toast.success(isEdit ? "Automation rule updated." : "Automation rule created.");
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save automation rule.");
    } finally {
      setSaving(false);
    }
  };

  const templatesForChannel = (actionType) => {
    const ch =
      actionType === "send_whatsapp"
        ? "whatsapp"
        : actionType === "send_sms"
          ? "sms"
          : actionType === "send_email"
            ? "email"
            : null;
    if (!ch) return [];
    return (meta.templates || []).filter((t) => t.channel === ch);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
        <div className={cn(studioMotion.hero, "shrink-0")}>
          {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
            <span
              key={color}
              aria-hidden="true"
              className={studioMotion.slat}
              style={{ "--slat": color, "--i": i }}
            />
          ))}
          <DialogHeader className="relative p-5 text-left">
            <div className="flex items-center gap-3.5 pr-8">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
                <Zap className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  {isEdit ? `Edit "${rule.name}"` : "New Automation Rule"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  Auto-reply on WhatsApp, send SMS/Email alerts, create follow-up tasks, and notify staff.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
            {/* Basics */}
            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "grid grid-cols-1 items-end gap-3 sm:grid-cols-2")}>
              <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor={nameId} className="whitespace-nowrap text-[13px]">Rule Name *</Label>
                <Input id={nameId} required placeholder="e.g. Auto-reply fees inquiry on WhatsApp" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Trigger Event *</Label>
                <Select value={triggerEvent} onValueChange={setTriggerEvent}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent searchable emptyText="No matching triggers">
                    {(meta.triggers || []).map((t) => (
                      <SelectItem key={t.key} value={t.key}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 items-end gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={coolId} className="whitespace-nowrap text-[13px]">Cooldown (min)</Label>
                  <Input id={coolId} type="number" min="0" value={cooldown} onChange={(e) => setCooldown(e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={prioId} className="whitespace-nowrap text-[13px]">Priority</Label>
                  <Input id={prioId} type="number" min="1" value={priority} onChange={(e) => setPriority(e.target.value)} />
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor={descId} className="whitespace-nowrap text-[13px]">Description (optional)</Label>
                <Input id={descId} placeholder="Short note explaining when this runs..." value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
            </div>

            {/* Trigger-specific conditions */}
            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "flex flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4")}>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Conditions
              </div>
              {triggerEvent === "whatsapp.keyword" && (
                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_160px]">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={kwId} className="whitespace-nowrap text-[13px]">Keywords (comma-separated)</Label>
                    <Input id={kwId} placeholder="fees, price, batch, location" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px]">Match Mode</Label>
                    <Select value={matchMode} onValueChange={setMatchMode}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="contains">Contains</SelectItem>
                        <SelectItem value="exact">Exact match</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
              {triggerEvent === "whatsapp.after_hours" && (
                <div className="grid grid-cols-2 items-end gap-3">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={startId} className="whitespace-nowrap text-[13px]">Work Start Hour (0–23)</Label>
                    <Input id={startId} type="number" min="0" max="23" value={workStart} onChange={(e) => setWorkStart(e.target.value)} />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={endId} className="whitespace-nowrap text-[13px]">Work End Hour (0–23)</Label>
                    <Input id={endId} type="number" min="0" max="23" value={workEnd} onChange={(e) => setWorkEnd(e.target.value)} />
                  </div>
                </div>
              )}
              {triggerEvent.startsWith("lead.") && (
                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px]">Source Filter</Label>
                    <Select value={source} onValueChange={setSource}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any source</SelectItem>
                        <SelectItem value="meta_ads">Meta Ads</SelectItem>
                        <SelectItem value="whatsapp">WhatsApp</SelectItem>
                        <SelectItem value="web_form">Web Form</SelectItem>
                        <SelectItem value="referral">Referral</SelectItem>
                        <SelectItem value="manual">Manual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {triggerEvent === "lead.status_changed" && (
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <Label className="whitespace-nowrap text-[13px]">New Status Filter</Label>
                      <Select value={status} onValueChange={setStatus}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="any">Any status</SelectItem>
                          <SelectItem value="new">New</SelectItem>
                          <SelectItem value="contacted">Contacted</SelectItem>
                          <SelectItem value="qualified">Qualified</SelectItem>
                          <SelectItem value="won">Won</SelectItem>
                          <SelectItem value="lost">Lost</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              )}
              {triggerEvent === "deal.stage_changed" && (
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[13px]">Target Stage Name (blank = any stage)</Label>
                  <Input placeholder="e.g. Admission Approved" value={stage} onChange={(e) => setStage(e.target.value)} />
                </div>
              )}
              {!["whatsapp.keyword", "whatsapp.after_hours", "deal.stage_changed"].includes(triggerEvent) &&
                !triggerEvent.startsWith("lead.") && (
                  <p className="text-xs text-muted-foreground">
                    Runs whenever this event fires inside your institute (uses cooldown to prevent spam).
                  </p>
                )}
            </div>

            {/* Actions */}
            <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-3")}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Actions ({actions.length})
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Variables: <code>{"{{name}}"}</code>, <code>{"{{phone}}"}</code>, <code>{"{{course}}"}</code>, <code>{"{{stage}}"}</code>
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setActions((prev) => [...prev, EMPTY_ACTION("send_sms")])}
                >
                  <Plus className="size-3.5" />
                  Add Action
                </Button>
              </div>

              {actions.map((act, idx) => {
                const tpls = templatesForChannel(act.type);
                return (
                  <div
                    key={`${act.type}-${idx}`}
                    className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
                  >
                    <div className="flex items-center gap-2">
                      <Select
                        value={act.type}
                        onValueChange={(v) => updateAction(idx, EMPTY_ACTION(v))}
                      >
                        <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {(meta.action_types || []).map((at) => (
                            <SelectItem key={at.key} value={at.key}>{at.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {actions.length > 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => removeAction(idx)}
                          aria-label="Remove action"
                        >
                          <Trash2 className="size-4 text-red-500" />
                        </Button>
                      )}
                    </div>

                    {tpls.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <Label className="text-xs">Message Template (optional)</Label>
                        <Select
                          value={act.template_key || "custom"}
                          onValueChange={(v) => updateAction(idx, { template_key: v === "custom" ? "" : v })}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="custom">Custom text below</SelectItem>
                            {tpls.map((tpl) => (
                              <SelectItem key={tpl.id} value={tpl.key}>
                                {tpl.name} ({tpl.key})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {act.type === "send_email" && (
                      <Input
                        placeholder="Email subject (e.g. Thanks for contacting us, {{name}}!)"
                        value={act.subject || ""}
                        onChange={(e) => updateAction(idx, { subject: e.target.value })}
                      />
                    )}

                    {act.type === "create_task" && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Due in</span>
                        <Input
                          type="number"
                          min="0"
                          className="h-8 w-20 tabular-nums"
                          value={act.due_hours ?? 24}
                          onChange={(e) => updateAction(idx, { due_hours: e.target.value })}
                        />
                        <span>hours</span>
                      </div>
                    )}

                    {!act.template_key && (
                      <Textarea
                        rows={2}
                        placeholder="Message text or task description..."
                        value={act.body || ""}
                        onChange={(e) => updateAction(idx, { body: e.target.value })}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/20 px-3.5 py-2.5">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <span className="text-[13px] font-medium">Enable rule immediately</span>
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Rule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

