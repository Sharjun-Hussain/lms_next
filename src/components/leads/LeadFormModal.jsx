"use client";

import {
  Bot,
  Globe,
  GraduationCap,
  Loader2,
  Mail,
  Megaphone,
  MessageCircle,
  Phone,
  Share2,
  Sparkles,
  Tag,
  User,
  UserPlus,
  Users,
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
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const SOURCE_OPTIONS = [
  { value: "meta_ads", label: "Meta Ads", icon: Share2, tone: "text-blue-600" },
  { value: "whatsapp", label: "WhatsApp", icon: MessageCircle, tone: "text-emerald-600" },
  { value: "telegram", label: "Telegram", icon: Bot, tone: "text-sky-600" },
  { value: "web_form", label: "Web Form", icon: Globe, tone: "text-[#6a2ff0]" },
  { value: "manual", label: "Walk-in / Call", icon: User, tone: "text-slate-600 dark:text-slate-300" },
  { value: "referral", label: "Referral", icon: Users, tone: "text-[#ef2fb8]" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low", ring: "data-[active=true]:bg-slate-600 data-[active=true]:text-white" },
  { value: "medium", label: "Medium", ring: "data-[active=true]:bg-[#6a2ff0] data-[active=true]:text-white" },
  { value: "high", label: "High", ring: "data-[active=true]:bg-[#ff8a1a] data-[active=true]:text-white" },
  { value: "urgent", label: "Urgent", ring: "data-[active=true]:bg-red-600 data-[active=true]:text-white" },
];

const EMPTY = {
  name: "",
  email: "",
  phone: "",
  source: "meta_ads",
  priority: "medium",
  status: "new",
  course_interest_text: "",
  campaign: "",
  assignee_id: "auto",
  notes: "",
  utm_source: "",
  utm_medium: "",
  utm_campaign: "",
  send_welcome: false,
  welcome_channel: "whatsapp",
};

/**
 * Super-advanced animated Create / Edit Lead modal with tri-slat CoDesk
 * header, icon-prefixed inputs, source card selector, priority pills,
 * counselor assignment, UTM attribution, and optional welcome send.
 */
export function LeadFormModal({
  open,
  onOpenChange,
  lead = null,
  token,
  users = [],
  courses = [],
  onSaved,
}) {
  const isEdit = Boolean(lead);
  const nameId = useId();
  const phoneId = useId();
  const emailId = useId();
  const courseId = useId();
  const campaignId = useId();
  const notesId = useId();
  const welcomeId = useId();
  const coursesListId = useId();

  const [form, setForm] = useState(EMPTY);
  const [showUtm, setShowUtm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (lead) {
      setForm({
        name: lead.name || "",
        email: lead.email || "",
        phone: lead.phone || "",
        source: lead.source || "manual",
        priority: lead.priority || "medium",
        status: lead.status || "new",
        course_interest_text: lead.course_interest_text || "",
        campaign: lead.campaign || "",
        assignee_id: lead.assignee_id || "auto",
        notes: lead.custom_fields?.notes || "",
        utm_source: lead.utm?.utm_source || "",
        utm_medium: lead.utm?.utm_medium || "",
        utm_campaign: lead.utm?.utm_campaign || "",
        send_welcome: false,
        welcome_channel: "whatsapp",
      });
      setShowUtm(Boolean(lead.utm?.utm_source || lead.utm?.utm_campaign));
    } else {
      setForm(EMPTY);
      setShowUtm(false);
    }
  }, [open, lead]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Lead name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const utm = {
        ...(form.utm_source.trim() ? { utm_source: form.utm_source.trim() } : {}),
        ...(form.utm_medium.trim() ? { utm_medium: form.utm_medium.trim() } : {}),
        ...(form.utm_campaign.trim() ? { utm_campaign: form.utm_campaign.trim() } : {}),
      };
      const payload = {
        name: form.name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        source: form.source,
        priority: form.priority,
        status: form.status,
        course_interest_text: form.course_interest_text.trim() || null,
        campaign: form.campaign.trim() || null,
        assignee_id: form.assignee_id === "auto" ? null : form.assignee_id,
        utm: Object.keys(utm).length ? utm : null,
        ...(isEdit
          ? { custom_fields: { ...(lead.custom_fields || {}), ...(form.notes.trim() ? { notes: form.notes.trim() } : {}) } }
          : {
              notes: form.notes.trim() || undefined,
              send_welcome: form.send_welcome,
              welcome_channel: form.welcome_channel,
            }),
      };

      const headers = { Authorization: `Bearer ${token}` };
      const res = isEdit
        ? await api.put(`/leads/${lead.id}`, payload, { headers })
        : await api.post("/leads", payload, { headers });

      onOpenChange(false);
      if (onSaved) onSaved(res.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save lead.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-2xl">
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
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20">
                <UserPlus className="size-5" />
              </span>
              <div>
                <DialogTitle className="text-lg font-semibold text-white">
                  {isEdit ? `Edit ${lead.name}` : "Create New Lead"}
                </DialogTitle>
                <DialogDescription className="text-[13px] text-[#cbc6df]">
                  {isEdit
                    ? "Update contact details, attribution, priority, or counselor."
                    : "Capture a lead with smart attribution, priority, and auto-assignment."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={studioMotion.triLine} />

        <form
          onSubmit={submit}
          className="flex max-h-[72vh] flex-col gap-5 overflow-y-auto p-5 sm:p-6"
        >
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Section 1: Identity */}
          <div style={{ "--i": 1 }} className={cn(studioMotion.in, "flex flex-col gap-3.5")}>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              1 · Contact Identity
            </div>
            <StudioField label="Full Name" required>
              <StudioIconInput
                id={nameId}
                icon={User}
                required
                placeholder="e.g. Kamal Perera"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </StudioField>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <StudioField label="Phone / WhatsApp" hint="Preferred for WA">
                <StudioIconInput
                  id={phoneId}
                  icon={Phone}
                  placeholder="+94 77 123 4567"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </StudioField>
              <StudioField label="Email Address">
                <StudioIconInput
                  id={emailId}
                  icon={Mail}
                  type="email"
                  placeholder="kamal@example.lk"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
              </StudioField>
            </div>
          </div>

          {/* Section 2: Source Icon Cards */}
          <div style={{ "--i": 2 }} className={cn(studioMotion.in, "flex flex-col gap-3")}>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              2 · Lead Source
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SOURCE_OPTIONS.map((opt) => {
                const active = form.source === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, source: opt.value }))}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition-all duration-200 cursor-pointer",
                      active
                        ? "border-[#6a2ff0] bg-[#6a2ff0]/10 text-[#6a2ff0] shadow-xs dark:border-[#a47bff] dark:bg-[#a47bff]/15 dark:text-[#c3a6ff]"
                        : "border-border bg-muted/20 text-foreground hover:border-[#6a2ff0]/40 hover:bg-muted/50",
                    )}
                  >
                    <opt.icon className={cn("size-4 shrink-0", active ? "text-current" : opt.tone)} />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Priority + Course + Campaign + Assign */}
          <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-3.5")}>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              3 · Qualification & Routing
            </div>

            <StudioField label="Priority">
              <div className="grid grid-cols-4 gap-2">
                {PRIORITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    data-active={form.priority === opt.value}
                    onClick={() => setForm((p) => ({ ...p, priority: opt.value }))}
                    className={cn(
                      "h-9 rounded-xl border border-border bg-muted/25 text-[13px] font-medium text-foreground transition-all duration-200 cursor-pointer hover:border-[#6a2ff0]/40",
                      opt.ring,
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </StudioField>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <StudioField label="Course / Program Interest">
                <StudioIconInput
                  id={courseId}
                  icon={GraduationCap}
                  list={coursesListId}
                  placeholder="e.g. Diploma in IT"
                  value={form.course_interest_text}
                  onChange={(e) => setForm((p) => ({ ...p, course_interest_text: e.target.value }))}
                />
                {courses.length > 0 && (
                  <datalist id={coursesListId}>
                    {courses.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                )}
              </StudioField>

              <StudioField label="Campaign Name">
                <StudioIconInput
                  id={campaignId}
                  icon={Megaphone}
                  placeholder="e.g. FB-Jan-2027-Intake"
                  value={form.campaign}
                  onChange={(e) => setForm((p) => ({ ...p, campaign: e.target.value }))}
                />
              </StudioField>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <StudioField label="Assign Counselor">
                <Select
                  value={form.assignee_id}
                  onValueChange={(v) => setForm((p) => ({ ...p, assignee_id: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Auto-assign via rules" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">
                      Auto-assign (assignment rules)
                    </SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </StudioField>

              <StudioField label="Initial Stage">
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}
                >
                  <SelectTrigger>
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
              </StudioField>
            </div>

            <button
              type="button"
              onClick={() => setShowUtm((s) => !s)}
              className="flex w-fit items-center gap-1.5 text-xs font-medium text-[#6a2ff0] hover:underline dark:text-[#c3a6ff] cursor-pointer"
            >
              <Tag className="size-3.5" />
              {showUtm ? "Hide UTM tracking tags" : "Add UTM tracking tags"}
            </button>

            {showUtm && (
              <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-dashed border-border bg-muted/20 p-3 sm:grid-cols-3 animate-page-enter">
                <StudioIconInput
                  placeholder="utm_source"
                  value={form.utm_source}
                  onChange={(e) => setForm((p) => ({ ...p, utm_source: e.target.value }))}
                />
                <StudioIconInput
                  placeholder="utm_medium"
                  value={form.utm_medium}
                  onChange={(e) => setForm((p) => ({ ...p, utm_medium: e.target.value }))}
                />
                <StudioIconInput
                  placeholder="utm_campaign"
                  value={form.utm_campaign}
                  onChange={(e) => setForm((p) => ({ ...p, utm_campaign: e.target.value }))}
                />
              </div>
            )}

            <StudioField label="Notes / Inquiry Context">
              <Textarea
                id={notesId}
                rows={2}
                placeholder="Batch preference, questions asked, budget, or follow-up notes..."
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </StudioField>
          </div>

          {!isEdit && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#6a2ff0]/20 bg-[#6a2ff0]/[0.04] p-3.5">
              <div className="flex items-center gap-2.5">
                <Switch
                  id={welcomeId}
                  checked={form.send_welcome}
                  onCheckedChange={(checked) => setForm((p) => ({ ...p, send_welcome: checked }))}
                />
                <label htmlFor={welcomeId} className="text-[13px] font-medium cursor-pointer flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-[#6a2ff0]" />
                  Send instant welcome message
                </label>
              </div>
              {form.send_welcome && (
                <Select
                  value={form.welcome_channel}
                  onValueChange={(v) => setForm((p) => ({ ...p, welcome_channel: v }))}
                >
                  <SelectTrigger className="w-36 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="sms">SMS</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          <DialogFooter className="border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save changes" : "Create lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
