"use client";

import {
  Building2,
  CheckCircle2,
  KanbanSquare,
  Loader2,
  Lock,
  Mail,
  Phone,
  Plug,
  Route,
  Save,
  Settings,
  Share2,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import {
  StudioHeroBanner,
  StudioIconTile,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { AssignmentRulesPanel } from "@/components/leads/AssignmentRulesPanel";
import { ChannelConnectionsPanel } from "@/components/leads/ChannelConnectionsPanel";
import { AuditLogsPanel } from "@/components/settings/AuditLogsPanel";
import { EmailSmsSettingsCard } from "@/components/settings/EmailSmsSettingsCard";
import { GeneralSettingsCard } from "@/components/settings/GeneralSettingsCard";
import { MoodleIntegrationCard } from "@/components/settings/MoodleIntegrationCard";
import { PipelineSettingsPanel } from "@/components/settings/PipelineSettingsPanel";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const NAV_GROUPS = [
  {
    heading: "Account",
    items: [
      { key: "profile", label: "My Profile", icon: User, tone: "violet" },
    ],
  },
  {
    heading: "Institute",
    items: [
      { key: "general", label: "General Settings", icon: Building2, tone: "violet", perm: "settings:view" },
    ],
  },
  {
    heading: "Connections & Tracking",
    items: [
      { key: "moodle", label: "Moodle LMS Bridge", icon: Plug, tone: "emerald", permAny: ["settings:integrations", "moodle:view"], statusKey: "moodle" },
      { key: "channels", label: "Meta, Pixel & WhatsApp", icon: Share2, tone: "blue", permAny: ["settings:integrations", "leads:view"], statusKey: "channels" },
      { key: "email_sms", label: "Email (SMTP) & SMS", icon: Mail, tone: "orange", perm: "settings:integrations" },
    ],
  },
  {
    heading: "Admissions CRM",
    items: [
      { key: "pipelines", label: "Pipelines & Stages", icon: KanbanSquare, tone: "violet", permAny: ["settings:view", "leads:view"] },
      { key: "routing", label: "Lead Assignment Rules", icon: Route, tone: "pink", perm: "leads:view" },
    ],
  },
  {
    heading: "Security & Audit",
    items: [
      { key: "audit", label: "Audit Logs & Chain", icon: ShieldCheck, tone: "emerald", perm: "audit:view" },
    ],
  },
];

export default function SettingsPage() {
  const { data: session } = useSession();
  const { hasPermission, hasAnyPermission } = usePermission();
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [tab, setTab] = useState("profile");
  const [status, setStatus] = useState(null);
  const [users, setUsers] = useState([]);

  // Profile state (fetched live from /me)
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState(null);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    const alias = { integrations: "channels", meta: "channels", whatsapp: "channels", telegram: "channels" };
    if (requested) setTab(alias[requested] || requested);
  }, []);

  const switchTab = (key) => {
    setTab(key);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", key);
    window.history.replaceState({}, "", url.toString());
  };

  useEffect(() => {
    if (!token) return;
    let active = true;
    Promise.all([
      api.get("/me", auth()).catch(() => null),
      api.get("/integrations/status", auth()).catch(() => null),
      api.get("/users?page=1&size=100", auth()).catch(() => null),
    ]).then(([meRes, stRes, uRes]) => {
      if (!active) return;
      const u = meRes?.data?.data?.user || session?.user;
      if (u) {
        setName(u.name || "");
        setPhone(u.phone || "");
      }
      setStatus(stRes?.data?.data || null);
      setUsers(uRes?.data?.data?.data || []);
    });
    return () => {
      active = false;
    };
  }, [token, auth, session?.user]);

  const submitProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setProfileNotice(null);
    try {
      const body = { name: name.trim(), phone: phone.trim() };
      if (currentPassword && newPassword) {
        body.current_password = currentPassword;
        body.new_password = newPassword;
      }
      await api.put("/auth/me", body, auth());
      setProfileNotice({
        type: "success",
        text: "Profile saved. Changes sync across your session.",
      });
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setProfileNotice({
        type: "error",
        text: err.response?.data?.message || "Could not save your profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const canSee = (item) => {
    if (item.perm) return hasPermission(item.perm);
    if (item.permAny) return hasAnyPermission(item.permAny);
    return true;
  };

  const connectedCount = status
    ? [
        status.moodle?.configured,
        status.meta_leads?.configured,
        status.meta_pixel?.configured,
        status.whatsapp?.configured,
        status.telegram?.configured,
      ].filter(Boolean).length
    : 0;

  const dotFor = (statusKey) => {
    if (!status) return null;
    if (statusKey === "moodle") return Boolean(status.moodle?.configured);
    if (statusKey === "channels") {
      return Boolean(
        status.meta_leads?.configured ||
          status.meta_pixel?.configured ||
          status.whatsapp?.configured ||
          status.telegram?.configured,
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Control Center"
        title="Settings & Integrations"
        subtitle="Manage your profile, institute defaults, Moodle LMS, Meta Pixel/CAPI, WhatsApp, email/SMS, lead routing, and audit logs."
        meta={status ? `${connectedCount} of 5 external integrations connected` : "Encrypted with AES-256-GCM"}
        icon={Settings}
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-[270px_1fr] md:items-start">
        {/* Grouped left sidebar */}
        <aside
          style={{ "--i": 1 }}
          className={cn(
            studioMotion.in,
            "flex flex-col gap-4 rounded-2xl border border-border bg-card p-3 md:sticky md:top-4",
          )}
        >
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter(canSee);
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.heading} className="flex flex-col gap-1">
                <span className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.heading}
                </span>
                {visibleItems.map((item) => {
                  const active = tab === item.key;
                  const connected = dotFor(item.statusKey);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => switchTab(item.key)}
                      className={cn(
                        "group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium transition-all duration-200 cursor-pointer",
                        active
                          ? "bg-[#6a2ff0] text-white shadow-sm shadow-[#6a2ff0]/20"
                          : "text-foreground hover:bg-muted/70",
                      )}
                    >
                      <StudioIconTile
                        icon={item.icon}
                        tone={item.tone}
                        size="sm"
                        className={active ? "bg-white/15 text-white dark:bg-white/15 dark:text-white" : ""}
                      />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {connected !== null && (
                        <span
                          title={connected ? "Connected" : "Not configured"}
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            connected
                              ? "bg-emerald-400"
                              : active
                                ? "bg-white/40"
                                : "bg-muted-foreground/30",
                          )}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </aside>

        {/* Active settings panel */}
        <div key={tab} className="min-w-0 animate-page-enter">
          {tab === "profile" && (
            <StudioSection
              index={1}
              title="My Profile & Password"
              description={`Signed in as ${session?.user?.email || ""}`}
              icon={User}
              tone="violet"
            >
              {profileNotice && (
                <div
                  className={`mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] ${
                    profileNotice.type === "success"
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-300"
                  }`}
                >
                  {profileNotice.type === "success" ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
                  <span>{profileNotice.text}</span>
                </div>
              )}

              <form onSubmit={submitProfile} className="flex max-w-xl flex-col gap-4">
                <StudioField label="Display Name" required>
                  <StudioIconInput
                    icon={User}
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </StudioField>
                <StudioField label="Email Address" hint="Managed by admin">
                  <StudioIconInput
                    icon={Mail}
                    value={session?.user?.email || ""}
                    disabled
                  />
                </StudioField>
                <StudioField label="Phone / WhatsApp">
                  <StudioIconInput
                    icon={Phone}
                    placeholder="+94 7X XXX XXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </StudioField>

                <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-border bg-muted/20 p-4">
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Lock className="size-3.5" />
                    Change Password (optional)
                  </span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <StudioField label="Current Password">
                      <StudioIconInput
                        icon={Lock}
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        autoComplete="current-password"
                      />
                    </StudioField>
                    <StudioField label="New Password">
                      <StudioIconInput
                        icon={Lock}
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                    </StudioField>
                  </div>
                </div>

                <div>
                  <Button type="submit" size="sm" disabled={saving}>
                    {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                    Save changes
                  </Button>
                </div>
              </form>
            </StudioSection>
          )}

          {tab === "general" && <GeneralSettingsCard token={token} />}
          {tab === "moodle" && <MoodleIntegrationCard />}
          {tab === "channels" && <ChannelConnectionsPanel token={token} />}
          {tab === "email_sms" && <EmailSmsSettingsCard token={token} />}
          {tab === "pipelines" && <PipelineSettingsPanel token={token} />}
          {tab === "routing" && <AssignmentRulesPanel token={token} users={users} />}
          {tab === "audit" && <AuditLogsPanel token={token} />}
        </div>
      </div>
    </div>
  );
}
