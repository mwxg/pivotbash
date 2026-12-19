import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import { getAccount } from "@/features/auth/getAccount";

export default async function MainLayout({ children }: { children: ReactNode }) {
  const account = await getAccount();
  return (
    <div className="grid h-dvh grid-rows-[auto_minmax(0,1fr)]">
      <Navbar account={account ? { name: account.displayName || account.username } : null} />
      <main className="min-w-0">{children}</main>
    </div>
  );
}
