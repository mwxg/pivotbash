import type { ReactNode } from "react";
import Link from "next/link";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <nav
        aria-label="Main"
        className="flex justify-center gap-5 border-b border-divider py-4 text-sm font-medium text-navigation sm:gap-10 sm:text-base"
      >
        <Link className="hover:text-accent" href="/">PivotBash</Link>
        <Link className="hover:text-accent" href="/ranked">Ranked</Link>
        <Link className="hover:text-accent" href="/solo">Solo</Link>
        <Link className="hover:text-accent" href="/sandbox">Sandbox</Link>
      </nav>
      <main>{children}</main>
    </>
  );
}
