"use client";

import { Building2, GraduationCap, Loader2, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import studioMotion from "@/components/design/lms-motion.module.css";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

const EMPTY_FORM = {
  name: "",
  slug: "",
  code: "",
  institution_type: "private_institute",
  email: "",
  phone: "",
  website: "",
  city: "",
  address: "",
  currency: "LKR",
  timezone: "Asia/Colombo",
  subscription_tier: "Standard",
  subscription_status: "Active",
  subscription_expiry_date: "",
  max_students: "",
  max_users: "",
  admin_name: "",
  admin_email: "",
  admin_phone: "",
  admin_password: "",
};

export function EnrollInstituteModal({
  open,
  onOpenChange,
  institute = null,
  token,
  onSaved,
}) {
  const isEdit = Boolean(institute);
  const nameId = useId();
  const slugId = useId();
  const codeId = useId();
  const emailId = useId();
  const phoneId = useId();
  const cityId = useId();
  const websiteId = useId();
  const addrId = useId();
  const curId = useId();
  const tzId = useId();
  const maxStuId = useId();
  const maxUsrId = useId();
  const expId = useId();
  const aNameId = useId();
  const aEmailId = useId();
  const aPhoneId = useId();
  const aPassId = useId();

  const [form, setForm] = useState(EMPTY_FORM);
  const [moduleDefs, setModuleDefs] = useState([]);
  const [moduleOverrides, setModuleOverrides] = useState({});
  const [showModules, setShowModules] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !token) return;
    api
      .get("/institutes/modules", { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setModuleDefs(res.data?.data?.modules || []))
      .catch(() => null);
  }, [open, token]);

  useEffect(() => {
    if (!open) return;
    if (institute) {
      setForm({
        ...EMPTY_FORM,
        name: institute.name || "",
        slug: institute.slug || "",
        code: institute.code || "",
        institution_type: institute.institution_type === "school" ? "school" : "private_institute",
        email: institute.email || "",
        phone: institute.phone || "",
        website: institute.website || "",
        city: institute.city || "",
        address: institute.address || "",
        currency: institute.currency || "LKR",
        timezone: institute.timezone || "Asia/Colombo",
        subscription_tier: institute.subscription_tier || "Standard",
        subscription_status: institute.subscription_status || "Active",
        subscription_expiry_date: institute.subscription_expiry_date
          ? String(institute.subscription_expiry_date).slice(0, 10)
          : "",
        max_students: institute.max_students ? String(institute.max_students) : "",
        max_users: institute.max_users ? String(institute.max_users) : "",
      });
      setModuleOverrides(
        institute.module_overrides && typeof institute.module_overrides === "object"
          ? { ...institute.module_overrides }
          : {},
      );
      setShowModules(false);
    } else {
      setForm(EMPTY_FORM);
      setModuleOverrides({});
      setShowModules(false);
    }
  }, [open, institute]);

  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const effectiveModuleValue = (mod) => {
    if (Object.hasOwn(moduleOverrides, mod.key)) {
      return Boolean(moduleOverrides[mod.key]);
    }
    return form.institution_type === "school" ? mod.defaultSchool : mod.defaultPrivate;
  };

  const toggleModule = (mod, nextVal) => {
    setModuleOverrides((prev) => ({ ...prev, [mod.key]: Boolean(nextVal) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Institute name is required.");
      return;
    }
    setSaving(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      if (isEdit) {
        await api.put(
          `/institutes/${institute.id}`,
          {
            name: form.name.trim(),
            slug: form.slug.trim() || undefined,
            code: form.code.trim() || null,
            institution_type: form.institution_type,
            email: form.email.trim() || null,
            phone: form.phone.trim() || null,
            website: form.website.trim() || null,
            city: form.city.trim() || null,
            address: form.address.trim() || null,
            currency: form.currency.trim() || "LKR",
            timezone: form.timezone.trim() || "Asia/Colombo",
            subscription_tier: form.subscription_tier,
            subscription_status: form.subscription_status,
            subscription_expiry_date: form.subscription_expiry_date || null,
            max_students: form.max_students ? Number(form.max_students) : null,
            max_users: form.max_users ? Number(form.max_users) : null,
            module_overrides: Object.keys(moduleOverrides).length ? moduleOverrides : null,
          },
          { headers },
        );
        toast.success(`Updated "${form.name.trim()}".`);
        onSaved?.();
      } else {
        const res = await api.post(
          "/institutes",
          {
            ...form,
            name: form.name.trim(),
            slug: form.slug.trim() || undefined,
            max_students: form.max_students ? Number(form.max_students) : null,
            max_users: form.max_users ? Number(form.max_users) : null,
            subscription_expiry_date: form.subscription_expiry_date || null,
            module_overrides: Object.keys(moduleOverrides).length ? moduleOverrides : null,
          },
          { headers },
        );
        const createdData = res.data?.data || {};
        const tempPass = createdData?.admin?.temp_password;
        const emailNote = createdData?.admin
          ? createdData.email_sent
            ? " Welcome email sent."
            : createdData.email_error
              ? ` (Email skipped: ${createdData.email_error})`
              : ""
          : "";
        if (tempPass) {
          toast.success(
            `Institute enrolled! Temp password: ${tempPass}.${emailNote}`,
            { duration: 12000 },
          );
        } else {
          toast.success(
            `Institute "${form.name.trim()}" enrolled successfully.${emailNote}`,
          );
        }
        onSaved?.(createdData);
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save institute.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl [&>[data-slot=dialog-close]]:text-white/75 [&>[data-slot=dialog-close]]:hover:bg-white/10 [&>[data-slot=dialog-close]]:hover:text-white">
        <div className={cn(studioMotion.hero, "shrink-0")}>
          {["#6a2ff0", "#ef2fb8", "#ff8a1a"].map((color, i) => (
            <span
              key={color}
              aria-hidden="true"
              className={studioMotion.slat}
              style={{ "--slat": color, "--i": i }}
            />
          ))}
          <DialogHeader className="relative p-5 text-left">
            <div className="flex items-center gap-3.5 pr-8">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-sm">
                <Building2 className="size-5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg font-semibold leading-6 text-white">
                  {isEdit ? `Edit ${institute.name}` : "Enroll New Institute"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-[13px] leading-5 text-[#cbc6df]">
                  {isEdit
                    ? "Update branding, subscription status, and seat limits."
                    : "Auto-provisions tenant roles, default pipeline, settings, and first Institute Admin."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className={cn(studioMotion.triLine, "shrink-0")} />

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
            {/* Organization Type Picker: Private Institute vs School */}
            <div style={{ "--i": 0 }} className={cn(studioMotion.in, "flex flex-col gap-2.5")}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Organization Type *
                </span>
                {moduleDefs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowModules((s) => !s)}
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#6a2ff0] hover:underline dark:text-[#c3a6ff] cursor-pointer"
                  >
                    <SlidersHorizontal className="size-3" />
                    {showModules ? "Hide module toggles" : "Customize modules"}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    key: "private_institute",
                    title: "Private Institute / Academy",
                    desc: "Courses, batches, CRM admissions, WhatsApp inbox, Moodle LMS, fees & certificates.",
                    icon: Building2,
                    activeClass: "border-[#6a2ff0] bg-[#6a2ff0]/8 ring-2 ring-[#6a2ff0]/20",
                    iconClass: "bg-[#6a2ff0]/15 text-[#6a2ff0] dark:text-[#c3a6ff]",
                  },
                  {
                    key: "school",
                    title: "School (K–12)",
                    desc: "Includes core LMS plus Grades/Sections, Timetable, Homework, Report Cards, Circulars & Parent Portal.",
                    icon: GraduationCap,
                    activeClass: "border-emerald-500 bg-emerald-500/8 ring-2 ring-emerald-500/20",
                    iconClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = form.institution_type === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        set("institution_type", opt.key);
                        setModuleOverrides({});
                      }}
                      className={cn(
                        "flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer",
                        active
                          ? opt.activeClass
                          : "border-border bg-card hover:border-border/80 hover:bg-muted/40",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-xl",
                          opt.iconClass,
                        )}
                      >
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-semibold text-foreground">
                          {opt.title}
                        </span>
                        <span className="mt-0.5 block text-[11.5px] leading-snug text-muted-foreground">
                          {opt.desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {showModules && moduleDefs.length > 0 && (
                <div className="grid grid-cols-1 gap-2 rounded-2xl border border-border bg-muted/20 p-3.5 sm:grid-cols-2">
                  {moduleDefs.map((mod) => (
                    <div
                      key={mod.key}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-medium text-foreground">
                          {mod.label}
                        </div>
                        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                          {mod.group === "school" ? "School module" : "Core module"}
                        </div>
                      </div>
                      <Switch
                        checked={effectiveModuleValue(mod)}
                        onCheckedChange={(v) => toggleModule(mod, v)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Institute Profile */}
            <div style={{ "--i": 1 }} className={cn(studioMotion.in, "flex flex-col gap-3")}>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Institute Details
              </div>
              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor={nameId} className="whitespace-nowrap text-[13px]">Institute Name *</Label>
                  <Input id={nameId} required placeholder="e.g. Horizon College Colombo" value={form.name} onChange={(e) => set("name", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={codeId} className="whitespace-nowrap text-[13px]">Short Code</Label>
                  <Input id={codeId} className="font-mono" placeholder="HCC" value={form.code} onChange={(e) => set("code", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={slugId} className="whitespace-nowrap text-[13px]">URL Slug</Label>
                  <Input id={slugId} className="font-mono" placeholder="auto-generated" value={form.slug} onChange={(e) => set("slug", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={emailId} className="whitespace-nowrap text-[13px]">Email</Label>
                  <Input id={emailId} type="email" placeholder="info@college.lk" value={form.email} onChange={(e) => set("email", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={phoneId} className="whitespace-nowrap text-[13px]">Phone</Label>
                  <Input id={phoneId} placeholder="+94 11 234 5678" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={cityId} className="whitespace-nowrap text-[13px]">City</Label>
                  <Input id={cityId} placeholder="Colombo" value={form.city} onChange={(e) => set("city", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor={websiteId} className="whitespace-nowrap text-[13px]">Website</Label>
                  <Input id={websiteId} placeholder="https://college.lk" value={form.website} onChange={(e) => set("website", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-3">
                  <Label htmlFor={addrId} className="whitespace-nowrap text-[13px]">Address</Label>
                  <Textarea id={addrId} rows={2} placeholder="Campus street address..." value={form.address} onChange={(e) => set("address", e.target.value)} />
                </div>
              </div>
            </div>

            {/* Subscription & Limits */}
            <div style={{ "--i": 2 }} className={cn(studioMotion.in, "flex flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4")}>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Subscription & Defaults
              </div>
              <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[13px]">Plan Tier</Label>
                  <Select value={form.subscription_tier} onValueChange={(v) => set("subscription_tier", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Starter">Starter</SelectItem>
                      <SelectItem value="Standard">Standard</SelectItem>
                      <SelectItem value="Pro">Pro</SelectItem>
                      <SelectItem value="Enterprise">Enterprise</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label className="whitespace-nowrap text-[13px]">Status</Label>
                  <Select value={form.subscription_status} onValueChange={(v) => set("subscription_status", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Trial">Trial</SelectItem>
                      <SelectItem value="Expired">Expired</SelectItem>
                      <SelectItem value="Suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={curId} className="whitespace-nowrap text-[13px]">Currency</Label>
                  <Input id={curId} value={form.currency} onChange={(e) => set("currency", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={tzId} className="whitespace-nowrap text-[13px]">Timezone</Label>
                  <Input id={tzId} value={form.timezone} onChange={(e) => set("timezone", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor={expId} className="whitespace-nowrap text-[13px]">Expiry Date (optional)</Label>
                  <Input id={expId} type="date" value={form.subscription_expiry_date} onChange={(e) => set("subscription_expiry_date", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={maxStuId} className="whitespace-nowrap text-[13px]">Max Students</Label>
                  <Input id={maxStuId} type="number" min="1" placeholder="Unlimited" value={form.max_students} onChange={(e) => set("max_students", e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={maxUsrId} className="whitespace-nowrap text-[13px]">Max Staff</Label>
                  <Input id={maxUsrId} type="number" min="1" placeholder="Unlimited" value={form.max_users} onChange={(e) => set("max_users", e.target.value)} />
                </div>
              </div>
            </div>

            {/* First Institute Admin (enroll only) */}
            {!isEdit && (
              <div style={{ "--i": 3 }} className={cn(studioMotion.in, "flex flex-col gap-3 rounded-2xl border border-[#6a2ff0]/25 bg-[#6a2ff0]/[0.04] p-4")}>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6a2ff0] dark:text-[#c3a6ff]">
                  <ShieldCheck className="size-4" />
                  First Institute Admin (optional — links existing email if found)
                </div>
                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={aNameId} className="whitespace-nowrap text-[13px]">Admin Name</Label>
                    <Input id={aNameId} placeholder="e.g. Nimal Perera" value={form.admin_name} onChange={(e) => set("admin_name", e.target.value)} />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={aEmailId} className="whitespace-nowrap text-[13px]">Admin Email</Label>
                    <Input id={aEmailId} type="email" placeholder="admin@college.lk" value={form.admin_email} onChange={(e) => set("admin_email", e.target.value)} />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={aPhoneId} className="whitespace-nowrap text-[13px]">Admin Phone</Label>
                    <Input id={aPhoneId} placeholder="+94 77 123 4567" value={form.admin_phone} onChange={(e) => set("admin_phone", e.target.value)} />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor={aPassId} className="whitespace-nowrap text-[13px]">Password (blank = auto-generated)</Label>
                    <Input id={aPassId} type="password" autoComplete="new-password" placeholder="Optional" value={form.admin_password} onChange={(e) => set("admin_password", e.target.value)} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Enroll Institute"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

