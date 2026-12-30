"use client";

import {
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Send,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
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

const CHANNEL_META = {
  whatsapp: {
    label: "WhatsApp",
    icon: MessageCircle,
    placeholder: "e.g. 94771234567",
    hint: "Use E.164 digits without + (e.g., 94771234567).",
    bubble: "bg-emerald-600 text-white",
  },
  email: {
    label: "Email",
    icon: Mail,
    placeholder: "e.g. student@example.com",
    hint: "Uses SMTP settings from Settings → Email & SMS.",
    bubble: "bg-card text-foreground border border-border",
  },
  sms: {
    label: "SMS",
    icon: Smartphone,
    placeholder: "e.g. 94771234567",
    hint: "Dispatched via Text.lk SMS gateway.",
    bubble: "bg-sky-600 text-white",
  },
  telegram: {
    label: "Telegram",
    icon: MessageSquare,
    placeholder: "e.g. 123456789 (chat_id)",
    hint: "Recipient numeric Telegram chat_id.",
    bubble: "bg-blue-600 text-white",
  },
};

function extractVariables(text) {
  const found = new Set();
  const matches = String(text || "").matchAll(/\{\{\s*(\w+)\s*\}\}/g);
  for (const m of matches) {
    if (m[1]) found.add(m[1]);
  }
  return Array.from(found);
}

function renderPreview(text, vars) {
  return String(text || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, key) => {
    const val = vars?.[key];
    return val !== undefined && val !== null && String(val).trim() !== ""
      ? String(val)
      : `{{${key}}}`;
  });
}

/**
 * Wide CoDesk-animated Compose / Broadcast message modal supporting
 * single send or multi-recipient broadcast, lead/student quick-fill,
 * template variable auto-detection, and live rendered preview.
 */
export function ComposeMessageModal({
  open,
  onOpenChange,
  token,
  templates = [],
  leads = [],
  students = [],
  channelStatus = null,
  initialChannel = "whatsapp",
  initialTemplateKey = "none",
  initialTo = "",
  onSent,
}) {
  const toId = useId();
  const bulkId = useId();
  const subjectId = useId();
  const bodyId = useId();

  const [mode, setMode] = useState("single"); // single | broadcast
  const [channel, setChannel] = useState(initialChannel);
  const [to, setTo] = useState("");
  const [bulkRecipients, setBulkRecipients] = useState("");
  const [quickPick, setQuickPick] = useState("none");
  const [templateKey, setTemplateKey] = useState(initialTemplateKey);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [variables, setVariables] = useState({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [resultSummary, setResultSummary] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError("");
    setResultSummary(null);
    setChannel(initialChannel || "whatsapp");
    setTemplateKey(initialTemplateKey || "none");
    if (initialTo) setTo(initialTo);
    if (initialTemplateKey && initialTemplateKey !== "none") {
      const tpl = templates.find(
        (t) =>
          t.key === initialTemplateKey &&
          t.channel === (initialChannel || "whatsapp"),
      );
      if (tpl) {
        setSubject(tpl.subject || "");
        setBody(tpl.body || "");
      }
    }
  }, [open, initialChannel, initialTemplateKey, initialTo, templates]);

  const channelTemplates = useMemo(
    () =>
      templates.filter((t) => t.channel === channel && t.is_active !== false),
    [templates, channel],
  );

  const selectedTemplate = useMemo(
    () =>
      templateKey !== "none"
        ? channelTemplates.find((t) => t.key === templateKey) || null
        : null,
    [channelTemplates, templateKey],
  );

  const detectedVars = useMemo(
    () =>
      Array.from(
        new Set([...extractVariables(subject), ...extractVariables(body)]),
      ),
    [subject, body],
  );

  const previewSubject = useMemo(
    () => renderPreview(subject, variables),
    [subject, variables],
  );
  const previewBody = useMemo(
    () => renderPreview(body, variables),
    [body, variables],
  );

  const smsSegments =
    channel === "sms" ? Math.max(1, Math.ceil(previewBody.length / 160)) : 0;

  const isChannelReady = (ch) => {
    if (!channelStatus) return null;
    if (ch === "whatsapp") return Boolean(channelStatus.whatsapp?.configured);
    if (ch === "telegram") return Boolean(channelStatus.telegram?.configured);
    return null;
  };

  const applyTemplate = (key) => {
    setTemplateKey(key);
    if (key === "none") return;
    const tpl = channelTemplates.find((t) => t.key === key);
    if (tpl) {
      setSubject(tpl.subject || "");
      setBody(tpl.body || "");
    }
  };

  const applyQuickPick = (val) => {
    setQuickPick(val);
    if (val === "none") return;
    const [kind, id] = val.split(":");
    const row =
      kind === "lead"
        ? leads.find((l) => l.id === id)
        : students.find((s) => s.id === id);
    if (!row) return;
    const contact =
      channel === "email"
        ? row.email || ""
        : row.phone || row.whatsapp || row.email || "";
    setTo(contact);
    setVariables((prev) => ({
      ...prev,
      name: row.name || row.full_name || prev.name || "",
      email: row.email || prev.email || "",
      phone: row.phone || prev.phone || "",
    }));
  };

  const handleBulkPreset = (kind) => {
    const source = kind === "leads" ? leads : students;
    const list = source
      .map((item) =>
        channel === "email" ? item.email : item.phone || item.whatsapp,
      )
      .filter(Boolean);
    const unique = Array.from(new Set(list)).slice(0, 100);
    setBulkRecipients(unique.join("\n"));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setResultSummary(null);

    if (!body.trim() && templateKey === "none") {
      setError("Enter a message body or pick a template.");
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    setSending(true);
    try {
      if (mode === "single") {
        if (!to.trim()) {
          setError("Recipient address or number is required.");
          setSending(false);
          return;
        }
        await api.post(
          "/communications/messages/send",
          {
            channel,
            to: to.trim(),
            subject: channel === "email" ? subject.trim() || null : null,
            body: body.trim() || null,
            template_key: templateKey === "none" ? null : templateKey,
            language: selectedTemplate?.language || "en",
            variables,
          },
          { headers },
        );
        if (onSent) onSent("Message sent successfully.");
        onOpenChange(false);
      } else {
        const recipients = bulkRecipients
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (recipients.length === 0) {
          setError("Enter at least one recipient (comma or newline separated).");
          setSending(false);
          return;
        }
        const res = await api.post(
          "/communications/messages/broadcast",
          {
            channel,
            recipients,
            subject: channel === "email" ? subject.trim() || null : null,
            body: body.trim() || null,
            template_key: templateKey === "none" ? null : templateKey,
            language: selectedTemplate?.language || "en",
            variables,
          },
          { headers },
        );
        const summary = res.data?.data;
        setResultSummary(summary);
        if (onSent) {
          onSent(
            `Broadcast completed: ${summary?.sent ?? 0} sent, ${summary?.failed ?? 0} failed.`,
          );
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Message dispatch failed. Check channel settings.",
      );
    } finally {
      setSending(false);
    }
  };

  const meta = CHANNEL_META[channel] || CHANNEL_META.whatsapp;
  const ChannelIcon = meta.icon;
  const ready = isChannelReady(channel);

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
                <Send className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-lg font-semibold leading-6 text-white">
                  {mode === "broadcast" ? "Broadcast Campaign" : "Compose Message"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  Send via WhatsApp, Email, SMS, or Telegram with template variables and live preview.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-[1.25fr_0.95fr]">
            <div
              style={{ "--i": 1 }}
              className={cn(studioMotion.in, "flex flex-col gap-4")}
            >
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {error}
                </div>
              )}

              {resultSummary && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>
                    Processed {resultSummary.total} recipient(s):{" "}
                    <strong>{resultSummary.sent}</strong> sent,{" "}
                    <strong>{resultSummary.failed}</strong> failed.
                  </span>
                </div>
              )}

              {/* Mode toggle */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted/40 p-1">
                <button
                  type="button"
                  onClick={() => setMode("single")}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer",
                    mode === "single"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Send className="size-3.5" />
                  Single Send
                </button>
                <button
                  type="button"
                  onClick={() => setMode("broadcast")}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer",
                    mode === "broadcast"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Users className="size-3.5" />
                  Bulk Broadcast
                </button>
              </div>

              {/* Channel + Template row */}
              <div className="grid grid-cols-2 items-end gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="flex items-center gap-1.5 whitespace-nowrap text-[13px]">
                    Channel
                    {ready !== null && (
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          ready ? "bg-emerald-500" : "bg-amber-500",
                        )}
                        title={ready ? "Configured" : "Not configured in Settings"}
                      />
                    )}
                  </Label>
                  <Select
                    value={channel}
                    onValueChange={(v) => {
                      setChannel(v);
                      setTemplateKey("none");
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="email">Email (SMTP)</SelectItem>
                      <SelectItem value="sms">SMS (Text.lk)</SelectItem>
                      <SelectItem value="telegram">Telegram</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[13px]">
                    Template (optional)
                  </Label>
                  <Select value={templateKey} onValueChange={applyTemplate}>
                    <SelectTrigger>
                      <SelectValue placeholder="Custom message" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Custom message</SelectItem>
                      {channelTemplates.map((t) => (
                        <SelectItem key={t.id} value={t.key}>
                          {t.key}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {mode === "single" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={toId} className="whitespace-nowrap text-[13px]">
                      Recipient *
                    </Label>
                    <Input
                      id={toId}
                      required
                      placeholder={meta.placeholder}
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                    />
                  </div>
                  {(leads.length > 0 || students.length > 0) && (
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <Label className="whitespace-nowrap text-[13px]">
                        Quick Fill Contact
                      </Label>
                      <Select value={quickPick} onValueChange={applyQuickPick}>
                        <SelectTrigger>
                          <SelectValue placeholder="Pick lead or student" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Manual entry</SelectItem>
                          {leads.slice(0, 30).map((l) => (
                            <SelectItem key={`lead:${l.id}`} value={`lead:${l.id}`}>
                              Lead · {l.name}
                            </SelectItem>
                          ))}
                          {students.slice(0, 30).map((s) => (
                            <SelectItem
                              key={`student:${s.id}`}
                              value={`student:${s.id}`}
                            >
                              Student · {s.full_name || s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor={bulkId} className="text-[13px]">
                      Recipients (max 100, comma or newline separated) *
                    </Label>
                    <div className="flex gap-1.5">
                      {leads.length > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2.5 text-[11px]"
                          onClick={() => handleBulkPreset("leads")}
                        >
                          Fill Leads
                        </Button>
                      )}
                      {students.length > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2.5 text-[11px]"
                          onClick={() => handleBulkPreset("students")}
                        >
                          Fill Students
                        </Button>
                      )}
                    </div>
                  </div>
                  <Textarea
                    id={bulkId}
                    rows={3}
                    className="font-mono text-xs"
                    placeholder={`One ${channel === "email" ? "email" : "number / chat_id"} per line...`}
                    value={bulkRecipients}
                    onChange={(e) => setBulkRecipients(e.target.value)}
                  />
                </div>
              )}

              {channel === "email" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={subjectId} className="text-[13px]">
                    Subject
                  </Label>
                  <Input
                    id={subjectId}
                    placeholder="e.g. Welcome to our next intake, {{name}}"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={bodyId} className="text-[13px]">
                    Message Body *
                  </Label>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {body.length} chars
                    {channel === "sms" && ` · ${smsSegments} SMS segment${smsSegments > 1 ? "s" : ""}`}
                  </span>
                </div>
                <Textarea
                  id={bodyId}
                  rows={4}
                  placeholder="Hi {{name}}, your course details are ready!"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">{meta.hint}</p>
              </div>

              {detectedVars.length > 0 && (
                <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Sparkles className="size-3.5 text-[#6a2ff0] dark:text-[#c3a6ff]" />
                    Template Variables
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {detectedVars.map((varName) => (
                      <div key={varName} className="flex flex-col gap-1">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {`{{${varName}}}`}
                        </span>
                        <Input
                          className="h-9 text-[13px]"
                          placeholder={`Value for ${varName}`}
                          value={variables[varName] || ""}
                          onChange={(e) =>
                            setVariables((prev) => ({
                              ...prev,
                              [varName]: e.target.value,
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right column: live channel preview */}
            <div
              style={{ "--i": 2 }}
              className={cn(
                studioMotion.in,
                "flex flex-col gap-3 md:border-l md:border-border md:pl-5",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Live Preview
                </span>
                <Badge variant="outline" className="gap-1 text-[11px]">
                  <ChannelIcon className="size-3" />
                  {meta.label}
                </Badge>
              </div>

              <div className="flex flex-1 flex-col rounded-2xl border border-border bg-muted/35 p-4">
                {channel === "email" && (
                  <div className="mb-3 border-b border-border pb-2">
                    <div className="text-[11px] text-muted-foreground">Subject</div>
                    <div className="text-[13px] font-semibold text-foreground">
                      {previewSubject || "(No subject)"}
                    </div>
                  </div>
                )}

                <div
                  className={cn(
                    "max-w-full rounded-2xl px-4 py-3 text-[13px] leading-5 whitespace-pre-wrap break-words shadow-xs",
                    channel === "email" ? "w-full" : "self-end",
                    meta.bubble,
                  )}
                >
                  {previewBody.trim() || "Start typing to preview your rendered message..."}
                </div>

                <div className="mt-auto pt-4 text-[11px] text-muted-foreground">
                  {mode === "single"
                    ? `Recipient: ${to.trim() || "Not specified"}`
                    : `Queued recipients: ${
                        bulkRecipients
                          .split(/[\n,;]+/)
                          .map((s) => s.trim())
                          .filter(Boolean).length
                      } / 100`}
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={sending}>
              {sending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              {mode === "broadcast" ? "Send Broadcast" : "Send Message"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

