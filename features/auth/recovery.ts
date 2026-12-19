"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requestReset(
  _previous: { email: string; error: string; sent: boolean },
  form: FormData,
) {
  const address = form.get("email");
  const email = typeof address === "string" ? address.trim() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { email, error: "Enter a valid email address.", sent: false };
  }

  // Use a trusted origin instead of a caller-supplied Host header.
  const origin = process.env.APP_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");
  if (!origin) {
    return { email, error: "Password recovery is unavailable.", sent: false };
  }
  const supabase = await createClient("recovery");
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: new URL("/auth/callback", origin).href,
  });
  if (error && error.code !== "user_not_found") {
    const message = error.status === 429
      ? "Too many requests. Please wait before trying again."
      : "Unable to send a reset link. Please try again later.";
    return { email, error: message, sent: false };
  }
  return { email, error: "", sent: true };
}

export async function resetPassword(_previous: string, form: FormData) {
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 6) {
    return "Use at least 6 characters for your password.";
  }
  if (password !== form.get("confirmPassword")) return "Passwords do not match.";

  const supabase = await createClient("recovery");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/forgot-password?expired=1");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return "Choose a different password.";
    if (error.code === "weak_password") return "Choose a stronger password.";
    if (error.status === 401) redirect("/forgot-password?expired=1");
    return "Unable to reset your password. Please try again.";
  }
  await supabase.auth.signOut({ scope: "local" });
  redirect("/sign-in?reset=success");
}
