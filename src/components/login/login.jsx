"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  GraduationCap,
  LifeBuoy,
  LockKeyhole,
  Mail,
  School,
  Users,
} from "lucide-react";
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

// What the library beside the form says at each step.
const HEADLINES = {
  1: "Pick up where you left off.",
  2: "Your place is saved.",
};

const SIGN_IN_MODES = [
  { key: "email", label: "Staff & parents", icon: Users },
  { key: "index", label: "Student", icon: GraduationCap },
];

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
  // True once the person has switched modes, so the first view does not move.
  const [modeMoved, setModeMoved] = useState(false);
  // Only asked when two schools share the same index number.
  const [needsSchool, setNeedsSchool] = useState(false);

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
      setModeMoved(false);
      setNeedsSchool(false);
      form.setValue("institute_code", "");
      updateState({ serverError: null });
    },
    [step, form, updateState],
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
          if (result.error === "SCHOOL_CODE_REQUIRED") setNeedsSchool(true);
          updateState({
            isLoading: false,
            statusMessage: "Signing in...",
            serverError:
              result.error === "CredentialsSignin"
                ? values.mode === "index"
                  ? "Incorrect index number or password. Please try again."
                  : "Incorrect email or password. Please try again."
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
  const modeClass = modeMoved
    ? `au-mode-in${modeValue === "index" ? "" : " is-back"}`
    : undefined;
  const alert = serverError && (
    <AuthAlert title="Couldn't sign in">{serverError}</AuthAlert>
  );

  return (
    <AuthLayout
      scene={{
        progress: (step - 1) / 2,
        open: isRedirecting,
        lights: step === 2 ? Math.round(passwordValue.length * 1.5) : 0,
        headline: isRedirecting ? "Welcome back to class." : HEADLINES[step],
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
              <h1>Log in to your institute</h1>
              <p className="au-lead">
                {modeValue === "index"
                  ? "Use your school index number."
                  : "Students with an email can log in here too."}
              </p>
              <fieldset className="au-modes" data-mode={modeValue}>
                <legend className="sr-only">Who is logging in</legend>
                {SIGN_IN_MODES.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={modeValue === key}
                    onClick={() => {
                      if (key === modeValue) return;
                      setModeMoved(true);
                      form.setValue("mode", key);
                      form.clearErrors();
                      updateState({ serverError: null });
                    }}
                  >
                    <Icon aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </fieldset>
              <div key={modeValue} className={modeClass}>
                {modeValue === "index" ? (
                  <AuthField
                    control={form.control}
                    name="index_number"
                    label="Student index number"
                    icon={GraduationCap}
                    type="text"
                    placeholder="e.g. 10425"
                    autoComplete="username"
                    data-autofocus
                  />
                ) : (
                  <AuthField
                    control={form.control}
                    name="email"
                    label="Email"
                    icon={Mail}
                    type="email"
                    placeholder="you@institute.lk"
                    autoComplete="username"
                    data-autofocus
                  />
                )}
              </div>
              {alert}
              <div className="au-nav">
                <AuthButton type="button" onClick={handleEmailContinue}>
                  Continue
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
              <h1>Enter your password</h1>
              <AccountChip
                email={
                  modeValue === "index" ? `Index: ${indexValue}` : emailValue
                }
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
                icon={LockKeyhole}
                type="password"
                autoComplete="current-password"
                data-autofocus
                aside={
                  <Link href="/forgot-password" className="au-link">
                    Forgot password?
                  </Link>
                }
              />
              {needsSchool && (
                <div className="au-mode-in">
                  <AuthField
                    control={form.control}
                    name="institute_code"
                    label="School code"
                    icon={School}
                    type="text"
                    placeholder="e.g. HCC"
                    autoComplete="organization"
                  />
                </div>
              )}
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
          <LifeBuoy aria-hidden="true" />
          Can&apos;t log in? Ask your institute admin.
        </p>
      )}
    </AuthLayout>
  );
}

export default function LoginPage() {
  // The fallback is the same library scene, so nothing flashes while the form loads.
  return (
    <Suspense fallback={<AuthLayout scene={{ headline: HEADLINES[1] }} />}>
      <LoginForm />
    </Suspense>
  );
}
