"use client";

import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  Plus,
  Shield,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  StudioHeroBanner,
  StudioKpiCard,
  StudioSection,
} from "@/components/design/StudioPrimitives";
import { AccessDenied } from "@/components/general/access-denied";
import { EnrollInstituteModal } from "@/components/super-admin/EnrollInstituteModal";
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

const STATUS_BADGE = {
  Active: "success",
  Trial: "violet",
  Expired: "warning",
  Suspended: "destructive",
};

export default function SuperAdminDashboardPage() {
  const { data: session } = useSession();
  const { isSuperAdmin } = usePermission();
  const token = session?.accessToken || "";

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrollOpen, setEnrollOpen] = useState(false);

  const load = useCallback(async () => {
    if (!token || !isSuperAdmin) return;
    setLoading(true);
    try {
      const res = await api.get("/institutes/stats", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats(res.data?.data || null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load platform stats.");
    } finally {
      setLoading(false);
    }
  }, [token, isSuperAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  if (!isSuperAdmin) {
    return <AccessDenied message="Platform Super Admin access is required." />;
  }

  return (
    <div className="flex flex-col gap-5">
      <StudioHeroBanner
        eyebrow="Platform Control"
        title="Super Admin Console"
        subtitle="Enroll institutes, monitor subscriptions, manage tenant admins, and switch into any institute workspace."
        meta={stats ? `${stats.total} enrolled institute(s)` : "Multi-tenant LMS"}
        icon={Shield}
        actions={
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/20">
              <Link href="/super-admin/institutes">
                Manage Institutes
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              size="sm"
              className="bg-[#6a2ff0] text-white hover:bg-[#5924d1] dark:bg-[#7c4dff] dark:text-white"
              onClick={() => setEnrollOpen(true)}
            >
              <Plus className="size-4" />
              Enroll Institute
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="size-6 animate-spin text-[#6a2ff0]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StudioKpiCard
              index={1}
              label="Total Institutes"
              value={stats?.total ?? 0}
              subtitle={`${stats?.active ?? 0} active`}
              icon={Building2}
              tone="violet"
            />
            <StudioKpiCard
              index={2}
              label="Trial / Expiring"
              value={stats?.trial ?? 0}
              subtitle={`${stats?.expired ?? 0} expired`}
              icon={Clock}
              tone="orange"
            />
            <StudioKpiCard
              index={3}
              label="Suspended"
              value={stats?.suspended ?? 0}
              subtitle="Blocked from login"
              icon={XCircle}
              tone="pink"
            />
            <StudioKpiCard
              index={4}
              label="Total Learners"
              value={stats?.total_students ?? 0}
              subtitle={`${stats?.total_users ?? 0} accounts · ${stats?.total_courses ?? 0} courses`}
              icon={GraduationCap}
              tone="emerald"
            />
          </div>

          <StudioSection
            index={5}
            title="Recently Enrolled Institutes"
            description="Latest tenants created on the platform."
            icon={Building2}
            tone="blue"
            noPadding
            actions={
              <Button asChild size="sm" variant="ghost">
                <Link href="/super-admin/institutes">
                  View all
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            }
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Institute</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Enrolled</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(stats?.recent_institutes || []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                      No institutes enrolled yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  (stats?.recent_institutes || []).map((inst) => (
                    <TableRow key={inst.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <span>{inst.name}</span>
                          {inst.is_master && (
                            <Badge variant="violet" className="text-[10px]">
                              Master
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {inst.slug}
                      </TableCell>
                      <TableCell className="text-xs">{inst.subscription_tier}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_BADGE[inst.subscription_status] || "slate"}>
                          {inst.is_active ? inst.subscription_status : "Suspended"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs tabular-nums text-muted-foreground">
                        {inst.created_at ? new Date(inst.created_at).toLocaleDateString() : "-"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </StudioSection>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4">
              <CheckCircle2 className="size-8 shrink-0 text-emerald-500" />
              <div className="min-w-0">
                <div className="text-sm font-semibold">Tenant Isolation Active</div>
                <p className="text-xs text-muted-foreground">
                  Every API request is validated against <code>X-Institute-Id</code>, user memberships, and active subscription state.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4">
              <Users className="size-8 shrink-0 text-[#6a2ff0] dark:text-[#c3a6ff]" />
              <div className="min-w-0">
                <div className="text-sm font-semibold">Multi-Institute Accounts</div>
                <p className="text-xs text-muted-foreground">
                  Staff and learners can hold roles across multiple institutes and switch seamlessly via the sidebar switcher.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      <EnrollInstituteModal
        open={enrollOpen}
        onOpenChange={setEnrollOpen}
        token={token}
        onSaved={load}
      />
    </div>
  );
}

