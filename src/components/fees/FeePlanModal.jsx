"use client";

import {
  FilePlus2,
  Layers,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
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
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

/**
 * CoDesk-animated Fee Plan creator with dynamic installment builder.
 */
export function FeePlanModal({ open, onOpenChange, programs = [], token, onSaved }) {
  const nameId = useId();
  const totalId = useId();

  const [name, setName] = useState("");
  const [programId, setProgramId] = useState("none");
  const [currency, setCurrency] = useState("LKR");
  const [totalAmount, setTotalAmount] = useState("");
  const [installments, setInstallments] = useState([
    { id: "inst-1", label: "Registration Fee", amount: "", due_offset_days: "0" },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setName("");
    setProgramId("none");
    setCurrency("LKR");
    setTotalAmount("");
    setInstallments([
      { id: `inst-${Date.now()}`, label: "Installment 1", amount: "", due_offset_days: "0" },
    ]);
  }, [open]);

  const installmentSum = useMemo(
    () => installments.reduce((s, r) => s + (Number(r.amount) || 0), 0),
    [installments],
  );

  const addRow = () => {
    setInstallments((prev) => [
      ...prev,
      {
        id: `inst-${Date.now()}-${prev.length}`,
        label: `Installment ${prev.length + 1}`,
        amount: "",
        due_offset_days: String(prev.length * 30),
      },
    ]);
  };

  const removeRow = (id) => {
    setInstallments((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRow = (id, field, value) => {
    setInstallments((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Plan name is required.");
      return;
    }
    const finalTotal = Number(totalAmount) > 0 ? Number(totalAmount) : installmentSum;
    setSaving(true);
    setError("");
    try {
      const validInstallments = installments
        .filter((r) => r.label.trim() && Number(r.amount) > 0)
        .map((r, i) => ({
          seq: i + 1,
          label: r.label.trim(),
          amount: Number(r.amount),
          due_offset_days: parseInt(r.due_offset_days, 10) || 0,
        }));

      await api.post(
        "/fees/plans",
        {
          name: name.trim(),
          program_id: programId === "none" ? null : programId,
          currency,
          total_amount: finalTotal,
          installments: validInstallments,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      onSaved?.("Fee plan created.");
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create fee plan.");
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
                <Layers className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  Create Fee Plan
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  Define tuition totals and automated installment due schedules.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}

            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "grid grid-cols-1 items-end gap-3 sm:grid-cols-2")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={nameId} className="whitespace-nowrap text-[13px]">Plan Name *</Label>
                <Input id={nameId} required placeholder="e.g. DIT Standard 3-Pay" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Program (optional)</Label>
                <Select value={programId} onValueChange={setProgramId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Any program</SelectItem>
                    {programs.map((pr) => (
                      <SelectItem key={pr.id} value={pr.id}>{pr.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "grid grid-cols-[1fr_110px] items-end gap-3")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={totalId} className="whitespace-nowrap text-[13px]">Total Amount</Label>
                <Input
                  id={totalId}
                  type="number"
                  min="0"
                  step="0.01"
                  className="tabular-nums"
                  placeholder={installmentSum > 0 ? String(installmentSum) : "90000"}
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LKR">LKR</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div style={{ "--i": 3 }} className={cn(studioMotion.in, "rounded-xl border border-border bg-muted/20 p-4")}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold text-foreground">Installment Schedule</div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">
                    Sum: {currency} {installmentSum.toLocaleString()}
                  </div>
                </div>
                <Button type="button" size="sm" variant="outline" className="h-8" onClick={addRow}>
                  <Plus className="size-3.5" />
                  Add Installment
                </Button>
              </div>

              <div className="flex flex-col gap-2">
                {installments.map((row) => (
                  <div key={row.id} className="grid grid-cols-[1.4fr_1fr_92px_36px] items-center gap-2">
                    <Input className="h-9 text-xs" placeholder="Label" value={row.label} onChange={(e) => updateRow(row.id, "label", e.target.value)} />
                    <Input className="h-9 text-xs tabular-nums" type="number" min="0" placeholder="Amount" value={row.amount} onChange={(e) => updateRow(row.id, "amount", e.target.value)} />
                    <Input className="h-9 text-xs tabular-nums" type="number" min="0" placeholder="+Days" title="Days after enrollment" value={row.due_offset_days} onChange={(e) => updateRow(row.id, "due_offset_days", e.target.value)} />
                    <Button type="button" size="icon" variant="ghost" className="size-9" onClick={() => removeRow(row.id)} aria-label="Remove installment">
                      <Trash2 className="size-3.5 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              Save Fee Plan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * CoDesk-animated standalone Create Invoice modal (with student picker).
 */
export function GlobalCreateInvoiceModal({ open, onOpenChange, students = [], token, onSaved }) {
  const descId = useId();
  const amountId = useId();
  const dueId = useId();

  const [studentId, setStudentId] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setStudentId(students[0]?.id || "");
    setDescription("");
    setAmount("");
    setDueDate(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
  }, [open, students]);

  const submit = async (e) => {
    e.preventDefault();
    if (!studentId) {
      setError("Pick a student.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post(
        "/fees/invoices",
        {
          student_id: studentId,
          description: description.trim() || "Tuition fee",
          amount: Number(amount),
          due_date: dueDate || null,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      onSaved?.("Invoice issued.");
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
                  Issue New Invoice
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  Bill a student directly with due date tracking.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <Label className="text-[13px]">Student *</Label>
              <Select value={studentId} onValueChange={setStudentId}>
                <SelectTrigger><SelectValue placeholder="Pick student" /></SelectTrigger>
                <SelectContent>
                  {students.map((st) => (
                    <SelectItem key={st.id} value={st.id}>
                      {st.full_name} ({st.enrollment_no})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={descId} className="text-[13px]">Description *</Label>
              <Input id={descId} required placeholder="e.g. Semester 1 Tuition Fee" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 items-end gap-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={amountId} className="whitespace-nowrap text-[13px]">Amount (LKR) *</Label>
                <Input id={amountId} type="number" min="1" step="0.01" required className="tabular-nums" placeholder="25000" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={dueId} className="whitespace-nowrap text-[13px]">Due Date</Label>
                <Input id={dueId} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving || !studentId}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              Create Invoice
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

