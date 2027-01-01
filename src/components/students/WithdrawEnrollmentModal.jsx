"use client";

import { GraduationCap, Loader2, Receipt, UserMinus } from "lucide-react";
import { useEffect, useId, useState } from "react";
import studioMotion from "@/components/design/lms-motion.module.css";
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
import { Label } from "@/components/ui/label";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

/**
 * Confirms a withdrawal: says what happens to Moodle access, and lets staff
 * with fees:update void this enrollment's invoices that have no payments.
 */
export function WithdrawEnrollmentModal({
  open,
  onOpenChange,
  enrollment = null,
  invoices = [],
  canVoidInvoices = false,
  token,
  onDone,
}) {
  const voidId = useId();
  const [voidUnpaid, setVoidUnpaid] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setVoidUnpaid(false);
    setError("");
  }, [open]);

  const own = invoices.filter((i) => i.enrollment_id === enrollment?.id);
  const unpaid = own.filter(
    (i) => i.status === "unpaid" && Number(i.paid_amount || 0) === 0,
  );
  const partial = own.filter((i) => i.status === "partial");
  const unpaidTotal = unpaid.reduce((sum, i) => sum + Number(i.amount || 0), 0);

  const submit = async (e) => {
    e.preventDefault();
    if (!enrollment) return;
    setSaving(true);
    setError("");
    try {
      const res = await api.patch(
        `/enrollments/${enrollment.id}/withdraw`,
        { void_unpaid_invoices: voidUnpaid },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      onDone?.(res.data?.data || {});
      onOpenChange(false);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not withdraw enrollment.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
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
                <UserMinus
                  className="size-5"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  Withdraw Enrollment
                </DialogTitle>
                <DialogDescription className="mt-0.5 truncate text-[13px] leading-5 text-[#cbc6df]">
                  {[enrollment?.course?.name, enrollment?.enrollment_no]
                    .filter(Boolean)
                    .join(" · ")}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <div
              style={{ "--i": 1 }}
              className={cn(
                studioMotion.in,
                "flex items-start gap-3 rounded-xl border border-border/70 bg-muted/20 p-3.5",
              )}
            >
              <GraduationCap
                className="mt-0.5 size-4 shrink-0 text-[#6a2ff0] dark:text-[#c3a6ff]"
                aria-hidden="true"
              />
              <p className="text-[13px] leading-5 text-foreground">
                The student loses access to this course in Moodle, unless they
                have another active enrollment in it.
              </p>
            </div>

            <div
              style={{ "--i": 2 }}
              className={cn(
                studioMotion.in,
                "flex items-start gap-3 rounded-xl border border-border/70 bg-muted/20 p-3.5",
              )}
            >
              <Receipt
                className="mt-0.5 size-4 shrink-0 text-[#6a2ff0] dark:text-[#c3a6ff]"
                aria-hidden="true"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-2.5 text-[13px] leading-5">
                <p className="text-foreground tabular-nums">
                  {unpaid.length === 0
                    ? "No unpaid invoices for this enrollment."
                    : `${unpaid.length} unpaid invoice(s), LKR ${unpaidTotal.toLocaleString()} in total.`}
                </p>
                {unpaid.length > 0 && canVoidInvoices && (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={voidId}
                      checked={voidUnpaid}
                      onCheckedChange={(v) => setVoidUnpaid(v === true)}
                    />
                    <Label htmlFor={voidId} className="text-[13px]">
                      Void these unpaid invoices
                    </Label>
                  </div>
                )}
                {unpaid.length > 0 && !canVoidInvoices && (
                  <p className="text-muted-foreground">
                    They stay open. Ask someone with fee access to void them.
                  </p>
                )}
                {partial.length > 0 && (
                  <p className="text-muted-foreground tabular-nums">
                    {partial.length} part-paid invoice(s) stay open and need to
                    be settled separately.
                  </p>
                )}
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
            <Button type="submit" variant="destructive" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              Withdraw
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
