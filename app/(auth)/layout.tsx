import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-panel px-4 py-10">
      <Link
        href="/"
        aria-label="PivotBash home"
        className="mb-6 rounded-md font-mono text-2xl font-bold tracking-tight text-heading focus-visible:outline-accent"
      >
        PivotBash
      </Link>
      <div className="w-full max-w-md rounded-xl border border-divider bg-page p-6 shadow-sm sm:p-9">
        {children}
      </div>
    </main>
  );
}
