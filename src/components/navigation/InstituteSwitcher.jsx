"use client";

import { Building2, Check, ChevronsUpDown, Loader2, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  getInstituteIdClient,
  setInstituteIdClient,
} from "@/lib/institute-cookie";
import { cn } from "@/lib/utils";
import api from "@/lib/axios";

/**
 * Compact institute switcher for multi-institute users and Super Admins.
 * Persists `selected_institute_id` cookie (sent as `X-Institute-Id` by Axios)
 * and reissues the NextAuth session token scoped to the chosen institute.
 */
export function InstituteSwitcher({ compact = false }) {
  const { data: session, update } = useSession();
  const router = useRouter();
  const [switching, setSwitching] = useState(false);

  const institutes = session?.user?.institutes || [];
  const isSuperAdmin = Boolean(session?.user?.is_super_admin);
  const activeId = session?.user?.active_institute_id || institutes[0]?.id || "";
  const activeInst =
    institutes.find((i) => i.id === activeId) ||
    session?.user?.active_institute ||
    institutes[0] ||
    null;

  // Keep browser cookie synced with session's active institute
  useEffect(() => {
    if (activeId && getInstituteIdClient() !== activeId) {
      setInstituteIdClient(activeId);
    }
  }, [activeId]);

  if (institutes.length <= 1 && !isSuperAdmin) return null;

  const handleSwitch = async (inst) => {
    if (!inst?.id || inst.id === activeId || switching) return;
    setSwitching(true);
    try {
      const res = await api.post(
        "/auth/switch-institute",
        { institute_id: inst.id },
        {
          headers: { Authorization: `Bearer ${session?.accessToken || ""}` },
        },
      );
      const payload = res.data?.data || {};
      const userData = payload.user || {};
      const perms = new Set();
      for (const r of userData.roles || []) {
        for (const p of r.permissions || []) {
          perms.add(p.name);
        }
      }
      setInstituteIdClient(inst.id);
      await update({
        accessToken: payload.auth_token,
        activeInstituteId: inst.id,
        activeInstitute: payload.active_institute || inst,
        institutes: payload.institutes || institutes,
        roles: (userData.roles || []).map((r) => r.name),
        permissions: Array.from(perms),
      });
      toast.success(`Switched to ${inst.name}`);
      router.refresh();
      window.location.href = "/dashboard";
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not switch institute.");
    } finally {
      setSwitching(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={activeInst ? `Active: ${activeInst.name}` : "Switch institute"}
          className={cn(
            "flex items-center justify-center rounded-xl border border-border bg-muted/40 text-foreground transition-colors hover:border-[#6a2ff0]/40 hover:bg-[#6a2ff0]/10 hover:text-[#6a2ff0] dark:hover:text-[#c3a6ff] cursor-pointer",
            compact ? "size-10" : "h-9 w-full justify-between gap-2 px-2.5 text-xs font-medium",
          )}
        >
          {switching ? (
            <Loader2 className="size-4 animate-spin text-[#6a2ff0]" />
          ) : compact ? (
            <Building2 className="size-4" />
          ) : (
            <>
              <span className="flex min-w-0 items-center gap-2">
                <Building2 className="size-3.5 shrink-0 text-[#6a2ff0] dark:text-[#c3a6ff]" />
                <span className="truncate">{activeInst?.name || "Select institute"}</span>
              </span>
              <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent side="right" align="end" sideOffset={10} className="w-64 rounded-xl p-1.5">
        <DropdownMenuLabel className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Switch Institute</span>
          {isSuperAdmin && (
            <Badge variant="violet" className="text-[10px] py-0">
              Super Admin
            </Badge>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="max-h-60 overflow-y-auto">
          {institutes.map((inst) => {
            const selected = inst.id === activeId;
            return (
              <DropdownMenuItem
                key={inst.id}
                onClick={() => handleSwitch(inst)}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#6a2ff0]/10 text-[#6a2ff0] dark:bg-[#a47bff]/15 dark:text-[#c3a6ff]">
                  <Building2 className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{inst.name}</div>
                  <div className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                    <span>{inst.slug}</span>
                    {inst.subscription_status !== "Active" && (
                      <span className="text-amber-600 dark:text-amber-400">
                        · {inst.subscription_status}
                      </span>
                    )}
                  </div>
                </div>
                {selected && <Check className="size-4 shrink-0 text-[#6a2ff0] dark:text-[#c3a6ff]" />}
              </DropdownMenuItem>
            );
          })}
        </div>
        {isSuperAdmin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => router.push("/super-admin/institutes")}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#6a2ff0] dark:text-[#c3a6ff]"
            >
              <Shield className="size-3.5" />
              Manage All Institutes
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

