import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/features/auth/RecoveryForms";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Reset Password | PivotBash" };

export default async function ResetPasswordPage() {
  const supabase = await createClient("recovery");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/forgot-password?expired=1");
  return <ResetPasswordForm />;
}
