"use client";

import {
  FileText,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import studioMotion from "@/components/design/lms-motion.module.css";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

const QUICK_VARS = [
  "name",
  "course",
  "batch",
  "phone",
  "fee_amount",
  "due_date",
  "portal_url",
];

function detectVars(subject, body) {
  const found = new Set();
  for (const text of [subject, body]) {
    for (const m of String(text || "").matchAll(/\{\{\s*(\w+)\s*\}\}/g)) {
      if (m[1]) found.add(m[1]);
    }
  }
  return Array.from(found);
}

/**
 * Wide CoDesk-animated Create / Edit Message Template modal with quick
 * variable insertion chips, Meta WhatsApp provider name, and active toggle.
 */
export function TemplateFormModal({
  open,
  onOpenChange,
  template = null,
  token,
  onSaved,
}) {
  const isEdit = Boolean(template);
  const keyId = useId();
  const langId = useId();
  const subjectId = useId();
  const providerId = useId();
  const bodyId = useId();
  const activeId = useId();

  const [channel, setChannel] = useState("whatsapp");
  const [key, setKey] = useState("");
  const [language, setLanguage] = useState("en");
  const [subject, setSubject] = useState("");
  const [providerName, setProviderName] = useState("");
  const [body, setBody] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (template) {
      setChannel(template.channel || "whatsapp");
      setKey(template.key || "");
      setLanguage(template.language || "en");
      setSubject(template.subject || "");
      setProviderName(template.provider_template_name || "");
      setBody(template.body || "");
      setIsActive(template.is_active !== false);
    } else {
      setChannel("whatsapp");
      setKey("");
      setLanguage("en");
      setSubject("");
      setProviderName("");
      setBody("");
      setIsActive(true);
    }
  }, [open, template]);

  const detectedVars = useMemo(() => detectVars(subject, body), [subject, body]);

  const insertVar = (name) => {
    setBody((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}{{${name}}}`);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!key.trim() || !body.trim()) {
      setError("Template key and body are required.");
      return;
    }
    setSaving(true);
    setError("");
    const headers = { Authorization: `Bearer ${token}` };
    const payload = {
      channel,
      key: key.trim().toLowerCase().replace(/\s+/g, "_"),
      language: language.trim() || "en",
      subject: channel === "email" ? subject.trim() || null : null,
      provider_template_name:
        channel === "whatsapp" ? providerName.trim() || null : null,
      body: body.trim(),
      variables: detectedVars.length ? detectedVars : null,
      is_active: isActive,
    };

    try {
      if (isEdit) {
        await api.put(`/communications/templates/${template.id}`, payload, {
          headers,
        });
      } else {
        await api.post("/communications/templates", payload, { headers });
      }
      if (onSaved) onSaved(isEdit ? "Template updated." : "Template created.");
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save template.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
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
                <FileText className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  {isEdit ? `Edit Template: ${template.key}` : "Create Message Template"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  Build reusable channel templates with dynamic placeholders like {"{{name}}"}.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}

            <div
              style={{ "--i": 1 }}
              className={cn(
                studioMotion.in,
                "grid grid-cols-1 items-end gap-3 sm:grid-cols-3",
              )}
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Channel</Label>
                <Select value={channel} onValueChange={setChannel}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="sms">SMS</SelectItem>
                    <SelectItem value="telegram">Telegram</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={keyId} className="whitespace-nowrap text-[13px]">
                  Template Key *
                </Label>
                <Input
                  id={keyId}
                  required
                  className="font-mono text-[13px]"
                  placeholder="welcome_lead"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={langId} className="whitespace-nowrap text-[13px]">
                  Language
                </Label>
                <Input
                  id={langId}
                  placeholder="en"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                />
              </div>
            </div>

            {channel === "email" && (
              <div
                style={{ "--i": 2 }}
                className={cn(studioMotion.in, "flex flex-col gap-1.5")}
              >
                <Label htmlFor={subjectId} className="text-[13px]">
                  Email Subject
                </Label>
                <Input
                  id={subjectId}
                  placeholder="e.g. Fee reminder for {{course}}"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
            )}

            {channel === "whatsapp" && (
              <div
                style={{ "--i": 2 }}
                className={cn(studioMotion.in, "flex flex-col gap-1.5")}
              >
                <Label htmlFor={providerId} className="text-[13px]">
                  Meta Approved Template Name (optional)
                </Label>
                <Input
                  id={providerId}
                  className="font-mono text-[13px]"
                  placeholder="e.g. admissions_welcome_v1"
                  value={providerName}
                  onChange={(e) => setProviderName(e.target.value)}
                />
              </div>
            )}

            <div
              style={{ "--i": 3 }}
              className={cn(studioMotion.in, "flex flex-col gap-2")}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor={bodyId} className="text-[13px]">
                  Message Body *
                </Label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {body.length} chars
                </span>
              </div>
              <Textarea
                id={bodyId}
                rows={4}
                required
                placeholder="Hi {{name}}, thank you for inquiring about {{course}}!"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <Sparkles className="size-3 text-[#6a2ff0] dark:text-[#c3a6ff]" />
                  Insert:
                </span>
                {QUICK_VARS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVar(v)}
                    className="rounded-md border border-border bg-muted/50 px-2 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:border-[#6a2ff0]/50 hover:bg-[#6a2ff0]/10 cursor-pointer"
                  >
                    {`{{${v}}}`}
                  </button>
                ))}
              </div>
            </div>

            {detectedVars.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-muted/30 px-3 py-2">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Detected variables:
                </span>
                {detectedVars.map((v) => (
                  <Badge key={v} variant="violet" className="font-mono text-[10px]">
                    {`{{${v}}}`}
                  </Badge>
                ))}
              </div>
            )}

            <label
              htmlFor={activeId}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-muted/20 px-3.5 py-2.5"
            >
              <Checkbox
                id={activeId}
                checked={isActive}
                onCheckedChange={(v) => setIsActive(Boolean(v))}
              />
              <div>
                <div className="text-[13px] font-medium text-foreground">
                  Template is active
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Inactive templates stay saved but are hidden from Compose & automated sends.
                </div>
              </div>
            </label>
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Template"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

