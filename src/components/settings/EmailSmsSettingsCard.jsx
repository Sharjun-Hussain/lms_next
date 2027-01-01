"use client";

import {
  Loader2,
  Mail,
  MessageSquare,
  Save,
  Send,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
    provider: "smtp",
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
  const [testing, setTesting] = useState("");
  const [testEmail, setTestEmail] = useState("");
  const [testPhone, setTestPhone] = useState("");
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);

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
        provider: sc["smtp.provider"] === "brevo" ? "brevo" : "smtp",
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
    try {
      await Promise.all([
        upsert("smtp.provider", smtp.provider || "smtp", "smtp", false),
        upsert(
          "smtp.host",
          smtp.provider === "brevo" ? "smtp-relay.brevo.com" : smtp.host.trim(),
          "smtp",
          false,
        ),
        upsert(
          "smtp.port",
          smtp.provider === "brevo" ? 587 : parseInt(smtp.port, 10) || 587,
          "smtp",
          false,
        ),
        upsert("smtp.secure", smtp.provider === "brevo" ? false : smtp.secure, "smtp", false),
        upsert("smtp.user", smtp.user.trim(), "smtp", false),
        upsert("smtp.pass", smtp.pass.trim() || MASK, "smtp", true),
        upsert("smtp.from", smtp.from.trim(), "smtp", false),
      ]);
      toast.success(
        smtp.provider === "brevo"
          ? "Brevo email settings saved securely (API key encrypted)."
          : "SMTP settings saved securely (password encrypted).",
      );
      setDirty(false);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save SMTP settings.");
    } finally {
      setSaving("");
    }
  };

  const saveSms = async (e) => {
    e.preventDefault();
    setSaving("sms");
    try {
      await Promise.all([
        upsert("sms.api_key", sms.api_key.trim() || MASK, "sms", true),
        upsert("sms.sender_id", sms.sender_id.trim(), "sms", false),
      ]);
      toast.success("Text.lk SMS settings saved securely.");
      setDirty(false);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save SMS settings.");
    } finally {
      setSaving("");
    }
  };

  const runTestSmtp = async () => {
    setTesting("smtp");
    try {
      const payload = testEmail.trim() ? { to: testEmail.trim() } : {};
      const res = await api.post("/integrations/smtp/test", payload, auth());
      const msg = res.data?.message || "SMTP connection verified.";
      toast.success(msg);
    } catch (err) {
      toast.error(err.response?.data?.message || "SMTP test failed.");
    } finally {
      setTesting("");
    }
  };

  const runTestSms = async () => {
    setTesting("sms");
    try {
      const payload = testPhone.trim() ? { to: testPhone.trim() } : {};
      const res = await api.post("/integrations/sms/test", payload, auth());
      const balance = res.data?.data?.balance;
      const msg = res.data?.message || "Text.lk API key verified.";
      toast.success(
        balance !== undefined && balance !== null
          ? `${msg} (Balance: ${balance})`
          : msg,
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "SMS test failed.");
    } finally {
      setTesting("");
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
    <div
      className="flex flex-col gap-5"
      onInputCapture={() => setDirty(true)}
      onChangeCapture={() => setDirty(true)}
    >

      <StudioSection
        index={1}
        title="Outgoing Email (Brevo / SMTP)"
        description="Use Brevo relay (recommended, matches CoDesk ERP) or any custom SMTP server for welcome emails, password resets, invoices, and certificates."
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
              <StudioField label="Email Provider">
                <Select
                  value={smtp.provider}
                  onValueChange={(v) => setSmtp((p) => ({ ...p, provider: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="brevo">Brevo Relay (Recommended)</SelectItem>
                    <SelectItem value="smtp">Custom SMTP</SelectItem>
                  </SelectContent>
                </Select>
              </StudioField>
              {smtp.provider === "brevo" ? (
                <StudioField label="Brevo Relay Host" hint="Fixed" className="sm:col-span-2">
                  <StudioIconInput value="smtp-relay.brevo.com:587" disabled />
                </StudioField>
              ) : (
                <>
                  <StudioField label="SMTP Host">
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
                </>
              )}
              <StudioField label={smtp.provider === "brevo" ? "Brevo SMTP Login / Email" : "SMTP Username"}>
                <StudioIconInput
                  placeholder={smtp.provider === "brevo" ? "you@smtp-brevo.com" : "noreply@institute.lk"}
                  value={smtp.user}
                  onChange={(e) => setSmtp((p) => ({ ...p, user: e.target.value }))}
                />
              </StudioField>
              <StudioField label={smtp.provider === "brevo" ? "Brevo API Key (encrypted)" : "App Password (encrypted)"}>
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
            {smtp.provider !== "brevo" && (
              <div className="flex items-center gap-2">
                <Switch
                  checked={smtp.secure}
                  onCheckedChange={(checked) => setSmtp((p) => ({ ...p, secure: checked }))}
                />
                <span className="text-[13px]">Use TLS/SSL (port 465)</span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
              <Button type="submit" size="sm" disabled={saving === "smtp"}>
                {saving === "smtp" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Save SMTP settings
              </Button>
              <StudioIconInput
                type="email"
                placeholder="Optional test email recipient"
                className="h-9 w-60"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={testing === "smtp"}
                onClick={runTestSmtp}
              >
                {testing === "smtp" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                {testEmail.trim() ? "Send test email" : "Test SMTP"}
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
          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3 sm:col-span-2">
            <Button type="submit" size="sm" disabled={saving === "sms"}>
              {saving === "sms" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Save SMS settings
            </Button>
            <StudioIconInput
              placeholder="Optional test phone (e.g. 9477...)"
              className="h-9 w-60"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={testing === "sms"}
              onClick={runTestSms}
            >
              {testing === "sms" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              {testPhone.trim() ? "Send test SMS" : "Test API key"}
            </Button>
          </div>
        </form>
      </StudioSection>
    </div>
  );
}

