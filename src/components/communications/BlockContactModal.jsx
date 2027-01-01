"use client";

import { Ban, Loader2, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { StudioField } from "@/components/design/StudioField";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

const REASON_PRESETS = [
  "Spam / automated bot",
  "Wrong number",
  "Abusive language",
  "Unwanted solicitation",
  "Duplicate / test contact",
];

export function BlockContactModal({ open, onOpenChange, conversation, token, onUpdated }) {
  const [reason, setReason] = useState("");
  const [isSpam, setIsSpam] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason(conversation?.block_reason || "");
    setIsSpam(true);
  }, [open, conversation]);

  const handleBlock = async (e) => {
    e.preventDefault();
    if (!conversation) return;
    setSaving(true);
    try {
      const res = await api.patch(
        `/communications/conversations/${conversation.id}/block`,
        {
          is_blocked: true,
          is_spam: isSpam,
          block_reason: reason.trim() || "Blocked by staff",
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      onOpenChange(false);
      onUpdated?.(res.data?.data);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg [&_[data-slot=dialog-close]]:text-white/90 [&_[data-slot=dialog-close]]:hover:bg-white/15 [&_[data-slot=dialog-close]]:hover:text-white">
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
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-red-300/40 bg-red-500/25 text-white backdrop-blur-sm">
                <Ban className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-[16px] font-semibold text-white">
                  Block Contact
                </DialogTitle>
                <DialogDescription className="text-xs text-white/80">
                  {conversation?.contact_name || conversation?.contact}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className={studioMotion.triLine} />
        </div>

        <form onSubmit={handleBlock} className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" />
              <p className="leading-relaxed">
                Blocking stops auto-creating leads, mutes notifications, disables outbound replies, and moves this chat to the <strong>Blocked / Spam</strong> tab. Internal notes stay available for audit history.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                    reason === preset
                      ? "border-red-500 bg-red-500/10 text-red-700 dark:text-red-300"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>

            <StudioField label="Reason">
              <Textarea
                rows={2}
                placeholder="Describe why this contact is being blocked..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </StudioField>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 p-3">
              <div>
                <div className="text-[12.5px] font-semibold">Also mark as Spam</div>
                <p className="text-[11px] text-muted-foreground">Flags this sender inside reports and audit filters.</p>
              </div>
              <Switch checked={isSpam} onCheckedChange={setIsSpam} />
            </div>
          </div>

          <DialogFooter className="border-t border-border bg-card px-5 py-3.5">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Ban className="size-4" />}
              Block Contact
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

