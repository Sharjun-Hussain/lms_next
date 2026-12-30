"use client";

import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Inbox,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Smartphone,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { ComposeMessageModal } from "@/components/communications/ComposeMessageModal";
import { TemplateFormModal } from "@/components/communications/TemplateFormModal";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const CHANNEL_STYLE = {
  whatsapp: { label: "WhatsApp", tone: "emerald", badge: "success", icon: MessageCircle },
  telegram: { label: "Telegram", tone: "blue", badge: "info", icon: MessageSquare },
  email: { label: "Email", tone: "orange", badge: "orange", icon: Mail },
  sms: { label: "SMS", tone: "violet", badge: "violet", icon: Smartphone },
  meta: { label: "Meta", tone: "pink", badge: "violet", icon: MessageCircle },
};

const STATUS_BADGE = {
  queued: "slate",
  sent: "info",
  delivered: "success",
  read: "default",
  failed: "destructive",
};

function fmtRelative(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function csvCell(val) {
  const raw = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function extractVars(text) {
  const out = new Set();
  for (const m of String(text || "").matchAll(/\{\{\s*(\w+)\s*\}\}/g)) {
    if (m[1]) out.add(m[1]);
  }
  return Array.from(out);
}

export default function CommunicationsPage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();

  const canView = hasPermission("communications:view");
  const canCreate = hasPermission("communications:create");
  const canUpdate = hasPermission("communications:update");
  const canDelete = hasPermission("communications:delete");
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [tab, setTab] = useState("inbox");
  const [notice, setNotice] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Summary & channel status
  const [stats, setStats] = useState(null);
  const [channelStatus, setChannelStatus] = useState(null);
  const [leads, setLeads] = useState([]);
  const [students, setStudents] = useState([]);

  // Inbox state
  const [conversations, setConversations] = useState([]);
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [convSearch, setConvSearch] = useState("");
  const [convChannel, setConvChannel] = useState("all");
  const [convStatus, setConvStatus] = useState("all");
  const [convUnreadOnly, setConvUnreadOnly] = useState(false);
  const [selectedConv, setSelectedConv] = useState(null);
  const [thread, setThread] = useState([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [reply, setReply] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  // Outbox state
  const [messages, setMessages] = useState([]);
  const [loadingOutbox, setLoadingOutbox] = useState(true);
  const [msgTotal, setMsgTotal] = useState(0);
  const [msgPage, setMsgPage] = useState(1);
  const [msgPages, setMsgPages] = useState(1);
  const [msgSearch, setMsgSearch] = useState("");
  const [msgChannel, setMsgChannel] = useState("all");
  const [msgStatus, setMsgStatus] = useState("all");
  const [msgSort, setMsgSort] = useState("newest");
  const [expandedMsgId, setExpandedMsgId] = useState(null);
  const [retryingId, setRetryingId] = useState(null);

  // Templates state
  const [templates, setTemplates] = useState([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [tplSearch, setTplSearch] = useState("");
  const [tplChannel, setTplChannel] = useState("all");
  const [tplActiveFilter, setTplActiveFilter] = useState("all");
  const [tplView, setTplView] = useState("cards"); // cards | table

  // Modals
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeDefaults, setComposeDefaults] = useState({
    channel: "whatsapp",
    templateKey: "none",
  });
  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState(null);

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const loadMeta = useCallback(async () => {
    if (!token || !canView) return;
    const [statsRes, statusRes, leadsRes, studentsRes] = await Promise.all([
      api.get("/communications/stats", auth()).catch(() => null),
      api.get("/integrations/status", auth()).catch(() => null),
      api.get("/leads?page=1&size=100", auth()).catch(() => null),
      api.get("/students?page=1&size=100", auth()).catch(() => null),
    ]);
    if (statsRes?.data?.data) setStats(statsRes.data.data);
    if (statusRes?.data?.data) setChannelStatus(statusRes.data.data);
    setLeads(leadsRes?.data?.data?.data || []);
    setStudents(studentsRes?.data?.data?.data || []);
  }, [token, canView, auth]);

  const loadInbox = useCallback(async () => {
    if (!token || !canView) return;
    setLoadingInbox(true);
    try {
      const params = new URLSearchParams({ size: "50" });
      if (convSearch.trim()) params.set("search", convSearch.trim());
      if (convChannel !== "all") params.set("channel", convChannel);
      if (convStatus !== "all") params.set("status", convStatus);
      if (convUnreadOnly) params.set("unread_only", "true");
      const res = await api.get(`/communications/conversations?${params}`, auth());
      setConversations(res.data?.data?.data || []);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load inbox.");
    } finally {
      setLoadingInbox(false);
    }
  }, [token, canView, auth, convSearch, convChannel, convStatus, convUnreadOnly, flash]);

  const loadOutbox = useCallback(async () => {
    if (!token || !canView) return;
    setLoadingOutbox(true);
    try {
      const params = new URLSearchParams({
        page: String(msgPage),
        size: "25",
        sort: msgSort,
      });
      if (msgSearch.trim()) params.set("search", msgSearch.trim());
      if (msgChannel !== "all") params.set("channel", msgChannel);
      if (msgStatus !== "all") params.set("status", msgStatus);
      const res = await api.get(`/communications/messages?${params}`, auth());
      const rows = res.data?.data?.data || [];
      const pagination = res.data?.data?.pagination;
      setMessages(rows);
      setMsgTotal(pagination?.total ?? rows.length);
      setMsgPages(Math.max(1, pagination?.pages ?? Math.ceil((pagination?.total ?? rows.length) / 25)));
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load outbox.");
    } finally {
      setLoadingOutbox(false);
    }
  }, [token, canView, auth, msgPage, msgSort, msgSearch, msgChannel, msgStatus, flash]);

  const loadTemplates = useCallback(async () => {
    if (!token || !canView) return;
    setLoadingTemplates(true);
    try {
      const params = new URLSearchParams();
      if (tplSearch.trim()) params.set("search", tplSearch.trim());
      if (tplChannel !== "all") params.set("channel", tplChannel);
      if (tplActiveFilter !== "all") params.set("is_active", tplActiveFilter);
      const res = await api.get(`/communications/templates?${params}`, auth());
      setTemplates(res.data?.data?.data || []);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not load templates.");
    } finally {
      setLoadingTemplates(false);
    }
  }, [token, canView, auth, tplSearch, tplChannel, tplActiveFilter, flash]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadInbox();
  }, [loadInbox]);

  useEffect(() => {
    loadOutbox();
  }, [loadOutbox]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const handleRefreshAll = async () => {
    setRefreshing(true);
    await Promise.all([loadMeta(), loadInbox(), loadOutbox(), loadTemplates()]);
    setRefreshing(false);
  };

  const openConversation = async (conv) => {
    setSelectedConv(conv);
    setLoadingThread(true);
    try {
      const res = await api.get(
        `/communications/conversations/${conv.id}/messages`,
        auth(),
      );
      setThread(res.data?.data?.data || []);
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, unread_count: 0 } : c)),
      );
      loadMeta();
    } catch {
      setThread([]);
    } finally {
      setLoadingThread(false);
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!selectedConv || !reply.trim()) return;
    setSendingReply(true);
    try {
      await api.post(
        `/communications/conversations/${selectedConv.id}/reply`,
        { body: reply.trim() },
        auth(),
      );
      setReply("");
      await openConversation(selectedConv);
      await Promise.all([loadInbox(), loadOutbox(), loadMeta()]);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not send reply.");
    } finally {
      setSendingReply(false);
    }
  };

  const toggleConversationStatus = async (conv) => {
    const nextStatus = conv.status === "open" ? "closed" : "open";
    try {
      await api.patch(
        `/communications/conversations/${conv.id}/status`,
        { status: nextStatus },
        auth(),
      );
      setSelectedConv((prev) =>
        prev?.id === conv.id ? { ...prev, status: nextStatus } : prev,
      );
      await Promise.all([loadInbox(), loadMeta()]);
      flash("success", `Conversation marked ${nextStatus}.`);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not update status.");
    }
  };

  const retryMessage = async (msgId) => {
    setRetryingId(msgId);
    try {
      await api.post(`/communications/messages/${msgId}/retry`, {}, auth());
      flash("success", "Message re-sent successfully.");
      await Promise.all([loadOutbox(), loadMeta()]);
    } catch (err) {
      flash("error", err.response?.data?.message || "Retry failed.");
      await loadOutbox();
    } finally {
      setRetryingId(null);
    }
  };

  const exportOutboxCsv = () => {
    const header = ["Time", "Channel", "To", "Template", "Status", "Subject", "Body", "Error"];
    const lines = [
      header.map(csvCell).join(","),
      ...messages.map((m) =>
        [
          new Date(m.created_at).toISOString(),
          m.channel,
          m.to,
          m.template_key || "",
          m.status,
          m.subject || "",
          m.body || "",
          m.error || "",
        ]
          .map(csvCell)
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `communications-outbox-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleTemplateActive = async (tpl) => {
    try {
      await api.put(
        `/communications/templates/${tpl.id}`,
        { is_active: !tpl.is_active },
        auth(),
      );
      await Promise.all([loadTemplates(), loadMeta()]);
      flash("success", `Template ${!tpl.is_active ? "activated" : "paused"}.`);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not update template.");
    }
  };

  const duplicateTemplate = async (tpl) => {
    try {
      await api.post(
        "/communications/templates",
        {
          channel: tpl.channel,
          key: `${tpl.key}_copy`,
          language: tpl.language || "en",
          subject: tpl.subject || null,
          body: tpl.body,
          provider_template_name: tpl.provider_template_name || null,
          variables: tpl.variables || null,
          is_active: false,
        },
        auth(),
      );
      await Promise.all([loadTemplates(), loadMeta()]);
      flash("success", `Duplicated as ${tpl.key}_copy (inactive).`);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not duplicate template.");
    }
  };

  const deleteTemplate = async (id) => {
    try {
      await api.delete(`/communications/templates/${id}`, auth());
      await Promise.all([loadTemplates(), loadMeta()]);
      flash("success", "Template deleted.");
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not delete template.");
    }
  };

  const replyTemplates = useMemo(
    () =>
      selectedConv
        ? templates.filter(
            (t) => t.channel === selectedConv.channel && t.is_active !== false,
          )
        : [],
    [templates, selectedConv],
  );

  if (!canView) {
    return (
      <AccessDenied message="You need communications:view permission to access Communications." />
    );
  }

  const waReady = Boolean(channelStatus?.whatsapp?.configured);
  const tgReady = Boolean(channelStatus?.telegram?.configured);

  return (
    <div className="flex flex-col gap-5">
      {/* CoDesk animated hero banner */}
      <StudioHeroBanner
        eyebrow="Omnichannel Messaging"
        title="Communications Hub"
        subtitle="Two-way WhatsApp & Telegram inbox, outbound delivery logs, broadcasts, and reusable templates."
        icon={MessageSquare}
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefreshAll}
              disabled={refreshing}
              className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
              Refresh
            </Button>
            {canCreate && (
              <Button
                size="sm"
                onClick={() => {
                  setComposeDefaults({ channel: "whatsapp", templateKey: "none" });
                  setComposeOpen(true);
                }}
                className="bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
              >
                <Send className="size-4" />
                Compose / Broadcast
              </Button>
            )}
          </>
        }
      >
        <div className="relative flex flex-wrap items-center gap-2 border-t border-white/10 px-5 py-2.5 sm:px-6">
          <Link
            href="/settings?tab=channels"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 transition-colors hover:bg-white/20"
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                waReady ? "bg-emerald-400" : "bg-amber-400",
              )}
            />
            WhatsApp: {waReady ? "Connected" : "Setup"}
          </Link>
          <Link
            href="/settings?tab=channels"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 transition-colors hover:bg-white/20"
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                tgReady ? "bg-emerald-400" : "bg-amber-400",
              )}
            />
            Telegram: {tgReady ? "Connected" : "Setup"}
          </Link>
          <Link
            href="/settings?tab=email_sms"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 transition-colors hover:bg-white/20"
          >
            <Settings className="size-3" />
            Email & SMS Settings
          </Link>
        </div>
      </StudioHeroBanner>

      {/* Live KPI strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StudioKpiCard
          index={1}
          label="Total Outbound"
          value={stats ? stats.total_messages.toLocaleString() : "—"}
          sub={
            stats
              ? `${stats.sent_count} sent · ${stats.failed_count} failed`
              : "All channels"
          }
          icon={Send}
          tone="violet"
        />
        <StudioKpiCard
          index={2}
          label="Delivery Rate"
          value={stats ? `${stats.delivery_rate}%` : "—"}
          sub={
            stats
              ? `${stats.delivered_count} confirmed delivered/read`
              : "Last dispatch ratio"
          }
          icon={CheckCircle2}
          tone="emerald"
        />
        <StudioKpiCard
          index={3}
          label="Open Conversations"
          value={stats ? stats.open_conversations.toLocaleString() : "—"}
          sub={
            stats
              ? `${stats.unread_conversations} unread waiting`
              : "Live inbox threads"
          }
          icon={Inbox}
          tone="blue"
        />
        <StudioKpiCard
          index={4}
          label="Active Templates"
          value={stats ? stats.active_templates.toLocaleString() : "—"}
          sub="WhatsApp, Email, SMS & Telegram"
          icon={FileText}
          tone="orange"
        />
      </div>

      {notice && (
        <div
          className={cn(
            studioMotion.in,
            "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[13px]",
            notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
          )}
        >
          {notice.type === "error" ? (
            <XCircle className="size-4 shrink-0" />
          ) : (
            <CheckCircle2 className="size-4 shrink-0" />
          )}
          {notice.text}
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="inbox" className="gap-1.5">
              <Inbox className="size-3.5" />
              Inbox
              {stats?.unread_conversations > 0 && (
                <Badge className="ml-0.5 px-1.5 py-0 text-[10px] tabular-nums">
                  {stats.unread_conversations}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="outbox" className="gap-1.5">
              <Send className="size-3.5" />
              Outbox
              {stats?.failed_count > 0 && (
                <Badge variant="destructive" className="ml-0.5 px-1.5 py-0 text-[10px] tabular-nums">
                  {stats.failed_count}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="templates" className="gap-1.5">
              <FileText className="size-3.5" />
              Templates
            </TabsTrigger>
            <TabsTrigger value="channels" className="gap-1.5">
              <Settings className="size-3.5" />
              Channels
            </TabsTrigger>
          </TabsList>

          {tab === "outbox" && (
            <Button
              size="sm"
              variant="outline"
              onClick={exportOutboxCsv}
              disabled={messages.length === 0}
            >
              <Download className="size-3.5" />
              Export CSV
            </Button>
          )}
          {tab === "templates" && canCreate && (
            <Button
              size="sm"
              onClick={() => {
                setEditingTpl(null);
                setTplModalOpen(true);
              }}
            >
              <Plus className="size-4" />
              New Template
            </Button>
          )}
        </div>

        {/* ── TAB 1: INBOX ────────────────────────────────────────────── */}
        <TabsContent value="inbox">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
            {/* Conversations list */}
            <StudioSection
              index={2}
              noPadding
              className="flex max-h-[68vh] flex-col"
            >
              <div className="flex flex-col gap-2.5 border-b border-border p-3.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="h-9 pl-9 text-[13px]"
                    placeholder="Search contact or lead..."
                    value={convSearch}
                    onChange={(e) => setConvSearch(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={convChannel} onValueChange={setConvChannel}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All channels</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="telegram">Telegram</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="meta">Meta</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={convStatus} onValueChange={setConvStatus}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <button
                  type="button"
                  onClick={() => setConvUnreadOnly((u) => !u)}
                  className={cn(
                    "self-start rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                    convUnreadOnly
                      ? "border-[#6a2ff0] bg-[#6a2ff0]/10 text-[#6a2ff0] dark:border-[#a47bff] dark:text-[#c3a6ff]"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {convUnreadOnly ? "Showing unread only" : "Filter unread only"}
                </button>
              </div>

              <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-2.5">
                {loadingInbox ? (
                  <div className="flex justify-center py-10">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-10 text-center px-4">
                    <StudioIconTile icon={Inbox} tone="slate" />
                    <p className="text-[13px] font-medium text-foreground">
                      No conversations found
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Inbound WhatsApp, Telegram, or Meta messages appear here automatically.
                    </p>
                  </div>
                ) : (
                  conversations.map((conv) => {
                    const ch = CHANNEL_STYLE[conv.channel] || CHANNEL_STYLE.whatsapp;
                    const active = selectedConv?.id === conv.id;
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => openConversation(conv)}
                        className={cn(
                          "w-full rounded-xl border p-3 text-left transition-all duration-150 cursor-pointer",
                          active
                            ? "border-[#6a2ff0] bg-[#6a2ff0]/8 dark:border-[#a47bff] dark:bg-[#a47bff]/12"
                            : "border-transparent hover:border-border hover:bg-muted/60",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="truncate text-[13px] font-semibold text-foreground">
                            {conv.contact_name || conv.lead?.name || conv.contact}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                            {fmtRelative(conv.last_message_at || conv.updated_at)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <Badge variant={ch.badge} className="px-1.5 py-0 text-[10px]">
                              {ch.label}
                            </Badge>
                            <span className="truncate text-[11px] text-muted-foreground">
                              {conv.contact}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            {conv.status === "closed" && (
                              <Badge variant="slate" className="px-1.5 py-0 text-[10px]">
                                Closed
                              </Badge>
                            )}
                            {conv.unread_count > 0 && (
                              <Badge className="px-1.5 py-0 text-[10px] tabular-nums">
                                {conv.unread_count}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </StudioSection>

            {/* Active thread pane */}
            <StudioSection
              index={3}
              noPadding
              className="flex min-h-[54vh] max-h-[68vh] flex-col"
            >
              {!selectedConv ? (
                <div className="m-auto flex flex-col items-center gap-3 p-8 text-center">
                  <StudioIconTile icon={MessageSquare} tone="violet" size="lg" />
                  <div>
                    <h3 className="text-[15px] font-semibold text-foreground">
                      Select a conversation
                    </h3>
                    <p className="mt-1 max-w-xs text-[13px] text-muted-foreground">
                      Reply directly, insert a saved template, or mark threads resolved.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <StudioIconTile
                        icon={(CHANNEL_STYLE[selectedConv.channel] || CHANNEL_STYLE.whatsapp).icon}
                        tone={(CHANNEL_STYLE[selectedConv.channel] || CHANNEL_STYLE.whatsapp).tone}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[14px] font-semibold text-foreground">
                          {selectedConv.contact_name ||
                            selectedConv.lead?.name ||
                            selectedConv.contact}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="capitalize">{selectedConv.channel}</span>
                          <span>·</span>
                          <span className="font-mono">{selectedConv.contact}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedConv.lead?.id && (
                        <Button size="sm" variant="outline" asChild>
                          <Link href="/leads">
                            View Lead
                            <ExternalLink className="size-3.5" />
                          </Link>
                        </Button>
                      )}
                      {canUpdate && (
                        <Button
                          size="sm"
                          variant={selectedConv.status === "open" ? "outline" : "default"}
                          onClick={() => toggleConversationStatus(selectedConv)}
                        >
                          {selectedConv.status === "open" ? "Mark Closed" : "Reopen"}
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-muted/20 p-5">
                    {loadingThread ? (
                      <div className="m-auto">
                        <Loader2 className="size-5 animate-spin text-muted-foreground" />
                      </div>
                    ) : thread.length === 0 ? (
                      <p className="m-auto text-[13px] text-muted-foreground">
                        No messages recorded in this thread yet.
                      </p>
                    ) : (
                      thread.map((msg) => (
                        <div
                          key={msg.id}
                          className={cn(
                            "max-w-[78%] rounded-2xl px-4 py-2.5 text-[13px] leading-5 shadow-xs",
                            msg.direction === "outbound"
                              ? "self-end rounded-br-sm bg-[#6a2ff0] text-white"
                              : "self-start rounded-bl-sm border border-border bg-card text-foreground",
                          )}
                        >
                          <div className="whitespace-pre-wrap break-words">{msg.body}</div>
                          <div
                            className={cn(
                              "mt-1 flex items-center gap-1.5 text-[10px] tabular-nums",
                              msg.direction === "outbound"
                                ? "justify-end text-white/75"
                                : "text-muted-foreground",
                            )}
                          >
                            {msg.sender?.name && <span>{msg.sender.name} ·</span>}
                            <span>{new Date(msg.created_at).toLocaleString()}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {canCreate && (
                    <form
                      onSubmit={sendReply}
                      className="flex flex-col gap-2 border-t border-border bg-card p-3.5"
                    >
                      {replyTemplates.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Sparkles className="size-3.5 text-[#6a2ff0] dark:text-[#c3a6ff]" />
                          <Select
                            value=""
                            onValueChange={(val) => {
                              const tpl = replyTemplates.find((t) => t.id === val);
                              if (tpl) setReply(tpl.body);
                            }}
                          >
                            <SelectTrigger className="h-7 w-56 text-[11px]">
                              <SelectValue placeholder="Quick-insert template..." />
                            </SelectTrigger>
                            <SelectContent>
                              {replyTemplates.map((t) => (
                                <SelectItem key={t.id} value={t.id}>
                                  {t.key}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Input
                          placeholder={`Reply via ${selectedConv.channel}...`}
                          value={reply}
                          onChange={(e) => setReply(e.target.value)}
                        />
                        <Button type="submit" disabled={sendingReply || !reply.trim()}>
                          {sendingReply ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Send className="size-4" />
                          )}
                          Send
                        </Button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </StudioSection>
          </div>
        </TabsContent>

        {/* ── TAB 2: OUTBOX ───────────────────────────────────────────── */}
        <TabsContent value="outbox">
          <StudioSection
            index={2}
            title="Outbound Delivery Log"
            description={`${msgTotal} message(s) matching current filters. Click any row to inspect body and provider details.`}
            icon={Send}
            tone="violet"
            noPadding
          >
            <div className="flex flex-wrap items-center gap-2.5 border-b border-border bg-muted/20 px-5 py-3">
              <div className="relative min-w-52 flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="h-9 pl-9 text-[13px]"
                  placeholder="Search recipient, template, body, error..."
                  value={msgSearch}
                  onChange={(e) => {
                    setMsgPage(1);
                    setMsgSearch(e.target.value);
                  }}
                />
              </div>
              <Select
                value={msgChannel}
                onValueChange={(v) => {
                  setMsgPage(1);
                  setMsgChannel(v);
                }}
              >
                <SelectTrigger className="h-9 w-36 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All channels</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                  <SelectItem value="telegram">Telegram</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={msgStatus}
                onValueChange={(v) => {
                  setMsgPage(1);
                  setMsgStatus(v);
                }}
              >
                <SelectTrigger className="h-9 w-32 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="queued">Queued</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={msgSort} onValueChange={setMsgSort}>
                <SelectTrigger className="h-9 w-36 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="status">Status</SelectItem>
                  <SelectItem value="channel">Channel</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Template / Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingOutbox ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center">
                      <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ) : messages.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-10 text-center text-[13px] text-muted-foreground"
                    >
                      No outbound messages match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  messages.map((m) => {
                    const ch = CHANNEL_STYLE[m.channel] || CHANNEL_STYLE.whatsapp;
                    const isExpanded = expandedMsgId === m.id;
                    return (
                      <Fragment key={m.id}>
                        <TableRow
                          onClick={() =>
                            setExpandedMsgId((cur) => (cur === m.id ? null : m.id))
                          }
                          className="cursor-pointer"
                        >
                          <TableCell className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                            {new Date(m.created_at).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant={ch.badge} className="text-[11px]">
                              {ch.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{m.to}</TableCell>
                          <TableCell className="max-w-xs truncate text-xs">
                            {m.template_key ? (
                              <span className="font-mono text-foreground">{m.template_key}</span>
                            ) : (
                              m.subject || m.body || "-"
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={STATUS_BADGE[m.status] || "slate"}>
                              {m.status}
                            </Badge>
                          </TableCell>
                          <TableCell
                            className="text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {m.status === "failed" && canCreate && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2.5 text-xs"
                                disabled={retryingId === m.id}
                                onClick={() => retryMessage(m.id)}
                              >
                                {retryingId === m.id ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : (
                                  <RotateCcw className="size-3" />
                                )}
                                Retry
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow className="bg-muted/25">
                            <TableCell colSpan={6} className="px-6 py-3.5 text-xs">
                              <div className="flex flex-col gap-1.5">
                                {m.subject && (
                                  <div>
                                    <span className="font-semibold text-foreground">Subject: </span>
                                    {m.subject}
                                  </div>
                                )}
                                <div>
                                  <span className="font-semibold text-foreground">Body: </span>
                                  <span className="whitespace-pre-wrap text-muted-foreground">
                                    {m.body || "(empty)"}
                                  </span>
                                </div>
                                {m.provider_id && (
                                  <div className="font-mono text-[11px] text-muted-foreground">
                                    Provider ID: {m.provider_id}
                                  </div>
                                )}
                                {m.error && (
                                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                                    Error: {m.error}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </TableBody>
            </Table>

            {msgPages > 1 && (
              <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  Page {msgPage} of {msgPages} ({msgTotal} total)
                </span>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8"
                    disabled={msgPage <= 1}
                    onClick={() => setMsgPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8"
                    disabled={msgPage >= msgPages}
                    onClick={() => setMsgPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </StudioSection>
        </TabsContent>

        {/* ── TAB 3: TEMPLATES ────────────────────────────────────────── */}
        <TabsContent value="templates" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card p-3.5">
            <div className="relative min-w-52 flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-9 pl-9 text-[13px]"
                placeholder="Search template key or content..."
                value={tplSearch}
                onChange={(e) => setTplSearch(e.target.value)}
              />
            </div>
            <Select value={tplChannel} onValueChange={setTplChannel}>
              <SelectTrigger className="h-9 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All channels</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
                <SelectItem value="telegram">Telegram</SelectItem>
              </SelectContent>
            </Select>
            <Select value={tplActiveFilter} onValueChange={setTplActiveFilter}>
              <SelectTrigger className="h-9 w-32 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All states</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <div className="ml-auto flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setTplView("cards")}
                aria-label="Card view"
                className={cn(
                  "flex size-7 items-center justify-center rounded-md cursor-pointer",
                  tplView === "cards"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTplView("table")}
                aria-label="Table view"
                className={cn(
                  "flex size-7 items-center justify-center rounded-md cursor-pointer",
                  tplView === "table"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="size-3.5" />
              </button>
            </div>
          </div>

          {loadingTemplates ? (
            <div className="flex justify-center py-12">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : templates.length === 0 ? (
            <StudioSection index={2} className="py-10 text-center">
              <div className="flex flex-col items-center gap-2">
                <StudioIconTile icon={FileText} tone="slate" size="lg" />
                <p className="text-[14px] font-semibold text-foreground">
                  No message templates yet
                </p>
                <p className="max-w-sm text-[13px] text-muted-foreground">
                  Create reusable templates with dynamic placeholders for fast replies and broadcasts.
                </p>
              </div>
            </StudioSection>
          ) : tplView === "cards" ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {templates.map((t, idx) => {
                const ch = CHANNEL_STYLE[t.channel] || CHANNEL_STYLE.whatsapp;
                const vars = extractVars(`${t.subject || ""} ${t.body || ""}`);
                return (
                  <div
                    key={t.id}
                    style={{ "--i": Math.min(idx + 1, 8) }}
                    className={cn(
                      studioMotion.in,
                      studioMotion.card,
                      "flex flex-col gap-3 rounded-2xl border border-border bg-card p-4",
                      !t.is_active && "opacity-70",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <StudioIconTile icon={ch.icon} tone={ch.tone} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate font-mono text-[13px] font-semibold text-foreground">
                            {t.key}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {ch.label} · {t.language || "en"}
                          </div>
                        </div>
                      </div>
                      <Badge variant={t.is_active ? "success" : "slate"} className="text-[10px]">
                        {t.is_active ? "Active" : "Paused"}
                      </Badge>
                    </div>

                    <p className="line-clamp-3 flex-1 rounded-xl bg-muted/35 p-3 text-[12.5px] leading-5 text-foreground/90 whitespace-pre-wrap">
                      {t.body}
                    </p>

                    {vars.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {vars.map((v) => (
                          <span
                            key={v}
                            className="rounded-md border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                          >
                            {`{{${v}}}`}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-1 border-t border-border pt-2.5">
                      {canCreate && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => {
                            setComposeDefaults({
                              channel: t.channel,
                              templateKey: t.key,
                            });
                            setComposeOpen(true);
                          }}
                        >
                          <Send className="size-3" />
                          Use
                        </Button>
                      )}
                      <div className="ml-auto flex items-center gap-1">
                        {canUpdate && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title={t.is_active ? "Pause template" : "Activate template"}
                            onClick={() => toggleTemplateActive(t)}
                          >
                            <Power className={cn("size-3.5", t.is_active ? "text-emerald-600" : "text-muted-foreground")} />
                          </Button>
                        )}
                        {canCreate && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="Duplicate template"
                            onClick={() => duplicateTemplate(t)}
                          >
                            <Copy className="size-3.5" />
                          </Button>
                        )}
                        {canUpdate && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="Edit template"
                            onClick={() => {
                              setEditingTpl(t);
                              setTplModalOpen(true);
                            }}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            title="Delete template"
                            onClick={() => deleteTemplate(t.id)}
                          >
                            <Trash2 className="size-3.5 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <StudioSection index={2} noPadding>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Channel</TableHead>
                    <TableHead>Key</TableHead>
                    <TableHead>Language</TableHead>
                    <TableHead>Body</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.map((t) => {
                    const ch = CHANNEL_STYLE[t.channel] || CHANNEL_STYLE.whatsapp;
                    return (
                      <TableRow key={t.id}>
                        <TableCell>
                          <Badge variant={ch.badge}>{ch.label}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold">
                          {t.key}
                        </TableCell>
                        <TableCell className="text-xs">{t.language || "en"}</TableCell>
                        <TableCell className="max-w-md truncate text-xs text-muted-foreground">
                          {t.body}
                        </TableCell>
                        <TableCell>
                          <Badge variant={t.is_active ? "success" : "slate"}>
                            {t.is_active ? "Active" : "Paused"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            {canUpdate && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="size-8"
                                onClick={() => {
                                  setEditingTpl(t);
                                  setTplModalOpen(true);
                                }}
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                            )}
                            {canDelete && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="size-8"
                                onClick={() => deleteTemplate(t.id)}
                              >
                                <Trash2 className="size-3.5 text-red-500" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </StudioSection>
          )}
        </TabsContent>

        {/* ── TAB 4: CHANNELS OVERVIEW ────────────────────────────────── */}
        <TabsContent value="channels">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              {
                key: "whatsapp",
                title: "WhatsApp Cloud API",
                desc: "Two-way admissions messaging, templates, and Meta Cloud API delivery.",
                configured: waReady,
                href: "/settings?tab=channels",
                count: stats?.by_channel?.whatsapp || 0,
              },
              {
                key: "telegram",
                title: "Telegram Bot",
                desc: "Instant student & counselor updates via bot webhook integration.",
                configured: tgReady,
                href: "/settings?tab=channels",
                count: stats?.by_channel?.telegram || 0,
              },
              {
                key: "email",
                title: "Email (SMTP)",
                desc: "Encrypted SMTP settings configured inside Settings Center.",
                configured: null,
                href: "/settings?tab=email_sms",
                count: stats?.by_channel?.email || 0,
              },
              {
                key: "sms",
                title: "Text.lk SMS Gateway",
                desc: "Fast transactional alerts, fee reminders, and intake broadcasts.",
                configured: null,
                href: "/settings?tab=email_sms",
                count: stats?.by_channel?.sms || 0,
              },
            ].map((item, idx) => {
              const ch = CHANNEL_STYLE[item.key] || CHANNEL_STYLE.whatsapp;
              return (
                <div
                  key={item.key}
                  style={{ "--i": idx + 1 }}
                  className={cn(
                    studioMotion.in,
                    studioMotion.card,
                    "flex flex-col gap-3 rounded-2xl border border-border bg-card p-5",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <StudioIconTile icon={ch.icon} tone={ch.tone} size="lg" />
                      <div>
                        <h3 className="text-[15px] font-semibold text-foreground">
                          {item.title}
                        </h3>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {item.count.toLocaleString()} message{item.count !== 1 ? "s" : ""} sent
                        </p>
                      </div>
                    </div>
                    {item.configured === true && (
                      <Badge variant="success">Connected</Badge>
                    )}
                    {item.configured === false && (
                      <Badge variant="orange">Needs setup</Badge>
                    )}
                    {item.configured === null && (
                      <Badge variant="outline">Settings managed</Badge>
                    )}
                  </div>
                  <p className="text-[13px] leading-5 text-muted-foreground">
                    {item.desc}
                  </p>
                  <div className="mt-auto pt-1">
                    <Button size="sm" variant="outline" asChild>
                      <Link href={item.href}>
                        Configure in Settings
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <ComposeMessageModal
        open={composeOpen}
        onOpenChange={setComposeOpen}
        token={token}
        templates={templates}
        leads={leads}
        students={students}
        channelStatus={channelStatus}
        initialChannel={composeDefaults.channel}
        initialTemplateKey={composeDefaults.templateKey}
        onSent={(msg) => {
          flash("success", msg);
          Promise.all([loadMeta(), loadOutbox()]);
        }}
      />

      <TemplateFormModal
        open={tplModalOpen}
        onOpenChange={setTplModalOpen}
        template={editingTpl}
        token={token}
        onSaved={(msg) => {
          flash("success", msg);
          Promise.all([loadTemplates(), loadMeta()]);
        }}
      />
    </div>
  );
}
