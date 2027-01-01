"use client";

import { CalendarDays, Loader2 } from "lucide-react";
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

function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Wide CoDesk-animated Create / Edit Exam Session modal covering
 * schedule window, duration, venue, pass mark, max grade, Moodle quiz ID & instructions.
 */
export function ExamFormModal({ open, onOpenChange, exam = null, courses = [], batches = [], token, onSaved }) {
  const isEdit = Boolean(exam);
  const titleId = useId();
  const opensId = useId();
  const closesId = useId();
  const durId = useId();
  const passId = useId();
  const maxId = useId();
  const venueId = useId();
  const quizId = useId();
  const assignId = useId();
  const instId = useId();

  const [form, setForm] = useState({
    course_id: "",
    batch_id: "all",
    type: "exam",
    title: "",
    opens_at: "",
    closes_at: "",
    duration_min: "60",
    pass_mark: "50",
    max_grade: "100",
    venue: "",
    moodle_quiz_id: "",
    moodle_assignment_id: "",
    instructions: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (exam) {
      setForm({
        course_id: exam.course_id || "",
        batch_id: exam.batch_id || "all",
        type: exam.type || "exam",
        title: exam.title || "",
        opens_at: toLocalInput(exam.opens_at),
        closes_at: toLocalInput(exam.closes_at),
        duration_min: String(exam.duration_min ?? 60),
        pass_mark: String(exam.pass_mark ?? 50),
        max_grade: String(exam.max_grade ?? 100),
        venue: exam.venue || "",
        moodle_quiz_id: exam.moodle_quiz_id ? String(exam.moodle_quiz_id) : "",
        moodle_assignment_id: exam.moodle_assignment_id ? String(exam.moodle_assignment_id) : "",
        instructions: exam.instructions || "",
      });
    } else {
      setForm({
        course_id: courses[0]?.id || "",
        batch_id: "all",
        type: "exam",
        title: "",
        opens_at: "",
        closes_at: "",
        duration_min: "60",
        pass_mark: "50",
        max_grade: "100",
        venue: "",
        moodle_quiz_id: "",
        moodle_assignment_id: "",
        instructions: "",
      });
    }
  }, [open, exam, courses]);

  const courseBatches = batches.filter((b) => b.course_id === form.course_id);

  const submit = async (e) => {
    e.preventDefault();
    if (!isEdit && !form.course_id) {
      setError("Pick a course.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        course_id: form.course_id,
        batch_id: form.batch_id === "all" ? null : form.batch_id,
        type: form.type,
        title: form.title.trim(),
        opens_at: new Date(form.opens_at).toISOString(),
        closes_at: new Date(form.closes_at).toISOString(),
        duration_min: Number(form.duration_min) || 60,
        pass_mark: Number(form.pass_mark) || 50,
        max_grade: Number(form.max_grade) || 100,
        venue: form.venue.trim() || null,
        moodle_quiz_id: form.type === "exam" && form.moodle_quiz_id ? Number(form.moodle_quiz_id) : null,
        moodle_assignment_id: form.type === "assignment" && form.moodle_assignment_id ? Number(form.moodle_assignment_id) : null,
        instructions: form.instructions.trim() || null,
      };
      const headers = { Authorization: `Bearer ${token}` };
      if (isEdit) await api.put(`/exams/${exam.id}`, payload, { headers });
      else await api.post("/exams", payload, { headers });
      onSaved?.(
        isEdit
          ? `${form.type === "assignment" ? "Assignment" : "Exam session"} updated.`
          : `${form.type === "assignment" ? "Assignment" : "Exam session"} scheduled.`,
      );
      onOpenChange(false);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save exam session.");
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
                <CalendarDays className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  {isEdit
                    ? `Edit ${exam.title}`
                    : form.type === "assignment"
                      ? "Schedule Assignment"
                      : "Schedule Exam Session"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  Scope to a specific batch or the whole course, set the window, pass threshold, and Moodle link.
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

            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "grid grid-cols-1 items-end gap-3 sm:grid-cols-[1.5fr_1fr]")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={titleId} className="whitespace-nowrap text-[13px]">Title *</Label>
                <Input id={titleId} required placeholder={form.type === "assignment" ? "e.g. Lab Assignment 1 — ER Diagram" : "e.g. Midterm Exam — DB101"} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="exam">Exam / Quiz</SelectItem>
                    <SelectItem value="assignment">Assignment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "grid grid-cols-1 items-end gap-3 sm:grid-cols-2")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Course *</Label>
                <Select value={form.course_id} onValueChange={(v) => setForm((p) => ({ ...p, course_id: v, batch_id: "all" }))} disabled={isEdit}>
                  <SelectTrigger><SelectValue placeholder="Pick course" /></SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label className="whitespace-nowrap text-[13px]">Batch Scope</Label>
                <Select value={form.batch_id} onValueChange={(v) => setForm((p) => ({ ...p, batch_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="All batches" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All batches (course-wide)</SelectItem>
                    {courseBatches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "grid grid-cols-1 items-end gap-3 sm:grid-cols-2")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={opensId} className="whitespace-nowrap text-[13px]">Opens At *</Label>
                <Input id={opensId} type="datetime-local" required value={form.opens_at} onChange={(e) => setForm((p) => ({ ...p, opens_at: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={closesId} className="whitespace-nowrap text-[13px]">Closes At *</Label>
                <Input id={closesId} type="datetime-local" required value={form.closes_at} onChange={(e) => setForm((p) => ({ ...p, closes_at: e.target.value }))} />
              </div>
            </div>

            <div style={{ "--i": 3 }} className={cn(studioMotion.in, "grid grid-cols-3 items-end gap-3")}>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={durId} className="whitespace-nowrap text-[13px]">Duration (min)</Label>
                <Input id={durId} type="number" min="5" className="tabular-nums" value={form.duration_min} onChange={(e) => setForm((p) => ({ ...p, duration_min: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={passId} className="whitespace-nowrap text-[13px]">Pass Mark (%)</Label>
                <Input id={passId} type="number" min="0" max="100" className="tabular-nums" value={form.pass_mark} onChange={(e) => setForm((p) => ({ ...p, pass_mark: e.target.value }))} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={maxId} className="whitespace-nowrap text-[13px]">Max Grade</Label>
                <Input id={maxId} type="number" min="1" className="tabular-nums" value={form.max_grade} onChange={(e) => setForm((p) => ({ ...p, max_grade: e.target.value }))} />
              </div>
            </div>

            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor={venueId} className="whitespace-nowrap text-[13px]">Venue / Mode</Label>
                <Input id={venueId} placeholder="e.g. Online (Moodle) or Main Hall" value={form.venue} onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))} />
              </div>
              {form.type === "assignment" ? (
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={assignId} className="whitespace-nowrap text-[13px]">Moodle Assignment ID (optional)</Label>
                  <Input id={assignId} type="number" min="1" className="font-mono" placeholder="Enter Moodle assign ID" value={form.moodle_assignment_id} onChange={(e) => setForm((p) => ({ ...p, moodle_assignment_id: e.target.value }))} />
                </div>
              ) : (
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={quizId} className="whitespace-nowrap text-[13px]">Moodle Quiz ID (optional)</Label>
                  <Input id={quizId} type="number" min="1" className="font-mono" placeholder="Number after id= in the quiz link" value={form.moodle_quiz_id} onChange={(e) => setForm((p) => ({ ...p, moodle_quiz_id: e.target.value }))} />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={instId} className="text-[13px]">Candidate Instructions</Label>
              <Textarea id={instId} rows={3} placeholder="Allowed materials, login window, proctoring notes..." value={form.instructions} onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))} />
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving || (!isEdit && !form.course_id)}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : form.type === "assignment" ? "Schedule Assignment" : "Schedule Exam"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

