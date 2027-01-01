"use client";

import {
  BookOpen,
  Calendar,
  FolderKanban,
  Layers,
  Link2,
  Loader2,
  Plus,
  Search,
  X,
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

function ModalHero({ icon: Icon, title, subtitle }) {
  return (
    <>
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
              <Icon className="size-5" strokeWidth={1.85} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                {title}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                {subtitle}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
      </div>
      <div className={cn(studioMotion.triLine, "shrink-0")} />
    </>
  );
}

const HERO_DIALOG_CLASS =
  "flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white";

export function ProgramFormModal({ open, onOpenChange, program = null, token, onSaved }) {
  const isEdit = Boolean(program);
  const nameId = useId();
  const codeId = useId();
  const durId = useId();
  const descId = useId();
  const actId = useId();

  const [form, setForm] = useState({ name: "", code: "", duration_months: "", description: "", is_active: true });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      program
        ? {
            name: program.name || "",
            code: program.code || "",
            duration_months: program.duration_months ? String(program.duration_months) : "",
            description: program.description || "",
            is_active: program.is_active !== false,
          }
        : { name: "", code: "", duration_months: "", description: "", is_active: true },
    );
  }, [open, program]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim(),
        duration_months: form.duration_months ? Number(form.duration_months) : null,
        description: form.description.trim() || null,
        is_active: form.is_active,
      };
      const headers = { Authorization: `Bearer ${token}` };
      if (isEdit) await api.put(`/programs/${program.id}`, payload, { headers });
      else await api.post("/programs", payload, { headers });
      onSaved?.(isEdit ? "Program updated." : "Program created.");
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save program.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(HERO_DIALOG_CLASS, "sm:max-w-xl")}>
        <ModalHero
          icon={FolderKanban}
          title={isEdit ? `Edit ${program.name}` : "Create Program"}
          subtitle="Define academic program code, duration, and active status."
        />
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}
            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "flex flex-col gap-1.5")}>
              <Label htmlFor={nameId} className="text-[13px]">Program Name *</Label>
              <Input id={nameId} required placeholder="e.g. Diploma in Software Engineering" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "grid grid-cols-2 items-end gap-3")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={codeId} className="whitespace-nowrap text-[13px]">Code *</Label>
                <Input id={codeId} required className="font-mono" placeholder="DSE" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={durId} className="whitespace-nowrap text-[13px]">Duration (months)</Label>
                <Input id={durId} type="number" min="1" placeholder="12" value={form.duration_months} onChange={(e) => setForm((p) => ({ ...p, duration_months: e.target.value }))} />
              </div>
            </div>
            <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-1.5")}>
              <Label htmlFor={descId} className="text-[13px]">Description</Label>
              <Textarea id={descId} rows={3} placeholder="Overview, entry criteria, or accreditation..." value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <label htmlFor={actId} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-muted/20 px-3.5 py-2.5">
              <Checkbox id={actId} checked={form.is_active} onCheckedChange={(v) => setForm((p) => ({ ...p, is_active: Boolean(v) }))} />
              <span className="text-[13px] font-medium">Active program</span>
            </label>
          </div>
          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Program"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CourseFormModal({
  open,
  onOpenChange,
  course = null,
  programs = [],
  users = [],
  canAssignLecturers = false,
  token,
  onSaved,
}) {
  const isEdit = Boolean(course);
  const nameId = useId();
  const codeId = useId();
  const creditsId = useId();
  const moodleId = useId();
  const descId = useId();
  const actId = useId();

  const [form, setForm] = useState({
    name: "",
    code: "",
    program_id: "none",
    credits: "",
    moodle_course_id: "",
    description: "",
    is_active: true,
    lecturer_ids: [],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      course
        ? {
            name: course.name || "",
            code: course.code || "",
            program_id: course.program_id || "none",
            credits: course.credits ? String(course.credits) : "",
            moodle_course_id: course.moodle_course_id ? String(course.moodle_course_id) : "",
            description: course.description || "",
            is_active: course.is_active !== false,
            lecturer_ids: (course.lecturers || []).map((l) => l.id),
          }
        : {
            name: "",
            code: "",
            program_id: "none",
            credits: "",
            moodle_course_id: "",
            description: "",
            is_active: true,
            lecturer_ids: [],
          },
    );
  }, [open, course]);

  const toggleLecturer = (uid) => {
    setForm((p) => ({
      ...p,
      lecturer_ids: p.lecturer_ids.includes(uid)
        ? p.lecturer_ids.filter((id) => id !== uid)
        : [...p.lecturer_ids, uid],
    }));
  };

  const userLookup = useMemo(() => {
    const map = new Map();
    for (const u of course?.lecturers || []) {
      if (u?.id) map.set(u.id, u);
    }
    for (const u of users) {
      if (u?.id) map.set(u.id, u);
    }
    return map;
  }, [course, users]);

  const assignedLecturers = useMemo(
    () =>
      form.lecturer_ids.map((id) => {
        const u = userLookup.get(id);
        const isLec = (u?.roles || []).some((r) => r.name === "Lecturer");
        return {
          id,
          name: u?.name || "Unknown user",
          email: u?.email || "",
          isLec,
        };
      }),
    [form.lecturer_ids, userLookup],
  );

  const availableLecturers = useMemo(() => {
    const selected = new Set(form.lecturer_ids);
    return users
      .filter((u) => !selected.has(u.id))
      .map((u) => {
        const roles = (u.roles || []).map((r) => r.name).filter(Boolean);
        return {
          ...u,
          isLec: roles.includes("Lecturer"),
          roleText: roles.join(", "),
        };
      })
      .sort((a, b) => {
        if (a.isLec !== b.isLec) return a.isLec ? -1 : 1;
        return String(a.name || "").localeCompare(String(b.name || ""));
      });
  }, [users, form.lecturer_ids]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim(),
        program_id: form.program_id === "none" ? null : form.program_id,
        credits: form.credits !== "" ? Number(form.credits) : null,
        moodle_course_id: form.moodle_course_id ? Number(form.moodle_course_id) : null,
        description: form.description.trim() || null,
        is_active: form.is_active,
      };
      if (canAssignLecturers) {
        payload.lecturer_ids = form.lecturer_ids;
      }
      const headers = { Authorization: `Bearer ${token}` };
      if (isEdit) await api.put(`/courses/${course.id}`, payload, { headers });
      else await api.post("/courses", payload, { headers });
      onSaved?.(isEdit ? "Course updated." : "Course created.");
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save course.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(HERO_DIALOG_CLASS, "sm:max-w-2xl")}>
        <ModalHero
          icon={BookOpen}
          title={isEdit ? `Edit ${course.name}` : "Create Course"}
          subtitle="Link to a program and optionally map an existing Moodle course ID."
        />
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}
            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "grid grid-cols-1 items-end gap-3 sm:grid-cols-[1.5fr_0.8fr]")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={nameId} className="whitespace-nowrap text-[13px]">Course Name *</Label>
                <Input id={nameId} required placeholder="e.g. Database Systems" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={codeId} className="whitespace-nowrap text-[13px]">Code *</Label>
                <Input id={codeId} required className="font-mono" placeholder="DB101" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
              </div>
            </div>
            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "grid grid-cols-1 items-end gap-3 sm:grid-cols-3")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Program</Label>
                <Select value={form.program_id} onValueChange={(v) => setForm((p) => ({ ...p, program_id: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Standalone</SelectItem>
                    {programs.map((pr) => (
                      <SelectItem key={pr.id} value={pr.id}>{pr.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={creditsId} className="whitespace-nowrap text-[13px]">Credits</Label>
                <Input id={creditsId} type="number" min="0" step="0.5" placeholder="3" value={form.credits} onChange={(e) => setForm((p) => ({ ...p, credits: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={moodleId} className="whitespace-nowrap text-[13px]">Moodle Course ID</Label>
                <div className="relative flex items-center">
                  <Link2 className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
                  <Input id={moodleId} type="number" min="1" className="pl-9 font-mono" placeholder="Optional" value={form.moodle_course_id} onChange={(e) => setForm((p) => ({ ...p, moodle_course_id: e.target.value }))} />
                </div>
              </div>
            </div>
            <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-1.5")}>
              <Label htmlFor={descId} className="text-[13px]">Syllabus / Description</Label>
              <Textarea id={descId} rows={3} placeholder="Key modules, outcomes, or prerequisites..." value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
            </div>
            {canAssignLecturers && (users.length > 0 || form.lecturer_ids.length > 0) && (
              <div style={{ "--i": 4 }} className={cn(studioMotion.in, "flex flex-col gap-2.5 rounded-xl border border-border bg-muted/20 p-3.5")}>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[13px] font-semibold text-foreground">Assigned Lecturers</div>
                  <Badge variant="outline" className="shrink-0 tabular-nums text-[11px]">
                    {assignedLecturers.length} assigned
                  </Badge>
                </div>

                <Select
                  value=""
                  onValueChange={(uid) => {
                    if (uid && !form.lecturer_ids.includes(uid)) {
                      toggleLecturer(uid);
                    }
                  }}
                  disabled={availableLecturers.length === 0}
                >
                  <SelectTrigger className="bg-card dark:bg-[#222428]">
                    <div className="flex min-w-0 items-center gap-2">
                      <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <SelectValue
                        placeholder={
                          availableLecturers.length > 0
                            ? "Search & add lecturer..."
                            : "All users assigned"
                        }
                      />
                    </div>
                  </SelectTrigger>
                  <SelectContent searchable emptyText="No matching lecturers">
                    {availableLecturers.map((u) => (
                      <SelectItem
                        key={u.id}
                        value={u.id}
                        searchText={`${u.name || ""} ${u.email || ""} ${u.roleText || ""}`}
                      >
                        <span className="flex min-w-0 items-center justify-between gap-2">
                          <span className="truncate font-medium">{u.name}</span>
                          {u.isLec ? (
                            <span className="shrink-0 text-[10px] font-medium text-[#6a2ff0] dark:text-[#c3a6ff]">
                              Lecturer
                            </span>
                          ) : u.roleText ? (
                            <span className="shrink-0 text-[10px] text-muted-foreground">
                              {u.roleText}
                            </span>
                          ) : null}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {assignedLecturers.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    No lecturers assigned yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {assignedLecturers.map((lec) => {
                      const initial = String(lec.name || "L").trim().charAt(0).toUpperCase();
                      return (
                        <Badge
                          key={lec.id}
                          variant={lec.isLec ? "violet" : "secondary"}
                          className="animate-in fade-in zoom-in-95 duration-150 gap-1.5 rounded-full py-1 pr-1.5 pl-1 text-xs font-medium"
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                              lec.isLec
                                ? "bg-[#6a2ff0]/15 text-[#6a2ff0] dark:bg-[#a47bff]/25 dark:text-white"
                                : "bg-black/10 text-foreground dark:bg-white/15",
                            )}
                          >
                            {initial}
                          </span>
                          <span className="max-w-[180px] truncate">{lec.name}</span>
                          {lec.isLec && (
                            <span className="text-[10px] opacity-75">(Lecturer)</span>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleLecturer(lec.id)}
                            aria-label={`Remove ${lec.name}`}
                            className="flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-black/15 dark:hover:bg-white/20"
                          >
                            <X className="size-3" />
                          </button>
                        </Badge>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            <label htmlFor={actId} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-muted/20 px-3.5 py-2.5">
              <Checkbox id={actId} checked={form.is_active} onCheckedChange={(v) => setForm((p) => ({ ...p, is_active: Boolean(v) }))} />
              <span className="text-[13px] font-medium">Active course</span>
            </label>
          </div>
          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BatchFormModal({ open, onOpenChange, batch = null, courses = [], users = [], token, onSaved }) {
  const isEdit = Boolean(batch);
  const nameId = useId();
  const startId = useId();
  const endId = useId();
  const capId = useId();
  const schedId = useId();
  const groupId = useId();

  const [form, setForm] = useState({
    name: "",
    course_id: "",
    start_date: "",
    end_date: "",
    capacity: "",
    moodle_group_id: "",
    schedule: "",
    lecturer_id: "none",
    status: "planned",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      batch
        ? {
            name: batch.name || "",
            course_id: batch.course_id || "",
            start_date: batch.start_date ? String(batch.start_date).slice(0, 10) : "",
            end_date: batch.end_date ? String(batch.end_date).slice(0, 10) : "",
            capacity: batch.capacity ? String(batch.capacity) : "",
            moodle_group_id: batch.moodle_group_id ? String(batch.moodle_group_id) : "",
            schedule: batch.schedule || "",
            lecturer_id: batch.lecturer_id || "none",
            status: batch.status || "planned",
          }
        : {
            name: "",
            course_id: courses[0]?.id || "",
            start_date: "",
            end_date: "",
            capacity: "",
            moodle_group_id: "",
            schedule: "",
            lecturer_id: "none",
            status: "planned",
          },
    );
  }, [open, batch, courses]);

  const submit = async (e) => {
    e.preventDefault();
    if (!isEdit && !form.course_id) {
      setError("Pick a course for this batch.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        course_id: form.course_id,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        capacity: form.capacity ? Number(form.capacity) : null,
        moodle_group_id: form.moodle_group_id ? Number(form.moodle_group_id) : null,
        schedule: form.schedule.trim() || null,
        lecturer_id: form.lecturer_id === "none" ? null : form.lecturer_id,
        status: form.status,
      };
      const headers = { Authorization: `Bearer ${token}` };
      if (isEdit) await api.put(`/batches/${batch.id}`, payload, { headers });
      else await api.post("/batches", payload, { headers });
      onSaved?.(isEdit ? "Batch updated." : "Batch created.");
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save batch.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(HERO_DIALOG_CLASS, "sm:max-w-2xl")}>
        <ModalHero
          icon={Layers}
          title={isEdit ? `Edit ${batch.name}` : "Create Batch"}
          subtitle="Assign intake dates, lecturer, capacity, and weekly schedule."
        />
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </div>
            )}
            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "grid grid-cols-1 items-end gap-3 sm:grid-cols-2")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={nameId} className="whitespace-nowrap text-[13px]">Batch Name *</Label>
                <Input id={nameId} required placeholder="e.g. Jan-2027 Evening" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Course *</Label>
                <Select value={form.course_id} onValueChange={(v) => setForm((p) => ({ ...p, course_id: v }))} disabled={isEdit}>
                  <SelectTrigger><SelectValue placeholder="Pick course" /></SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "grid grid-cols-3 items-end gap-3")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={startId} className="whitespace-nowrap text-[13px]">Start Date</Label>
                <Input id={startId} type="date" value={form.start_date} onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={endId} className="whitespace-nowrap text-[13px]">End Date</Label>
                <Input id={endId} type="date" value={form.end_date} onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={capId} className="whitespace-nowrap text-[13px]">Capacity</Label>
                <Input id={capId} type="number" min="1" placeholder="40" value={form.capacity} onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))} />
              </div>
            </div>
            <div style={{ "--i": 3 }} className={cn(studioMotion.in, "grid grid-cols-2 items-end gap-3")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Lecturer</Label>
                <Select value={form.lecturer_id} onValueChange={(v) => setForm((p) => ({ ...p, lecturer_id: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent searchable emptyText="No matching lecturers">
                    <SelectItem value="none">Unassigned</SelectItem>
                    {users.map((u) => {
                      const roles = (u.roles || []).map((r) => r.name).filter(Boolean);
                      const isLec = roles.includes("Lecturer");
                      return (
                        <SelectItem
                          key={u.id}
                          value={u.id}
                          searchText={`${u.name || ""} ${u.email || ""} ${roles.join(" ")}`}
                        >
                          <span className="flex min-w-0 items-center justify-between gap-2">
                            <span className="truncate">{u.name}</span>
                            {isLec && (
                              <span className="shrink-0 text-[10px] text-[#6a2ff0] dark:text-[#c3a6ff]">
                                (Lecturer)
                              </span>
                            )}
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planned">Planned</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1.5fr_1fr]">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={schedId} className="whitespace-nowrap text-[13px]">Schedule</Label>
                <Input id={schedId} placeholder="e.g. Sat & Sun 09:00–13:00 (Hall B / Zoom)" value={form.schedule} onChange={(e) => setForm((p) => ({ ...p, schedule: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={groupId} className="whitespace-nowrap text-[13px]">Moodle Group ID (optional)</Label>
                <Input id={groupId} type="number" min="1" className="font-mono" placeholder="Auto-created on enrol" value={form.moodle_group_id} onChange={(e) => setForm((p) => ({ ...p, moodle_group_id: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create Batch"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BatchSessionsModal({ open, onOpenChange, batch, token, canUpdate }) {
  const topicId = useId();
  const startsId = useId();
  const venueId = useId();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [topic, setTopic] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [venue, setVenue] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !batch) return;
    setLoading(true);
    api
      .get(`/batches/${batch.id}/sessions`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setSessions(res.data?.data?.data || []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [open, batch, token]);

  const addSession = async (e) => {
    e.preventDefault();
    if (!batch || !topic.trim() || !startsAt) return;
    setSaving(true);
    try {
      await api.post(
        `/batches/${batch.id}/sessions`,
        { topic: topic.trim(), starts_at: new Date(startsAt).toISOString(), venue: venue.trim() || null },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setTopic("");
      setStartsAt("");
      setVenue("");
      const res = await api.get(`/batches/${batch.id}/sessions`, { headers: { Authorization: `Bearer ${token}` } });
      setSessions(res.data?.data?.data || []);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(HERO_DIALOG_CLASS, "sm:max-w-2xl")}>
        <ModalHero
          icon={Calendar}
          title={batch ? `Sessions — ${batch.name}` : "Batch Sessions"}
          subtitle="Manage class timetable sessions and lecture venues."
        />
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
          {canUpdate && (
            <form onSubmit={addSession} className="grid grid-cols-1 items-end gap-2.5 rounded-xl border border-border bg-muted/25 p-3.5 sm:grid-cols-[1.2fr_1fr_0.9fr_auto]">
              <div className="flex min-w-0 flex-col gap-1">
                <Label htmlFor={topicId} className="text-xs">Topic *</Label>
                <Input id={topicId} required placeholder="SQL Joins Lab" className="h-9" value={topic} onChange={(e) => setTopic(e.target.value)} />
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <Label htmlFor={startsId} className="text-xs">Starts At *</Label>
                <Input id={startsId} type="datetime-local" required className="h-9" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <Label htmlFor={venueId} className="text-xs">Venue</Label>
                <Input id={venueId} placeholder="Lab 2 / Zoom" className="h-9" value={venue} onChange={(e) => setVenue(e.target.value)} />
              </div>
              <Button type="submit" size="sm" className="h-9" disabled={saving}>
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
                Add
              </Button>
            </form>
          )}
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
          ) : sessions.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-muted-foreground">No sessions scheduled for this batch yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-[13px]">
                  <div>
                    <div className="font-medium">{s.topic}</div>
                    <div className="text-xs text-muted-foreground">{s.venue || "TBD"}</div>
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {new Date(s.starts_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

