"use client";

import {
  Banknote,
  Briefcase,
  Building,
  Calendar,
  Loader2,
  Mail,
  Phone,
  User,
} from "lucide-react";
import { useEffect, useId, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const EMPTY = {
  title: "",
  pipeline_id: "",
  stage_id: "",
  lead_id: "none",
  course_id: "none",
  value: "",
  currency: "LKR",
  probability: "25",
  priority: "medium",
  status: "open",
  source: "manual",
  assignee_id: "auto",
  expected_close: "",
  organization: "",
  contact_name: "",
  contact_phone: "",
  contact_email: "",
  tags_text: "",
  lost_reason: "",
  notes: "",
};

/**
 * Wide, animated Create / Edit Deal dialog matching LeadFormModal's CoDesk
 * sweeping hero headline with pinned header/footer and full advanced CRM fields.
 */
export function DealFormModal({
  open,
  onOpenChange,
  deal = null,
  defaultPipelineId = "",
  defaultStageId = "",
  pipelines = [],
  token,
  users = [],
  leads = [],
  courses = [],
  onSaved,
}) {
  const isEdit = Boolean(deal);
  const titleId = useId();
  const valueId = useId();
  const probId = useId();
  const closeId = useId();
  const orgId = useId();
  const contactNameId = useId();
  const contactPhoneId = useId();
  const contactEmailId = useId();
  const tagsId = useId();
  const lostId = useId();
  const notesId = useId();

  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (deal) {
      setForm({
        title: deal.title || "",
        pipeline_id: deal.pipeline_id || defaultPipelineId || "",
        stage_id: deal.stage_id || defaultStageId || "",
        lead_id: deal.lead_id || "none",
        course_id: deal.course_id || "none",
        value: deal.value !== undefined ? String(deal.value) : "",
        currency: deal.currency || "LKR",
        probability: String(deal.probability ?? 25),
        priority: deal.priority || "medium",
        status: deal.status || "open",
        source: deal.source || "manual",
        assignee_id: deal.assignee_id || "auto",
        expected_close: deal.expected_close ? String(deal.expected_close).slice(0, 10) : "",
        organization: deal.organization || "",
        contact_name: deal.contact_name || deal.lead?.name || "",
        contact_phone: deal.contact_phone || deal.lead?.phone || "",
        contact_email: deal.contact_email || deal.lead?.email || "",
        tags_text: Array.isArray(deal.tags) ? deal.tags.join(", ") : "",
        lost_reason: deal.lost_reason || "",
        notes: deal.notes || "",
      });
    } else {
      const pipe = pipelines.find((p) => p.id === defaultPipelineId) || pipelines[0];
      const st = pipe?.stages?.find((s) => s.id === defaultStageId) || pipe?.stages?.[0];
      setForm({
        ...EMPTY,
        pipeline_id: pipe?.id || "",
        stage_id: st?.id || "",
        probability: String(st?.probability ?? 25),
      });
    }
  }, [open, deal, defaultPipelineId, defaultStageId, pipelines]);

  const activePipeline = pipelines.find((p) => p.id === form.pipeline_id) || pipelines[0];
  const stages = activePipeline?.stages || [];

  const handlePipelineChange = (pid) => {
    const nextPipe = pipelines.find((p) => p.id === pid);
    const firstStage = nextPipe?.stages?.[0];
    setForm((p) => ({
      ...p,
      pipeline_id: pid,
      stage_id: firstStage?.id || "",
      probability: String(firstStage?.probability ?? p.probability),
      status: firstStage?.stage_type || "open",
    }));
  };

  const handleStageChange = (sid) => {
    const st = stages.find((s) => s.id === sid);
    setForm((p) => ({
      ...p,
      stage_id: sid,
      probability: st ? String(st.probability) : p.probability,
      status: st?.stage_type || p.status,
    }));
  };

  const handleLeadChange = (leadId) => {
    if (leadId === "none") {
      setForm((p) => ({ ...p, lead_id: "none" }));
      return;
    }
    const lead = leads.find((l) => l.id === leadId);
    setForm((p) => ({
      ...p,
      lead_id: leadId,
      contact_name: p.contact_name || lead?.name || "",
      contact_phone: p.contact_phone || lead?.phone || "",
      contact_email: p.contact_email || lead?.email || "",
      source: lead?.source || p.source,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Deal title is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const tags = form.tags_text
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: form.title.trim(),
        pipeline_id: form.pipeline_id || null,
        stage_id: form.stage_id || null,
        lead_id: form.lead_id === "none" ? null : form.lead_id,
        course_id: form.course_id === "none" ? null : form.course_id,
        value: Number(form.value) || 0,
        currency: form.currency || "LKR",
        probability: Math.max(0, Math.min(100, parseInt(form.probability, 10) || 0)),
        priority: form.priority,
        status: form.status,
        source: form.source || null,
        assignee_id: form.assignee_id === "auto" ? null : form.assignee_id,
        expected_close: form.expected_close || null,
        organization: form.organization.trim() || null,
        contact_name: form.contact_name.trim() || null,
        contact_phone: form.contact_phone.trim() || null,
        contact_email: form.contact_email.trim() || null,
        tags: tags.length ? tags : null,
        lost_reason: form.status === "lost" ? form.lost_reason.trim() || null : null,
        notes: form.notes.trim() || null,
      };
      const headers = { Authorization: `Bearer ${token}` };
      const res = isEdit
        ? await api.put(`/deals/${deal.id}`, payload, { headers })
        : await api.post("/deals", payload, { headers });

      onOpenChange(false);
      if (onSaved) onSaved(res.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save deal.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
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
                <Briefcase className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  {isEdit ? `Edit ${deal.title}` : "Create New Deal"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  {isEdit
                    ? "Update deal value, stage, course, contact, or attribution details."
                    : "Add an admissions opportunity with pipeline stage, course, value, and attribution."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-2">
          {error && (
            <div className="md:col-span-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-[13px] text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Left column: Deal & pipeline info */}
          <div style={{ "--i": 1 }} className={cn(studioMotion.in, "flex flex-col gap-3.5")}>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Deal Information
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={titleId} className="text-[13px]">Title *</Label>
              <Input
                id={titleId}
                required
                placeholder="e.g. Kamal Perera — Diploma in IT"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Pipeline</Label>
                <Select value={form.pipeline_id} onValueChange={handlePipelineChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pipeline" />
                  </SelectTrigger>
                  <SelectContent>
                    {pipelines.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Stage</Label>
                <Select value={form.stage_id} onValueChange={handleStageChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Stage" />
                  </SelectTrigger>
                  <SelectContent>
                    {stages.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-[1fr_92px] gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={valueId} className="text-[13px]">Value</Label>
                <div className="relative flex items-center">
                  <Banknote className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={valueId}
                    type="number"
                    min="0"
                    step="0.01"
                    className="pl-9 tabular-nums"
                    placeholder="85000"
                    value={form.value}
                    onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Currency</Label>
                <Select value={form.currency} onValueChange={(v) => setForm((p) => ({ ...p, currency: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LKR">LKR</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 items-end gap-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={probId} className="whitespace-nowrap text-[13px]">Probability %</Label>
                <Input
                  id={probId}
                  type="number"
                  min="0"
                  max="100"
                  className="tabular-nums"
                  value={form.probability}
                  onChange={(e) => setForm((p) => ({ ...p, probability: e.target.value }))}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm((p) => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="won">Won</SelectItem>
                    <SelectItem value="lost">Lost</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 items-end gap-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Course / Program</Label>
                <Select value={form.course_id} onValueChange={(v) => setForm((p) => ({ ...p, course_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Course" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unspecified</SelectItem>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={closeId} className="text-[13px]">Expected Close</Label>
                <div className="relative flex items-center">
                  <Calendar className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={closeId}
                    type="date"
                    className="pl-9"
                    value={form.expected_close}
                    onChange={(e) => setForm((p) => ({ ...p, expected_close: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            {form.status === "lost" && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={lostId} className="text-[13px]">Lost Reason</Label>
                <Input
                  id={lostId}
                  placeholder="Fee too high, joined competitor, deferred..."
                  value={form.lost_reason}
                  onChange={(e) => setForm((p) => ({ ...p, lost_reason: e.target.value }))}
                />
              </div>
            )}
          </div>

          {/* Right column: Contact, attribution, owner, notes */}
          <div style={{ "--i": 2 }} className={cn(studioMotion.in, "flex flex-col gap-3.5 md:border-l md:border-border md:pl-5")}>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Contact & Attribution
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-[13px]">Linked Lead</Label>
              <Select value={form.lead_id} onValueChange={handleLeadChange}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No linked lead</SelectItem>
                  {leads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={contactNameId} className="text-[13px]">Contact Person</Label>
                <div className="relative flex items-center">
                  <User className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={contactNameId}
                    className="pl-9"
                    value={form.contact_name}
                    onChange={(e) => setForm((p) => ({ ...p, contact_name: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={orgId} className="text-[13px]">School / Company</Label>
                <div className="relative flex items-center">
                  <Building className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={orgId}
                    className="pl-9"
                    value={form.organization}
                    onChange={(e) => setForm((p) => ({ ...p, organization: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={contactPhoneId} className="text-[13px]">Phone / WA</Label>
                <div className="relative flex items-center">
                  <Phone className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={contactPhoneId}
                    className="pl-9"
                    value={form.contact_phone}
                    onChange={(e) => setForm((p) => ({ ...p, contact_phone: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={contactEmailId} className="text-[13px]">Email</Label>
                <div className="relative flex items-center">
                  <Mail className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={contactEmailId}
                    type="email"
                    className="pl-9"
                    value={form.contact_email}
                    onChange={(e) => setForm((p) => ({ ...p, contact_email: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Owner</Label>
                <Select value={form.assignee_id} onValueChange={(v) => setForm((p) => ({ ...p, assignee_id: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Current user</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Source</Label>
                <Select value={form.source} onValueChange={(v) => setForm((p) => ({ ...p, source: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual</SelectItem>
                    <SelectItem value="meta_ads">Meta Ads</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="telegram">Telegram</SelectItem>
                    <SelectItem value="web_form">Web Form</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={tagsId} className="text-[13px]">Labels / Tags (comma-separated)</Label>
              <Input
                id={tagsId}
                placeholder="scholarship, evening-batch, hot"
                value={form.tags_text}
                onChange={(e) => setForm((p) => ({ ...p, tags_text: e.target.value }))}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={notesId} className="text-[13px]">Notes</Label>
              <Textarea
                id={notesId}
                rows={2}
                placeholder="Context, fee plan quotes, or next steps..."
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save changes" : "Create deal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
