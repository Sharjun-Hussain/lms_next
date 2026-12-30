"use client";

import {
  Building2,
  CheckCircle2,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { usePermission } from "@/hooks/use-permission";
import api from "@/lib/axios";

/**
 * General institute settings — fetches & persists `general.*` keys in `settings`.
 */
export function GeneralSettingsCard({ token }) {
  const { hasPermission } = usePermission();
  const canView = hasPermission("settings:view");
  const canUpdate = hasPermission("settings:update");
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [form, setForm] = useState({
    institute_name: "",
    support_email: "",
    support_phone: "",
    website_url: "",
    currency: "LKR",
    timezone: "Asia/Colombo",
    address: "",
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    if (!token || !canView) return;
    setLoading(true);
    try {
      const res = await api.get("/settings/category/general", auth());
      const m = res.data?.data || {};
      setForm({
        institute_name: m["general.institute_name"] || "",
        support_email: m["general.support_email"] || "",
        support_phone: m["general.support_phone"] || "",
        website_url: m["general.website_url"] || "",
        currency: m["general.currency"] || "LKR",
        timezone: m["general.timezone"] || "Asia/Colombo",
        address: m["general.address"] || "",
      });
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Could not fetch general settings.",
      });
    } finally {
      setLoading(false);
    }
  }, [token, canView, auth]);

  useEffect(() => {
    load();
  }, [load]);

  const upsert = (key, value) =>
    api.put(`/settings/${key}`, { value, category: "general", is_encrypted: false }, auth());

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await Promise.all([
        upsert("general.institute_name", form.institute_name.trim()),
        upsert("general.support_email", form.support_email.trim()),
        upsert("general.support_phone", form.support_phone.trim()),
        upsert("general.website_url", form.website_url.trim()),
        upsert("general.currency", form.currency.trim() || "LKR"),
        upsert("general.timezone", form.timezone.trim() || "Asia/Colombo"),
        upsert("general.address", form.address.trim()),
      ]);
      setNotice({ type: "success", text: "Institute settings saved." });
    } catch (err) {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Could not save settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (!canView) {
    return (
      <StudioSection index={1} title="Institute Profile" icon={Building2} tone="violet">
        <p className="text-[13px] text-muted-foreground">
          You need <code>settings:view</code> permission to view general institute settings.
        </p>
      </StudioSection>
    );
  }

  return (
    <StudioSection
      index={1}
      title="Institute Profile & Defaults"
      description="Organization details, contact info, currency, and timezone stored in the database."
      icon={Building2}
      tone="violet"
    >
      {notice && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] ${
            notice.type === "success"
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-300"
          }`}
        >
          {notice.type === "success" ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="size-5 animate-spin text-[#6a2ff0]" />
        </div>
      ) : (
        <form onSubmit={save} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <StudioField label="Institute Name" className="sm:col-span-2">
              <StudioIconInput
                icon={Building2}
                placeholder="e.g. Apex Institute of Technology"
                value={form.institute_name}
                disabled={!canUpdate}
                onChange={(e) => setForm((p) => ({ ...p, institute_name: e.target.value }))}
              />
            </StudioField>
            <StudioField label="Support Email">
              <StudioIconInput
                icon={Mail}
                type="email"
                placeholder="info@institute.lk"
                value={form.support_email}
                disabled={!canUpdate}
                onChange={(e) => setForm((p) => ({ ...p, support_email: e.target.value }))}
              />
            </StudioField>
            <StudioField label="Support Phone">
              <StudioIconInput
                icon={Phone}
                placeholder="+94 11 234 5678"
                value={form.support_phone}
                disabled={!canUpdate}
                onChange={(e) => setForm((p) => ({ ...p, support_phone: e.target.value }))}
              />
            </StudioField>
            <StudioField label="Website URL">
              <StudioIconInput
                icon={Globe}
                placeholder="https://institute.lk"
                value={form.website_url}
                disabled={!canUpdate}
                onChange={(e) => setForm((p) => ({ ...p, website_url: e.target.value }))}
              />
            </StudioField>
            <div className="grid grid-cols-2 gap-3">
              <StudioField label="Currency">
                <StudioIconInput
                  placeholder="LKR"
                  value={form.currency}
                  disabled={!canUpdate}
                  onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                />
              </StudioField>
              <StudioField label="Timezone">
                <StudioIconInput
                  placeholder="Asia/Colombo"
                  value={form.timezone}
                  disabled={!canUpdate}
                  onChange={(e) => setForm((p) => ({ ...p, timezone: e.target.value }))}
                />
              </StudioField>
            </div>
            <StudioField label="Campus Address" className="sm:col-span-2">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-3 size-4 text-muted-foreground" />
                <Textarea
                  className="pl-10"
                  rows={2}
                  disabled={!canUpdate}
                  placeholder="No. 10, Galle Road, Colombo 03"
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                />
              </div>
            </StudioField>
          </div>
          {canUpdate && (
            <div>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Save general settings
              </Button>
            </div>
          )}
        </form>
      )}
    </StudioSection>
  );
}

