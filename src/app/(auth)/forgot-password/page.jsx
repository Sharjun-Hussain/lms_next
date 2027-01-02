"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { AuthAlert, AuthButton, AuthField } from "@/components/auth/AuthKit";
import AuthLayout from "@/components/auth/AuthLayout";
import { Form } from "@/components/ui/form";
import api from "@/lib/axios";

// --- Schema ---
const formSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "Email is required." })
    .email({ message: "Please enter a valid email address." }),
});

export default function ForgotPasswordPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = useCallback(async (values) => {
    setIsLoading(true);
    setError("");

    try {
      await api.post("/auth/forgot-password", { email: values.email.trim() });

      setIsSuccess(true);
      toast.success("Check your email for further instructions.");
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        "Something went wrong. Please try again.";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleRetry = useCallback(() => {
    setError("");
    setIsSuccess(false);
  }, []);

  return (
    <AuthLayout
      scene={{
        progress: isSuccess ? 0.66 : 0.33,
        lights: isSuccess ? 12 : 0,
        headline: isSuccess ? "Check your inbox." : "Let's find your place.",
      }}
    >
      {isSuccess ? (
        <output key="sent" className="au-step">
          <h1>Check your email</h1>
          <p className="au-lead">
            If an account exists for <b>{form.getValues("email")}</b>, we sent a
            secure password reset link that expires in one hour. Not there?
            Check your spam folder or request another link.
          </p>
          <div className="au-nav">
            <button type="button" className="au-link" onClick={handleRetry}>
              Try another email
            </button>
            <Link href="/login" className="au-btn">
              Back to login
            </Link>
          </div>
        </output>
      ) : (
        <Form {...form}>
          <form className="au-step" onSubmit={form.handleSubmit(onSubmit)}>
            <h1>Forgot your password?</h1>
            <p className="au-lead">
              Enter your account email and we&apos;ll send a secure, one-time
              link to reset your password.
            </p>
            {error && (
              <AuthAlert title="Couldn't send reset link">{error}</AuthAlert>
            )}
            <AuthField
              control={form.control}
              name="email"
              label="Email"
              icon={Mail}
              type="email"
              placeholder="you@institute.lk"
              autoComplete="email"
            />
            <div className="au-nav">
              <Link href="/login" className="au-link">
                Back to login
              </Link>
              <AuthButton busy={isLoading} busyLabel="Sending...">
                Send link
              </AuthButton>
            </div>
          </form>
        </Form>
      )}
    </AuthLayout>
  );
}
