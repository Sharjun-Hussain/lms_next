"use client";

import { KeyRound, Loader2, Save, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { StudioField, StudioIconInput } from "@/components/design/StudioField";
import { StudioSection } from "@/components/design/StudioPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { usePermission } from "@/hooks/use-permission";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import api from "@/lib/axios";

/**
 * Security & Password Policy settings.
 * Stored under `settings` key `password_policy` (category `security`),
 * enforced on self password change and admin user create/update.
 */
export function SecuritySettingsCard({ token }) {
  const { hasPermission } = usePermission();
  const canView = hasPermission("settings:view");
  const canUpdate = hasPermission("settings:update");
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [policy, setPolicy] = useState({
    minLength: 8,
    requireNumber: false,
    requireSymbol: false,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);

  const load = useCallback(async () => {
    if (!token || !canView) return;
    setLoading(true);
    try {
      const res = await api.get("/settings/password_policy", auth()).catch((err) => {
        if (err.response?.status === 404) return null;
        throw err;
      });
      let stored = res?.data?.data?.value ?? {};
      if (typeof stored === "string") {
        try {
          stored = JSON.parse(stored);
        } catch {
          stored = {};
        }
      }
      setPolicy({
        minLength: Math.max(6, Number(stored?.minLength) || 8),
        requireNumber: stored?.requireNumber === true,
        requireSymbol: stored?.requireSymbol === true,
      });
      setDirty(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load password policy.");
    } finally {
      setLoading(false);
    }
  }, [token, canView, auth]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (e) => {
    e.preventDefault();
    const minLength = Math.min(64, Math.max(6, parseInt(policy.minLength, 10) || 8));
    setSaving(true);
    try {
      await api.put(
        "/settings/password_policy",
        {
          category: "security",
          is_encrypted: false,
          value: {
            minLength,
            requireNumber: Boolean(policy.requireNumber),
            requireSymbol: Boolean(policy.requireSymbol),
          },
        },
        auth(),
      );
      setPolicy((p) => ({ ...p, minLength }));
      setDirty(false);
      toast.success("Password policy saved.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save password policy.");
    } finally {
      setSaving(false);
    }
  };

  if (!canView) {
    return (
      <StudioSection index={1} title="Password Policy" icon={KeyRound} tone="violet">
        <p className="text-[13px] text-muted-foreground">
          You need <code>settings:view</code> permission to view security policy settings.
        </p>
      </StudioSection>
    );
  }

  const strengthLevel =
    (policy.minLength >= 10 ? 1 : 0) +
    (policy.minLength >= 12 ? 1 : 0) +
    (policy.requireNumber ? 1 : 0) +
    (policy.requireSymbol ? 1 : 0);
  const strengthLabel =
    strengthLevel >= 3 ? "Strict" : strengthLevel >= 1 ? "Balanced" : "Basic";
  const strengthVariant =
    strengthLevel >= 3 ? "success" : strengthLevel >= 1 ? "violet" : "slate";

  return (
    <StudioSection
      index={1}
      title="Password Policy & Account Security"
      description="Enforced automatically when users change their password or admins create and reset accounts."
      icon={ShieldCheck}
      tone="violet"
      actions={
        <Badge variant={strengthVariant} className="tabular-nums">
          {strengthLabel}
        </Badge>
      }
    >
      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="size-5 animate-spin text-[#6a2ff0]" />
        </div>
      ) : (
        <form onSubmit={save} className="flex flex-col gap-4">
          <StudioField
            label="Minimum Password Length"
            hint="Between 6 and 64 characters (recommended: 10+)"
          >
            <StudioIconInput
              icon={KeyRound}
              type="number"
              min={6}
              max={64}
              disabled={!canUpdate}
              className="tabular-nums"
              value={policy.minLength}
              onChange={(e) => {
                setDirty(true);
                setPolicy((p) => ({
                  ...p,
                  minLength: e.target.value === "" ? "" : Number(e.target.value),
                }));
              }}
            />
          </StudioField>

          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-foreground">
                  Require at least one number
                </div>
                <p className="text-[11.5px] text-muted-foreground">
                  Passwords must include a digit (0–9).
                </p>
              </div>
              <Switch
                disabled={!canUpdate}
                checked={policy.requireNumber}
                onCheckedChange={(checked) => {
                  setDirty(true);
                  setPolicy((p) => ({ ...p, requireNumber: checked }));
                }}
              />
            </div>

            <div className="border-t border-border/60 pt-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-foreground">
                  Require at least one symbol
                </div>
                <p className="text-[11.5px] text-muted-foreground">
                  Passwords must include a special character (e.g. ! @ # $ % &amp;).
                </p>
              </div>
              <Switch
                disabled={!canUpdate}
                checked={policy.requireSymbol}
                onCheckedChange={(checked) => {
                  setDirty(true);
                  setPolicy((p) => ({ ...p, requireSymbol: checked }));
                }}
              />
            </div>
          </div>

          {canUpdate && (
            <div>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Save password policy
              </Button>
            </div>
          )}
        </form>
      )}
    </StudioSection>
  );
}

