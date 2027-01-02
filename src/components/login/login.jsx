"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  memo,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  AuthAlert,
  AuthButton,
  AuthField,
  AuthSteps,
} from "@/components/auth/AuthKit";
import AuthLayout from "@/components/auth/AuthLayout";
import { Form } from "@/components/ui/form";
import { SIGN_IN_ERRORS } from "@/lib/signInErrors";

// --- Form Validation Schema ---
const formSchema = z
  .object({
    mode: z.enum(["email", "index"]).default("email"),
    email: z.string().trim().optional(),
    index_number: z.string().trim().optional(),
    institute_code: z.string().trim().optional(),
    password: z.string().min(1, "Password is required"),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "index") {
      if (!data.index_number) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["index_number"],
          message: "Index number is required",
        });
      }
    } else if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Invalid email address",
      });
    }
  });

// What the campus scene beside the form says at each step.
const HEADLINES = {
  1: "Welcome to campus.",
  2: "Almost inside.",
};

// --- SUB-COMPONENTS ---

const AccountChip = memo(({ email }) => (
  <div>
    <p className="au-who">
      <b aria-hidden="true">
        {(email?.trim()?.charAt(0) || "?").toUpperCase()}
      </b>
      <span>{email}</span>
    </p>
  </div>
));
AccountChip.displayName = "AccountChip";

// --- MAIN LOGIN FORM ---

function LoginForm() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);

  const [loginState, setLoginState] = useState({
    isLoading: false,
    statusMessage: "Signing in...",
    serverError: null,
    isRedirecting: false,
  });

  const formWrapRef = useRef(null);

  const updateState = useCallback((updates) => {
    setLoginState((prev) => ({ ...prev, ...updates }));
  }, []);

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      mode: "email",
      email: "",
      index_number: "",
      institute_code: "",
      password: "",
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const modeValue = form.watch("mode");
  const emailValue = form.watch("email");
  const indexValue = form.watch("index_number");
  const passwordValue = form.watch("password");

  // biome-ignore lint/correctness/useExhaustiveDependencies: the step is the trigger; focus must reset whenever it changes
  useEffect(() => {
    form.clearErrors();
    updateState({ serverError: null });
    const timer = setTimeout(() => {
      const el = formWrapRef.current?.querySelector("[data-autofocus]");
      if (el instanceof HTMLElement) {
        el.focus({ preventScroll: true });
        if (el instanceof HTMLInputElement && el.type === "password") {
          el.select();
        }
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [step, form, updateState]);

  // Runs after the step effect above, which clears old errors on load.
  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (Object.hasOwn(SIGN_IN_ERRORS, errorParam ?? "")) {
      updateState({ serverError: SIGN_IN_ERRORS[errorParam] });
    }
  }, [searchParams, updateState]);

  const goToStep = useCallback(
    (targetStep) => {
      setDirection(targetStep > step ? 1 : -1);
      setStep(targetStep);
      updateState({ serverError: null });
    },
    [step, updateState],
  );

  const handleEmailContinue = useCallback(async () => {
    const fields =
      form.getValues("mode") === "index" ? ["index_number"] : ["email"];
    const isValid = await form.trigger(fields);
    if (!isValid) return;
    goToStep(2);
  }, [form, goToStep]);

  const onSubmit = useCallback(
    async (values) => {
      if (step === 1) {
        handleEmailContinue();
        return;
      }

      updateState({
        isLoading: true,
        statusMessage: "Signing in...",
        serverError: null,
      });

      try {
        const result = await signIn(
          "credentials",
          values.mode === "index"
            ? {
                index_number: values.index_number,
                institute_code: values.institute_code || "",
                password: values.password,
                redirect: false,
              }
            : {
                email: values.email,
                password: values.password,
                redirect: false,
              },
        );

        if (result?.error) {
          updateState({
            isLoading: false,
            statusMessage: "Signing in...",
            serverError:
              result.error === "CredentialsSignin"
                ? "Incorrect email or password. Please try again."
                : SIGN_IN_ERRORS[result.error] ||
                  "Couldn't sign in. Please try again.",
          });
          return;
        }

        if (result?.ok) {
          updateState({ statusMessage: "Redirecting...", isRedirecting: true });
          toast.success("Signed in");

          setTimeout(() => {
            const rawReturnUrl = searchParams.get("redirect");
            const returnUrl =
              rawReturnUrl &&
              rawReturnUrl !== "/" &&
              !rawReturnUrl.startsWith("/login")
                ? rawReturnUrl
                : "/dashboard";
            window.location.href = returnUrl;
          }, 400);
          return;
        }
      } catch {
        updateState({
          isLoading: false,
          statusMessage: "Signing in...",
          serverError: "Couldn't reach the server. Please try again.",
        });
      }
    },
    [updateState, searchParams, step, handleEmailContinue],
  );

  useEffect(() => {
    const el = formWrapRef.current?.querySelector("[data-autofocus]");
    if (el instanceof HTMLElement) el.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const errorEmail = searchParams.get("email");
    if (errorEmail) {
      form.setValue("email", errorEmail);
    }
  }, [searchParams, form]);

  const { isLoading, statusMessage, serverError, isRedirecting } = loginState;
  const stepClass = `au-step${direction === 1 ? "" : " is-back"}`;
  const alert = serverError && (
    <AuthAlert title="Couldn't sign in">{serverError}</AuthAlert>
  );

  return (
    <AuthLayout
      scene={{
        progress: (step - 1) / 2,
        open: isRedirecting,
        lights: step === 2 ? Math.round(passwordValue.length * 1.5) : 0,
        headline: isRedirecting ? "Campus is open." : HEADLINES[step],
      }}
    >
      {/* Steps of the sign-in flow. */}
      <AuthSteps at={step} of={2} />

      {isRedirecting && (
        <output className="au-step">
          <h1>Welcome back</h1>
          <p className="au-lead">Opening your dashboard</p>
        </output>
      )}

      <Form {...form}>
        <form
          ref={formWrapRef}
          hidden={isRedirecting}
          onSubmit={(e) => form.handleSubmit(onSubmit)(e)}
          onKeyDown={(e) => {
            if (
              step === 1 &&
              e.key === "Enter" &&
              e.target instanceof HTMLInputElement
            ) {
              e.preventDefault();
              handleEmailContinue();
            }
          }}
        >
          {step === 1 && (
            <div className={stepClass}>
              <h1>Log in</h1>
              <p className="au-lead">
                {modeValue === "index"
                  ? "School students: enter your Index Number and optional School Code."
                  : "Use your email to access staff, parent, or student portal."}
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 6,
                  padding: 4,
                  borderRadius: 12,
                  background: "rgba(106,47,240,0.08)",
                  marginBottom: 14,
                }}
              >
                {[
                  { key: "email", label: "Email Login" },
                  { key: "index", label: "Student Index No" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      form.setValue("mode", opt.key);
                      form.clearErrors();
                      updateState({ serverError: null });
                    }}
                    style={{
                      padding: "7px 10px",
                      borderRadius: 9,
                      border: "none",
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: "pointer",
                      background: modeValue === opt.key ? "#6a2ff0" : "transparent",
                      color: modeValue === opt.key ? "#fff" : "inherit",
                      transition: "all 180ms ease",
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {modeValue === "index" ? (
                <>
                  <AuthField
                    control={form.control}
                    name="institute_code"
                    label="School Code / Slug (optional)"
                    type="text"
                    placeholder="e.g. HCC or royal-school"
                    autoComplete="organization"
                  />
                  <AuthField
                    control={form.control}
                    name="index_number"
                    label="Student Index Number"
                    type="text"
                    placeholder="e.g. 10425"
                    autoComplete="username"
                    data-autofocus
                  />
                </>
              ) : (
                <AuthField
                  control={form.control}
                  name="email"
                  label="Email"
                  type="email"
                  placeholder="you@institute.lk"
                  autoComplete="username"
                  data-autofocus
                />
              )}
              {alert}
              <div className="au-nav">
                <AuthButton type="button" onClick={handleEmailContinue}>
                  Next
                </AuthButton>
              </div>
              <p className="au-swap">
                Forgot your password?{" "}
                <Link href="/forgot-password" className="au-link">
                  Reset it here
                </Link>
              </p>
            </div>
          )}

          {step === 2 && (
            <div className={stepClass}>
              <h1>Your password</h1>
              <p className="au-lead">
                Confirm your password to open your dashboard.
              </p>
              <AccountChip
                email={modeValue === "index" ? `Index: ${indexValue}` : emailValue}
              />
              {/* Tells password managers which account this password is for. */}
              <input
                type="email"
                className="sr-only"
                autoComplete="username"
                value={emailValue}
                readOnly
                tabIndex={-1}
                aria-hidden="true"
              />
              <AuthField
                control={form.control}
                name="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                data-autofocus
                aside={
                  <Link href="/forgot-password" className="au-link">
                    Forgot password?
                  </Link>
                }
              />
              {alert}
              <div className="au-nav">
                <button
                  type="button"
                  className="au-link"
                  onClick={() => goToStep(1)}
                >
                  Back
                </button>
                <AuthButton busy={isLoading} busyLabel={statusMessage}>
                  Log in
                </AuthButton>
              </div>
            </div>
          )}
        </form>
      </Form>

      {!isRedirecting && (
        <p className="au-trust">
          <LockKeyhole aria-hidden="true" />
          Secure institute access with role-based permissions and encrypted
          sessions.
        </p>
      )}
    </AuthLayout>
  );
}

export default function LoginPage() {
  // The fallback is the same campus scene, so nothing flashes while the form loads.
  return (
    <Suspense fallback={<AuthLayout scene={{ headline: HEADLINES[1] }} />}>
      <LoginForm />
    </Suspense>
  );
}
