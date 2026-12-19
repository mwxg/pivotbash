"use client";

import AccountMenu from "@/features/auth/AccountMenu";
import { BookBookmark, House, MoundShovel, SquareArrowRightEnter, Trophy, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "PivotBash", icon: House },
  { href: "/ranked", label: "Ranked", icon: Trophy },
  { href: "/solo", label: "Solo", icon: BookBookmark },
  { href: "/sandbox", label: "Sandbox", icon: MoundShovel },
];

const itemStyle =
  "flex items-center gap-1.5 border-b-2 border-transparent px-2 py-4 hover:bg-nav-highlight aria-[current=page]:border-accent sm:px-5";

type NavbarProps = {
  account: { name: string | null } | null;
};

export default function Navbar({ account }: NavbarProps) {
  const pathname = usePathname();
  const AccountIcon = account ? User : SquareArrowRightEnter;

  return (
    <nav
      aria-label="Main"
      className="flex flex-wrap justify-center border-b border-divider text-sm font-medium text-navigation sm:text-base"
    >
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={itemStyle}
        >
          <Icon size={18} aria-hidden />
          {label}
        </Link>
      ))}
      {account?.name ? (
        <AccountMenu name={account.name} className={itemStyle} />
      ) : (
        <Link href={account ? "/sign-up" : "/sign-in"} className={itemStyle}>
          <AccountIcon size={18} aria-hidden />
          {account ? "Finish registration" : "Sign in"}
        </Link>
      )}
    </nav>
  );
}
