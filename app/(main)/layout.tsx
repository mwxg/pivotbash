import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import { createClient } from "@/lib/supabase/server";

async function getAccount() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  return { username: error ? "Account" : data?.username ?? null };
}

export default async function MainLayout({ children }: { children: ReactNode }) {
  const account = await getAccount();
  return (
    <>
      <Navbar account={account} />
      <main>{children}</main>
    </>
  );
}
