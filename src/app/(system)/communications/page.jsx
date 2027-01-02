"use client";

import {
  ArrowLeft,
  AtSign,
  Ban,
  BarChart3,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Copy,
  CornerUpLeft,
  Download,
  ExternalLink,
  FileText,
  Flag,
  GraduationCap,
  Inbox,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Pencil,
  PhoneCall,
  PhoneOff,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  UserPlus,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useConfirm } from "@/components/common/ConfirmDialogProvider";
import { io } from "socket.io-client";
import { toast } from "sonner";
import { BlockContactModal } from "@/components/communications/BlockContactModal";
import { CallLogsPanel } from "@/components/communications/CallLogsPanel";
import {
  AttachmentMenu,
  AttachmentPreviewBar,
  ImageLightbox,
  MessageMediaView,
} from "@/components/communications/ChatAttachmentTray";
import { ContactAvatar } from "@/components/communications/ContactAvatar";
import { ComposeMessageModal } from "@/components/communications/ComposeMessageModal";
import { ConvertToLeadModal } from "@/components/communications/ConvertToLeadModal";
import { LinkContactModal } from "@/components/communications/LinkContactModal";
import { TemplateFormModal } from "@/components/communications/TemplateFormModal";
import {
  StudioIconTile,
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { getInstituteIdClient } from "@/lib/institute-cookie";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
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

const PRIORITY_STYLE = {
  low: { label: "Low", badge: "slate" },
  medium: { label: "Medium", badge: "violet" },
  high: { label: "High", badge: "orange" },
  urgent: { label: "Urgent", badge: "destructive" },
};

const INBOX_VIEWS = [
  { key: "all", label: "All" },
  { key: "mine", label: "Mine" },
  { key: "unassigned", label: "Unassigned" },
  { key: "unread", label: "Unread" },
  { key: "flagged", label: "Flagged" },
  { key: "pending", label: "Pending" },
  { key: "closed", label: "Closed" },
  { key: "blocked", label: "Blocked" },
];

const API_ORIGIN =
  (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1").replace(/\/api\/v1\/?$/, "");

function isInside24hWindow(conv) {
  if (!conv || conv.channel !== "whatsapp") return true;
  if (!conv.last_inbound_at) return true;
  return Date.now() - new Date(conv.last_inbound_at).getTime() < 24 * 60 * 60 * 1000;
}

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
  const searchParams = useSearchParams();
  const { hasPermission } = usePermission();
  const confirm = useConfirm();

  const canView = hasPermission("communications:view");
  const canCreate = hasPermission("communications:create");
  const canUpdate = hasPermission("communications:update");
  const canDelete = hasPermission("communications:delete");
  const canCreateLead = hasPermission("leads:create");
  const canOverview = hasPermission("communications:overview");
  const canCalls = hasPermission("communications:calls");
  const canOutbox = hasPermission("communications:outbox");
  const canTemplates = hasPermission("communications:templates");
  const allowedChannels = useMemo(() => {
    const out = [];
    if (hasPermission("communications:whatsapp")) out.push("whatsapp");
    // Temporarily hidden: telegram & email
    // if (hasPermission("communications:telegram")) out.push("telegram");
    // if (hasPermission("communications:email")) out.push("email");
    if (hasPermission("communications:meta")) out.push("meta");
    if (hasPermission("communications:sms")) out.push("sms");
    return out;
  }, [hasPermission]);
  const canAccessInbox = canView || allowedChannels.length > 0;
  const canAccessAnyComm = canAccessInbox || canOverview || canCalls || canOutbox || canTemplates;
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [tab, setTab] = useState("inbox");

  // Summary & channel status
  const [stats, setStats] = useState(null);
  const [channelStatus, setChannelStatus] = useState(null);
  const [waCapabilities, setWaCapabilities] = useState(null);
  const [refreshingCaps, setRefreshingCaps] = useState(false);
  const [leads, setLeads] = useState([]);
  const [students, setStudents] = useState([]);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);

  // Inbox state
  const [conversations, setConversations] = useState([]);
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [convView, setConvView] = useState("all");
  const [convSearch, setConvSearch] = useState("");
  const [convChannel, setConvChannel] = useState("all");
  const [selectedConv, setSelectedConv] = useState(null);
  const selectedConvRef = useRef(null);
  const [thread, setThread] = useState([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [reply, setReply] = useState("");
  const [replySubject, setReplySubject] = useState("");
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState(null);
  const [mentionQuery, setMentionQuery] = useState(null); // string | null
  const [slashQuery, setSlashQuery] = useState(null); // string | null
  const [suggestIdx, setSuggestIdx] = useState(0);
  const threadEndRef = useRef(null);
  const replyInputRef = useRef(null);
  const lastTypingSentRef = useRef(0);
  const tplSelectTriggerRef = useRef(null);
  useUnsavedChanges(Boolean(reply.trim() || replySubject.trim() || attachment));
  const [composerMode, setComposerMode] = useState("reply"); // reply | note
  const [noteMentions, setNoteMentions] = useState([]);
  const [replyTemplateKey, setReplyTemplateKey] = useState("");
  const [labelDraft, setLabelDraft] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [callingNow, setCallingNow] = useState(false);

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
  const [syncingWaTemplates, setSyncingWaTemplates] = useState(false);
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
  const [convertModalOpen, setConvertModalOpen] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [mobileInfoOpen, setMobileInfoOpen] = useState(false);

  useEffect(() => {
    selectedConvRef.current = selectedConv;
  }, [selectedConv]);

  const flash = useCallback((type, text) => {
    if (!text) return;
    if (type === "error") toast.error(text, { id: text });
    else if (type === "warning") toast.warning(text, { id: text });
    else toast.success(text, { id: text });
  }, []);

  // Lightweight single-request stats refresh (safe after actions & socket events)
  const loadMeta = useCallback(async () => {
    if (!token || !canAccessInbox) return;
    const statsRes = await api.get("/communications/stats", auth()).catch(() => null);
    if (statsRes?.data?.data) setStats(statsRes.data.data);
  }, [token, canAccessInbox, auth]);

  // Reference data fetched once on mount (prevents 429 rate-limit bursts)
  const loadReferenceData = useCallback(async () => {
    if (!token || !canAccessAnyComm) return;
    const [statusRes, capsRes, leadsRes, studentsRes, usersRes, coursesRes] = await Promise.all([
      api.get("/integrations/status", auth()).catch(() => null),
      api.get("/communications/whatsapp/capabilities", auth()).catch(() => null),
      api.get("/leads?page=1&size=100", auth()).catch(() => null),
      api.get("/students?page=1&size=100", auth()).catch(() => null),
      api.get("/users?page=1&size=100", auth()).catch(() => null),
      api.get("/courses?page=1&size=100", auth()).catch(() => null),
    ]);
    if (statusRes?.data?.data) setChannelStatus(statusRes.data.data);
    if (capsRes?.data?.data) setWaCapabilities(capsRes.data.data);
    setLeads(leadsRes?.data?.data?.data || []);
    setStudents(studentsRes?.data?.data?.data || []);
    setUsers(usersRes?.data?.data?.data || usersRes?.data?.data || []);
    setCourses(coursesRes?.data?.data?.data || []);
  }, [token, canAccessAnyComm, auth]);

  const refreshWaCapabilities = useCallback(async () => {
    if (!token) return;
    setRefreshingCaps(true);
    try {
      const res = await api.get("/communications/whatsapp/capabilities?refresh=true", auth());
      const caps = res.data?.data || null;
      setWaCapabilities(caps);
      flash(
        caps?.enabled ? "success" : "error",
        caps?.enabled
          ? "WhatsApp Calling is enabled on this Meta number!"
          : (caps?.reason || "Calling is not enabled on this Meta number."),
      );
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not check Meta calling status.");
    } finally {
      setRefreshingCaps(false);
    }
  }, [token, auth, flash]);

  const loadInbox = useCallback(async ({ silent = false } = {}) => {
    if (!token || !canAccessInbox) return;
    if (!silent) setLoadingInbox(true);
    try {
      const params = new URLSearchParams({ size: "60", view: convView });
      if (convSearch.trim()) params.set("search", convSearch.trim());
      if (convChannel !== "all") params.set("channel", convChannel);
      const res = await api.get(`/communications/conversations?${params}`, auth());
      setConversations(res.data?.data?.data || []);
    } catch (err) {
      if (!silent) flash("error", err.response?.data?.message || "Could not load inbox.");
    } finally {
      if (!silent) setLoadingInbox(false);
    }
  }, [token, canAccessInbox, auth, convView, convSearch, convChannel, flash]);

  const applyConvUpdate = useCallback((convId, updater) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? updater(c) : c)),
    );
    setSelectedConv((prev) =>
      prev?.id === convId ? updater(prev) : prev,
    );
  }, []);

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
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadInbox();
  }, [loadInbox]);

  useEffect(() => {
    if (tab === "outbox") loadOutbox();
  }, [tab, loadOutbox]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const openConversation = useCallback(async (conv) => {
    const hadUnread = Number(conv?.unread_count || 0) > 0;
    setSelectedConv(conv);
    setMobileChatOpen(true);
    setLoadingThread(true);
    try {
      const res = await api.get(
        `/communications/conversations/${conv.id}/messages`,
        auth(),
      );
      if (res.data?.data?.conversation) {
        setSelectedConv(res.data.data.conversation);
      }
      setThread(res.data?.data?.data || []);
      if (hadUnread) {
        setConversations((prev) =>
          prev.map((c) => (c.id === conv.id ? { ...c, unread_count: 0 } : c)),
        );
        loadMeta();
      }
    } catch {
      setThread([]);
    } finally {
      setLoadingThread(false);
    }
  }, [auth, loadMeta]);

  // Sync URL query params from secondary sidebar (`?channel=` and `?tab=`)
  const urlChannel = searchParams?.get("channel") || "";
  const urlTab = searchParams?.get("tab") || "";
  const isChannelScoped = Boolean(urlChannel && urlChannel !== "all");
  const showInboxTab = urlChannel !== "sms";
  const showOutboxTab = canOutbox && urlChannel !== "meta";
  const showCallsTab = canCalls && (!isChannelScoped || urlChannel === "whatsapp");
  const showTemplatesTab = canTemplates && urlChannel !== "meta";

  useEffect(() => {
    if (urlChannel && ["all", "whatsapp", "telegram", "email", "meta", "sms"].includes(urlChannel)) {
      if (urlChannel === "sms") {
        setMsgChannel("sms");
        setTplChannel("sms");
      } else {
        setConvChannel(urlChannel);
        setMsgChannel(urlChannel);
        setTplChannel(urlChannel === "meta" ? "all" : urlChannel);
      }
    }

    if (urlTab && ["inbox", "calls", "outbox", "templates"].includes(urlTab)) {
      // Never land on a tab that doesn't belong to the active channel
      if (urlTab === "calls" && isChannelScoped && urlChannel !== "whatsapp") {
        setTab(urlChannel === "sms" ? "outbox" : "inbox");
      } else if (urlTab === "inbox" && urlChannel === "sms") {
        setTab("outbox");
      } else if ((urlTab === "outbox" || urlTab === "templates") && urlChannel === "meta") {
        setTab("inbox");
      } else {
        setTab(urlTab);
      }
    } else if (urlChannel === "sms") {
      setTab("outbox");
    } else if (urlChannel) {
      setTab("inbox");
    }
  }, [urlChannel, urlTab, isChannelScoped]);

  // Deep-link `?conv=<id>` from real-time notifications
  useEffect(() => {
    const convId = searchParams?.get("conv");
    if (!convId || !token || !canAccessAnyComm) return;
    if (selectedConvRef.current?.id === convId) return;
    setTab("inbox");
    openConversation({ id: convId });
  }, [searchParams, token, canAccessAnyComm, openConversation]);

  // Real-time Socket.IO inbox updates (messages, status ticks, assignment, calls)
  useEffect(() => {
    if (!token || !canView) return;
    const socket = io(API_ORIGIN, {
      auth: {
        token,
        instituteId: getInstituteIdClient() || undefined,
      },
      transports: ["websocket", "polling"],
      reconnection: true,
    });

    let syncTimer = null;
    const scheduleSilentSync = () => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        loadInbox({ silent: true });
        loadMeta();
      }, 350);
    };

    socket.on("conversation:message", (evt) => {
      if (evt?.conversation_id && selectedConvRef.current?.id === evt.conversation_id && evt.message) {
        setThread((prev) => {
          if (prev.some((m) => m.id === evt.message.id)) return prev;
          return [...prev, evt.message];
        });
      }
      scheduleSilentSync();
    });

    socket.on("conversation:message_updated", (evt) => {
      if (evt?.conversation_id && selectedConvRef.current?.id === evt.conversation_id) {
        setThread((prev) =>
          prev.map((m) => (m.id === evt.message_id ? { ...m, is_flagged: evt.is_flagged } : m)),
        );
      }
    });

    socket.on("conversation:status", (evt) => {
      if (!evt?.provider_id) return;
      setThread((prev) =>
        prev.map((m) => (m.provider_id === evt.provider_id ? { ...m, status: evt.status } : m)),
      );
    });

    socket.on("inbox:updated", () => {
      scheduleSilentSync();
    });

    return () => {
      if (syncTimer) clearTimeout(syncTimer);
      socket.disconnect();
    };
  }, [token, canView, loadInbox, loadMeta]);

  const clearAttachment = useCallback(() => {
    setAttachment((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
  }, []);

  const uploadAttachment = useCallback(
    async (file) => {
      if (!selectedConv || !file) return;
      if (file.size > 16 * 1024 * 1024) {
        flash("error", "File is too large (max 16 MB).");
        return;
      }
      setUploadingAttachment(true);
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await api.post(
          `/communications/conversations/${selectedConv.id}/attachments`,
          fd,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          },
        );
        const data = res.data?.data;
        if (data?.media_url) {
          const previewUrl = file.type?.startsWith("image/")
            ? URL.createObjectURL(file)
            : null;
          setAttachment((prev) => {
            if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
            return { ...data, previewUrl };
          });
        }
      } catch (err) {
        flash(
          "error",
          err.response?.data?.message || "Could not upload attachment.",
        );
      } finally {
        setUploadingAttachment(false);
      }
    },
    [selectedConv, token, flash],
  );

  // Auto-scroll chat thread smoothly to bottom when messages change
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll trigger depends on thread length and active conversation
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread.length, selectedConv?.id]);

  // Clear staged attachment, quoted reply, and autocomplete when switching conversations
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset staged composer state on conversation switch
  useEffect(() => {
    clearAttachment();
    setAttachMenuOpen(false);
    setReplyTo(null);
    setMentionQuery(null);
    setSlashQuery(null);
  }, [selectedConv?.id, clearAttachment]);

  const jumpToMessage = useCallback((msgId) => {
    if (!msgId) return;
    const el = document.getElementById(`chat-msg-${msgId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedMsgId(msgId);
    setTimeout(() => {
      setHighlightedMsgId((cur) => (cur === msgId ? null : cur));
    }, 1500);
  }, []);

  const startReplyTo = useCallback((msg) => {
    setReplyTo(msg);
    setComposerMode(msg.is_internal || msg.message_type === "note" ? "note" : "reply");
    setTimeout(() => replyInputRef.current?.focus(), 0);
  }, []);

  const pingTypingIndicator = useCallback(() => {
    if (!selectedConv || selectedConv.channel !== "whatsapp" || selectedConv.is_blocked || composerMode !== "reply") {
      return;
    }
    const now = Date.now();
    if (now - lastTypingSentRef.current < 12000) return;
    lastTypingSentRef.current = now;
    api.post(`/communications/conversations/${selectedConv.id}/typing`, {}, auth()).catch(() => null);
  }, [selectedConv, composerMode, auth]);

  const mentionMatches = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.trim().toLowerCase();
    return users
      .filter((u) => !q || String(u.name || "").toLowerCase().includes(q) || String(u.email || "").toLowerCase().includes(q))
      .slice(0, 6);
  }, [mentionQuery, users]);

  const handleReplyInputChange = (val) => {
    setReply(val);
    setSuggestIdx(0);
    // Detect trailing @query for instant teammate mention
    const atMatch = val.match(/(?:^|\s)@([^\s@]*)$/);
    if (atMatch) {
      setMentionQuery(atMatch[1]);
      setSlashQuery(null);
      return;
    }
    setMentionQuery(null);
    // Detect leading /query for instant quick-reply template
    const slMatch = composerMode === "reply" ? val.match(/^\/([^\s/]*)$/) : null;
    if (slMatch) {
      setSlashQuery(slMatch[1]);
      return;
    }
    setSlashQuery(null);
    if (val.trim()) pingTypingIndicator();
  };

  const pickMention = (user) => {
    if (!user) return;
    setComposerMode("note");
    setNoteMentions((prev) => (prev.includes(user.id) ? prev : [...prev, user.id]));
    setReply((prev) => prev.replace(/(^|\s)@[^\s@]*$/, `$1@${user.name} `));
    setMentionQuery(null);
    setTimeout(() => replyInputRef.current?.focus(), 0);
  };

  const pickSlashTemplate = (tpl) => {
    if (!tpl) return;
    setReply(tpl.body || "");
    setReplyTemplateKey(tpl.key || "");
    setSlashQuery(null);
    setTimeout(() => replyInputRef.current?.focus(), 0);
  };

  const sendReply = async (e) => {
    e?.preventDefault?.();
    if (!selectedConv || (!reply.trim() && !attachment)) return;
    setSendingReply(true);
    try {
      const isInternal = composerMode === "note";
      await api.post(
        `/communications/conversations/${selectedConv.id}/reply`,
        {
          body: reply.trim(),
          subject:
            !isInternal && selectedConv.channel === "email" && replySubject.trim()
              ? replySubject.trim()
              : undefined,
          is_internal: isInternal,
          mentions: isInternal ? noteMentions : [],
          reply_to_id: replyTo?.id || undefined,
          template_key: !isInternal && replyTemplateKey ? replyTemplateKey : undefined,
          media_url: attachment?.media_url || undefined,
          media_type: attachment?.media_type || undefined,
          media_kind: attachment?.media_kind || undefined,
          file_name: attachment?.file_name || undefined,
          file_size: attachment?.file_size || undefined,
        },
        auth(),
      );
      setReply("");
      setReplySubject("");
      setNoteMentions([]);
      setReplyTemplateKey("");
      setReplyTo(null);
      setMentionQuery(null);
      setSlashQuery(null);
      clearAttachment();
      await openConversation(selectedConv);
      await Promise.all([loadInbox({ silent: true }), loadOutbox(), loadMeta()]);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not send message.");
    } finally {
      setSendingReply(false);
    }
  };

  const assignConversation = async (conv, assigneeId) => {
    const nextId = assigneeId === "unassigned" ? null : assigneeId;
    const nextUser = nextId ? users.find((u) => u.id === nextId) || null : null;
    const snapshot = conv;

    // Instant optimistic update (no spinner, no flicker)
    applyConvUpdate(conv.id, (c) => ({
      ...c,
      assignee_id: nextId,
      assignee: nextUser ? { id: nextUser.id, name: nextUser.name, email: nextUser.email } : null,
    }));

    try {
      const res = await api.patch(
        `/communications/conversations/${conv.id}/assign`,
        { assignee_id: nextId },
        auth(),
      );
      const updated = res.data?.data;
      if (updated) applyConvUpdate(conv.id, () => updated);
      loadMeta();
      // If current filtered view no longer includes this item, silently sync
      if (convView === "unassigned" || convView === "mine") loadInbox({ silent: true });
      flash("success", res.data?.message || "Assignee updated (user notified).");
    } catch (err) {
      applyConvUpdate(conv.id, () => snapshot);
      flash("error", err.response?.data?.message || "Could not assign conversation.");
    }
  };

  const updateConvMeta = async (conv, patch, okText) => {
    const snapshot = conv;

    // Instant optimistic update on both left card and thread header
    applyConvUpdate(conv.id, (c) => ({ ...c, ...patch }));
    if (patch.is_flagged !== undefined && patch.is_flagged !== conv.is_flagged) {
      setStats((prev) =>
        prev
          ? {
              ...prev,
              flagged_conversations: Math.max(
                0,
                (prev.flagged_conversations || 0) + (patch.is_flagged ? 1 : -1),
              ),
            }
          : prev,
      );
    }

    try {
      const res = await api.patch(
        `/communications/conversations/${conv.id}/meta`,
        patch,
        auth(),
      );
      const updated = res.data?.data;
      if (updated) applyConvUpdate(conv.id, () => updated);
      loadMeta();
      if (
        (patch.status !== undefined && (convView === "closed" || convView === "pending" || convView === "unassigned"))
        || (patch.is_flagged !== undefined && convView === "flagged")
      ) {
        loadInbox({ silent: true });
      }
      if (okText) flash("success", okText);
    } catch (err) {
      applyConvUpdate(conv.id, () => snapshot);
      loadMeta();
      flash("error", err.response?.data?.message || "Could not update conversation.");
    }
  };

  const unblockConversation = async (conv) => {
    const snapshot = conv;
    applyConvUpdate(conv.id, (c) => ({
      ...c,
      is_blocked: false,
      is_spam: false,
      block_reason: null,
      status: "open",
    }));
    try {
      const res = await api.patch(
        `/communications/conversations/${conv.id}/block`,
        { is_blocked: false, is_spam: false },
        auth(),
      );
      const updated = res.data?.data;
      if (updated) applyConvUpdate(conv.id, () => updated);
      loadInbox({ silent: true });
      loadMeta();
      flash("success", "Contact unblocked.");
    } catch (err) {
      applyConvUpdate(conv.id, () => snapshot);
      flash("error", err.response?.data?.message || "Could not unblock contact.");
    }
  };

  const toggleFlagMessage = async (msg) => {
    if (!selectedConv) return;
    try {
      const res = await api.patch(
        `/communications/conversations/${selectedConv.id}/messages/${msg.id}/flag`,
        { is_flagged: !msg.is_flagged },
        auth(),
      );
      setThread((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, is_flagged: Boolean(res.data?.data?.is_flagged) } : m)),
      );
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not flag message.");
    }
  };

  const addLabel = async (e) => {
    e.preventDefault();
    if (!selectedConv || !labelDraft.trim()) return;
    const next = [...new Set([...(selectedConv.labels || []), labelDraft.trim()])];
    setLabelDraft("");
    await updateConvMeta(selectedConv, { labels: next });
  };

  const removeLabel = async (lbl) => {
    if (!selectedConv) return;
    const next = (selectedConv.labels || []).filter((l) => l !== lbl);
    await updateConvMeta(selectedConv, { labels: next });
  };

  const startWhatsAppCall = async (conv) => {
    if (!waCapabilities?.enabled) {
      flash("error", waCapabilities?.reason || "Calling is not enabled on this Meta WhatsApp number.");
      return;
    }
    setCallingNow(true);
    try {
      await api.post(
        "/communications/calls",
        {
          conversation_id: conv.id,
          contact: conv.contact,
          direction: "outbound",
          recording_enabled: Boolean(waCapabilities?.record_calls_default),
          mode: "initiate",
        },
        auth(),
      );
      flash("success", "WhatsApp call initiated. Check the Calls tab for status & recording.");
      loadMeta();
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not start WhatsApp call.");
    } finally {
      setCallingNow(false);
    }
  };

  const retryMessage = async (msgId) => {
    setRetryingId(msgId);
    try {
      await api.post(`/communications/messages/${msgId}/retry`, {}, auth());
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

  const syncWhatsAppTemplates = useCallback(async () => {
    setSyncingWaTemplates(true);
    try {
      const res = await api.post("/integrations/whatsapp/templates/sync", {}, auth());
      flash("success", res.data?.message || "WhatsApp templates synced from Meta.");
      await Promise.all([loadTemplates(), loadMeta()]);
    } catch (err) {
      flash("error", err.response?.data?.message || "Could not sync WhatsApp templates from Meta.");
    } finally {
      setSyncingWaTemplates(false);
    }
  }, [auth, flash, loadTemplates, loadMeta]);

  const deleteTemplate = async (id) => {
    const ok = await confirm({
      title: "Delete message template?",
      description: "Agents will no longer be able to insert or broadcast with this template.",
      confirmLabel: "Delete template",
    });
    if (!ok) return;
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

  const slashMatches = useMemo(() => {
    if (slashQuery === null) return [];
    const q = slashQuery.trim().toLowerCase();
    return replyTemplates
      .filter((t) => !q || String(t.key || "").toLowerCase().includes(q) || String(t.body || "").toLowerCase().includes(q))
      .slice(0, 6);
  }, [slashQuery, replyTemplates]);

  if (!canAccessAnyComm) {
    return (
      <AccessDenied message="You do not have permission to access Communications." />
    );
  }

  if (
    urlChannel
    && urlChannel !== "all"
    && ["whatsapp", "telegram", "email", "meta", "sms"].includes(urlChannel)
    && !allowedChannels.includes(urlChannel)
  ) {
    return (
      <AccessDenied
        message={`You need communications:${urlChannel} permission to access ${urlChannel.charAt(0).toUpperCase() + urlChannel.slice(1)}.`}
      />
    );
  }

  const activeChannelMeta =
    convChannel && convChannel !== "all" ? CHANNEL_STYLE[convChannel] : null;
  const isWaScreen = urlChannel === "whatsapp";
  const isWaThread = isWaScreen || selectedConv?.channel === "whatsapp";
  const waReady = Boolean(channelStatus?.whatsapp?.configured);
  // Temporarily hidden: const tgReady = Boolean(channelStatus?.telegram?.configured);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      {/* Compact single-row workspace header (maximizes full-screen inbox height) */}
      <div
        style={{ "--i": 0 }}
        className={cn(
          studioMotion.in,
          "flex items-center justify-between gap-2 border-b border-border/80 px-3 py-2 lg:flex-wrap lg:px-0 lg:py-0 lg:pb-2.5",
          tab === "inbox" && mobileChatOpen && "hidden lg:flex",
        )}
      >
        <div className="flex min-w-0 items-center gap-2 lg:flex-wrap lg:gap-2.5">
          <StudioIconTile
            icon={activeChannelMeta ? activeChannelMeta.icon : MessageSquare}
            tone={activeChannelMeta?.tone || "emerald"}
            size="sm"
          />
          <h1 className="truncate text-[16px] font-semibold tracking-tight text-foreground lg:text-[17px]">
            {activeChannelMeta ? `${activeChannelMeta.label}` : "Inbox"}
            <span className="hidden lg:inline">
              {activeChannelMeta ? " Inbox" : " Hub"}
            </span>
          </h1>

          {(!isChannelScoped || urlChannel === "whatsapp") && (
            <Link
              href="/settings?tab=channels"
              target="_blank"
              rel="noopener noreferrer"
              title="Open WhatsApp settings in a new tab"
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-medium transition-colors lg:px-2.5 lg:text-[11px]",
                waReady
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-400"
                  : "border-amber-500/25 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-400",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  waReady ? "bg-emerald-500" : "bg-amber-500",
                )}
              />
              <span className="hidden sm:inline">{waReady ? "Connected" : "Setup required"}</span>
              <span className="sm:hidden">{waReady ? "Live" : "Setup"}</span>
            </Link>
          )}
          {urlChannel === "whatsapp" && (
            <span className="hidden items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
              {waCapabilities?.enabled ? (
                <PhoneCall className="size-3 text-emerald-500" />
              ) : (
                <PhoneOff className="size-3 text-muted-foreground" />
              )}
              {waCapabilities?.enabled ? "Calling on" : "Calling off"}
            </span>
          )}
          {(!isChannelScoped || urlChannel === "sms") && (
            <Link
              href="/settings?tab=email_sms"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Settings className="size-3" />
              {urlChannel === "sms" ? "SMS Settings" : "SMS"}
            </Link>
          )}
          {urlChannel === "meta" && (
            <Link
              href="/settings?tab=channels"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Settings className="size-3" />
              Meta Settings
            </Link>
          )}
          {stats && (
            <div className="hidden items-center gap-x-2.5 border-l border-border/80 pl-2.5 text-[11.5px] text-muted-foreground tabular-nums xl:flex">
              <span className="inline-flex items-center gap-1">
                <Send className={cn("size-3", isWaScreen ? "text-[#00a884]" : "text-[#6a2ff0]")} />
                <strong className="font-semibold text-foreground">
                  {stats.total_messages.toLocaleString()}
                </strong>
                <span>outbound</span>
              </span>
              <span className="text-border">•</span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="size-3 text-emerald-500" />
                <strong className="font-semibold text-foreground">
                  {stats.delivery_rate}%
                </strong>
                <span>delivered</span>
              </span>
              <span className="text-border">•</span>
              <span className="inline-flex items-center gap-1">
                <Inbox className="size-3 text-sky-500" />
                <strong className="font-semibold text-foreground">
                  {stats.open_conversations.toLocaleString()}
                </strong>
                <span>open</span>
              </span>
              <span className="text-border">•</span>
              <span className="inline-flex items-center gap-1">
                <FileText className="size-3 text-amber-500" />
                <strong className="font-semibold text-foreground">
                  {stats.active_templates.toLocaleString()}
                </strong>
                <span>templates</span>
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {canOverview && (
            <Button size="sm" variant="ghost" asChild className="hidden h-8 px-2.5 text-xs sm:inline-flex">
              <Link href="/communications/overview">
                <BarChart3 className="size-3.5" />
                Overview
              </Link>
            </Button>
          )}
          {canCreate && (
            <Button
              size="sm"
              onClick={() => {
                const defaultCh =
                  isChannelScoped && urlChannel !== "meta"
                    ? urlChannel
                    : allowedChannels.find((c) => c !== "meta") || "whatsapp";
                setComposeDefaults({ channel: defaultCh, templateKey: "none" });
                setComposeOpen(true);
              }}
              className={cn(
                "h-8 px-2.5 text-xs text-white sm:px-3",
                isWaScreen
                  ? "bg-[#00a884] hover:bg-[#008f72]"
                  : "bg-[#6a2ff0] hover:bg-[#5a22db]",
              )}
            >
              <Send className="size-3.5" />
              <span className="hidden sm:inline">
                {isChannelScoped && urlChannel !== "meta"
                  ? `Send ${CHANNEL_STYLE[urlChannel]?.label || ""}`.trim()
                  : "Compose"}
              </span>
              <span className="sm:hidden">New</span>
            </Button>
          )}
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col gap-0 lg:gap-2.5">
        <div
          className={cn(
            "flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2 lg:flex-wrap lg:border-b-0 lg:px-0 lg:py-0",
            tab === "inbox" && mobileChatOpen && "hidden lg:flex",
            tab !== "inbox" && "hidden lg:flex",
          )}
        >
          <TabsList className="hidden shrink-0 overflow-visible lg:flex">
            {showInboxTab && (
              <TabsTrigger value="inbox" className="gap-1.5 text-xs">
                <Inbox className="size-3.5" />
                Inbox
                {stats?.unread_conversations > 0 && (
                  <Badge className="ml-0.5 px-1.5 py-0 text-[10px] tabular-nums">
                    {stats.unread_conversations}
                  </Badge>
                )}
              </TabsTrigger>
            )}
            {showOutboxTab && (
              <TabsTrigger value="outbox" className="gap-1.5 text-xs">
                <Send className="size-3.5" />
                Outbox
                {stats?.failed_count > 0 && (
                  <Badge variant="destructive" className="ml-0.5 px-1.5 py-0 text-[10px] tabular-nums">
                    {stats.failed_count}
                  </Badge>
                )}
              </TabsTrigger>
            )}
            {showCallsTab && (
              <TabsTrigger value="calls" className="gap-1.5 text-xs">
                {waCapabilities?.enabled ? (
                  <PhoneCall className="size-3.5 text-emerald-600" />
                ) : (
                  <PhoneOff className="size-3.5 text-muted-foreground" />
                )}
                Calls
                {stats?.calls_today > 0 && (
                  <Badge variant="info" className="ml-0.5 px-1.5 py-0 text-[10px] tabular-nums">
                    {stats.calls_today}
                  </Badge>
                )}
              </TabsTrigger>
            )}
            {showTemplatesTab && (
              <TabsTrigger value="templates" className="gap-1.5 text-xs">
                <FileText className="size-3.5" />
                Templates
              </TabsTrigger>
            )}
          </TabsList>

          {tab === "inbox" && (
            <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-initial lg:flex-wrap lg:overflow-visible">
              {INBOX_VIEWS.map((v) => {
                const count =
                  v.key === "mine"
                    ? stats?.assigned_to_me
                    : v.key === "unassigned"
                      ? stats?.unassigned_conversations
                      : v.key === "unread"
                        ? stats?.unread_conversations
                        : v.key === "flagged"
                          ? stats?.flagged_conversations
                          : v.key === "blocked"
                            ? stats?.blocked_conversations
                            : null;
                const active = convView === v.key;
                return (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => setConvView(v.key)}
                    className={cn(
                      "inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-all cursor-pointer lg:px-2.5 lg:text-[11px]",
                      active
                        ? isWaScreen
                          ? "border-[#00a884] bg-[#00a884] text-white shadow-xs"
                          : "border-[#6a2ff0] bg-[#6a2ff0] text-white shadow-xs"
                        : isWaScreen
                          ? "border-border bg-card text-muted-foreground hover:border-[#00a884]/50 hover:text-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-[#6a2ff0]/40 hover:text-foreground",
                    )}
                  >
                    {v.key === "flagged" && <Flag className="size-3" />}
                    {v.key === "blocked" && <Ban className="size-3" />}
                    {v.label}
                    {typeof count === "number" && count > 0 && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-[10px] tabular-nums",
                          active ? "bg-white/25 text-white" : "bg-muted text-foreground",
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {tab === "outbox" && (
            <Button
              size="sm"
              variant="outline"
              onClick={exportOutboxCsv}
              disabled={messages.length === 0}
              className="h-8 text-xs"
            >
              <Download className="size-3.5" />
              Export CSV
            </Button>
          )}
          {tab === "templates" && canTemplates && canCreate && (
            <Button
              size="sm"
              onClick={() => {
                setEditingTpl(null);
                setTplModalOpen(true);
              }}
              className="h-8 text-xs"
            >
              <Plus className="size-3.5" />
              New Template
            </Button>
          )}
        </div>

        {/* ── TAB 1: TEAM INBOX ───────────────────────────────────────── */}
        <TabsContent value="inbox" className="m-0 min-h-0 flex-1 flex-col data-[state=active]:flex">
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-[370px_1fr] lg:gap-4">
              {/* Conversations list — full screen on mobile when no chat is open */}
              <StudioSection
                index={2}
                noPadding
                className={cn(
                  "flex h-full min-h-0 flex-col rounded-none border-x-0 border-t-0 lg:rounded-2xl lg:border",
                  mobileChatOpen && "hidden lg:flex",
                )}
                bodyClassName="flex min-h-0 flex-1 flex-col"
              >
                <div className="flex items-center gap-2 border-b border-border p-3">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="h-9 pl-9 text-[13px]"
                      placeholder="Search contact, lead, or message..."
                      value={convSearch}
                      onChange={(e) => setConvSearch(e.target.value)}
                    />
                  </div>
                  {!isChannelScoped && (
                    <Select value={convChannel} onValueChange={setConvChannel}>
                      <SelectTrigger className="h-9 w-32 shrink-0 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        {["whatsapp", "telegram", "email", "meta"]
                          .filter((ch) => allowedChannels.includes(ch))
                          .map((ch) => (
                            <SelectItem key={ch} value={ch}>
                              {CHANNEL_STYLE[ch]?.label || ch}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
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
                        No conversations in this view
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Switch view tabs or adjust filters to see other chats.
                      </p>
                    </div>
                  ) : (
                    conversations.map((conv) => {
                      const ch = CHANNEL_STYLE[conv.channel] || CHANNEL_STYLE.whatsapp;
                      const active = selectedConv?.id === conv.id;
                      const displayName = conv.contact_name || conv.lead?.name || conv.contact;
                      const avatarUrl =
                        conv.avatar_url || conv.student?.avatar_url || conv.lead?.avatar_url || null;
                      const fullAvatar = avatarUrl
                        ? avatarUrl.startsWith("http")
                          ? avatarUrl
                          : `${API_ORIGIN}${avatarUrl}`
                        : null;
                      const hasMetaChips =
                        !isChannelScoped ||
                        (conv.priority && conv.priority !== "medium") ||
                        Boolean(conv.assignee?.name) ||
                        Boolean(conv.lead_id) ||
                        Boolean(conv.student_id) ||
                        conv.status !== "open";

                      return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => openConversation(conv)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-150 cursor-pointer",
                            active
                              ? isWaScreen || conv.channel === "whatsapp"
                                ? "border-[#00a884]/70 bg-[#00a884]/10 shadow-xs dark:border-[#00a884]/60 dark:bg-[#2a3942]"
                                : "border-[#6a2ff0] bg-[#6a2ff0]/10 shadow-xs dark:border-[#a47bff]/70 dark:bg-[#a47bff]/14"
                              : "border-transparent hover:border-border hover:bg-muted/60",
                            conv.is_blocked && "opacity-75",
                          )}
                        >
                          <ContactAvatar
                            name={displayName}
                            contact={conv.contact}
                            channel={conv.channel}
                            avatarUrl={fullAvatar}
                            size="md"
                          />

                          <div className="min-w-0 flex-1">
                            {/* Line 1: Name + Time */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-1.5">
                                {conv.is_flagged && (
                                  <Flag className="size-3 shrink-0 fill-amber-500 text-amber-500 animate-in fade-in zoom-in-75 duration-200" />
                                )}
                                {conv.is_blocked && (
                                  <Ban className="size-3 shrink-0 text-red-500 animate-in fade-in zoom-in-75 duration-200" />
                                )}
                                {conv.is_muted && (
                                  <BellOff className="size-3 shrink-0 text-muted-foreground animate-in fade-in zoom-in-75 duration-200" />
                                )}
                                <span className="truncate text-[13.5px] font-semibold leading-tight text-foreground">
                                  {displayName}
                                </span>
                              </div>
                              <span
                                className={cn(
                                  "shrink-0 text-[10.5px] tabular-nums",
                                  conv.unread_count > 0
                                    ? "font-semibold text-emerald-500"
                                    : "text-muted-foreground",
                                )}
                              >
                                {fmtRelative(conv.last_message_at || conv.updated_at)}
                              </span>
                            </div>

                            {/* Line 2: Preview + Unread badge */}
                            <div className="mt-0.5 flex items-center justify-between gap-2">
                              <p className="min-w-0 flex-1 truncate text-[12px] leading-snug text-muted-foreground">
                                {conv.last_message_preview || "No messages yet"}
                              </p>
                              {conv.unread_count > 0 && (
                                <span className="inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold text-white tabular-nums animate-in fade-in zoom-in-75 duration-200">
                                  {conv.unread_count}
                                </span>
                              )}
                            </div>

                            {/* Line 3: Compact metadata chips (only when relevant) */}
                            {hasMetaChips && (
                              <div className="mt-1.5 flex items-center justify-between gap-1.5">
                                <div className="flex min-w-0 flex-wrap items-center gap-1">
                                  {!isChannelScoped && (
                                    <Badge variant={ch.badge} className="px-1.5 py-0 text-[9.5px]">
                                      {ch.label}
                                    </Badge>
                                  )}
                                  {conv.priority && conv.priority !== "medium" && (
                                    <Badge
                                      variant={(PRIORITY_STYLE[conv.priority] || PRIORITY_STYLE.medium).badge}
                                      className="px-1.5 py-0 text-[9.5px] animate-in fade-in zoom-in-75 duration-200"
                                    >
                                      {conv.priority}
                                    </Badge>
                                  )}
                                  {conv.lead_id && (
                                    <Badge variant="success" className="px-1.5 py-0 text-[9px] animate-in fade-in zoom-in-75 duration-200">
                                      Lead
                                    </Badge>
                                  )}
                                  {conv.student_id && (
                                    <Badge variant="info" className="px-1.5 py-0 text-[9px] animate-in fade-in zoom-in-75 duration-200">
                                      Student
                                    </Badge>
                                  )}
                                  {conv.assignee?.name && (
                                    <span
                                      className={cn(
                                        "truncate text-[10px] font-medium animate-in fade-in duration-200",
                                        isWaScreen || conv.channel === "whatsapp"
                                          ? "text-[#00a884] dark:text-[#25d366]"
                                          : "text-[#6a2ff0] dark:text-[#c3a6ff]",
                                      )}
                                    >
                                      @{conv.assignee.name.split(" ")[0]}
                                    </span>
                                  )}
                                </div>
                                {conv.status !== "open" && (
                                  <Badge variant="slate" className="shrink-0 px-1.5 py-0 text-[9.5px] capitalize animate-in fade-in zoom-in-75 duration-200">
                                    {conv.status}
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </StudioSection>

              {/* Active thread pane — full screen on mobile when a chat is opened */}
              <StudioSection
                index={3}
                noPadding
                className={cn(
                  "flex h-full min-h-0 flex-col rounded-none border-x-0 border-t-0 lg:rounded-2xl lg:border",
                  !mobileChatOpen && "hidden lg:flex",
                )}
                bodyClassName="flex min-h-0 flex-1 flex-col"
              >
                {!selectedConv ? (
                  <div className="m-auto flex flex-col items-center gap-3 p-8 text-center">
                    <StudioIconTile icon={MessageSquare} tone="violet" size="lg" />
                    <div>
                      <h3 className="text-[15px] font-semibold text-foreground">
                        Select a conversation
                      </h3>
                      <p className="mt-1 max-w-xs text-[13px] text-muted-foreground">
                        Assign staff, post internal notes with @mentions, flag or block contacts, convert to leads, or manage WhatsApp calls.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Single-row compact chat header (mobile: Back + Contact + Info Sheet) */}
                    <div className="shrink-0 flex items-center justify-between gap-2 border-b border-border px-2.5 py-2 lg:flex-wrap lg:px-3.5">
                      <div className="flex min-w-0 items-center gap-1.5 lg:gap-2">
                        <button
                          type="button"
                          onClick={() => setMobileChatOpen(false)}
                          aria-label="Back to chats"
                          className="flex size-8 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted lg:hidden cursor-pointer"
                        >
                          <ArrowLeft className="size-4.5" />
                        </button>
                        <ContactAvatar
                          name={selectedConv.contact_name || selectedConv.lead?.name}
                          contact={selectedConv.contact}
                          channel={selectedConv.channel}
                          avatarUrl={
                            (() => {
                              const raw =
                                selectedConv.avatar_url ||
                                selectedConv.student?.avatar_url ||
                                selectedConv.lead?.avatar_url ||
                                null;
                              if (!raw) return null;
                              return raw.startsWith("http") ? raw : `${API_ORIGIN}${raw}`;
                            })()
                          }
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13.5px] font-semibold leading-tight text-foreground">
                              {selectedConv.contact_name ||
                                selectedConv.lead?.name ||
                                selectedConv.contact}
                            </span>
                            {selectedConv.is_blocked && (
                              <Badge variant="destructive" className="px-1.5 py-0 text-[9px]">Blocked</Badge>
                            )}
                            {selectedConv.is_spam && (
                              <Badge variant="orange" className="px-1.5 py-0 text-[9px]">Spam</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10.5px] leading-tight text-muted-foreground">
                            <span className="capitalize">{selectedConv.channel}</span>
                            <span>·</span>
                            <span className="font-mono">{selectedConv.contact}</span>
                            {selectedConv.channel === "whatsapp" && (
                              <>
                                <span>·</span>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-0.5 font-medium",
                                    isInside24hWindow(selectedConv) ? "text-emerald-600" : "text-amber-600",
                                  )}
                                >
                                  <Clock className="size-2.5" />
                                  {isInside24hWindow(selectedConv) ? "24h" : "Template"}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Mobile compact right actions: Call + Bottom Sheet trigger */}
                      <div className="flex shrink-0 items-center gap-1 lg:hidden">
                        {selectedConv.channel === "whatsapp" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 rounded-full p-0"
                            disabled={!waCapabilities?.enabled || callingNow || selectedConv.is_blocked}
                            aria-label={waCapabilities?.enabled ? "Call" : "Calling disabled"}
                            onClick={() => startWhatsAppCall(selectedConv)}
                          >
                            {waCapabilities?.enabled ? (
                              <PhoneCall className="size-4 text-[#00a884]" />
                            ) : (
                              <PhoneOff className="size-4 text-muted-foreground" />
                            )}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 rounded-full p-0"
                          aria-label="Chat details and actions"
                          onClick={() => setMobileInfoOpen(true)}
                        >
                          <MoreVertical className="size-4" />
                        </Button>
                      </div>

                      <div className="hidden flex-wrap items-center gap-1.5 lg:flex">
                        {canUpdate && (
                          <>
                            <Select
                              value={selectedConv.assignee_id || "unassigned"}
                              onValueChange={(v) => assignConversation(selectedConv, v)}
                            >
                              <SelectTrigger className="h-7 w-32 bg-card px-2 text-[11px]">
                                <SelectValue placeholder="Assign..." />
                              </SelectTrigger>
                              <SelectContent searchable searchPlaceholder="Search teammate...">
                                <SelectItem value="unassigned">Unassigned</SelectItem>
                                {users.map((u) => (
                                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>

                            <Select
                              value={selectedConv.status}
                              onValueChange={(v) => updateConvMeta(selectedConv, { status: v }, `Status set to ${v}.`)}
                            >
                              <SelectTrigger className="h-7 w-24 bg-card px-2 text-[11px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="open">Open</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="snoozed">Snoozed</SelectItem>
                                <SelectItem value="closed">Closed</SelectItem>
                              </SelectContent>
                            </Select>

                            <Select
                              value={selectedConv.priority || "medium"}
                              onValueChange={(v) => updateConvMeta(selectedConv, { priority: v }, `Priority set to ${v}.`)}
                            >
                              <SelectTrigger className="h-7 w-[86px] bg-card px-2 text-[11px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="urgent">Urgent</SelectItem>
                              </SelectContent>
                            </Select>

                            <Button
                              size="sm"
                              variant={selectedConv.is_flagged ? "default" : "outline"}
                              title={selectedConv.is_flagged ? "Clear flag" : "Flag conversation"}
                              aria-label={selectedConv.is_flagged ? "Clear flag" : "Flag conversation"}
                              className={cn(
                                "h-7 w-7 p-0",
                                selectedConv.is_flagged && "bg-amber-500 text-white hover:bg-amber-600",
                              )}
                              onClick={() =>
                                updateConvMeta(
                                  selectedConv,
                                  { is_flagged: !selectedConv.is_flagged },
                                  !selectedConv.is_flagged ? "Conversation flagged." : "Flag cleared.",
                                )
                              }
                            >
                              <Flag className="size-3" />
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 w-7 p-0"
                              title={selectedConv.is_muted ? "Unmute notifications" : "Mute notifications"}
                              aria-label={selectedConv.is_muted ? "Unmute notifications" : "Mute notifications"}
                              onClick={() =>
                                updateConvMeta(
                                  selectedConv,
                                  { is_muted: !selectedConv.is_muted },
                                  selectedConv.is_muted ? "Notifications unmuted." : "Notifications muted.",
                                )
                              }
                            >
                              {selectedConv.is_muted ? <BellOff className="size-3" /> : <Bell className="size-3" />}
                            </Button>

                            {(selectedConv.labels || []).map((lbl) => (
                              <span
                                key={lbl}
                                className="inline-flex h-7 items-center gap-1 rounded-full border border-[#6a2ff0]/25 bg-[#6a2ff0]/10 px-2 text-[10px] font-medium text-[#6a2ff0] dark:text-[#c3a6ff]"
                              >
                                <Tag className="size-2.5" />
                                {lbl}
                                <button
                                  type="button"
                                  onClick={() => removeLabel(lbl)}
                                  className="hover:text-red-500 cursor-pointer"
                                >
                                  <X className="size-2.5" />
                                </button>
                              </span>
                            ))}
                            <form onSubmit={addLabel} className="inline-flex items-center">
                              <Input
                                className="h-7 w-20 bg-card px-2 text-[10.5px]"
                                placeholder="+ label"
                                value={labelDraft}
                                onChange={(e) => setLabelDraft(e.target.value)}
                              />
                            </form>
                          </>
                        )}

                        <span className="mx-0.5 h-4 w-px bg-border/80 hidden sm:inline-block" />

                        {/* Lead / Student actions */}
                        {selectedConv.lead?.id ? (
                          <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px]" asChild>
                            <Link href={`/leads/${selectedConv.lead.id}`}>
                              Lead
                              <ExternalLink className="size-3" />
                            </Link>
                          </Button>
                        ) : canCreateLead ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-[11px] border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                            onClick={() => setConvertModalOpen(true)}
                          >
                            <UserPlus className="size-3" />
                            Convert
                          </Button>
                        ) : null}

                        {selectedConv.student?.id && (
                          <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px]" asChild>
                            <Link href={`/students/${selectedConv.student.id}`}>
                              <GraduationCap className="size-3" />
                              Student
                            </Link>
                          </Button>
                        )}

                        {canUpdate && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            title="Link existing Lead or Student"
                            aria-label="Link existing Lead or Student"
                            onClick={() => setLinkModalOpen(true)}
                          >
                            <Link2 className="size-3.5" />
                          </Button>
                        )}

                        {/* WhatsApp Call button — auto-disabled when not enabled in Meta */}
                        {selectedConv.channel === "whatsapp" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 w-7 p-0"
                            disabled={!waCapabilities?.enabled || callingNow || selectedConv.is_blocked}
                            title={
                              waCapabilities?.enabled
                                ? "Start WhatsApp call (with recording option)"
                                : waCapabilities?.reason || "Calling not enabled on this Meta WhatsApp number"
                            }
                            aria-label={waCapabilities?.enabled ? "Start WhatsApp call" : "Calling disabled in Meta"}
                            onClick={() => startWhatsAppCall(selectedConv)}
                          >
                            {waCapabilities?.enabled ? (
                              <PhoneCall className="size-3.5 text-emerald-600" />
                            ) : (
                              <PhoneOff className="size-3.5 text-muted-foreground" />
                            )}
                          </Button>
                        )}

                        {/* Block / Unblock */}
                        {canUpdate && (
                          selectedConv.is_blocked ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[11px]"
                              onClick={() => unblockConversation(selectedConv)}
                            >
                              Unblock
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-red-600 hover:bg-red-500/10 hover:text-red-700"
                              title="Block / Mark Spam"
                              aria-label="Block / Mark Spam"
                              onClick={() => setBlockModalOpen(true)}
                            >
                              <Ban className="size-3.5" />
                            </Button>
                          )
                        )}
                      </div>
                    </div>

                    {/* Blocked Banner */}
                    {selectedConv.is_blocked && (
                      <div className="flex items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                        <span className="flex items-center gap-1.5">
                          <ShieldAlert className="size-3.5 shrink-0" />
                          Contact blocked{selectedConv.block_reason ? `: ${selectedConv.block_reason}` : ""}. Outbound replies are disabled; internal notes remain enabled.
                        </span>
                      </div>
                    )}

                    {/* Thread Stream */}
                    <div
                      className={cn(
                        "flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-4",
                        isWaThread ? studioMotion.waWallpaper : "bg-muted/20",
                      )}
                    >
                      {loadingThread ? (
                        <div className="m-auto">
                          <Loader2 className="size-5 animate-spin text-muted-foreground" />
                        </div>
                      ) : thread.length === 0 ? (
                        <p className="m-auto text-[13px] text-muted-foreground">
                          No messages recorded in this thread yet.
                        </p>
                      ) : (
                        thread.map((msg) => {
                          if (msg.message_type === "system") {
                            return (
                              <div key={msg.id} className="my-1 flex justify-center">
                                <span className="rounded-full border border-border bg-card/90 px-3 py-0.5 text-[10.5px] text-muted-foreground shadow-2xs">
                                  {msg.body} · {fmtRelative(msg.created_at)}
                                </span>
                              </div>
                            );
                          }

                          if (msg.is_internal || msg.message_type === "note") {
                            return (
                              <div
                                key={msg.id}
                                id={`chat-msg-${msg.id}`}
                                className={cn(
                                  studioMotion.msgBubble,
                                  "group self-end max-w-[82%] rounded-2xl rounded-br-sm border border-amber-300/80 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-950 shadow-xs transition-shadow dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-100",
                                  highlightedMsgId === msg.id && "ring-2 ring-[#6a2ff0] ring-offset-2 ring-offset-background",
                                )}
                              >
                                <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                                  <Lock className="size-3" />
                                  Internal Note (Team only)
                                  {msg.is_flagged && <Flag className="size-3 fill-amber-500 text-amber-500" />}
                                </div>
                                {msg.reply_to && (
                                  <button
                                    type="button"
                                    onClick={() => jumpToMessage(msg.reply_to.id)}
                                    className="mb-1.5 flex w-full items-stretch overflow-hidden rounded-lg bg-amber-500/10 text-left text-[11px] transition-colors hover:bg-amber-500/20 cursor-pointer"
                                  >
                                    <span className="w-[3px] shrink-0 bg-amber-500" />
                                    <span className="min-w-0 flex-1 px-2.5 py-1.5">
                                      <span className="block truncate font-semibold">
                                        {msg.reply_to.direction === "outbound" ? "Team" : selectedConv.contact_name || "Contact"}
                                      </span>
                                      <span className="block truncate opacity-80">
                                        {msg.reply_to.body || "[Attachment]"}
                                      </span>
                                    </span>
                                  </button>
                                )}
                                <MessageMediaView
                                  msg={msg}
                                  apiOrigin={API_ORIGIN}
                                  isOut={false}
                                  onOpenImage={(src, name) => setLightboxImage({ src, name })}
                                />
                                {msg.body && <div className="whitespace-pre-wrap break-words">{msg.body}</div>}
                                <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-amber-700/80 dark:text-amber-300/80 tabular-nums">
                                  {msg.sender?.name && <span>{msg.sender.name} ·</span>}
                                  <span>{new Date(msg.created_at).toLocaleString()}</span>
                                  {canCreate && (
                                    <button
                                      type="button"
                                      onClick={() => startReplyTo(msg)}
                                      className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-amber-900 cursor-pointer"
                                      title="Reply to note"
                                    >
                                      <CornerUpLeft className="size-3" />
                                    </button>
                                  )}
                                  {canUpdate && (
                                    <button
                                      type="button"
                                      onClick={() => toggleFlagMessage(msg)}
                                      className="hover:text-amber-900 cursor-pointer"
                                      title="Flag note"
                                    >
                                      <Flag className={cn("size-3", msg.is_flagged && "fill-amber-500 text-amber-500")} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          }

                          if (msg.message_type === "call") {
                            const audioSrc = msg.media_url
                              ? msg.media_url.startsWith("http")
                                ? msg.media_url
                                : `${API_ORIGIN}${msg.media_url}`
                              : null;
                            return (
                              <div
                                key={msg.id}
                                className={cn(
                                  "max-w-[82%] rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-[13px] text-foreground shadow-xs",
                                  msg.direction === "outbound" ? "self-end" : "self-start",
                                )}
                              >
                                <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                                  <PhoneCall className="size-4" />
                                  {msg.body}
                                </div>
                                {audioSrc && (
                                  <audio controls preload="none" src={audioSrc} className="mt-2 h-8 w-64 max-w-full">
                                    <track kind="captions" />
                                  </audio>
                                )}
                                <div className="mt-1 text-[10px] text-muted-foreground tabular-nums">
                                  {new Date(msg.created_at).toLocaleString()}
                                </div>
                              </div>
                            );
                          }

                          const isOut = msg.direction === "outbound";
                          return (
                            <div
                              key={msg.id}
                              id={`chat-msg-${msg.id}`}
                              className={cn(
                                studioMotion.msgBubble,
                                "group relative max-w-[78%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-5 shadow-xs transition-shadow",
                                isOut
                                  ? isWaThread
                                    ? "self-end rounded-tr-sm bg-[#d9fdd3] text-[#111b21] dark:bg-[#005c4b] dark:text-[#e9edef]"
                                    : "self-end rounded-br-sm bg-[#6a2ff0] text-white"
                                  : isWaThread
                                    ? "self-start rounded-tl-sm border border-black/5 bg-white text-[#111b21] dark:border-white/5 dark:bg-[#202c33] dark:text-[#e9edef]"
                                    : "self-start rounded-bl-sm border border-border bg-card text-foreground",
                                msg.is_flagged && "ring-2 ring-amber-400",
                                highlightedMsgId === msg.id && "ring-2 ring-emerald-400 ring-offset-2 ring-offset-background",
                              )}
                            >
                              {msg.is_flagged && (
                                <div className={cn("mb-0.5 flex items-center gap-1 text-[10px] font-semibold", isOut ? "text-amber-200" : "text-amber-600")}>
                                  <Flag className="size-2.5 fill-current" /> Flagged
                                </div>
                              )}
                              {msg.reply_to && (
                                <button
                                  type="button"
                                  onClick={() => jumpToMessage(msg.reply_to.id)}
                                  className={cn(
                                    "mb-1.5 flex w-full items-stretch overflow-hidden rounded-lg text-left text-[11px] transition-colors cursor-pointer",
                                    isOut
                                      ? isWaThread
                                        ? "bg-black/8 text-[#111b21] hover:bg-black/12 dark:bg-black/25 dark:text-[#e9edef] dark:hover:bg-black/35"
                                        : "bg-white/15 text-white hover:bg-white/25"
                                      : isWaThread
                                        ? "bg-black/5 text-[#111b21] hover:bg-black/10 dark:bg-black/20 dark:text-[#e9edef] dark:hover:bg-black/30"
                                        : "bg-muted/70 text-foreground hover:bg-muted",
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "w-[3px] shrink-0",
                                      isWaThread
                                        ? "bg-[#00a884]"
                                        : isOut
                                          ? "bg-white/80"
                                          : "bg-emerald-500",
                                    )}
                                  />
                                  <span className="min-w-0 flex-1 px-2.5 py-1.5">
                                    <span className="block truncate font-semibold">
                                      {msg.reply_to.direction === "outbound"
                                        ? "You"
                                        : selectedConv.contact_name || selectedConv.contact}
                                    </span>
                                    <span className="block truncate opacity-80">
                                      {msg.reply_to.body || "[Attachment]"}
                                    </span>
                                  </span>
                                </button>
                              )}
                              <MessageMediaView
                                msg={msg}
                                apiOrigin={API_ORIGIN}
                                isOut={isOut}
                                onOpenImage={(src, name) => setLightboxImage({ src, name })}
                              />
                              {msg.body && <div className="whitespace-pre-wrap break-words">{msg.body}</div>}
                              <div
                                className={cn(
                                  "mt-1 flex items-center gap-1.5 text-[10px] tabular-nums",
                                  isOut
                                    ? isWaThread
                                      ? "justify-end text-[#667781] dark:text-white/70"
                                      : "justify-end text-white/75"
                                    : isWaThread
                                      ? "text-[#667781] dark:text-white/60"
                                      : "text-muted-foreground",
                                )}
                              >
                                {msg.sender?.name && <span>{msg.sender.name} ·</span>}
                                <span>{new Date(msg.created_at).toLocaleString()}</span>
                                {isOut && (
                                  msg.status === "read" ? (
                                    <CheckCheck className={cn("size-3.5", isWaThread ? "text-[#53bdeb]" : "text-sky-300")} />
                                  ) : msg.status === "delivered" ? (
                                    <CheckCheck className="size-3.5" />
                                  ) : msg.status === "failed" ? (
                                    <XCircle className="size-3.5 text-red-300" />
                                  ) : (
                                    <Check className="size-3.5" />
                                  )
                                )}
                                {canCreate && (
                                  <button
                                    type="button"
                                    onClick={() => startReplyTo(msg)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                    title="Reply to this message"
                                    aria-label="Reply to this message"
                                  >
                                    <CornerUpLeft className="size-3" />
                                  </button>
                                )}
                                {canUpdate && (
                                  <button
                                    type="button"
                                    onClick={() => toggleFlagMessage(msg)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                    title={msg.is_flagged ? "Unflag message" : "Flag message"}
                                  >
                                    <Flag className={cn("size-3", msg.is_flagged && "fill-amber-400 text-amber-400 opacity-100")} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={threadEndRef} />
                    </div>

                    {/* Dual-mode Composer pinned solidly at bottom (WhatsApp style) */}
                    {canCreate && (
                      <form
                        onSubmit={sendReply}
                        className={cn(
                          "shrink-0 flex flex-col gap-2 border-t border-border px-3.5 py-3 transition-colors",
                          composerMode === "note"
                            ? "bg-amber-50/70 dark:bg-amber-500/10"
                            : "bg-card",
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5">
                            <button
                              type="button"
                              onClick={() => setComposerMode("reply")}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer",
                                composerMode === "reply"
                                  ? "bg-card text-foreground shadow-2xs"
                                  : "text-muted-foreground hover:text-foreground",
                              )}
                            >
                              <Send className="size-3" />
                              Reply
                            </button>
                            <button
                              type="button"
                              onClick={() => setComposerMode("note")}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer",
                                composerMode === "note"
                                  ? "bg-amber-500 text-white shadow-2xs"
                                  : "text-muted-foreground hover:text-foreground",
                              )}
                            >
                              <Lock className="size-3" />
                              Internal Note
                            </button>
                          </div>

                          {composerMode === "reply" && replyTemplates.length > 0 && (
                            <div className="hidden items-center gap-1.5 sm:flex">
                              <Sparkles className="size-3.5 text-[#6a2ff0] dark:text-[#c3a6ff]" />
                              <Select
                                value=""
                                onValueChange={(val) => {
                                  const tpl = replyTemplates.find((t) => t.id === val);
                                  if (tpl) {
                                    setReply(tpl.body);
                                    setReplyTemplateKey(tpl.key);
                                  }
                                }}
                              >
                                <SelectTrigger ref={tplSelectTriggerRef} className="h-7 w-48 text-[11px]">
                                  <SelectValue placeholder="Insert template..." />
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

                          {composerMode === "note" && (
                            <div className="hidden items-center gap-1.5 sm:flex">
                              <AtSign className="size-3.5 text-amber-600" />
                              <Select
                                value=""
                                onValueChange={(uid) => {
                                  const u = users.find((x) => x.id === uid);
                                  if (!u) return;
                                  setNoteMentions((prev) => (prev.includes(uid) ? prev : [...prev, uid]));
                                  setReply((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}@${u.name} `);
                                }}
                              >
                                <SelectTrigger className="h-7 w-44 text-[11px]">
                                  <SelectValue placeholder="Mention teammate..." />
                                </SelectTrigger>
                                <SelectContent searchable searchPlaceholder="Search teammate...">
                                  {users.map((u) => (
                                    <SelectItem key={u.id} value={u.id}>
                                      {u.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                        </div>

                        {composerMode === "note" && noteMentions.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {noteMentions.map((uid) => {
                              const u = users.find((x) => x.id === uid);
                              return (
                                <Badge key={uid} variant="orange" className="gap-1 text-[10px]">
                                  @{u?.name || "User"}
                                  <button
                                    type="button"
                                    onClick={() => setNoteMentions((prev) => prev.filter((id) => id !== uid))}
                                    className="cursor-pointer"
                                  >
                                    <X className="size-2.5" />
                                  </button>
                                </Badge>
                              );
                            })}
                          </div>
                        )}

                        {composerMode === "reply" && selectedConv.channel === "whatsapp" && !isInside24hWindow(selectedConv) && !selectedConv.is_blocked && (
                          <p className="text-[11px] text-amber-700 dark:text-amber-300">
                            More than 24h since last customer message — Meta requires an approved WhatsApp template to restart this chat.
                          </p>
                        )}

                        {composerMode === "reply" && selectedConv.channel === "email" && !selectedConv.is_blocked && (
                          <Input
                            className="h-8 text-xs"
                            placeholder={`Subject (default: Re: ${selectedConv.contact_name || "Your inquiry"})`}
                            value={replySubject}
                            onChange={(e) => setReplySubject(e.target.value)}
                          />
                        )}

                        {/* Quoted Reply Preview (clean straight-bar WhatsApp style) */}
                        {replyTo && (
                          <div
                            className={cn(
                              studioMotion.attachPreview,
                              "flex items-stretch overflow-hidden rounded-xl border border-border/80 bg-muted/50",
                            )}
                          >
                            <span
                              className={cn(
                                "w-[3px] shrink-0",
                                replyTo.is_internal || replyTo.message_type === "note"
                                  ? "bg-amber-500"
                                  : isWaThread
                                    ? "bg-[#00a884]"
                                    : replyTo.direction === "outbound"
                                      ? "bg-[#6a2ff0]"
                                      : "bg-emerald-500",
                              )}
                            />
                            <div className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3 py-2">
                              <div className="min-w-0 flex-1">
                                <span
                                  className={cn(
                                    "block text-[11px] font-semibold leading-tight",
                                    replyTo.is_internal || replyTo.message_type === "note"
                                      ? "text-amber-600 dark:text-amber-300"
                                      : isWaThread
                                        ? "text-[#00a884] dark:text-[#25d366]"
                                        : replyTo.direction === "outbound"
                                          ? "text-[#6a2ff0] dark:text-[#c3a6ff]"
                                          : "text-emerald-600 dark:text-emerald-400",
                                  )}
                                >
                                  {replyTo.is_internal || replyTo.message_type === "note"
                                    ? "Internal Note"
                                    : replyTo.direction === "outbound"
                                      ? "You"
                                      : selectedConv.contact_name || selectedConv.contact}
                                </span>
                                <p className="mt-0.5 truncate text-[12px] leading-snug text-muted-foreground">
                                  {replyTo.body || "[Attachment]"}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setReplyTo(null)}
                                aria-label="Cancel reply"
                                className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground cursor-pointer"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                        <AttachmentPreviewBar
                          attachment={attachment}
                          uploading={uploadingAttachment}
                          onRemove={clearAttachment}
                        />

                        <div
                          className={cn(
                            "relative flex items-center gap-1.5 rounded-2xl border border-border/90 bg-muted/30 p-1.5 transition-colors focus-within:bg-card",
                            composerMode === "note"
                              ? "focus-within:border-amber-500/60"
                              : isWaThread
                                ? "focus-within:border-[#00a884]/70"
                                : "focus-within:border-[#6a2ff0]/50",
                          )}
                        >
                          {/* Live @mention autocomplete popup */}
                          {mentionQuery !== null && mentionMatches.length > 0 && (
                            <div
                              className={cn(
                                studioMotion.attachTray,
                                "absolute bottom-12 left-12 z-30 w-64 overflow-hidden rounded-2xl border border-border bg-card/95 p-1 shadow-xl backdrop-blur-md",
                              )}
                            >
                              <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-300">
                                <AtSign className="size-3" />
                                Mention teammate (switches to Note)
                              </div>
                              {mentionMatches.map((u, i) => (
                                <button
                                  key={u.id}
                                  type="button"
                                  onClick={() => pickMention(u)}
                                  className={cn(
                                    "flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[12px] transition-colors cursor-pointer",
                                    i === suggestIdx
                                      ? "bg-amber-500/15 text-foreground"
                                      : "hover:bg-muted/80",
                                  )}
                                >
                                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                    {String(u.name || "U").slice(0, 1).toUpperCase()}
                                  </span>
                                  <span className="min-w-0 flex-1 truncate font-medium">{u.name}</span>
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Live /template quick-reply autocomplete popup */}
                          {slashQuery !== null && slashMatches.length > 0 && (
                            <div
                              className={cn(
                                studioMotion.attachTray,
                                "absolute bottom-12 left-12 z-30 w-72 overflow-hidden rounded-2xl border border-border bg-card/95 p-1 shadow-xl backdrop-blur-md",
                              )}
                            >
                              <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#6a2ff0] dark:text-[#c3a6ff]">
                                <Sparkles className="size-3" />
                                Quick reply templates
                              </div>
                              {slashMatches.map((t, i) => (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => pickSlashTemplate(t)}
                                  className={cn(
                                    "flex w-full flex-col rounded-xl px-2.5 py-1.5 text-left transition-colors cursor-pointer",
                                    i === suggestIdx
                                      ? "bg-[#6a2ff0]/15 text-foreground"
                                      : "hover:bg-muted/80",
                                  )}
                                >
                                  <span className="text-[12px] font-semibold">/{t.key}</span>
                                  <span className="truncate text-[10.5px] text-muted-foreground">
                                    {t.body}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          <AttachmentMenu
                            open={attachMenuOpen}
                            onToggle={() => setAttachMenuOpen((o) => !o)}
                            onClose={() => setAttachMenuOpen(false)}
                            disabled={composerMode === "reply" && selectedConv.is_blocked}
                            uploading={uploadingAttachment}
                            onPickFile={uploadAttachment}
                            hasTemplates={composerMode === "reply" && replyTemplates.length > 0}
                            onOpenTemplates={() => tplSelectTriggerRef.current?.click()}
                            accentWa={isWaThread}
                          />
                          <input
                            ref={replyInputRef}
                            type="text"
                            className="h-9 min-w-0 flex-1 bg-transparent px-2 text-[13.5px] text-foreground placeholder:text-muted-foreground outline-none disabled:cursor-not-allowed disabled:opacity-60"
                            disabled={composerMode === "reply" && selectedConv.is_blocked}
                            placeholder={
                              composerMode === "note"
                                ? "Internal note (@ to mention)..."
                                : selectedConv.is_blocked
                                  ? "Unblock contact to send replies..."
                                  : attachment
                                    ? "Add a caption..."
                                    : `Message ${selectedConv.contact_name || selectedConv.contact}...`
                            }
                            value={reply}
                            onChange={(e) => handleReplyInputChange(e.target.value)}
                            onKeyDown={(e) => {
                              const activeList =
                                mentionQuery !== null && mentionMatches.length > 0
                                  ? mentionMatches
                                  : slashQuery !== null && slashMatches.length > 0
                                    ? slashMatches
                                    : null;
                              if (!activeList) return;
                              if (e.key === "ArrowDown") {
                                e.preventDefault();
                                setSuggestIdx((i) => (i + 1) % activeList.length);
                              } else if (e.key === "ArrowUp") {
                                e.preventDefault();
                                setSuggestIdx((i) => (i - 1 + activeList.length) % activeList.length);
                              } else if (e.key === "Enter" || e.key === "Tab") {
                                e.preventDefault();
                                if (mentionQuery !== null) pickMention(activeList[suggestIdx] || activeList[0]);
                                else pickSlashTemplate(activeList[suggestIdx] || activeList[0]);
                              } else if (e.key === "Escape") {
                                setMentionQuery(null);
                                setSlashQuery(null);
                              }
                            }}
                            onPaste={(e) => {
                              const items = e.clipboardData?.items;
                              if (!items) return;
                              for (const item of items) {
                                if (item.kind === "file") {
                                  const f = item.getAsFile();
                                  if (f) {
                                    e.preventDefault();
                                    uploadAttachment(f);
                                    break;
                                  }
                                }
                              }
                            }}
                          />
                          <Button
                            type="submit"
                            className={cn(
                              "h-9 shrink-0 rounded-xl px-4 text-[13px] transition-transform active:scale-95",
                              composerMode === "note"
                                ? "bg-amber-600 text-white hover:bg-amber-700"
                                : isWaThread
                                  ? "bg-[#00a884] text-white hover:bg-[#008f72]"
                                  : "bg-[#6a2ff0] text-white hover:bg-[#5a22db]",
                            )}
                            disabled={
                              sendingReply
                              || uploadingAttachment
                              || (!reply.trim() && !attachment)
                              || (composerMode === "reply" && selectedConv.is_blocked)
                            }
                          >
                            {sendingReply ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : composerMode === "note" ? (
                              <Lock className="size-4" />
                            ) : (
                              <Send className="size-4" />
                            )}
                            {composerMode === "note" ? "Post Note" : "Send"}
                          </Button>
                        </div>
                      </form>
                    )}
                  </>
                )}
              </StudioSection>
          </div>
        </TabsContent>

        {/* ── TAB 1B: WHATSAPP CALLS & RECORDINGS ─────────────────────── */}
        <TabsContent value="calls" className="m-0 min-h-0 flex-1 overflow-y-auto px-3 pt-3 pb-4 lg:px-0 lg:pt-0 lg:pb-2">
          <CallLogsPanel
            token={token}
            capabilities={waCapabilities}
            refreshingCaps={refreshingCaps}
            onRefreshCapabilities={refreshWaCapabilities}
            users={users}
            canUpdate={canCalls && canUpdate}
            canDelete={canCalls && canDelete}
          />
        </TabsContent>

        {/* ── TAB 2: OUTBOX ───────────────────────────────────────────── */}
        <TabsContent value="outbox" className="m-0 min-h-0 flex-1 overflow-y-auto px-3 pt-3 pb-4 lg:px-0 lg:pt-0 lg:pb-2">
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
              {!isChannelScoped && (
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
                    {["whatsapp", "email", "sms", "telegram"]
                      .filter((ch) => allowedChannels.includes(ch))
                      .map((ch) => (
                        <SelectItem key={ch} value={ch}>
                          {CHANNEL_STYLE[ch]?.label || ch}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              )}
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
                            {m.status === "failed" && canOutbox && canCreate && (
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
        <TabsContent value="templates" className="m-0 min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 pt-3 pb-4 data-[state=active]:flex lg:px-0 lg:pt-0 lg:pb-2">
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
            {!isChannelScoped && (
              <Select value={tplChannel} onValueChange={setTplChannel}>
                <SelectTrigger className="h-9 w-36 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All channels</SelectItem>
                  {["whatsapp", "email", "sms", "telegram"]
                    .filter((ch) => allowedChannels.includes(ch))
                    .map((ch) => (
                      <SelectItem key={ch} value={ch}>
                        {CHANNEL_STYLE[ch]?.label || ch}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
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
            <div className="ml-auto flex items-center gap-2">
              {(!isChannelScoped || urlChannel === "whatsapp") &&
                (hasPermission("communications:templates") || hasPermission("settings:integrations")) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={syncingWaTemplates}
                    onClick={syncWhatsAppTemplates}
                    className="h-9"
                  >
                    <RefreshCw className={cn("size-3.5", syncingWaTemplates && "animate-spin")} />
                    Sync from Meta
                  </Button>
                )}
              <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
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
                  Create reusable templates with dynamic placeholders for fast replies and broadcasts, or sync approved WhatsApp templates from Meta.
                </p>
                {(!isChannelScoped || urlChannel === "whatsapp") &&
                  (hasPermission("communications:templates") || hasPermission("settings:integrations")) && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="mt-2"
                      disabled={syncingWaTemplates}
                      onClick={syncWhatsAppTemplates}
                    >
                      <RefreshCw className={cn("size-3.5", syncingWaTemplates && "animate-spin")} />
                      Sync WhatsApp templates from Meta
                    </Button>
                  )}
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
                        {canTemplates && canUpdate && (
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
                        {canTemplates && canCreate && (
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
                        {canTemplates && canUpdate && (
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
                        {canTemplates && canDelete && (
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
                            {canTemplates && canUpdate && (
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
                            {canTemplates && canDelete && (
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

      </Tabs>

      {/* Mobile WhatsApp-style Bottom Navigation Bar (hidden inside active chat) */}
      {!(tab === "inbox" && mobileChatOpen) && (
        <nav
          aria-label="Communications navigation"
          className="shrink-0 flex h-14 items-center justify-around border-t border-border bg-card/95 px-1 backdrop-blur-md lg:hidden"
        >
          {[
            showInboxTab && { key: "inbox", label: "Chats", icon: Inbox, badge: stats?.unread_conversations || 0, tone: isWaScreen ? "bg-[#00a884]" : "bg-[#6a2ff0]" },
            showOutboxTab && { key: "outbox", label: "Outbox", icon: Send, badge: stats?.failed_count || 0, tone: "bg-red-500" },
            showCallsTab && { key: "calls", label: "Calls", icon: waCapabilities?.enabled ? PhoneCall : PhoneOff, badge: stats?.calls_today || 0, tone: "bg-emerald-500" },
            showTemplatesTab && { key: "templates", label: "Templates", icon: FileText, badge: 0, tone: "" },
          ]
            .filter(Boolean)
            .map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={cn(
                    "relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer",
                    active
                      ? isWaScreen
                        ? "text-[#00a884]"
                        : "text-[#6a2ff0]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "relative flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                      active &&
                        (isWaScreen
                          ? "bg-[#00a884]/15"
                          : "bg-[#6a2ff0]/15"),
                    )}
                  >
                    <Icon className="size-4" strokeWidth={active ? 2.2 : 1.9} />
                    {item.badge > 0 && (
                      <span
                        className={cn(
                          "absolute -top-0.5 right-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white tabular-nums",
                          item.tone,
                        )}
                      >
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          {canOverview && (
            <Link
              href="/communications/overview"
              className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10.5px] font-semibold text-muted-foreground hover:text-foreground"
            >
              <span className="flex h-7 w-12 items-center justify-center rounded-full">
                <BarChart3 className="size-4" strokeWidth={1.9} />
              </span>
              <span>Stats</span>
            </Link>
          )}
        </nav>
      )}

      {/* Mobile Bottom Sheet for Chat Details & Actions */}
      <Sheet open={mobileInfoOpen && Boolean(selectedConv)} onOpenChange={setMobileInfoOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-border bg-card px-5 pb-6 pt-4 lg:hidden"
        >
          <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-muted-foreground/30" />
          <SheetHeader className="p-0 pb-3 text-left">
            <SheetTitle className="flex items-center gap-3">
              {selectedConv && (
                <ContactAvatar
                  name={selectedConv.contact_name || selectedConv.lead?.name}
                  contact={selectedConv.contact}
                  channel={selectedConv.channel}
                  size="md"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">
                  {selectedConv?.contact_name || selectedConv?.lead?.name || selectedConv?.contact}
                </div>
                <div className="font-mono text-[11.5px] font-normal text-muted-foreground">
                  {selectedConv?.contact}
                </div>
              </div>
            </SheetTitle>
          </SheetHeader>

          {selectedConv && (
            <div className="flex flex-col gap-4">
              {canUpdate && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-muted-foreground">Assignee</span>
                    <Select
                      value={selectedConv.assignee_id || "unassigned"}
                      onValueChange={(v) => assignConversation(selectedConv, v)}
                    >
                      <SelectTrigger className="h-10 bg-background text-xs">
                        <SelectValue placeholder="Assign..." />
                      </SelectTrigger>
                      <SelectContent searchable searchPlaceholder="Search teammate...">
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        {users.map((u) => (
                          <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-muted-foreground">Status</span>
                    <Select
                      value={selectedConv.status}
                      onValueChange={(v) => updateConvMeta(selectedConv, { status: v }, `Status set to ${v}.`)}
                    >
                      <SelectTrigger className="h-10 bg-background text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="snoozed">Snoozed</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-muted-foreground">Priority</span>
                    <Select
                      value={selectedConv.priority || "medium"}
                      onValueChange={(v) => updateConvMeta(selectedConv, { priority: v }, `Priority set to ${v}.`)}
                    >
                      <SelectTrigger className="h-10 bg-background text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {canUpdate && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-muted-foreground">Labels</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(selectedConv.labels || []).map((lbl) => (
                      <span
                        key={lbl}
                        className="inline-flex h-7 items-center gap-1 rounded-full border border-[#00a884]/30 bg-[#00a884]/10 px-2.5 text-[11px] font-medium text-[#00a884]"
                      >
                        <Tag className="size-3" />
                        {lbl}
                        <button type="button" onClick={() => removeLabel(lbl)} className="cursor-pointer">
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                    <form onSubmit={addLabel} className="inline-flex items-center">
                      <Input
                        className="h-8 w-28 bg-background px-2.5 text-xs"
                        placeholder="+ add label"
                        value={labelDraft}
                        onChange={(e) => setLabelDraft(e.target.value)}
                      />
                    </form>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {canUpdate && (
                  <Button
                    type="button"
                    variant={selectedConv.is_flagged ? "default" : "outline"}
                    className={cn(
                      "h-10 justify-start text-xs",
                      selectedConv.is_flagged && "bg-amber-500 text-white hover:bg-amber-600",
                    )}
                    onClick={() =>
                      updateConvMeta(
                        selectedConv,
                        { is_flagged: !selectedConv.is_flagged },
                        !selectedConv.is_flagged ? "Conversation flagged." : "Flag cleared.",
                      )
                    }
                  >
                    <Flag className="size-4" />
                    {selectedConv.is_flagged ? "Flagged" : "Flag chat"}
                  </Button>
                )}

                {canUpdate && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 justify-start text-xs"
                    onClick={() =>
                      updateConvMeta(
                        selectedConv,
                        { is_muted: !selectedConv.is_muted },
                        selectedConv.is_muted ? "Notifications unmuted." : "Notifications muted.",
                      )
                    }
                  >
                    {selectedConv.is_muted ? <BellOff className="size-4" /> : <Bell className="size-4" />}
                    {selectedConv.is_muted ? "Unmute" : "Mute alerts"}
                  </Button>
                )}

                {selectedConv.lead?.id ? (
                  <Button variant="outline" className="h-10 justify-start text-xs" asChild>
                    <Link href={`/leads/${selectedConv.lead.id}`}>
                      <ExternalLink className="size-4" />
                      View Lead
                    </Link>
                  </Button>
                ) : canCreateLead ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 justify-start border-emerald-500/40 text-xs text-emerald-600"
                    onClick={() => {
                      setMobileInfoOpen(false);
                      setConvertModalOpen(true);
                    }}
                  >
                    <UserPlus className="size-4" />
                    Convert to Lead
                  </Button>
                ) : null}

                {canUpdate && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 justify-start text-xs"
                    onClick={() => {
                      setMobileInfoOpen(false);
                      setLinkModalOpen(true);
                    }}
                  >
                    <Link2 className="size-4" />
                    Link Lead/Student
                  </Button>
                )}

                {selectedConv.student?.id && (
                  <Button variant="outline" className="h-10 justify-start text-xs" asChild>
                    <Link href={`/students/${selectedConv.student.id}`}>
                      <GraduationCap className="size-4" />
                      View Student
                    </Link>
                  </Button>
                )}

                {canUpdate && (
                  selectedConv.is_blocked ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 justify-start text-xs"
                      onClick={() => {
                        setMobileInfoOpen(false);
                        unblockConversation(selectedConv);
                      }}
                    >
                      <Ban className="size-4" />
                      Unblock contact
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 justify-start border-red-500/30 text-xs text-red-600"
                      onClick={() => {
                        setMobileInfoOpen(false);
                        setBlockModalOpen(true);
                      }}
                    >
                      <Ban className="size-4" />
                      Block / Spam
                    </Button>
                  )
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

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
        onSent={() => {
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

      <ConvertToLeadModal
        open={convertModalOpen}
        onOpenChange={setConvertModalOpen}
        conversation={selectedConv}
        token={token}
        users={users}
        courses={courses}
        onConverted={(data) => {
          if (data?.conversation) setSelectedConv(data.conversation);
          flash(
            "success",
            `Converted to Lead${data?.deal ? " & created pipeline deal" : ""}!`,
          );
          Promise.all([loadInbox(), loadMeta()]);
        }}
      />

      <LinkContactModal
        open={linkModalOpen}
        onOpenChange={setLinkModalOpen}
        conversation={selectedConv}
        token={token}
        leads={leads}
        students={students}
        onLinked={(updated) => {
          if (updated) setSelectedConv(updated);
          flash("success", "Contact link updated.");
          Promise.all([loadInbox(), loadMeta()]);
        }}
      />

      <BlockContactModal
        open={blockModalOpen}
        onOpenChange={setBlockModalOpen}
        conversation={selectedConv}
        token={token}
        onUpdated={(updated) => {
          if (updated) setSelectedConv(updated);
          flash("success", "Contact blocked & moved to Blocked / Spam.");
          Promise.all([loadInbox(), loadMeta()]);
        }}
      />

      <ImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
}
