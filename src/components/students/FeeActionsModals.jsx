"use client";

import {
  Banknote,
  Calendar,
  FilePlus2,
  Loader2,
  Receipt,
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

/**
 * CoDesk-animated Create Invoice modal scoped to a student.
 */
export function CreateInvoiceModal({
  open,
  onOpenChange,
  studentId,
  studentName,
  enrollments = [],
  token,
  onSaved,
}) {
  const descId = useId();
  const amountId = useId();
  const dueId = useId();

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [enrollmentId, setEnrollmentId] = useState("none");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setDescription("");
    setAmount("");
    setDueDate(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
    setEnrollmentId(enrollments[0]?.id || "none");
  }, [open, enrollments]);

  const submit = async (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Enter a valid invoice amount greater than 0.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post(
        "/fees/invoices",
        {
          student_id: studentId,
          enrollment_id: enrollmentId === "none" ? null : enrollmentId,
          description: description.trim() || "Course Fee",
          amount: numeric,
          due_date: dueDate || null,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (onSaved) onSaved("Invoice created.");
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create invoice.");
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
                <FilePlus2 className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  Create Invoice
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  Issue a fee invoice for {studentName || "this student"}.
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

            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "flex flex-col gap-1.5")}>
              <Label htmlFor={descId} className="text-[13px]">Description *</Label>
              <Input
                id={descId}
                required
                placeholder="e.g. Tuition Installment 1 — Diploma in IT"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "grid grid-cols-2 items-end gap-3")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={amountId} className="whitespace-nowrap text-[13px]">
                  Amount (LKR) *
                </Label>
                <div className="relative flex items-center">
                  <Banknote className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={amountId}
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    className="pl-9 tabular-nums"
                    placeholder="25000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={dueId} className="whitespace-nowrap text-[13px]">
                  Due Date
                </Label>
                <div className="relative flex items-center">
                  <Calendar className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={dueId}
                    type="date"
                    className="pl-9"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {enrollments.length > 0 && (
              <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-1.5")}>
                <Label className="text-[13px]">Linked Enrollment</Label>
                <Select value={enrollmentId} onValueChange={setEnrollmentId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">General / Unlinked</SelectItem>
                    {enrollments.map((en) => (
                      <SelectItem key={en.id} value={en.id}>
                        {en.course?.name || en.enrollment_no}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              Create Invoice
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * CoDesk-animated Record Payment modal (Cash / Bank / Card only — NO PayHere).
 */
export function RecordPaymentModal({
  open,
  onOpenChange,
  invoice = null,
  token,
  onSaved,
}) {
  const amountId = useId();
  const refId = useId();
  const noteId = useId();

  const remaining = invoice
    ? Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_amount || 0))
    : 0;

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !invoice) return;
    setError("");
    const rem = Math.max(0, Number(invoice.amount || 0) - Number(invoice.paid_amount || 0));
    setAmount(rem > 0 ? String(rem) : "");
    setMethod("cash");
    setReference("");
    setNotes("");
  }, [open, invoice]);

  const submit = async (e) => {
    e.preventDefault();
    if (!invoice) return;
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Enter a valid payment amount.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post(
        "/fees/payments",
        {
          invoice_id: invoice.id,
          amount: numeric,
          method,
          reference: reference.trim() || null,
          notes: notes.trim() || null,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (onSaved) onSaved("Payment recorded.");
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not record payment.");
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
                <Receipt className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  Record Payment
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  {invoice ? `${invoice.number} · Balance due LKR ${remaining.toLocaleString()}` : "Log a cash, bank, or card payment."}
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

            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "grid grid-cols-2 items-end gap-3")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={amountId} className="whitespace-nowrap text-[13px]">
                  Amount (LKR) *
                </Label>
                <div className="relative flex items-center">
                  <Banknote className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={amountId}
                    type="number"
                    min="1"
                    max={remaining || undefined}
                    step="0.01"
                    required
                    className="pl-9 tabular-nums"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">
                  Payment Method
                </Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="bank">Bank Transfer</SelectItem>
                    <SelectItem value="card">Card / POS</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "flex flex-col gap-1.5")}>
              <Label htmlFor={refId} className="text-[13px]">Reference / Receipt No</Label>
              <Input
                id={refId}
                placeholder="e.g. Slip #48219 or POS approval code"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>

            <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-1.5")}>
              <Label htmlFor={noteId} className="text-[13px]">Notes</Label>
              <Textarea
                id={noteId}
                rows={2}
                placeholder="Optional remarks..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              Save Payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

