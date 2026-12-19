import Link from "next/link";
import { buttonStyles } from "@/components/buttonStyles";

const inputStyle =
  "mt-1.5 block w-full rounded-md border border-panel-border bg-page px-3 py-2.5 text-base font-normal text-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const signingUp = mode === "sign-up";
  const title = signingUp ? "Create Account" : "Sign In";

  return (
    <>
      <h1 className="mb-6 text-center text-2xl font-semibold text-heading">
        {title}
      </h1>
      <form className="space-y-5 text-sm font-medium text-heading">
        <label className="block font-mono">
          Email
          <input
            className={inputStyle}
            type="email"
            name="email"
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
              autoComplete="new-password"
              required
            />
          </label>
        ) : (
          <button type="button" disabled className="ml-auto block text-muted">
            Forgot password?
          </button>
        )}
        {/* Keep submission disabled until the authentication actions are wired up. */}
        <button
          type="submit"
          disabled
          className={`${buttonStyles.primary} w-full text-base disabled:cursor-not-allowed disabled:opacity-75`}
        >
          {title}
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
