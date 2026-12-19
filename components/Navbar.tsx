"use client";

import AccountMenu from "@/features/auth/AccountMenu";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "PivotBash" },
  { href: "/ranked", label: "Ranked" },
  { href: "/solo", label: "Solo" },
  { href: "/sandbox", label: "Sandbox" },
];

const itemStyle =
  "border-b-2 border-transparent px-2 py-4 hover:bg-nav-highlight aria-[current=page]:border-accent sm:px-5";

type NavbarProps = {
  account: { username: string | null } | null;
};

export default function Navbar({ account }: NavbarProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="flex flex-wrap justify-center border-b border-divider text-sm font-medium text-navigation sm:text-base"
    >
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={itemStyle}
        >
          {label}
        </Link>
      ))}
      {account?.username ? (
        <AccountMenu username={account.username} className={itemStyle} />
      ) : (
        <Link href={account ? "/sign-up" : "/sign-in"} className={itemStyle}>
          {account ? "Finish registration" : "Sign in"}
        </Link>
      )}
    </nav>
  );
}
