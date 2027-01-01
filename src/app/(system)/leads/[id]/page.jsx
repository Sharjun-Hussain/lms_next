"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  History,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  Send,
  Trash2,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useState } from "react";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import {
  StudioHeroBanner,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { LeadFormModal } from "@/components/leads/LeadFormModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

export default function LeadDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const confirm = useConfirm();
  const activityBodyId = useId();
  const dealValueId = useId();
  const msgBodyId = useId();

  const canView = hasPermission("leads:view");
  const canUpdate = hasPermission("leads:update");
  const canDelete = hasPermission("leads:delete");
  const token = session?.accessToken || "";
  const authHeaders = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [lead, setLead] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editOpen, setEditOpen] = useState(false);

  const [activityType, setActivityType] = useState("note");
  const [activityBody, setActivityBody] = useState("");
  const [posting, setPosting] = useState(false);

  const [msgChannel, setMsgChannel] = useState("whatsapp");
  const [msgBody, setMsgBody] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const [dealValue, setDealValue] = useState("");
  const [converting, setConverting] = useState(false);

  const loadLead = useCallback(async () => {
    if (!token || !canView || !id) return;
    setLoading(true);
    try {
      const [lRes, uRes, cRes] = await Promise.all([
        api.get(`/leads/${id}`, authHeaders()),
        api.get("/users?page=1&size=100", authHeaders()).catch(() => ({ data: { data: { data: [] } } })),
        api.get("/courses", authHeaders()).catch(() => ({ data: { data: { data: [] } } })),
      ]);
      setLead(lRes.data?.data || null);
      setUsers(uRes.data?.data?.data || []);
      setCourses(cRes.data?.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load lead.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, id, authHeaders]);

  useEffect(() => {
    loadLead();
  }, [loadLead]);

  const changeStatus = async (status) => {
    try {
      await api.patch(`/leads/${id}/status`, { status }, authHeaders());
      await loadLead();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update status.");
    }
  };

  const addActivity = async (e) => {
    e.preventDefault();
    if (!activityBody.trim()) return;
    setPosting(true);
    try {
      await api.post(
        `/leads/${id}/activities`,
        { type: activityType, body: activityBody.trim() },
        authHeaders(),
      );
      setActivityBody("");
      await loadLead();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add activity.");
    } finally {
      setPosting(false);
    }
  };

  const sendDirectMessage = async (e) => {
    e.preventDefault();
    if (!msgBody.trim()) return;
    setSendingMsg(true);
    setError("");
    setNotice("");
    try {
      await api.post(
        `/leads/${id}/send-message`,
        { channel: msgChannel, body: msgBody.trim() },
        authHeaders(),
      );
      setMsgBody("");
      setNotice(`Sent ${msgChannel} message.`);
      await loadLead();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send message.");
    } finally {
      setSendingMsg(false);
    }
  };

  const toggleDone = async (activity) => {
    try {
      await api.patch(
        `/activities/${activity.id}/done`,
        { done: !activity.done_at },
        authHeaders(),
      );
      await loadLead();
    } catch {
      // ignore
    }
  };

  const convertToDeal = async () => {
    setConverting(true);
    try {
      await api.post(
        `/leads/${id}/convert`,
        { value: Number(dealValue) || 0 },
        authHeaders(),
      );
      router.push("/pipeline");
    } catch (err) {
      setError(err.response?.data?.message || "Could not convert lead.");
    } finally {
      setConverting(false);
    }
  };

  const deleteLead = async () => {
    const ok = await confirm({
      title: "Delete this lead?",
      description: `This will remove "${lead?.name || "this lead"}" and return you to the Leads list.`,
      confirmLabel: "Delete lead",
    });
    if (!ok) return;
    try {
      await api.delete(`/leads/${id}`, authHeaders());
      router.push("/leads");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete lead.");
    }
  };

  if (!canView) {
    return (
      <AccessDenied message="You need leads:view permission to view lead details." />
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="size-6 animate-spin text-[#6a2ff0]" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-red-600">{error || "Lead not found."}</p>
        <Button variant="outline" size="sm" asChild className="w-fit">
          <Link href="/leads">
            <ArrowLeft className="size-4" />
            Back to leads
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow={`${lead.source} · ${lead.priority} priority`}
        title={lead.name}
        subtitle={`${lead.phone || "No phone"} · ${lead.email || "No email"}`}
        meta={`Stage: ${lead.status} · Counselor: ${lead.assignee?.name || "Unassigned"}`}
        icon={UserPlus}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canUpdate && (
              <Button
                size="sm"
                className="bg-white text-[#130c2e] hover:bg-white/90"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="size-4" />
                Edit
              </Button>
            )}
            {canDelete && (
              <Button
                size="sm"
                variant="outline"
                className="border-white/25 bg-white/10 text-white hover:bg-red-600 hover:text-white hover:border-red-600"
                onClick={deleteLead}
              >
                <Trash2 className="size-4" />
                Delete
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              asChild
            >
              <Link href="/leads">
                <ArrowLeft className="size-4" />
                All leads
              </Link>
            </Button>
          </div>
        }
      />

      {notice && (
        <div className="animate-page-enter rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-[13px] text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="animate-page-enter rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-[13px] text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left column */}
        <div className="flex flex-col gap-4">
          <StudioSection index={1} title="Quick Controls" tone="violet">
            <div className="flex flex-col gap-3.5 text-[13px]">
              <dl className="flex flex-col gap-2">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Course</dt>
                  <dd className="font-medium text-right">{lead.course_interest_text || "-"}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Campaign</dt>
                  <dd className="font-medium text-right">{lead.campaign || "-"}</dd>
                </div>
              </dl>

              {canUpdate && (
                <>
                  <div className="flex flex-col gap-1.5 border-t border-border pt-3">
                    <Label className="text-xs">Stage</Label>
                    <Select value={lead.status} onValueChange={changeStatus}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">New</SelectItem>
                        <SelectItem value="contacted">Contacted</SelectItem>
                        <SelectItem value="qualified">Qualified</SelectItem>
                        <SelectItem value="won">Won</SelectItem>
                        <SelectItem value="lost">Lost</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-2 border-t border-border pt-3">
                    <Label htmlFor={dealValueId} className="text-xs">
                      Convert to Deal (expected value LKR)
                    </Label>
                    <Input
                      id={dealValueId}
                      type="number"
                      min={0}
                      placeholder="0.00"
                      value={dealValue}
                      onChange={(e) => setDealValue(e.target.value)}
                    />
                    <Button size="sm" onClick={convertToDeal} disabled={converting}>
                      {converting ? <Loader2 className="size-4 animate-spin" /> : <ArrowUpRight className="size-4" />}
                      Convert to pipeline
                    </Button>
                  </div>
                </>
              )}
            </div>
          </StudioSection>

          <StudioSection index={2} title="Stage History" icon={History} tone="pink">
            {(lead.stage_history || []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No history yet.</p>
            ) : (
              <ul className="flex flex-col gap-2.5 text-xs">
                {lead.stage_history.map((h) => (
                  <li key={h.id} className="flex flex-col gap-0.5 border-l-2 border-[#6a2ff0]/40 pl-3">
                    <span className="font-medium text-foreground">
                      {h.from_status ? `${h.from_status} → ` : ""}
                      {h.to_status}
                    </span>
                    <span className="text-muted-foreground">
                      {h.changer?.name || "System"} · {new Date(h.created_at).toLocaleString()}
                    </span>
                    {h.note && <span className="text-muted-foreground italic">{h.note}</span>}
                  </li>
                ))}
              </ul>
            )}
          </StudioSection>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          {canUpdate && (
            <StudioSection index={2} title="Send Direct Message" icon={MessageCircle} tone="emerald">
              <form onSubmit={sendDirectMessage} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={msgChannel} onValueChange={setMsgChannel}>
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="sms">SMS</SelectItem>
                      <SelectItem value="telegram">Telegram</SelectItem>
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground">
                    To: {msgChannel === "email" ? lead.email || "missing email" : lead.phone || "missing phone"}
                  </span>
                </div>
                <Textarea
                  id={msgBodyId}
                  rows={2}
                  placeholder={`Write a ${msgChannel} message to ${lead.name}...`}
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                />
                <Button type="submit" size="sm" className="w-fit" disabled={sendingMsg}>
                  {sendingMsg ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  Send {msgChannel}
                </Button>
              </form>
            </StudioSection>
          )}

          {canUpdate && (
            <StudioSection index={3} title="Log Activity or Follow-up Task" icon={Plus} tone="violet">
              <form onSubmit={addActivity} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={activityBodyId} className="text-xs text-muted-foreground">
                    Activity type
                  </Label>
                  <Select value={activityType} onValueChange={setActivityType}>
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="note">Note</SelectItem>
                      <SelectItem value="call">Call</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="task">Task</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Textarea
                  id={activityBodyId}
                  rows={2}
                  placeholder="Write a call summary, counseling note, or follow-up task..."
                  value={activityBody}
                  onChange={(e) => setActivityBody(e.target.value)}
                />
                <Button type="submit" size="sm" className="w-fit" disabled={posting}>
                  {posting ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  Add to timeline
                </Button>
              </form>
            </StudioSection>
          )}

          <StudioSection index={4} title="Activity Timeline" tone="blue">
            {(lead.activities || []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No activities yet.</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {lead.activities.map((act, idx) => (
                  <li
                    key={act.id}
                    style={{ "--i": Math.min(idx + 1, 10) }}
                    className={cn(
                      studioMotion.in,
                      "flex items-start justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3.5",
                    )}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="violet">{act.type}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {act.author?.name || "System"} · {new Date(act.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className={cn("text-[13px]", act.done_at && "line-through text-muted-foreground")}>
                        {act.body}
                      </p>
                    </div>
                    {act.type === "task" && canUpdate && (
                      <Button size="icon" variant="ghost" onClick={() => toggleDone(act)} aria-label="Toggle task done">
                        <CheckCircle2 className={cn("size-4", act.done_at ? "text-emerald-600" : "text-muted-foreground")} />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </StudioSection>
        </div>
      </div>

      <LeadFormModal
        open={editOpen}
        onOpenChange={setEditOpen}
        lead={lead}
        token={token}
        users={users}
        courses={courses}
        onSaved={() => {
          setNotice("Lead updated.");
          loadLead();
        }}
      />
    </div>
  );
}
