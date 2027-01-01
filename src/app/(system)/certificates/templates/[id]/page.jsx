"use client";

import {
  AlertTriangle,
  LayoutTemplate,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import TemplateDesigner from "@/components/certificates/TemplateDesigner";
import { AccessDenied } from "@/components/general/access-denied";
import { PageHeader } from "@/components/general/page-header";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/hooks/use-permission";
import api from "@/lib/axios";

export default function EditCertificateTemplatePage() {
  const { id } = useParams();
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const token = session?.accessToken || "";
  const canView = hasPermission("certificates:view");
  const canEdit = hasPermission("certificates:create");
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTemplate = useCallback(async () => {
    if (!token || !canView || !id) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/certificates/templates/${id}`, auth());
      setTemplate(res.data?.data || null);
    } catch (err) {
      setTemplate(null);
      if (err.response?.status === 404) {
        setError("This certificate template could not be found.");
      } else {
        setError(
          err.response?.data?.message ||
            "Could not load the certificate template.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [token, canView, id, auth]);

  useEffect(() => {
    loadTemplate();
  }, [loadTemplate]);

  if (!canView || !canEdit) {
    return (
      <AccessDenied message="You need certificates:view and certificates:create permissions to edit certificate templates." />
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Edit Certificate Template"
          subtitle="Loading template layout and background image…"
          icon={LayoutTemplate}
        />
        <div className="flex h-[420px] items-center justify-center gap-2.5 rounded-2xl border border-border bg-card text-sm text-muted-foreground">
          <Loader2 className="size-5 animate-spin text-[#6a2ff0]" />
          Loading template designer…
        </div>
      </div>
    );
  }

  if (error || !template) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Edit Certificate Template"
          subtitle="Update the layout, background image, and variable placeholders."
          icon={LayoutTemplate}
          badge={
            <span className="inline-flex items-center gap-1 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
              <AlertTriangle className="size-3" />
              Not available
            </span>
          }
        />
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <span className="flex size-11 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-600">
            <AlertTriangle className="size-5" />
          </span>
          <p className="text-sm font-semibold text-foreground">
            Could not open template
          </p>
          <p className="max-w-md text-[13px] text-muted-foreground">
            {error || "This certificate template could not be found."}
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              size="sm"
              className="h-9 bg-[#6a2ff0] text-white hover:bg-[#5a22db]"
              onClick={loadTemplate}
            >
              <RotateCcw className="size-4" />
              Try again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <TemplateDesigner key={template.id} template={template} auth={auth} />
  );
}
