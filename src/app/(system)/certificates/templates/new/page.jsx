"use client";

import { useSession } from "next-auth/react";
import { useCallback } from "react";
import TemplateDesigner from "@/components/certificates/TemplateDesigner";
import { AccessDenied } from "@/components/general/access-denied";
import { usePermission } from "@/hooks/use-permission";

export default function NewCertificateTemplatePage() {
  const { data: session } = useSession();
  const { hasPermission } = usePermission();
  const token = session?.accessToken || "";
  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );

  if (!hasPermission("certificates:create")) {
    return (
      <AccessDenied message="You need certificates:create permission to design certificate templates." />
    );
  }

  return <TemplateDesigner template={null} auth={auth} />;
}
