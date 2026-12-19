import { redirect } from "next/navigation";
import AuthForm, { UsernameForm } from "@/features/auth/AuthForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Create Account | PivotBash" };

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ confirmation?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user?.email_confirmed_at) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();
    if (error) return <p role="alert">Unable to load your profile. Please reload.</p>;
    if (data) redirect("/");
    return <UsernameForm />;
  }

  if ((await searchParams).confirmation === "invalid") {
    return <AuthForm mode="sign-up" invalidConfirmation />;
  }
  return <AuthForm mode="sign-up" />;
}
