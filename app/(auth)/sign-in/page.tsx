import AuthForm from "@/features/auth/AuthForm";

export const metadata = { title: "Sign In | PivotBash" };

export default function SignInPage() {
  return <AuthForm mode="sign-in" />;
}
