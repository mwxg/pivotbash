"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "PivotBash" },
  { href: "/ranked", label: "Ranked" },
  { href: "/solo", label: "Solo" },
  { href: "/sandbox", label: "Sandbox" },
];

export default function MainLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <>
      <nav
        aria-label="Main"
        className="flex justify-center border-b border-divider text-sm font-medium text-navigation sm:text-base"
      >
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className="border-b-2 border-transparent px-2.5 py-4 hover:bg-nav-highlight aria-[current=page]:border-accent aria-[current=page]:bg-nav-highlight sm:px-5"
          >
            {label}
          </Link>
        ))}
      </nav>
      <main>{children}</main>
    </>
  );
}
