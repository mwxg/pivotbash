import type { ReactNode } from "react";
import Link from "next/link";
import "./global.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav
          aria-label="Main"
          className="flex justify-center gap-5 border-b border-gray-200 py-4 text-sm font-medium text-gray-700 sm:gap-10 sm:text-base"
        >
          <Link className="hover:text-worksheet-selection" href="/">PivotBash</Link>
          <Link className="hover:text-worksheet-selection" href="/ranked">Ranked</Link>
          <Link className="hover:text-worksheet-selection" href="/solo">Solo</Link>
          <Link className="hover:text-worksheet-selection" href="/sandbox">Sandbox</Link>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
