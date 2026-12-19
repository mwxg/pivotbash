import AuthForm from "@/features/auth/AuthForm";

export const metadata = { title: "Create Account | PivotBash" };

export default function SignUpPage() {
  return <AuthForm mode="sign-up" />;
}
