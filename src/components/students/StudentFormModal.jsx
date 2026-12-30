"use client";

import {
  Calendar,
  GraduationCap,
  IdCard,
  Loader2,
  Mail,
  Phone,
  Shield,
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
  full_name: "",
  enrollment_no: "",
  status: "active",
  dob: "",
  nic: "",
  prior_education: "",
  phone: "",
  email: "",
  address: "",
  guardian_name: "",
  guardian_phone: "",
};

/**
 * Wide CoDesk-animated Create / Edit Student modal covering full
 * identity, academic, contact, and guardian fields.
 */
export function StudentFormModal({
  open,
  onOpenChange,
  student = null,
  token,
  onSaved,
}) {
  const isEdit = Boolean(student);
  const nameId = useId();
  const enrollId = useId();
  const dobId = useId();
  const nicId = useId();
  const eduId = useId();
  const phoneId = useId();
  const emailId = useId();
  const addrId = useId();
  const gNameId = useId();
  const gPhoneId = useId();

  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (student) {
      setForm({
        full_name: student.full_name || "",
        enrollment_no: student.enrollment_no || "",
        status: student.status || "active",
        dob: student.dob ? String(student.dob).slice(0, 10) : "",
        nic: student.nic || "",
        prior_education: student.prior_education || "",
        phone: student.phone || "",
        email: student.email || "",
        address: student.address || "",
        guardian_name: student.guardian_name || "",
        guardian_phone: student.guardian_phone || "",
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, student]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      setError("Full name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        full_name: form.full_name.trim(),
        status: form.status,
        dob: form.dob || null,
        nic: form.nic.trim() || null,
        prior_education: form.prior_education.trim() || null,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        guardian_name: form.guardian_name.trim() || null,
        guardian_phone: form.guardian_phone.trim() || null,
      };
      if (!isEdit && form.enrollment_no.trim()) {
        payload.enrollment_no = form.enrollment_no.trim();
      }
      const headers = { Authorization: `Bearer ${token}` };
      const res = isEdit
        ? await api.put(`/students/${student.id}`, payload, { headers })
        : await api.post("/students", payload, { headers });
      if (onSaved) onSaved(res.data?.data || null, isEdit);
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save student.");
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
                <GraduationCap className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  {isEdit ? `Edit ${student.full_name}` : "Register New Student"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  {isEdit
                    ? "Update student profile, status, contact details, and guardian info."
                    : "Create a student record with auto-generated enrollment number and guardian details."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-2">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700 md:col-span-2 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}

            {/* Left: Identity & Academic */}
            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "flex flex-col gap-3.5")}>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Identity & Academic
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={nameId} className="text-[13px]">Full Name *</Label>
                <div className="relative flex items-center">
                  <User className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input
                    id={nameId}
                    required
                    className="pl-9"
                    placeholder="e.g. Nimal Perera"
                    value={form.full_name}
                    onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 items-end gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={enrollId} className="whitespace-nowrap text-[13px]">
                    Enrollment No
                  </Label>
                  <Input
                    id={enrollId}
                    disabled={isEdit}
                    className="font-mono text-[13px]"
                    placeholder="Auto (STU-2026-...)"
                    value={form.enrollment_no}
                    onChange={(e) => setForm((p) => ({ ...p, enrollment_no: e.target.value }))}
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[13px]">Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="applying">Applying</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="alumni">Alumni</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 items-end gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={nicId} className="whitespace-nowrap text-[13px]">
                    NIC / ID No
                  </Label>
                  <div className="relative flex items-center">
                    <IdCard className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                    <Input
                      id={nicId}
                      className="pl-9 font-mono text-[13px]"
                      placeholder="200012345678"
                      value={form.nic}
                      onChange={(e) => setForm((p) => ({ ...p, nic: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={dobId} className="whitespace-nowrap text-[13px]">
                    Date of Birth
                  </Label>
                  <div className="relative flex items-center">
                    <Calendar className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                    <Input
                      id={dobId}
                      type="date"
                      className="pl-9"
                      value={form.dob}
                      onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={eduId} className="text-[13px]">Prior Education</Label>
                <Textarea
                  id={eduId}
                  rows={3}
                  placeholder="G.C.E. A/L, diploma, degree, or school..."
                  value={form.prior_education}
                  onChange={(e) => setForm((p) => ({ ...p, prior_education: e.target.value }))}
                />
              </div>
            </div>

            {/* Right: Contact & Guardian */}
            <div
              style={{ "--i": 2 }}
              className={cn(
                studioMotion.in,
                "flex flex-col gap-3.5 md:border-l md:border-border md:pl-5",
              )}
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Contact & Guardian
              </div>

              <div className="grid grid-cols-2 items-end gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={phoneId} className="whitespace-nowrap text-[13px]">
                    Phone / WA
                  </Label>
                  <div className="relative flex items-center">
                    <Phone className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                    <Input
                      id={phoneId}
                      className="pl-9"
                      placeholder="077 123 4567"
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={emailId} className="whitespace-nowrap text-[13px]">
                    Email
                  </Label>
                  <div className="relative flex items-center">
                    <Mail className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                    <Input
                      id={emailId}
                      type="email"
                      className="pl-9"
                      placeholder="student@mail.com"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={addrId} className="text-[13px]">Home Address</Label>
                <Textarea
                  id={addrId}
                  rows={2}
                  placeholder="Street, city, district..."
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                />
              </div>

              <div className="flex items-center gap-1.5 pt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Shield className="size-3.5" />
                Guardian / Emergency
              </div>

              <div className="grid grid-cols-2 items-end gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={gNameId} className="whitespace-nowrap text-[13px]">
                    Guardian Name
                  </Label>
                  <Input
                    id={gNameId}
                    value={form.guardian_name}
                    onChange={(e) => setForm((p) => ({ ...p, guardian_name: e.target.value }))}
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={gPhoneId} className="whitespace-nowrap text-[13px]">
                    Guardian Phone
                  </Label>
                  <Input
                    id={gPhoneId}
                    value={form.guardian_phone}
                    onChange={(e) => setForm((p) => ({ ...p, guardian_phone: e.target.value }))}
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Student"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

