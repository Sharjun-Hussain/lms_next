"use client";

import {
  Briefcase,
  GraduationCap,
  Loader2,
  Mail,
  Megaphone,
  Phone,
  User,
  UserPlus,
} from "lucide-react";
import { useEffect, useId, useState } from "react";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import { studioMotion } from "@/components/design/StudioPrimitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low", cls: "data-[active=true]:bg-slate-600 data-[active=true]:text-white" },
  { value: "medium", label: "Medium", cls: "data-[active=true]:bg-[#6a2ff0] data-[active=true]:text-white" },
  { value: "high", label: "High", cls: "data-[active=true]:bg-[#ff8a1a] data-[active=true]:text-white" },
  { value: "urgent", label: "Urgent", cls: "data-[active=true]:bg-red-600 data-[active=true]:text-white" },
];

export function ConvertToLeadModal({
  open,
  onOpenChange,
  conversation,
  token,
  users = [],
  courses = [],
  onConverted,
}) {
  const nameId = useId();
  const phoneId = useId();
  const emailId = useId();
  const courseId = useId();
  const campaignId = useId();
  const dealTitleId = useId();
  const dealValueId = useId();
  const notesId = useId();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    priority: "medium",
    status: "new",
    course_interest_text: "",
    campaign: "",
    assignee_id: "none",
    notes: "",
    copy_chat_notes: true,
    create_deal: false,
    deal_title: "",
    deal_value: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !conversation) return;
    setError("");
    const displayName = conversation.contact_name || conversation.contact || "";
    setForm({
      name: displayName,
      phone: conversation.contact || "",
      email: "",
      priority: conversation.priority || "medium",
      status: "new",
      course_interest_text: "",
      campaign: "",
      assignee_id: conversation.assignee_id || "none",
      notes: "",
      copy_chat_notes: true,
      create_deal: false,
      deal_title: displayName ? `${displayName} — Admission Inquiry` : "",
      deal_value: "",
    });
  }, [open, conversation]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!conversation) return;
    if (!form.name.trim()) {
      setError("Lead name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const matchedCourse = courses.find(
        (c) => String(c.title || c.name || "").toLowerCase() === form.course_interest_text.trim().toLowerCase(),
      );
      const res = await api.post(
        `/communications/conversations/${conversation.id}/convert-to-lead`,
        {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          source: conversation.channel === "telegram" ? "telegram" : "whatsapp",
          priority: form.priority,
          status: form.status,
          course_interest_id: matchedCourse?.id || null,
          course_interest_text: form.course_interest_text.trim() || null,
          campaign: form.campaign.trim() || null,
          assignee_id: form.assignee_id === "none" ? null : form.assignee_id,
          notes: form.notes.trim() || undefined,
          copy_chat_notes: form.copy_chat_notes,
          create_deal: form.create_deal,
          deal_title: form.create_deal ? form.deal_title.trim() || undefined : undefined,
          deal_value: form.create_deal ? Number(form.deal_value || 0) || 0 : undefined,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      onOpenChange(false);
      onConverted?.(res.data?.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not convert contact to lead.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl [&_[data-slot=dialog-close]]:text-white/90 [&_[data-slot=dialog-close]]:hover:bg-white/15 [&_[data-slot=dialog-close]]:hover:text-white">
        <div className={studioMotion.hero}>
          {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
            <span
              key={color}
              aria-hidden="true"
              className={studioMotion.slat}
              style={{ "--slat": color, "--i": i }}
            />
          ))}
          <DialogHeader className="relative p-5 text-left">
            <div className="flex items-center gap-3.5">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-sm">
                <UserPlus className="size-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-[17px] font-semibold text-white">
                  Convert to Lead
                </DialogTitle>
                <DialogDescription className="text-xs text-white/80">
                  Turn this {conversation?.channel || "WhatsApp"} contact into a tracked admissions lead.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className={studioMotion.triLine} />
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto p-5 flex flex-col gap-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}

            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "grid grid-cols-1 gap-3.5 sm:grid-cols-2 items-end")}>
              <StudioField label="Full Name *" htmlFor={nameId} className="min-w-0">
                <StudioIconInput
                  id={nameId}
                  icon={User}
                  placeholder="Contact full name"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                />
              </StudioField>
              <StudioField label="Phone / WhatsApp" htmlFor={phoneId} className="min-w-0">
                <StudioIconInput
                  id={phoneId}
                  icon={Phone}
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </StudioField>
              <StudioField label="Email (optional)" htmlFor={emailId} className="min-w-0">
                <StudioIconInput
                  id={emailId}
                  icon={Mail}
                  type="email"
                  placeholder="student@example.com"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
              </StudioField>
              <StudioField label="Course of Interest" htmlFor={courseId} className="min-w-0">
                <StudioIconInput
                  id={courseId}
                  icon={GraduationCap}
                  placeholder="e.g. Software Engineering"
                  value={form.course_interest_text}
                  onChange={(e) => setForm((p) => ({ ...p, course_interest_text: e.target.value }))}
                />
              </StudioField>
            </div>

            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "grid grid-cols-1 gap-3.5 sm:grid-cols-3 items-end")}>
              <StudioField label="Status" className="min-w-0">
                <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="contacted">Contacted</SelectItem>
                    <SelectItem value="qualified">Qualified</SelectItem>
                  </SelectContent>
                </Select>
              </StudioField>
              <StudioField label="Assignee" className="min-w-0">
                <Select value={form.assignee_id} onValueChange={(v) => setForm((p) => ({ ...p, assignee_id: v }))}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent searchable searchPlaceholder="Search counselor...">
                    <SelectItem value="none">Unassigned</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </StudioField>
              <StudioField label="Campaign" htmlFor={campaignId} className="min-w-0">
                <StudioIconInput
                  id={campaignId}
                  icon={Megaphone}
                  placeholder="e.g. Jan Intake"
                  value={form.campaign}
                  onChange={(e) => setForm((p) => ({ ...p, campaign: e.target.value }))}
                />
              </StudioField>
            </div>

            <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-1.5")}>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                Priority
              </span>
              <div className="grid grid-cols-4 gap-2">
                {PRIORITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    data-active={form.priority === opt.value}
                    onClick={() => setForm((p) => ({ ...p, priority: opt.value }))}
                    className={cn(
                      "rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                      "text-muted-foreground hover:border-[#6a2ff0]/40 hover:text-foreground",
                      opt.cls,
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ "--i": 4 }} className={cn(studioMotion.in, "flex flex-col gap-3 rounded-xl border border-border bg-muted/25 p-3.5")}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12.5px] font-semibold text-foreground">
                    Copy recent chat history to Lead timeline
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Attaches the last 12 messages &amp; internal notes as an Activity note.
                  </p>
                </div>
                <Switch
                  checked={form.copy_chat_notes}
                  onCheckedChange={(checked) => setForm((p) => ({ ...p, copy_chat_notes: checked }))}
                />
              </div>

              <div className="border-t border-border/60 pt-3 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Briefcase className="size-4 text-[#6a2ff0]" />
                    <div>
                      <div className="text-[12.5px] font-semibold text-foreground">
                        Also create a Deal in Pipeline
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Drops directly into your default pipeline&apos;s first stage.
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={form.create_deal}
                    onCheckedChange={(checked) => setForm((p) => ({ ...p, create_deal: checked }))}
                  />
                </div>
                {form.create_deal && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_160px] items-end">
                    <StudioField label="Deal Title" htmlFor={dealTitleId} className="min-w-0">
                      <StudioIconInput
                        id={dealTitleId}
                        value={form.deal_title}
                        onChange={(e) => setForm((p) => ({ ...p, deal_title: e.target.value }))}
                      />
                    </StudioField>
                    <StudioField label="Value (LKR)" htmlFor={dealValueId} className="min-w-0">
                      <StudioIconInput
                        id={dealValueId}
                        type="number"
                        min="0"
                        placeholder="0"
                        className="tabular-nums"
                        value={form.deal_value}
                        onChange={(e) => setForm((p) => ({ ...p, deal_value: e.target.value }))}
                      />
                    </StudioField>
                  </div>
                )}
              </div>
            </div>

            <div style={{ "--i": 5 }} className={cn(studioMotion.in)}>
              <StudioField label="Additional Notes" htmlFor={notesId}>
                <Textarea
                  id={notesId}
                  rows={2}
                  placeholder="Optional context for the assigned counselor..."
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </StudioField>
            </div>
          </div>

          <DialogFooter className="border-t border-border bg-card px-5 py-3.5">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
              Convert to Lead
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

