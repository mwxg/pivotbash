import { ForgotPasswordForm } from "@/features/auth/RecoveryForms";

export const metadata = { title: "Forgot Password | PivotBash" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  return <ForgotPasswordForm expired={(await searchParams).expired === "1"} />;
}
