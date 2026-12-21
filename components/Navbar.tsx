"use client";

import AccountMenu from "@/features/auth/AccountMenu";
import { BookBookmark, House, MoundShovel, SquareArrowRightEnter, Trophy, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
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
      className="grid grid-cols-[auto_1fr] border-b border-divider text-sm font-medium text-navigation sm:text-base md:grid-cols-[1fr_auto_1fr]"
    >
      <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className={`${itemStyle} justify-self-start`}>
        <House size={18} aria-hidden />
        PivotBash
      </Link>
      <div className="col-span-full row-start-2 flex flex-wrap justify-center md:col-span-1 md:row-start-1 md:col-start-2">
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
      </div>
      <div className="flex min-w-0 justify-end">
        {account?.name ? (
          <AccountMenu name={account.name} className={itemStyle} />
        ) : (
          <Link href={account ? "/sign-up" : "/sign-in"} className={itemStyle}>
            <AccountIcon size={18} aria-hidden />
            {account ? "Finish registration" : "Sign in"}
          </Link>
        )}
      </div>
    </nav>
  );
}
