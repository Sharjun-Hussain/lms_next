"use client";

import {
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquare,
  Save,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { usePermission } from "@/hooks/use-permission";
import api from "@/lib/axios";

const MASK = "********";

/**
 * Encrypted Email (SMTP) & SMS (Text.lk) settings panel.
 * Fetched live from /settings/category/smtp and /settings/category/sms.
 */
export function EmailSmsSettingsCard({ token }) {
  const { hasPermission } = usePermission();
  const canManage = hasPermission("settings:integrations");
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [smtp, setSmtp] = useState({
    host: "",
    port: "587",
    secure: false,
    user: "",
    pass: "",
    from: "",
  });
  const [sms, setSms] = useState({
    api_key: "",
    sender_id: "",
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState("");
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    if (!token || !canManage) return;
    setLoading(true);
    try {
      const [sRes, mRes] = await Promise.all([
        api.get("/settings/category/smtp", auth()).catch(() => ({ data: { data: {} } })),
        api.get("/settings/category/sms", auth()).catch(() => ({ data: { data: {} } })),
      ]);
      const sc = sRes.data?.data || {};
      setSmtp({
        host: sc["smtp.host"] || "",
        port: String(sc["smtp.port"] ?? "587"),
        secure: Boolean(sc["smtp.secure"]),
        user: sc["smtp.user"] || "",
        pass: sc["smtp.pass"] || "",
        from: sc["smtp.from"] || "",
      });
      const mc = mRes.data?.data || {};
      setSms({
        api_key: mc["sms.api_key"] || "",
        sender_id: mc["sms.sender_id"] || "",
      });
    } finally {
      setLoading(false);
    }
  }, [token, canManage, auth]);

  useEffect(() => {
    load();
  }, [load]);

  const upsert = (key, value, category, isEncrypted = false) =>
    api.put(`/settings/${key}`, { value, category, is_encrypted: isEncrypted }, auth());

  const saveSmtp = async (e) => {
    e.preventDefault();
    setSaving("smtp");
    setNotice(null);
    try {
      await Promise.all([
        upsert("smtp.host", smtp.host.trim(), "smtp", false),
        upsert("smtp.port", parseInt(smtp.port, 10) || 587, "smtp", false),
        upsert("smtp.secure", smtp.secure, "smtp", false),
        upsert("smtp.user", smtp.user.trim(), "smtp", false),
        upsert("smtp.pass", smtp.pass.trim() || MASK, "smtp", true),
        upsert("smtp.from", smtp.from.trim(), "smtp", false),
      ]);
      setNotice({ type: "success", text: "SMTP settings saved securely (password encrypted)." });
      await load();
    } catch (err) {
      setNotice({ type: "error", text: err.response?.data?.message || "Could not save SMTP settings." });
    } finally {
      setSaving("");
    }
  };

  const saveSms = async (e) => {
    e.preventDefault();
    setSaving("sms");
    setNotice(null);
    try {
      await Promise.all([
        upsert("sms.api_key", sms.api_key.trim() || MASK, "sms", true),
        upsert("sms.sender_id", sms.sender_id.trim(), "sms", false),
      ]);
      setNotice({ type: "success", text: "Text.lk SMS settings saved securely." });
      await load();
    } catch (err) {
      setNotice({ type: "error", text: err.response?.data?.message || "Could not save SMS settings." });
    } finally {
      setSaving("");
    }
  };

  if (!canManage) {
    return (
      <StudioSection index={1} title="Email & SMS" icon={Mail} tone="blue">
        <p className="text-[13px] text-muted-foreground">
          You need <code>settings:integrations</code> permission to manage SMTP and SMS credentials.
        </p>
      </StudioSection>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] ${
            notice.type === "success"
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-300"
          }`}
        >
          {notice.type === "success" ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      <StudioSection
        index={1}
        title="Email Server (SMTP)"
        description="Overrides env SMTP at runtime for password resets, invoices, reminders, and certificates."
        icon={Mail}
        tone="blue"
      >
        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="size-5 animate-spin text-[#6a2ff0]" />
          </div>
        ) : (
          <form onSubmit={saveSmtp} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <StudioField label="SMTP Host" className="sm:col-span-2">
                <StudioIconInput
                  placeholder="smtp.gmail.com"
                  value={smtp.host}
                  onChange={(e) => setSmtp((p) => ({ ...p, host: e.target.value }))}
                />
              </StudioField>
              <StudioField label="Port">
                <StudioIconInput
                  type="number"
                  placeholder="587"
                  value={smtp.port}
                  onChange={(e) => setSmtp((p) => ({ ...p, port: e.target.value }))}
                />
              </StudioField>
              <StudioField label="SMTP Username">
                <StudioIconInput
                  placeholder="noreply@institute.lk"
                  value={smtp.user}
                  onChange={(e) => setSmtp((p) => ({ ...p, user: e.target.value }))}
                />
              </StudioField>
              <StudioField label="App Password (encrypted)">
                <StudioIconInput
                  type="password"
                  placeholder="Leave ******** to keep"
                  value={smtp.pass}
                  onChange={(e) => setSmtp((p) => ({ ...p, pass: e.target.value }))}
                  autoComplete="new-password"
                />
              </StudioField>
              <StudioField label="From Address">
                <StudioIconInput
                  placeholder="Institute <noreply@institute.lk>"
                  value={smtp.from}
                  onChange={(e) => setSmtp((p) => ({ ...p, from: e.target.value }))}
                />
              </StudioField>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={smtp.secure}
                onCheckedChange={(checked) => setSmtp((p) => ({ ...p, secure: checked }))}
              />
              <span className="text-[13px]">Use TLS/SSL (port 465)</span>
            </div>
            <div>
              <Button type="submit" size="sm" disabled={saving === "smtp"}>
                {saving === "smtp" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Save SMTP settings
              </Button>
            </div>
          </form>
        )}
      </StudioSection>

      <StudioSection
        index={2}
        title="SMS Gateway (Text.lk)"
        description="Used for OTPs and critical overdue fee or exam fallback alerts."
        icon={MessageSquare}
        tone="orange"
      >
        <form onSubmit={saveSms} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <StudioField label="Text.lk API Key (encrypted)">
            <StudioIconInput
              type="password"
              placeholder="Leave ******** to keep"
              value={sms.api_key}
              onChange={(e) => setSms((p) => ({ ...p, api_key: e.target.value }))}
              autoComplete="new-password"
            />
          </StudioField>
          <StudioField label="Sender ID">
            <StudioIconInput
              placeholder="e.g. INSTITUTE"
              value={sms.sender_id}
              onChange={(e) => setSms((p) => ({ ...p, sender_id: e.target.value }))}
            />
          </StudioField>
          <div className="sm:col-span-2">
            <Button type="submit" size="sm" disabled={saving === "sms"}>
              {saving === "sms" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Save SMS settings
            </Button>
          </div>
        </form>
      </StudioSection>
    </div>
  );
}

