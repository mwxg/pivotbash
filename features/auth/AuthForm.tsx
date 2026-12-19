"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonStyles } from "@/components/buttonStyles";
import { authenticate } from "./actions";

const inputStyle =
  "mt-1.5 block w-full rounded-md border border-panel-border bg-page px-3 py-2.5 text-base font-normal text-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const signingUp = mode === "sign-up";
  const title = signingUp ? "Create Account" : "Sign In";
  const [state, action, pending] = useActionState(authenticate.bind(null, mode), {
    email: "",
  });

  if (state.checkEmail) {
    return (
      <div className="space-y-5 text-center" role="status">
        <h1 className="text-2xl font-semibold text-heading">Check your email</h1>
        <p className="text-muted">
          Check <strong className="break-all">{state.email}</strong> for a
          confirmation link. If you already have an account, you can sign in.
        </p>
        <Link href="/sign-in" className={buttonStyles.primary}>
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="mb-6 text-center text-2xl font-semibold text-heading">
        {title}
      </h1>
      <form
        action={action}
        aria-busy={pending}
        className="space-y-5 text-sm font-medium text-heading"
      >
        <label className="block font-mono">
          Email
          <input
            className={inputStyle}
            type="email"
            name="email"
            defaultValue={state.email}
            readOnly={pending}
            maxLength={254}
            autoComplete="email"
            required
          />
        </label>
        <label className="block font-mono">
          Password
          <input
            className={inputStyle}
            type="password"
            name="password"
            readOnly={pending}
            minLength={signingUp ? 6 : undefined}
            autoComplete={signingUp ? "new-password" : "current-password"}
            required
          />
        </label>
        {signingUp ? (
          <label className="block font-mono">
            Confirm Password
            <input
              className={inputStyle}
              type="password"
              name="confirmPassword"
              readOnly={pending}
              autoComplete="new-password"
              required
            />
          </label>
        ) : (
          <button type="button" disabled className="ml-auto block text-muted">
            Forgot password?
          </button>
        )}
        {state.error && !pending && (
          <p role="alert" className="text-unsolved">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className={`${buttonStyles.primary} w-full text-base disabled:cursor-not-allowed disabled:opacity-75`}
        >
          {pending ? (signingUp ? "Creating account…" : "Signing in…") : title}
        </button>
      </form>
      <p className="font-mono mt-6 text-center text-sm text-muted">
        {signingUp ? "Already have an account?" : "Don't have an account?"}{" "}
        <Link
          className="font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-accent"
          href={signingUp ? "/sign-in" : "/sign-up"}
        >
          {signingUp ? "Sign In" : "Sign Up"}
        </Link>
      </p>
    </>
  );
}
