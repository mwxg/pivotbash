import type { ReactNode } from "react";
import Link from "next/link";
import { Fira_Code, Fira_Sans } from "next/font/google";
import "./global.css";

const firaSans = Fira_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fira-sans",
});

const firaCode = Fira_Code({
  subsets: ["latin"],
  variable: "--font-fira-code",
});

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${firaSans.variable} ${firaCode.variable}`}>
      <body className="bg-page font-sans text-foreground">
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
      </body>
    </html>
  );
}
