"use client";

import { GraduationCap, Link2, Loader2, Search, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { studioMotion } from "@/components/design/StudioPrimitives";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

export function LinkContactModal({
  open,
  onOpenChange,
  conversation,
  token,
  leads = [],
  students = [],
  onLinked,
}) {
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const q = query.trim().toLowerCase();
  const filteredLeads = leads
    .filter((l) => !q || `${l.name} ${l.phone || ""} ${l.email || ""}`.toLowerCase().includes(q))
    .slice(0, 20);
  const filteredStudents = students
    .filter((s) => !q || `${s.full_name} ${s.enrollment_no || ""} ${s.phone || ""} ${s.email || ""}`.toLowerCase().includes(q))
    .slice(0, 20);

  const attach = async (patch) => {
    if (!conversation) return;
    setSaving(true);
    try {
      const res = await api.patch(
        `/communications/conversations/${conversation.id}/link`,
        patch,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      onOpenChange(false);
      onLinked?.(res.data?.data);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg [&_[data-slot=dialog-close]]:text-white/90 [&_[data-slot=dialog-close]]:hover:bg-white/15 [&_[data-slot=dialog-close]]:hover:text-white">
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
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-sm">
                <Link2 className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-[16px] font-semibold text-white">
                  Link Existing Record
                </DialogTitle>
                <DialogDescription className="text-xs text-white/80">
                  Attach {conversation?.contact_name || conversation?.contact} to a Lead or Student.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className={studioMotion.triLine} />
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search name, phone, email, or enrollment no..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <Tabs defaultValue="leads" className="flex min-h-0 flex-1 flex-col gap-2">
            <TabsList className="w-full">
              <TabsTrigger value="leads" className="flex-1 gap-1.5">
                <UserCheck className="size-3.5" />
                Leads ({filteredLeads.length})
              </TabsTrigger>
              <TabsTrigger value="students" className="flex-1 gap-1.5">
                <GraduationCap className="size-3.5" />
                Students ({filteredStudents.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="leads" className="min-h-0 flex-1 overflow-y-auto space-y-1.5 pr-1">
              {filteredLeads.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">No matching leads.</p>
              ) : (
                filteredLeads.map((l) => {
                  const selected = conversation?.lead_id === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      disabled={saving}
                      onClick={() => attach({ lead_id: l.id })}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors cursor-pointer",
                        selected
                          ? "border-[#6a2ff0] bg-[#6a2ff0]/10"
                          : "border-border hover:bg-muted/60",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold">{l.name}</div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {l.phone || "No phone"} · {l.email || "No email"}
                        </div>
                      </div>
                      <Badge variant={selected ? "default" : "slate"} className="shrink-0 text-[10px]">
                        {selected ? "Linked" : l.status}
                      </Badge>
                    </button>
                  );
                })
              )}
            </TabsContent>

            <TabsContent value="students" className="min-h-0 flex-1 overflow-y-auto space-y-1.5 pr-1">
              {filteredStudents.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">No matching students.</p>
              ) : (
                filteredStudents.map((s) => {
                  const selected = conversation?.student_id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={saving}
                      onClick={() => attach({ student_id: s.id })}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors cursor-pointer",
                        selected
                          ? "border-[#6a2ff0] bg-[#6a2ff0]/10"
                          : "border-border hover:bg-muted/60",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold">{s.full_name}</div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {s.enrollment_no} · {s.phone || s.email || "-"}
                        </div>
                      </div>
                      <Badge variant={selected ? "default" : "info"} className="shrink-0 text-[10px]">
                        {selected ? "Linked" : s.status}
                      </Badge>
                    </button>
                  );
                })
              )}
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="border-t border-border bg-card px-4 py-3 flex items-center justify-between sm:justify-between">
          <div className="flex gap-2">
            {conversation?.lead_id && (
              <Button size="sm" variant="ghost" disabled={saving} onClick={() => attach({ lead_id: null })}>
                Unlink Lead
              </Button>
            )}
            {conversation?.student_id && (
              <Button size="sm" variant="ghost" disabled={saving} onClick={() => attach({ student_id: null })}>
                Unlink Student
              </Button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : "Close"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

