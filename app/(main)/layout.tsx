import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import { getAccount } from "@/features/auth/getAccount";

export default async function MainLayout({ children }: { children: ReactNode }) {
  const account = await getAccount();
  return (
    <>
      <Navbar account={account ? { name: account.displayName || account.username } : null} />
      <main>{children}</main>
    </>
  );
}
