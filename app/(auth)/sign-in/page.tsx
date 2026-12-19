import AuthForm from "@/features/auth/AuthForm";

export const metadata = { title: "Sign In | PivotBash" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  return (
    <>
      {(await searchParams).reset === "success" && (
        <p role="status" className="mb-5 text-center text-sm text-accent">
          Password updated. Sign in with your new password.
        </p>
      )}
      <AuthForm mode="sign-in" />
    </>
  );
}
