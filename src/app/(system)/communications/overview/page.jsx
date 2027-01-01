"use client";

import {
  ArrowRight,
  Ban,
  BarChart3,
  CheckCircle2,
  Flag,
  Inbox,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  PhoneMissed,
  PhoneOff,
  RefreshCw,
  Send,
  Settings,
  Share2,
  Smartphone,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  StudioHeroBanner,
  StudioIconTile,
  StudioKpiCard,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePermission } from "@/hooks/use-permission";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";

const CHANNEL_META = {
  whatsapp: { label: "WhatsApp", icon: MessageCircle, tone: "emerald", badge: "success", href: "/communications?channel=whatsapp" },
  telegram: { label: "Telegram", icon: Send, tone: "blue", badge: "info", href: "/communications?channel=telegram" },
  email: { label: "Email", icon: Mail, tone: "orange", badge: "orange", href: "/communications?channel=email" },
  meta: { label: "Meta", icon: Share2, tone: "pink", badge: "violet", href: "/communications?channel=meta" },
  sms: { label: "SMS", icon: Smartphone, tone: "violet", badge: "violet", href: "/communications?channel=sms&tab=outbox" },
};

const RANGE_OPTIONS = [
  { days: 7, label: "7D" },
  { days: 14, label: "14D" },
  { days: 30, label: "30D" },
  { days: 90, label: "90D" },
];

function fmtDuration(sec) {
  const s = Math.max(0, Number(sec || 0));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

export default function CommunicationsOverviewPage() {
  const gradInId = useId();
  const gradOutId = useId();
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const token = session?.accessToken || "";

  const canOverview = hasPermission("communications:overview");
  const canCalls = hasPermission("communications:calls");
  const canIntegrations = hasPermission("settings:integrations");

  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token || !canOverview) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/communications/overview?days=${days}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(res.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load inbox analytics.");
    } finally {
      setLoading(false);
    }
  }, [token, canOverview, days]);

  useEffect(() => {
    load();
  }, [load]);

  if (!canOverview) {
    return (
      <AccessDenied message="You need communications:overview permission to view Inbox analytics." />
    );
  }

  const s = data?.summary;
  const trend = (data?.daily_trend || []).map((d) => ({
    ...d,
    label: new Date(`${d.date}T00:00:00`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
  }));
  const statusTotal = Math.max(
    1,
    Object.values(data?.status_counts || {}).reduce((acc, n) => acc + Number(n || 0), 0),
  );
  const callingCaps = data?.calling_capabilities;

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Omnichannel Analytics"
        title="Inbox Overview"
        subtitle="Track message volume, delivery health, per-channel queues, agent workload, lead conversions, and WhatsApp calls."
        icon={BarChart3}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-white/20 bg-white/10 p-0.5">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setDays(opt.days)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer tabular-nums",
                    days === opt.days
                      ? "bg-white text-[#1e1b2e]"
                      : "text-white/80 hover:text-white",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={load}
              disabled={loading}
              className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button size="sm" asChild className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]">
              <Link href="/communications?channel=all">
                <Inbox className="size-4" />
                Open Inbox
              </Link>
            </Button>
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-3 xl:grid-cols-6">
        <StudioKpiCard
          index={1}
          label="Open Chats"
          value={s ? s.open_conversations.toLocaleString() : "—"}
          sub={s ? `${s.unread_conversations} unread` : "Active threads"}
          icon={MessageSquare}
          tone="violet"
        />
        <StudioKpiCard
          index={2}
          label="Unassigned"
          value={s ? s.unassigned_conversations.toLocaleString() : "—"}
          sub={s ? `${s.flagged_conversations} flagged` : "Needs owner"}
          icon={Flag}
          tone="orange"
        />
        <StudioKpiCard
          index={3}
          label="Message Volume"
          value={s ? (s.inbound_messages + s.outbound_messages).toLocaleString() : "—"}
          sub={s ? `${s.inbound_messages} in · ${s.outbound_messages} out` : `Last ${days}d`}
          icon={Send}
          tone="blue"
        />
        <StudioKpiCard
          index={4}
          label="Delivery Rate"
          value={s ? `${s.delivery_rate}%` : "—"}
          sub={s ? `${s.failed_messages} failed` : "Outbound health"}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StudioKpiCard
          index={5}
          label="Leads Converted"
          value={s ? s.converted_leads.toLocaleString() : "—"}
          sub={s ? `${s.conversion_rate}% of chats` : "Inbox → Leads"}
          icon={UserPlus}
          tone="pink"
        />
        <StudioKpiCard
          index={6}
          label="Blocked / Spam"
          value={s ? s.blocked_conversations.toLocaleString() : "—"}
          sub={s && canCalls ? `${s.calls_total} calls (${s.calls_recorded} rec)` : "Filtered senders"}
          icon={Ban}
          tone="slate"
        />
      </div>

      {/* Per-Channel Cards (click straight into each permitted channel) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {(data?.by_channel || [])
          // Temporarily hide email & telegram cards until those inboxes are enabled
          .filter((ch) => !["email", "telegram"].includes(ch.channel))
          .map((ch, idx) => {
          const meta = CHANNEL_META[ch.channel] || CHANNEL_META.whatsapp;
          const Icon = meta.icon;
          return (
            <Link
              key={ch.channel}
              href={meta.href}
              style={{ "--i": idx + 1 }}
              className={cn(
                studioMotion.in,
                studioMotion.card,
                "group flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition-all hover:border-[#6a2ff0]/40",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <StudioIconTile icon={Icon} tone={meta.tone} />
                  <span className="text-[14px] font-semibold text-foreground">
                    {meta.label}
                  </span>
                </div>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-[#6a2ff0]" />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-muted/40 py-1.5">
                  <div className="text-[14px] font-bold tabular-nums">{ch.open}</div>
                  <div className="text-[10px] text-muted-foreground">Open</div>
                </div>
                <div className="rounded-lg bg-muted/40 py-1.5">
                  <div className="text-[14px] font-bold tabular-nums text-[#6a2ff0] dark:text-[#c3a6ff]">
                    {ch.unread}
                  </div>
                  <div className="text-[10px] text-muted-foreground">Unread</div>
                </div>
                <div className="rounded-lg bg-muted/40 py-1.5">
                  <div className="text-[14px] font-bold tabular-nums">{ch.messages_sent}</div>
                  <div className="text-[10px] text-muted-foreground">Sent</div>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[10.5px] text-muted-foreground">
                  <span>Delivery</span>
                  <span className="font-semibold tabular-nums text-foreground">{ch.delivery_rate}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${ch.delivery_rate}%` }}
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Volume Trend Chart + Status & Calling Sidebar */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
        <StudioSection
          index={2}
          title="Message Volume Trend"
          description={`Daily inbound customer messages vs outbound replies over the last ${days} days.`}
          icon={BarChart3}
          tone="violet"
        >
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id={gradInId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id={gradOutId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6a2ff0" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6a2ff0" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                      fontSize: "12px",
                    }}
                  />
                  <Area type="monotone" dataKey="inbound" name="Inbound" stroke="#10b981" strokeWidth={2} fill={`url(#${gradInId})`} />
                  <Area type="monotone" dataKey="outbound" name="Outbound" stroke="#6a2ff0" strokeWidth={2} fill={`url(#${gradOutId})`} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </StudioSection>

        <div className="flex flex-col gap-4">
          <StudioSection index={3} title="Status Breakdown" icon={Inbox} tone="blue">
            <div className="flex flex-col gap-2.5">
              {[
                { key: "open", label: "Open", color: "bg-emerald-500" },
                { key: "pending", label: "Pending", color: "bg-amber-500" },
                { key: "snoozed", label: "Snoozed", color: "bg-sky-500" },
                { key: "closed", label: "Closed", color: "bg-slate-400" },
              ].map((row) => {
                const count = Number(data?.status_counts?.[row.key] || 0);
                const pct = Math.round((count / statusTotal) * 100);
                return (
                  <div key={row.key}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{row.label}</span>
                      <span className="font-semibold tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full transition-all", row.color)} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </StudioSection>

          {canCalls && (
            <StudioSection
              index={4}
              title="WhatsApp Calling Health"
              icon={callingCaps?.enabled ? PhoneCall : PhoneOff}
              tone={callingCaps?.enabled ? "emerald" : "slate"}
            >
              <div className="flex flex-col gap-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Meta Status</span>
                  <Badge variant={callingCaps?.enabled ? "success" : "slate"} className="text-[10px]">
                    {callingCaps?.enabled ? "Enabled" : callingCaps?.status || "Disabled"}
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                  <div className="rounded-lg bg-muted/40 py-2">
                    <div className="text-[14px] font-bold tabular-nums">{s?.calls_total ?? 0}</div>
                    <div className="text-[10px] text-muted-foreground">Calls</div>
                  </div>
                  <div className="rounded-lg bg-muted/40 py-2">
                    <div className="inline-flex items-center gap-0.5 text-[14px] font-bold tabular-nums text-red-500">
                      <PhoneMissed className="size-3" />
                      {s?.calls_missed ?? 0}
                    </div>
                    <div className="text-[10px] text-muted-foreground">Missed</div>
                  </div>
                  <div className="rounded-lg bg-muted/40 py-2">
                    <div className="text-[14px] font-bold tabular-nums">
                      {fmtDuration(s?.avg_call_duration)}
                    </div>
                    <div className="text-[10px] text-muted-foreground">Avg dur</div>
                  </div>
                </div>
                {canIntegrations && (
                  <Button size="sm" variant="outline" asChild className="mt-1 w-full">
                    <Link href="/settings?tab=channels">
                      <Settings className="size-3.5" />
                      Manage Calling Settings
                    </Link>
                  </Button>
                )}
              </div>
            </StudioSection>
          )}
        </div>
      </div>

      {/* Agent Leaderboard + Needs Attention Queue */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <StudioSection
          index={4}
          title="Team Workload & Leaderboard"
          description="Assigned chats, replies, internal notes, and lead conversions per staff member."
          icon={Users}
          tone="emerald"
          noPadding
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Open</TableHead>
                <TableHead className="text-right">Replies</TableHead>
                <TableHead className="text-right">Notes</TableHead>
                <TableHead className="text-right">Leads</TableHead>
                <TableHead className="text-right">Resolved</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.agents || []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                    No assigned conversations yet.
                  </TableCell>
                </TableRow>
              ) : (
                (data?.agents || []).map((ag) => (
                  <TableRow key={ag.user_id}>
                    <TableCell className="text-[13px] font-semibold">{ag.name}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">{ag.open}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">{ag.replies}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs text-amber-600">{ag.notes}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs text-emerald-600">{ag.converted}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs font-semibold">{ag.resolution_rate}%</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </StudioSection>

        <StudioSection
          index={5}
          title="Needs Attention Queue"
          description="Unassigned, flagged, or high-priority active chats."
          icon={Flag}
          tone="orange"
          noPadding
        >
          <div className="divide-y divide-border">
            {(data?.attention_queue || []).length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                All clear — no flagged, urgent, or unassigned chats waiting.
              </div>
            ) : (
              (data?.attention_queue || []).map((item) => {
                const meta = CHANNEL_META[item.channel] || CHANNEL_META.whatsapp;
                return (
                  <Link
                    key={item.id}
                    href={`/communications?channel=${item.channel}&conv=${item.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {item.is_flagged && <Flag className="size-3 fill-amber-500 text-amber-500 shrink-0" />}
                        <span className="truncate text-[13px] font-semibold text-foreground">
                          {item.contact_name || item.contact}
                        </span>
                        <Badge variant={meta.badge} className="text-[9.5px] px-1.5 py-0">
                          {meta.label}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                        {item.last_message_preview || item.contact}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {!item.assignee_name ? (
                        <Badge variant="orange" className="text-[10px]">Unassigned</Badge>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">{item.assignee_name}</span>
                      )}
                      {item.unread_count > 0 && (
                        <Badge className="text-[10px] tabular-nums">{item.unread_count}</Badge>
                      )}
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </StudioSection>
      </div>
    </div>
  );
}
