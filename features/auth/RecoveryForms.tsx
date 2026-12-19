"use client";

import Link from "next/link";
import { useActionState } from "react";
import { inputStyle, submitStyle } from "./formStyles";
import { requestReset, resetPassword } from "./recovery";

export function ForgotPasswordForm({ expired }: { expired: boolean }) {
  const [state, action, pending] = useActionState(requestReset, {
    email: "",
    error: "",
    sent: false,
  });

  return (
    <div className="space-y-5 text-sm text-muted">
      <h1 className="text-center text-2xl font-semibold text-heading">
        {state.sent ? "Check your email" : "Forgot password?"}
      </h1>
      {state.sent ? (
        <p role="status">
          If an account exists for <strong className="break-all">{state.email}</strong>,
          a reset link is on its way. Open it in this browser.
        </p>
      ) : (
        <form action={action} aria-busy={pending} className="space-y-5">
          {expired && (
            <p role="alert" className="text-unsolved">
              This link is invalid or expired. Request a new link below.
            </p>
          )}
          <p>Enter your account email and open the reset link in this browser.</p>
          <label className="block font-mono font-medium text-heading">
            Email
            <input
              className={inputStyle}
              type="email"
              name="email"
              autoComplete="email"
              defaultValue={state.email}
              readOnly={pending}
              maxLength={254}
              required
            />
          </label>
          {state.error && !pending && (
            <p role="alert" className="text-unsolved">{state.error}</p>
          )}
          <button className={submitStyle} disabled={pending}>
            {pending ? "Sending…" : "Send Reset Link"}
          </button>
        </form>
      )}
      <Link href="/sign-in" className="block text-center font-mono text-accent hover:underline">
        Back to Sign In
      </Link>
    </div>
  );
}

export function ResetPasswordForm() {
  const [error, action, pending] = useActionState(resetPassword, "");
  return (
    <form
      action={action}
      aria-busy={pending}
      className="space-y-5 text-sm font-medium text-heading"
    >
      <h1 className="text-center text-2xl font-semibold">Reset Password</h1>
      {["password", "confirmPassword"].map((name) => (
        <label key={name} className="block font-mono">
          {name === "password" ? "New Password" : "Confirm New Password"}
          <input
            className={inputStyle}
            name={name}
            type="password"
            autoComplete="new-password"
            minLength={6}
            readOnly={pending}
            required
          />
        </label>
      ))}
      {error && !pending && <p role="alert" className="text-unsolved">{error}</p>}
      <button className={submitStyle} disabled={pending}>
        {pending ? "Saving…" : "Reset Password"}
      </button>
    </form>
  );
}
