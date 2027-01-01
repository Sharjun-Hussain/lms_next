"use client";

import {
  AlertTriangle,
  Loader2,
  Megaphone,
  Send,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { toast } from "sonner";
import studioMotion from "@/components/design/lms-motion.module.css";
import { Badge } from "@/components/ui/badge";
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

export function CampaignFormModal({
  open,
  onOpenChange,
  templates = [],
  token,
  onSaved,
}) {
  const nameId = useId();
  const subjId = useId();
  const searchId = useId();
  const bodyId = useId();

  const [name, setName] = useState("");
  const [channel, setChannel] = useState("sms");
  const [templateKey, setTemplateKey] = useState("custom");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("Hi {{name}}, ");
  const [audienceType, setAudienceType] = useState("leads");
  const [leadStatus, setLeadStatus] = useState("all");
  const [leadSource, setLeadSource] = useState("all");
  const [studentStatus, setStudentStatus] = useState("active");
  const [courseId, setCourseId] = useState("all");
  const [batchId, setBatchId] = useState("all");
  const [search, setSearch] = useState("");

  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [preview, setPreview] = useState({ total: 0, sample: [] });
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);

  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  useEffect(() => {
    if (!open || !token) return;
    Promise.all([
      api.get("/courses", auth()).catch(() => null),
      api.get("/batches", auth()).catch(() => null),
    ]).then(([cRes, bRes]) => {
      setCourses(cRes?.data?.data?.data || []);
      setBatches(bRes?.data?.data?.data || []);
    });
  }, [open, token, auth]);

  const buildFilter = useCallback(() => {
    if (audienceType === "students") {
      return {
        status: studentStatus,
        ...(courseId !== "all" ? { course_id: courseId } : {}),
        ...(batchId !== "all" ? { batch_id: batchId } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      };
    }
    return {
      status: leadStatus,
      source: leadSource,
      ...(search.trim() ? { search: search.trim() } : {}),
    };
  }, [audienceType, studentStatus, courseId, batchId, leadStatus, leadSource, search]);

  useEffect(() => {
    if (!open || !token) return;
    const t = setTimeout(async () => {
      setPreviewing(true);
      try {
        const res = await api.post(
          "/automations/campaigns/preview",
          {
            audience_type: audienceType,
            channel,
            audience_filter: buildFilter(),
          },
          auth(),
        );
        setPreview(res.data?.data || { total: 0, sample: [] });
      } catch {
        setPreview({ total: 0, sample: [] });
      } finally {
        setPreviewing(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [open, token, audienceType, channel, buildFilter, auth]);

  const channelTemplates = templates.filter((t) => t.channel === channel);
  const waMissingTemplate = channel === "whatsapp" && templateKey === "custom";

  const submit = async (sendNow) => {
    if (!name.trim()) {
      toast.error("Please enter a campaign name.");
      return;
    }
    if (waMissingTemplate) {
      toast.error("Select an approved WhatsApp template for bulk broadcasts.");
      return;
    }
    if (preview.total === 0) {
      toast.error("No reachable recipients match this filter.");
      return;
    }
    setSaving(true);
    try {
      await api.post(
        "/automations/campaigns",
        {
          name: name.trim(),
          channel,
          template_key: templateKey === "custom" ? null : templateKey,
          subject: channel === "email" ? subject.trim() : null,
          body: templateKey === "custom" ? body : null,
          audience_type: audienceType,
          audience_filter: buildFilter(),
          send_now: sendNow,
        },
        auth(),
      );
      toast.success(
        sendNow
          ? `Campaign launched to ${preview.total} recipient(s)!`
          : `Draft saved (${preview.total} recipients).`,
      );
      setName("");
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create campaign.");
    } finally {
      setSaving(false);
    }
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
                <Megaphone className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  New Bulk Campaign
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  Broadcast WhatsApp templates, SMS, or Brevo emails to filtered leads or students with safe throttling.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
          {/* Basics */}
          <div style={{ "--i": 1 }} className={cn(studioMotion.in, "grid grid-cols-1 items-end gap-3 sm:grid-cols-[1.5fr_1fr]")}>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor={nameId} className="whitespace-nowrap text-[13px]">Campaign Name *</Label>
              <Input id={nameId} placeholder="e.g. Jan-2027 Intake Reminder" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label className="whitespace-nowrap text-[13px]">Channel *</Label>
              <Select
                value={channel}
                onValueChange={(v) => {
                  setChannel(v);
                  setTemplateKey("custom");
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sms">SMS (Text.lk)</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp Template</SelectItem>
                  <SelectItem value="email">Email (Brevo / SMTP)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Audience Filter */}
          <div style={{ "--i": 2 }} className={cn(studioMotion.in, "flex flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Users className="size-4" />
                Target Audience
              </div>
              <Badge variant={preview.total > 0 ? "violet" : "slate"} className="tabular-nums">
                {previewing ? "Counting..." : `${preview.total} reachable`}
              </Badge>
            </div>

            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Audience</Label>
                <Select value={audienceType} onValueChange={setAudienceType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="leads">Leads</SelectItem>
                    <SelectItem value="students">Students</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {audienceType === "leads" ? (
                <>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px]">Lead Status</Label>
                    <Select value={leadStatus} onValueChange={setLeadStatus}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="new">New</SelectItem>
                        <SelectItem value="contacted">Contacted</SelectItem>
                        <SelectItem value="qualified">Qualified</SelectItem>
                        <SelectItem value="won">Won</SelectItem>
                        <SelectItem value="lost">Lost</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px]">Source</Label>
                    <Select value={leadSource} onValueChange={setLeadSource}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All sources</SelectItem>
                        <SelectItem value="meta_ads">Meta Ads</SelectItem>
                        <SelectItem value="whatsapp">WhatsApp</SelectItem>
                        <SelectItem value="web_form">Web Form</SelectItem>
                        <SelectItem value="referral">Referral</SelectItem>
                        <SelectItem value="manual">Manual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px]">Status</Label>
                    <Select value={studentStatus} onValueChange={setStudentStatus}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label className="whitespace-nowrap text-[13px]">Course</Label>
                    <Select value={courseId} onValueChange={setCourseId}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent searchable>
                        <SelectItem value="all">All courses</SelectItem>
                        {courses.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
              {audienceType === "students" && (
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[13px]">Batch</Label>
                  <Select value={batchId} onValueChange={setBatchId}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent searchable>
                      <SelectItem value="all">All batches</SelectItem>
                      {batches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className={cn("flex min-w-0 flex-col gap-1.5", audienceType === "leads" && "sm:col-span-2")}>
                <Label htmlFor={searchId} className="whitespace-nowrap text-[13px]">Search Narrowing (optional)</Label>
                <Input id={searchId} placeholder="Filter by name, phone, or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>

            {preview.sample?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {preview.sample.map((s) => (
                  <Badge key={`${s.entity_type}-${s.recipient}`} variant="outline" className="text-[11px] font-normal">
                    {s.name} · <span className="font-mono text-muted-foreground">{s.recipient}</span>
                  </Badge>
                ))}
                {preview.total > preview.sample.length && (
                  <Badge variant="slate" className="text-[11px]">
                    +{preview.total - preview.sample.length} more
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Message / Template */}
          <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-3")}>
            {waMissingTemplate && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>
                  Meta requires an <strong>approved WhatsApp Template</strong> for bulk broadcasts outside the 24h reply window. Create one in <strong>Inbox → Templates</strong> first.
                </span>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label className="text-[13px]">Message Template</Label>
              <Select value={templateKey} onValueChange={setTemplateKey}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">Custom text message</SelectItem>
                  {channelTemplates.map((tpl) => (
                    <SelectItem key={tpl.id} value={tpl.key}>
                      {tpl.name} ({tpl.key})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {channel === "email" && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={subjId} className="text-[13px]">Email Subject</Label>
                <Input id={subjId} placeholder="Upcoming intake update for {{name}}" value={subject} onChange={(e) => setSubject(e.target.value)} />
              </div>
            )}

            {templateKey === "custom" && channel !== "whatsapp" && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={bodyId} className="text-[13px]">
                  Message Body <span className="text-xs font-normal text-muted-foreground">(supports {"{{name}}"}, {"{{course}}"}, {"{{batch}}"})</span>
                </Label>
                <Textarea id={bodyId} rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="outline" disabled={saving || preview.total === 0} onClick={() => submit(false)}>
            Save Draft
          </Button>
          <Button type="button" disabled={saving || preview.total === 0 || waMissingTemplate} onClick={() => submit(true)}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            Launch Campaign ({preview.total})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

