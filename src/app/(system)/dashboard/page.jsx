"use client";

import {
  Activity,
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  Receipt,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { SchoolDashboard } from "@/components/school/SchoolDashboard";
import {
  StudioHeroBanner,
  StudioIconTile,
  StudioKpiCard,
  StudioSection,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/config/brand";
import { useModule } from "@/hooks/use-module";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const { isSchool } = useModule();
  const firstName = session?.user?.name?.split(" ")[0] || "there";
  const roleLabel = session?.user?.roles?.[0] || "Staff";
  const token = session?.accessToken || "";

  const [data, setData] = useState(null);

  useEffect(() => {
    if (!token || isSchool) return;
    let active = true;
    api
      .get("/dashboard", { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (active) setData(res.data?.data || null);
      })
      .catch(() => {
        if (active) setData(null);
      });
    return () => {
      active = false;
    };
  }, [token, isSchool]);

  if (status === "loading") return null;
  if (isSchool) return <SchoolDashboard />;

  const k = data?.kpis || {};
  // The API leaves out sections this person may not see. Until it answers, show all.
  const has = (key) => !data || k[key] !== undefined;
  const showActivity = has("leads_total");
  const showRevenue = has("revenue_collected");
  const moodle = data?.moodle_health;
  const activities = data?.recent_activities || [];

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow={`${BRAND.name} Workspace`}
        title={`Welcome back, ${firstName}`}
        subtitle="Admissions, learning, exams, fees, and credentials in one live view."
        meta={roleLabel}
        icon={LayoutDashboard}
        actions={
          moodle && <Badge
            variant="outline"
            className="gap-1.5 border-white/25 bg-white/10 px-3 py-1 text-white backdrop-blur-sm"
          >
            {moodle.configured ? (
              <CheckCircle2 className="size-3.5 text-[#ffd640]" />
            ) : (
              <XCircle className="size-3.5 text-[#cbc6df]" />
            )}
            {moodle.configured
              ? `Moodle Sync · ${moodle.last_24h_ok ?? 0} ok / ${moodle.last_24h_failed ?? 0} err`
              : "Moodle not configured"}
          </Badge>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {has("leads_total") && <StudioKpiCard
          index={1}
          label="Leads"
          value={k.leads_total ?? "--"}
          sub={`${k.leads_today ?? 0} captured today`}
          icon={Megaphone}
          tone="violet"
          href="/leads"
        />}
        {has("students_total") && <StudioKpiCard
          index={2}
          label="Active Students"
          value={k.students_active ?? "--"}
          sub={`${k.students_total ?? 0} total records`}
          icon={Users}
          tone="emerald"
          href="/students"
        />}
        {has("batches_active") && <StudioKpiCard
          index={3}
          label="Active Batches"
          value={k.batches_active ?? "--"}
          sub="Currently running"
          icon={GraduationCap}
          tone="blue"
          href="/academics"
        />}
        {has("exams_this_week") && <StudioKpiCard
          index={4}
          label="Exams This Week"
          value={k.exams_this_week ?? "--"}
          sub={`${k.exams_pending_results ?? 0} awaiting results`}
          icon={CalendarDays}
          tone="pink"
          href="/exams"
        />}
        {has("fees_due_amount") && <StudioKpiCard
          index={5}
          label="Fees Due (LKR)"
          value={
            k.fees_due_amount !== undefined
              ? Number(k.fees_due_amount).toLocaleString()
              : "--"
          }
          sub={`${k.fees_overdue_count ?? 0} overdue invoice(s)`}
          icon={Receipt}
          tone="orange"
          href="/fees"
        />}
        {has("certificates_issued") && <StudioKpiCard
          index={6}
          label="Certificates Issued"
          value={k.certificates_issued ?? "--"}
          sub="Valid & publicly verifiable"
          icon={Award}
          tone="violet"
          href="/certificates"
        />}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {showActivity && <StudioSection
          index={7}
          title="Recent activity"
          description="Latest admissions notes, calls, status changes, and tasks"
          icon={Activity}
          tone="violet"
          className={showRevenue ? "lg:col-span-2" : "lg:col-span-3"}
        >
          {activities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <StudioIconTile icon={Activity} tone="slate" size="lg" />
              <p className="mt-3 text-sm font-medium text-foreground">
                No activity recorded yet
              </p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Lead follow-ups and status updates will appear here live.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {activities.map((a, idx) => (
                <li
                  key={a.id}
                  style={{ "--i": Math.min(idx + 1, 10) }}
                  className={cn(
                    studioMotion.in,
                    "flex items-start justify-between gap-3.5 rounded-xl border border-border/70 bg-muted/20 p-3 transition-colors hover:border-[#6a2ff0]/35 hover:bg-[#6a2ff0]/[0.03]",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <Badge variant="violet" className="mb-1">
                      {a.type}
                    </Badge>
                    <p className="text-[13px] leading-5 text-foreground">
                      {a.body}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {new Date(a.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </StudioSection>}

        {showRevenue && <StudioSection
          index={8}
          title="Revenue collected"
          description="Cash, bank transfer, and card payments"
          icon={TrendingUp}
          tone="emerald"
        >
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Total Collected
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-[#6a2ff0] dark:text-[#c3a6ff] tabular-nums">
                LKR {Number(k.revenue_collected || 0).toLocaleString()}
              </p>
            </div>
            <div className="h-1 rounded-full bg-gradient-to-r from-[#6a2ff0] via-[#ef2fb8] to-[#ff8a1a]" />
            <p className="text-[13px] leading-5 text-muted-foreground">
              Explore funnel conversion, enrollments by course, and exam pass
              rates in Reports.
            </p>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="w-fit rounded-xl border-border hover:border-[#6a2ff0]/50 hover:text-[#6a2ff0] dark:hover:border-[#a47bff]/60 dark:hover:text-[#c3a6ff]"
            >
              <Link href="/reports">
                Open analytics
                <ArrowRight className="ml-1.5 size-4" />
              </Link>
            </Button>
          </div>
        </StudioSection>}
      </div>
    </div>
  );
}
