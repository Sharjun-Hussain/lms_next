"use client";

import {
  Activity,
  Bot,
  Check,
  Copy,
  Loader2,
  MessageCircle,
  PhoneCall,
  PhoneOff,
  RefreshCw,
  Save,
  Share2,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import {
  StudioIconTile,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const MASK = "********";
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

function CopyUrlRow({ label, value }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs">
      <span className="shrink-0 font-medium text-muted-foreground">{label}:</span>
      <code className="min-w-0 flex-1 truncate font-mono text-foreground">
        {value}
      </code>
      <button
        type="button"
        onClick={copy}
        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-background hover:text-[#6a2ff0] cursor-pointer"
        aria-label={`Copy ${label}`}
      >
        {copied ? (
          <Check className="size-3.5 text-emerald-600" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </button>
    </div>
  );
}

/**
 * Full encrypted management UI for Meta Lead Ads, Meta Pixel / CAPI,
 * WhatsApp Cloud API, and Telegram Bot + live webhook_inbox delivery log.
 * Used inside BOTH /leads ("Channels & Pixel") and /settings?tab=integrations.
 */
export function ChannelConnectionsPanel({ token }) {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const canManage = hasPermission("settings:integrations");
  const instituteSlug = session?.user?.active_institute?.slug || "";
  const webhookQs = instituteSlug ? `?institute=${encodeURIComponent(instituteSlug)}` : "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [status, setStatus] = useState(null);
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [savingKey, setSavingKey] = useState("");
  const [testingKey, setTestingKey] = useState("");
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);
  const showToast = useCallback((type, text) => {
    if (!text) return;
    if (type === "error") toast.error(text);
    else toast.success(text);
  }, []);

  const [metaForm, setMetaForm] = useState({
    page_id: "",
    ad_account_id: "",
    verify_token: "",
    app_secret: "",
    page_access_token: "",
    pixel_id: "",
    capi_access_token: "",
    pixel_test_event_code: "",
    capi_enabled: false,
  });

  const [waForm, setWaForm] = useState({
    phone_number_id: "",
    waba_id: "",
    access_token: "",
    verify_token: "",
    app_secret: "",
    auto_create_leads: false,
    record_calls_default: false,
  });
  const [waCaps, setWaCaps] = useState(null);
  const [waSub, setWaSub] = useState(null);
  const [checkingCaps, setCheckingCaps] = useState(false);
  const [checkingSub, setCheckingSub] = useState(false);
  const [subscribingApp, setSubscribingApp] = useState(false);
  const [syncingTemplates, setSyncingTemplates] = useState(false);
  const [savingCalling, setSavingCalling] = useState(false);

  const [tgForm, setTgForm] = useState({
    bot_token: "",
    webhook_secret: "",
    default_chat_id: "",
    allowed_chat_ids: "",
  });

  const loadAll = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const reqs = [
        api.get("/integrations/status", auth()),
        api.get("/integrations/webhooks?limit=10", auth()).catch(() => ({ data: { data: { data: [] } } })),
      ];
      if (canManage) {
        reqs.push(
          api.get("/settings/category/meta", auth()).catch(() => ({ data: { data: {} } })),
          api.get("/settings/category/whatsapp", auth()).catch(() => ({ data: { data: {} } })),
          api.get("/settings/category/telegram", auth()).catch(() => ({ data: { data: {} } })),
        );
      }
      const res = await Promise.all(reqs);
      setStatus(res[0].data?.data || null);
      setWebhooks(res[1].data?.data?.data || []);

      if (canManage) {
        const m = res[2]?.data?.data || {};
        setMetaForm({
          page_id: m["meta.page_id"] || "",
          ad_account_id: m["meta.ad_account_id"] || "",
          verify_token: m["meta.verify_token"] || "",
          app_secret: m["meta.app_secret"] || "",
          page_access_token: m["meta.page_access_token"] || "",
          pixel_id: m["meta.pixel_id"] || "",
          capi_access_token: m["meta.capi_access_token"] || "",
          pixel_test_event_code: m["meta.pixel_test_event_code"] || "",
          capi_enabled: Boolean(m["meta.capi_enabled"]),
        });

        const w = res[3]?.data?.data || {};
        setWaForm({
          phone_number_id: w["whatsapp.phone_number_id"] || "",
          waba_id: w["whatsapp.waba_id"] || "",
          access_token: w["whatsapp.access_token"] || "",
          verify_token: w["whatsapp.verify_token"] || "",
          app_secret: w["whatsapp.app_secret"] || "",
          auto_create_leads: w["whatsapp.auto_create_leads"] === true || w["whatsapp.auto_create_leads"] === "true",
          record_calls_default: w["whatsapp.record_calls_default"] === true || w["whatsapp.record_calls_default"] === "true",
        });
        setWaCaps(w["whatsapp.calling_capabilities"] || res[0].data?.data?.whatsapp?.calling || null);

        const t = res[4]?.data?.data || {};
        setTgForm({
          bot_token: t["telegram.bot_token"] || "",
          webhook_secret: t["telegram.webhook_secret"] || "",
          default_chat_id: t["telegram.default_chat_id"] || "",
          allowed_chat_ids: t["telegram.allowed_chat_ids"] || "",
        });
      }
    } finally {
      setLoading(false);
    }
  }, [token, canManage, auth]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const upsert = (key, value, category, isEncrypted = false) =>
    api.put(
      `/settings/${key}`,
      { value, category, is_encrypted: isEncrypted },
      auth(),
    );

  const saveMeta = async (e) => {
    e.preventDefault();
    setSavingKey("meta");
    try {
      await Promise.all([
        upsert("meta.page_id", metaForm.page_id.trim(), "meta", false),
        upsert("meta.ad_account_id", metaForm.ad_account_id.trim(), "meta", false),
        upsert("meta.verify_token", metaForm.verify_token.trim() || MASK, "meta", true),
        upsert("meta.app_secret", metaForm.app_secret.trim() || MASK, "meta", true),
        upsert("meta.page_access_token", metaForm.page_access_token.trim() || MASK, "meta", true),
        upsert("meta.pixel_id", metaForm.pixel_id.trim(), "meta", false),
        upsert("meta.capi_access_token", metaForm.capi_access_token.trim() || MASK, "meta", true),
        upsert("meta.pixel_test_event_code", metaForm.pixel_test_event_code.trim(), "meta", false),
        upsert("meta.capi_enabled", metaForm.capi_enabled, "meta", false),
      ]);
      showToast("success", "Meta Lead Ads & Pixel settings saved (secrets encrypted).");
      setDirty(false);
      await loadAll();
    } catch (err) {
      showToast("error", err.response?.data?.message || "Failed saving Meta settings.");
    } finally {
      setSavingKey("");
    }
  };

  const saveWhatsApp = async (e) => {
    e.preventDefault();
    setSavingKey("whatsapp");
    try {
      await Promise.all([
        upsert("whatsapp.phone_number_id", waForm.phone_number_id.trim(), "whatsapp", false),
        upsert("whatsapp.waba_id", waForm.waba_id.trim(), "whatsapp", false),
        upsert("whatsapp.access_token", waForm.access_token.trim() || MASK, "whatsapp", true),
        upsert("whatsapp.verify_token", waForm.verify_token.trim() || MASK, "whatsapp", true),
        upsert("whatsapp.app_secret", waForm.app_secret.trim() || MASK, "whatsapp", true),
        upsert("whatsapp.auto_create_leads", Boolean(waForm.auto_create_leads), "whatsapp", false),
        upsert("whatsapp.record_calls_default", Boolean(waForm.record_calls_default), "whatsapp", false),
      ]);
      showToast("success", "WhatsApp Cloud API & inbox preferences saved.");
      setDirty(false);
      await loadAll();
    } catch (err) {
      showToast("error", err.response?.data?.message || "Failed saving WhatsApp settings.");
    } finally {
      setSavingKey("");
    }
  };

  const refreshCallingCaps = async () => {
    setCheckingCaps(true);
    try {
      const res = await api.get("/communications/whatsapp/capabilities?refresh=true", auth());
      const caps = res.data?.data || null;
      setWaCaps(caps);
      showToast(
        caps?.enabled ? "success" : "error",
        caps?.enabled
          ? "WhatsApp Calling is ENABLED on this Meta number!"
          : (caps?.reason || "Calling is not enabled on this Meta number."),
      );
    } catch (err) {
      showToast("error", err.response?.data?.message || "Could not check Meta calling status.");
    } finally {
      setCheckingCaps(false);
    }
  };

  const syncCallingSetting = async (patch) => {
    setSavingCalling(true);
    try {
      const res = await api.post("/communications/whatsapp/calling-settings", patch, auth());
      setWaCaps(res.data?.data || null);
      showToast("success", "Meta WhatsApp calling settings updated.");
    } catch (err) {
      showToast("error", err.response?.data?.message || "Failed updating Meta calling settings.");
    } finally {
      setSavingCalling(false);
    }
  };

  const saveTelegram = async (e) => {
    e.preventDefault();
    setSavingKey("telegram");
    try {
      await Promise.all([
        upsert("telegram.bot_token", tgForm.bot_token.trim() || MASK, "telegram", true),
        upsert("telegram.webhook_secret", tgForm.webhook_secret.trim() || MASK, "telegram", true),
        upsert("telegram.default_chat_id", tgForm.default_chat_id.trim(), "telegram", false),
        upsert("telegram.allowed_chat_ids", tgForm.allowed_chat_ids.trim(), "telegram", false),
      ]);
      showToast("success", "Telegram bot settings saved.");
      setDirty(false);
      await loadAll();
    } catch (err) {
      showToast("error", err.response?.data?.message || "Failed saving Telegram settings.");
    } finally {
      setSavingKey("");
    }
  };

  const checkWabaSubscription = async () => {
    setCheckingSub(true);
    try {
      const res = await api.get("/integrations/whatsapp/subscription", auth());
      const data = res.data?.data || null;
      setWaSub(data);
      showToast(
        data?.subscribed ? "success" : "error",
        data?.subscribed
          ? `App is subscribed to WABA${data.apps?.[0]?.name ? ` (${data.apps[0].name})` : ""}.`
          : "No Meta App is subscribed to this WABA yet — click Subscribe Webhook App.",
      );
    } catch (err) {
      showToast("error", err.response?.data?.message || "Could not check WABA subscription.");
    } finally {
      setCheckingSub(false);
    }
  };

  const subscribeWabaApp = async () => {
    setSubscribingApp(true);
    try {
      const res = await api.post("/integrations/whatsapp/subscribe", {}, auth());
      setWaSub(res.data?.data || null);
      showToast("success", res.data?.message || "Meta App subscribed to WhatsApp Business Account!");
    } catch (err) {
      showToast("error", err.response?.data?.message || "Could not subscribe app to WABA.");
    } finally {
      setSubscribingApp(false);
    }
  };

  const syncWaTemplates = async () => {
    setSyncingTemplates(true);
    try {
      const res = await api.post("/integrations/whatsapp/templates/sync", {}, auth());
      showToast("success", res.data?.message || "WhatsApp templates synced from Meta.");
    } catch (err) {
      showToast("error", err.response?.data?.message || "Could not sync WhatsApp templates from Meta.");
    } finally {
      setSyncingTemplates(false);
    }
  };

  const runTest = async (key, endpoint, successText) => {
    setTestingKey(key);
    try {
      const res = await api.post(endpoint, {}, auth());
      if (key === "whatsapp" && res.data?.data?.subscription) {
        setWaSub(res.data.data.subscription);
      }
      if (key === "whatsapp" && res.data?.data?.calling) {
        setWaCaps(res.data.data.calling);
      }
      const detail = res.data?.data?.name || res.data?.data?.verified_name || res.data?.data?.username || res.data?.data?.fbtrace_id || "";
      showToast("success", `${successText}${detail ? ` (${detail})` : ""}`);
    } catch (err) {
      showToast("error", err.response?.data?.message || `${key} test failed.`);
    } finally {
      setTestingKey("");
    }
  };

  return (
    <div
      className="flex flex-col gap-5"
      onInputCapture={() => setDirty(true)}
      onChangeCapture={() => setDirty(true)}
    >
      {/* Status overview strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { label: "Meta Lead Ads", ok: status?.meta_leads?.configured, icon: Share2, tone: "blue" },
          { label: "Meta Pixel / CAPI", ok: status?.meta_pixel?.configured, icon: Sparkles, tone: "pink" },
          { label: "WhatsApp Cloud", ok: status?.whatsapp?.configured, icon: MessageCircle, tone: "emerald" },
          { label: "Telegram Bot", ok: status?.telegram?.configured, icon: Bot, tone: "violet" },
        ].map((item, idx) => (
          <div
            key={item.label}
            style={{ "--i": idx + 1 }}
            className={cn(
              studioMotion.in,
              studioMotion.card,
              "flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5",
            )}
          >
            <StudioIconTile icon={item.icon} tone={item.tone} />
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold">{item.label}</div>
              <Badge variant={item.ok ? "success" : "slate"} className="mt-0.5 text-[11px]">
                {item.ok ? "Connected" : "Not set"}
              </Badge>
            </div>
          </div>
        ))}
      </div>

      {/* Meta Lead Ads + Pixel / CAPI */}
      <StudioSection
        index={2}
        title="Meta Lead Ads & Pixel (Conversions API)"
        description="Auto-capture Facebook/Instagram Lead Ads, fire browser Pixel events on /l, and sync server-side CAPI conversions."
        icon={Share2}
        tone="blue"
        actions={
          <Button size="sm" variant="ghost" onClick={loadAll} disabled={loading}>
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            Refresh
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <CopyUrlRow label="Meta Webhook URL" value={`${API_BASE}/webhooks/meta-leads${webhookQs}`} />

          {canManage ? (
            <form onSubmit={saveMeta} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <StudioField label="Facebook Page ID">
                  <StudioIconInput
                    placeholder="e.g. 1029384756123"
                    value={metaForm.page_id}
                    onChange={(e) => setMetaForm((p) => ({ ...p, page_id: e.target.value }))}
                  />
                </StudioField>
                <StudioField label="Ad Account ID (optional)">
                  <StudioIconInput
                    placeholder="act_123456789"
                    value={metaForm.ad_account_id}
                    onChange={(e) => setMetaForm((p) => ({ ...p, ad_account_id: e.target.value }))}
                  />
                </StudioField>
                <StudioField label="Webhook Verify Token (encrypted)">
                  <StudioIconInput
                    type="password"
                    placeholder="Leave ******** to keep"
                    value={metaForm.verify_token}
                    onChange={(e) => setMetaForm((p) => ({ ...p, verify_token: e.target.value }))}
                    autoComplete="new-password"
                  />
                </StudioField>
                <StudioField label="Meta App Secret (HMAC, encrypted)">
                  <StudioIconInput
                    type="password"
                    placeholder="Leave ******** to keep"
                    value={metaForm.app_secret}
                    onChange={(e) => setMetaForm((p) => ({ ...p, app_secret: e.target.value }))}
                    autoComplete="new-password"
                  />
                </StudioField>
                <StudioField label="Page Access Token (encrypted)" className="sm:col-span-2">
                  <StudioIconInput
                    type="password"
                    placeholder="Long-lived System User / Page token"
                    value={metaForm.page_access_token}
                    onChange={(e) => setMetaForm((p) => ({ ...p, page_access_token: e.target.value }))}
                    autoComplete="new-password"
                  />
                </StudioField>
              </div>

              <div className="rounded-2xl border border-[#ef2fb8]/25 bg-[#ef2fb8]/[0.04] p-4 flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-[#ef2fb8]" />
                    <span className="text-[13px] font-semibold">Meta Pixel & Conversions API (CAPI)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={metaForm.capi_enabled}
                      onCheckedChange={(checked) => setMetaForm((p) => ({ ...p, capi_enabled: checked }))}
                    />
                    <span className="text-xs font-medium">Enable server-side CAPI</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <StudioField label="Pixel ID" hint="Loads on /l">
                    <StudioIconInput
                      placeholder="123456789012345"
                      value={metaForm.pixel_id}
                      onChange={(e) => setMetaForm((p) => ({ ...p, pixel_id: e.target.value }))}
                    />
                  </StudioField>
                  <StudioField label="CAPI Token (encrypted)">
                    <StudioIconInput
                      type="password"
                      placeholder="Uses Page token if blank"
                      value={metaForm.capi_access_token}
                      onChange={(e) => setMetaForm((p) => ({ ...p, capi_access_token: e.target.value }))}
                      autoComplete="new-password"
                    />
                  </StudioField>
                  <StudioField label="Test Event Code (optional)">
                    <StudioIconInput
                      placeholder="TEST12345"
                      value={metaForm.pixel_test_event_code}
                      onChange={(e) => setMetaForm((p) => ({ ...p, pixel_test_event_code: e.target.value }))}
                    />
                  </StudioField>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" size="sm" disabled={savingKey === "meta"}>
                  {savingKey === "meta" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  Save Meta & Pixel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={testingKey === "meta"}
                  onClick={() => runTest("meta", "/integrations/meta/test", "Meta Graph connected")}
                >
                  {testingKey === "meta" && <Loader2 className="size-4 animate-spin" />}
                  Test Meta token
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={testingKey === "pixel"}
                  onClick={() => runTest("pixel", "/integrations/pixel/test-event", "Test Pixel Lead event sent")}
                >
                  {testingKey === "pixel" && <Loader2 className="size-4 animate-spin" />}
                  Send test Pixel event
                </Button>
              </div>
            </form>
          ) : (
            <p className="text-xs text-muted-foreground">
              Ask an administrator with <code>settings:integrations</code> permission to update credentials.
            </p>
          )}
        </div>
      </StudioSection>

      {/* WhatsApp & Telegram */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <StudioSection
          index={3}
          title="WhatsApp Business Cloud API"
          description="Control inbound auto-lead creation, team inbox routing, and Meta calling capabilities."
          icon={MessageCircle}
          tone="emerald"
        >
          <div className="flex flex-col gap-4">
            <CopyUrlRow label="WA Webhook" value={`${API_BASE}/webhooks/whatsapp${webhookQs}`} />
            {canManage && (
              <form onSubmit={saveWhatsApp} className="flex flex-col gap-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <StudioField label="Phone Number ID">
                    <StudioIconInput
                      placeholder="e.g. 109876543210987"
                      value={waForm.phone_number_id}
                      onChange={(e) => setWaForm((p) => ({ ...p, phone_number_id: e.target.value }))}
                    />
                  </StudioField>
                  <StudioField label="WhatsApp Business Account ID (WABA)">
                    <StudioIconInput
                      placeholder="e.g. 123456789012345"
                      value={waForm.waba_id}
                      onChange={(e) => setWaForm((p) => ({ ...p, waba_id: e.target.value }))}
                    />
                  </StudioField>
                </div>
                <StudioField label="System User Access Token (encrypted)">
                  <StudioIconInput
                    type="password"
                    placeholder="Leave ******** to keep"
                    value={waForm.access_token}
                    onChange={(e) => setWaForm((p) => ({ ...p, access_token: e.target.value }))}
                    autoComplete="new-password"
                  />
                </StudioField>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <StudioField label="Verify Token">
                    <StudioIconInput
                      type="password"
                      placeholder="********"
                      value={waForm.verify_token}
                      onChange={(e) => setWaForm((p) => ({ ...p, verify_token: e.target.value }))}
                      autoComplete="new-password"
                    />
                  </StudioField>
                  <StudioField label="App Secret (HMAC)">
                    <StudioIconInput
                      type="password"
                      placeholder="********"
                      value={waForm.app_secret}
                      onChange={(e) => setWaForm((p) => ({ ...p, app_secret: e.target.value }))}
                      autoComplete="new-password"
                    />
                  </StudioField>
                </div>

                {/* Inbox behavior toggles */}
                <div className="rounded-xl border border-border bg-muted/25 p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-foreground">
                        Auto-create leads from inbound WhatsApp
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Off by default so spam stays in Inbox. Staff can click &ldquo;Convert to Lead&rdquo; manually.
                      </p>
                    </div>
                    <Switch
                      checked={waForm.auto_create_leads}
                      onCheckedChange={(checked) => setWaForm((p) => ({ ...p, auto_create_leads: checked }))}
                    />
                  </div>
                </div>

                {/* Meta Calling API capability card */}
                <div
                  className={cn(
                    "rounded-xl border p-3.5 flex flex-col gap-3",
                    waCaps?.enabled
                      ? "border-emerald-500/30 bg-emerald-500/[0.05]"
                      : "border-border bg-muted/20",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {waCaps?.enabled ? (
                        <PhoneCall className="size-4 text-emerald-600" />
                      ) : (
                        <PhoneOff className="size-4 text-muted-foreground" />
                      )}
                      <span className="text-[12.5px] font-semibold text-foreground">
                        WhatsApp Calling &amp; Recording
                      </span>
                      <Badge variant={waCaps?.enabled ? "success" : "slate"} className="text-[10px]">
                        {waCaps?.enabled ? "Enabled in Meta" : waCaps?.status || "Disabled"}
                      </Badge>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={checkingCaps}
                      onClick={refreshCallingCaps}
                    >
                      <RefreshCw className={cn("size-3.5", checkingCaps && "animate-spin")} />
                      Check Meta status
                    </Button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {waCaps?.reason || "Click 'Check Meta status' to verify whether Meta Calling API is enabled for this phone number."}
                  </p>
                  <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-2.5">
                    <div className="min-w-0">
                      <div className={cn("text-[12px] font-medium", !waCaps?.enabled && "text-muted-foreground")}>
                        Record WhatsApp calls by default
                      </div>
                      <p className="text-[10.5px] text-muted-foreground">
                        {waCaps?.enabled
                          ? "Downloads audio via webhook after call ends and plays it inside chat."
                          : "Automatically disabled because Calling API is not enabled in Meta for this number."}
                      </p>
                    </div>
                    <Switch
                      disabled={!waCaps?.enabled}
                      checked={Boolean(waCaps?.enabled && waForm.record_calls_default)}
                      onCheckedChange={(checked) => setWaForm((p) => ({ ...p, record_calls_default: checked }))}
                    />
                  </div>
                  {waCaps?.enabled && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={savingCalling}
                        onClick={() => syncCallingSetting({
                          callback_permission_status: waCaps.callback_permission_status === "ENABLED" ? "DISABLED" : "ENABLED",
                        })}
                      >
                        Callback Permission: {waCaps.callback_permission_status || "DISABLED"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={savingCalling}
                        onClick={() => syncCallingSetting({
                          call_icon_visibility: waCaps.call_icon_visibility === "DEFAULT" ? "DISABLE_ALL" : "DEFAULT",
                        })}
                      >
                        Call Icon: {waCaps.call_icon_visibility || "DEFAULT"}
                      </Button>
                    </div>
                  )}
                </div>

                {/* WABA Webhook Subscription & Template Sync */}
                <div
                  className={cn(
                    "rounded-xl border p-3.5 flex flex-col gap-3",
                    waSub?.subscribed
                      ? "border-emerald-500/30 bg-emerald-500/[0.05]"
                      : "border-amber-500/30 bg-amber-500/[0.05]",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[12.5px] font-semibold text-foreground">
                        WABA Webhook &amp; Templates
                      </span>
                      <Badge
                        variant={waSub?.subscribed ? "success" : waForm.waba_id ? "warning" : "slate"}
                        className="text-[10px]"
                      >
                        {waSub?.subscribed
                          ? "App Subscribed"
                          : waSub
                            ? "Not Subscribed"
                            : waForm.waba_id
                              ? "Ready to check"
                              : "WABA ID required"}
                      </Badge>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={checkingSub || !waForm.waba_id}
                      onClick={checkWabaSubscription}
                    >
                      <RefreshCw className={cn("size-3.5", checkingSub && "animate-spin")} />
                      Check subscription
                    </Button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {waSub?.subscribed
                      ? `Subscribed app: ${waSub.apps?.map((a) => a.name || a.id).filter(Boolean).join(", ") || "Active"}. Meta will forward inbound messages to the webhook URL above.`
                      : "Save your WABA ID first, then click Subscribe Webhook App so Meta forwards real WhatsApp messages, and Sync Templates from Meta to import approved templates."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={subscribingApp || !waForm.waba_id}
                      onClick={subscribeWabaApp}
                    >
                      {subscribingApp && <Loader2 className="size-3.5 animate-spin" />}
                      Subscribe Webhook App
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={syncingTemplates || !waForm.waba_id}
                      onClick={syncWaTemplates}
                    >
                      {syncingTemplates ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="size-3.5" />
                      )}
                      Sync Templates from Meta
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm" disabled={savingKey === "whatsapp"}>
                    {savingKey === "whatsapp" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                    Save WhatsApp
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={testingKey === "whatsapp"}
                    onClick={() => runTest("whatsapp", "/integrations/whatsapp/test", "WhatsApp verified")}
                  >
                    {testingKey === "whatsapp" && <Loader2 className="size-4 animate-spin" />}
                    Test connection
                  </Button>
                </div>
              </form>
            )}
          </div>
        </StudioSection>

        <StudioSection
          index={4}
          title="Telegram Staff Alerts Bot"
          description="Commands: /leads, /lead <phone>, /today."
          icon={Bot}
          tone="violet"
        >
          <div className="flex flex-col gap-4">
            <CopyUrlRow label="Telegram URL" value={`${API_BASE}/webhooks/telegram${webhookQs}`} />
            {canManage && (
              <form onSubmit={saveTelegram} className="flex flex-col gap-3.5">
                <StudioField label="Bot Token (encrypted)">
                  <StudioIconInput
                    type="password"
                    placeholder="123456:ABC-DEF..."
                    value={tgForm.bot_token}
                    onChange={(e) => setTgForm((p) => ({ ...p, bot_token: e.target.value }))}
                    autoComplete="new-password"
                  />
                </StudioField>
                <StudioField label="Webhook Secret Header (encrypted)">
                  <StudioIconInput
                    type="password"
                    placeholder="Matches x-telegram-bot-api-secret-token"
                    value={tgForm.webhook_secret}
                    onChange={(e) => setTgForm((p) => ({ ...p, webhook_secret: e.target.value }))}
                    autoComplete="new-password"
                  />
                </StudioField>
                <StudioField label="Default Staff Chat / Group ID">
                  <StudioIconInput
                    placeholder="-1001234567890"
                    value={tgForm.default_chat_id}
                    onChange={(e) => setTgForm((p) => ({ ...p, default_chat_id: e.target.value }))}
                  />
                </StudioField>
                <StudioField label="Other Allowed Chat IDs">
                  <StudioIconInput
                    placeholder="123456789, 987654321"
                    value={tgForm.allowed_chat_ids}
                    onChange={(e) => setTgForm((p) => ({ ...p, allowed_chat_ids: e.target.value }))}
                  />
                  <p className="text-xs leading-5 text-muted-foreground">
                    Only the default chat and these chats can read leads. Everyone in an allowed group can too. Anyone else gets a refusal that shows their chat ID.
                  </p>
                </StudioField>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm" disabled={savingKey === "telegram"}>
                    {savingKey === "telegram" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                    Save Telegram
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={testingKey === "telegram"}
                    onClick={() => runTest("telegram", "/integrations/telegram/test", "Telegram bot connected")}
                  >
                    {testingKey === "telegram" && <Loader2 className="size-4 animate-spin" />}
                    Test bot
                  </Button>
                </div>
              </form>
            )}
          </div>
        </StudioSection>
      </div>

      {/* Live Webhook Inbox Log */}
      <StudioSection
        index={5}
        title="Recent Webhook Deliveries"
        description="Replay-safe audit log of raw inbound payloads (Meta Lead Ads, WhatsApp, Telegram, Web Form)."
        icon={Activity}
        tone="slate"
        noPadding
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Received</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead>External ID</TableHead>
              <TableHead>Signature</TableHead>
              <TableHead>Processed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {webhooks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-[13px] text-muted-foreground">
                  No webhook deliveries recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              webhooks.map((wh) => (
                <TableRow key={wh.id}>
                  <TableCell className="text-xs tabular-nums">
                    {new Date(wh.received_at).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Badge variant="violet">{wh.channel}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{wh.external_id || "-"}</TableCell>
                  <TableCell>
                    <Badge variant={wh.signature_ok ? "success" : "destructive"}>
                      {wh.signature_ok ? "Valid" : "Invalid"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    {wh.error ? (
                      <span className="text-red-600">{wh.error}</span>
                    ) : wh.processed_at ? (
                      "OK"
                    ) : (
                      "Pending"
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </StudioSection>
    </div>
  );
}

