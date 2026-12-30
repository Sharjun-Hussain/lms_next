"use client";

import { CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { useEffect, useId, useState } from "react";
import {
  StudioHeroBanner,
  studioMotion,
} from "@/components/design/StudioPrimitives";
import { MetaPixel } from "@/components/integrations/MetaPixel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

/**
 * Public lead-capture landing page (ARCHITECTURE §5.1 & §10).
 * Captures UTM / ?src= params and posts to POST /api/v1/webhooks/lead-form
 * with a hidden honeypot field (`website`) to filter bots.
 */
export default function PublicLeadLandingPage() {
  const nameId = useId();
  const phoneId = useId();
  const emailId = useId();
  const courseId = useId();
  const notesId = useId();
  const hpId = useId();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    course: "",
    notes: "",
    website: "", // honeypot
  });
  const [pixelId, setPixelId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/webhooks/public-config`)
      .then((r) => r.json())
      .then((j) => setPixelId(j?.data?.meta_pixel_id || ""))
      .catch(() => null);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const params = new URLSearchParams(window.location.search);
      const eventId = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const res = await fetch(`${API_BASE}/webhooks/lead-form`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          event_id: eventId,
          src: params.get("src") || undefined,
          utm_source: params.get("utm_source") || undefined,
          utm_medium: params.get("utm_medium") || undefined,
          utm_campaign: params.get("utm_campaign") || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Could not submit your inquiry.");
      }
      if (typeof window !== "undefined" && typeof window.fbq === "function") {
        window.fbq("track", "Lead", { content_name: form.course || "Inquiry" }, { eventID: eventId });
      }
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4 sm:p-6">
      <MetaPixel pixelId={pixelId} />
      <div className="w-full max-w-md flex flex-col gap-4">
        <StudioHeroBanner
          eyebrow="Admissions Inquiry"
          title="Request Course Info"
          subtitle="Batch dates, syllabus, and fee plans sent straight to you."
          icon={Sparkles}
        />
        <div
          style={{ "--i": 2 }}
          className={cn(
            studioMotion.in,
            studioMotion.card,
            "rounded-2xl bg-card border border-border p-6",
          )}
        >
        {submitted ? (
          <div className="text-center flex flex-col items-center gap-3 py-6">
            <CheckCircle2 className="size-10 text-emerald-600" />
            <h2 className="text-lg font-semibold">Thank you!</h2>
            <p className="text-[13px] text-muted-foreground">
              Our admissions team received your inquiry and will contact you
              shortly.
            </p>
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              {/* Honeypot field — hidden from real users */}
              <div className="hidden" aria-hidden="true">
                <Label htmlFor={hpId}>Website</Label>
                <Input
                  id={hpId}
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, website: e.target.value }))
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor={nameId}>Full name</Label>
                <Input
                  id={nameId}
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={phoneId}>Phone / WhatsApp</Label>
                <Input
                  id={phoneId}
                  placeholder="+94 7X XXX XXXX"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, phone: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={emailId}>Email</Label>
                <Input
                  id={emailId}
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, email: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={courseId}>Program / Course of interest</Label>
                <Input
                  id={courseId}
                  placeholder="e.g. Diploma in IT"
                  value={form.course}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, course: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={notesId}>Message (optional)</Label>
                <Textarea
                  id={notesId}
                  rows={2}
                  value={form.notes}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, notes: e.target.value }))
                  }
                />
              </div>
              <Button type="submit" disabled={submitting} className="mt-1">
                {submitting && <Loader2 className="size-4 mr-1 animate-spin" />}
                Submit inquiry
              </Button>
            </form>
          </>
        )}
        </div>
      </div>
    </main>
  );
}

