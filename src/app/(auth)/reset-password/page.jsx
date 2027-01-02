"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AuthAlert, AuthButton, AuthField } from "@/components/auth/AuthKit";
import AuthLayout from "@/components/auth/AuthLayout";
import { Form } from "@/components/ui/form";
import api from "@/lib/axios";

// Zod schema for password validation
const formSchema = z
  .object({
    password: z
      .string()
      .min(8, { message: "Password must be at least 8 characters long." }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match. Please try again.",
    path: ["confirmPassword"],
  });

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}

function ResetPasswordContent() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  // After a successful reset, send the user to login after a short beat.
  useEffect(() => {
    if (!isSuccess) return;
    const timer = setTimeout(() => router.push("/login"), 3000);
    return () => clearTimeout(timer);
  }, [isSuccess, router]);

  const onSubmit = useCallback(
    async (values) => {
      if (!token) {
        const message = "Invalid or missing reset token.";
        setError(message);
        toast.error(message);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        await api.post("/auth/reset-password", {
          token,
          password: values.password,
        });

        setIsSuccess(true);
        toast.success("Password updated successfully");
      } catch (err) {
        const errorMessage =
          err.response?.data?.message ||
          "Failed to reset password. The link may have expired.";
        setError(errorMessage);
        toast.error(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [token],
  );

  const handleLoginClick = useCallback(() => router.push("/login"), [router]);

  const typed = form.watch("password").length;

  if (!token) {
    return (
      <AuthLayout
        scene={{
          progress: 0.33,
          lights: 0,
          headline: "This link looks incomplete.",
        }}
      >
        <output key="missing-token" className="au-step">
          <h1>Reset link missing</h1>
          <p className="au-lead">
            Open the full link from your password reset email, or request a
            fresh one below.
          </p>
          <div className="au-nav">
            <Link href="/login" className="au-link">
              Back to login
            </Link>
            <Link href="/forgot-password" className="au-btn">
              Request new link
            </Link>
          </div>
        </output>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      scene={{
        progress: 0.66,
        open: isSuccess,
        lights: Math.round(typed * 1.5),
        headline: isSuccess ? "You're all set." : "A fresh start.",
      }}
    >
      {isSuccess ? (
        <output key="done" className="au-step">
          <h1>Password changed</h1>
          <p className="au-lead">
            Your password was reset and other sessions were signed out. Taking
            you to login...
          </p>
          <div className="au-nav">
            <AuthButton type="button" onClick={handleLoginClick}>
              Log in now
            </AuthButton>
          </div>
        </output>
      ) : (
        <Form {...form}>
          <form className="au-step" onSubmit={form.handleSubmit(onSubmit)}>
            <h1>New password</h1>
            <p className="au-lead">
              Choose a strong password. For your security, all other active
              sessions will be signed out.
            </p>
            {error && (
              <AuthAlert title="Couldn't reset password">{error}</AuthAlert>
            )}
            <AuthField
              control={form.control}
              name="password"
              label="New password"
              icon={LockKeyhole}
              type="password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
            <AuthField
              control={form.control}
              name="confirmPassword"
              label="Type it again"
              icon={LockKeyhole}
              type="password"
              autoComplete="new-password"
            />
            <p className="au-swap">
              Link expired?{" "}
              <Link href="/forgot-password" className="au-link">
                Request a new one
              </Link>
            </p>
            <div className="au-nav">
              <Link href="/login" className="au-link">
                Cancel
              </Link>
              <AuthButton busy={isLoading} busyLabel="Saving...">
                Save password
              </AuthButton>
            </div>
          </form>
        </Form>
      )}
    </AuthLayout>
  );
}
