"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { useState } from "react";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

/** Progress bars above the heading. `at` counts from 1; with `onGo` each bar
    is a button that opens its step. */
export function AuthSteps({ at, of, onGo }) {
  const bars = Array.from({ length: of }, (_, i) => i + 1);
  if (onGo)
    return (
      <nav className="au-steps" aria-label="Steps">
        {bars.map((n) => (
          <button
            key={n}
            type="button"
            className={n <= at ? "is-on" : ""}
            aria-label={`Step ${n} of ${of}`}
            aria-current={n === at ? "step" : undefined}
            onClick={() => onGo(n)}
          >
            <i />
          </button>
        ))}
      </nav>
    );
  return (
    <div className="au-steps" role="img" aria-label={`Step ${at} of ${of}`}>
      {bars.map((n) => (
        <i key={n} className={n <= at ? "is-on" : ""} />
      ))}
    </div>
  );
}

/** The eye that shows or hides a password. A line is drawn through it. */
export function PasswordEye({ shown, onToggle }) {
  return (
    <button
      type="button"
      className="au-eye"
      onClick={onToggle}
      aria-label={shown ? "Hide password" : "Show password"}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        <path className={shown ? "is-off" : ""} d="M4 4l16 16" />
      </svg>
    </button>
  );
}

/** A labelled react-hook-form field. `icon` is a lucide icon component. */
export function AuthField({
  control,
  name,
  label,
  type = "text",
  aside,
  icon: Icon,
  ...input
}) {
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="au-field">
          <div className="au-label">
            <FormLabel>{label}</FormLabel>
            {aside}
          </div>
          <div className={`au-input${Icon ? " has-icon" : ""}`}>
            {Icon && <Icon className="au-icon" aria-hidden="true" />}
            <FormControl>
              <Input
                type={secret && shown ? "text" : type}
                {...input}
                {...field}
              />
            </FormControl>
            {secret && (
              <PasswordEye
                shown={shown}
                onToggle={() => setShown((prev) => !prev)}
              />
            )}
          </div>
          <FormMessage className="au-error" />
        </FormItem>
      )}
    />
  );
}

/** The main button. While busy it shows what is happening. */
export function AuthButton({
  busy = false,
  busyLabel = "Please wait...",
  disabled,
  children,
  type = "submit",
  className = "",
  ...rest
}) {
  return (
    <button
      type={type}
      className={`au-btn ${className}`}
      disabled={busy || disabled}
      {...rest}
    >
      {busy ? (
        <>
          <Loader2 className="animate-spin" aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function AuthAlert({ title, children }) {
  return (
    <div className="au-alert" role="alert">
      <AlertTriangle aria-hidden="true" />
      <p>
        <b>{title}</b>
        {children}
      </p>
    </div>
  );
}
