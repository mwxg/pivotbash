"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function logOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) return "Unable to log out. Please try again.";
  redirect("/");
}

type AuthState = {
  email: string;
  error?: string;
  checkEmail?: boolean;
};

function authError(code?: string, status?: number) {
  if (status === 429) return "Too many attempts. Please try again later.";

  switch (code) {
    case "invalid_credentials":
      return "Incorrect email or password.";
    case "email_not_confirmed":
      return "Confirm your email before signing in.";
    case "email_address_invalid":
      return "Enter a valid email address.";
    case "weak_password":
      return "Choose a stronger password and try again.";
    case "signup_disabled":
      return "Registration is currently closed.";
    default:
      return "We couldn't complete your request. Please try again.";
  }
}

export async function authenticate(
  mode: "sign-in" | "sign-up",
  _previous: AuthState,
  form: FormData,
): Promise<AuthState> {
  const address = form.get("email");
  const email = typeof address === "string" ? address.trim() : "";
  const password = form.get("password");

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { email, error: "Enter a valid email address." };
  }
  if (typeof password !== "string" || !password) {
    return { email, error: "Enter your password." };
  }
  if (mode === "sign-up") {
    if (password.length < 6) {
      return { email, error: "Use at least 6 characters for your password." };
    }
    if (password !== form.get("confirmPassword")) {
      return { email, error: "Passwords do not match." };
    }
  }

  const supabase = await createClient();
  const { data, error } =
    mode === "sign-up"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

  // Avoid disclosing whether an email is already registered.
  if (
    mode === "sign-up" &&
    (error?.code === "user_already_exists" || error?.code === "email_exists")
  ) {
    return { email, checkEmail: true };
  }
  if (error) {
    return { email, error: authError(error.code, error.status) };
  }
  if (!data.session) {
    return { email, checkEmail: true };
  }

  const { data: profile, error: lookupError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", data.session.user.id)
    .maybeSingle();

  if (lookupError) return { email, error: "Couldn't load your profile. Try again." };
  redirect(profile ? "/" : "/sign-up");
}

export async function createProfile(
  _previous: { username: string; error?: string },
  form: FormData,
) {
  const value = form.get("username");
  const username = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return { username, error: "Use 3–20 letters, numbers or underscores." };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email_confirmed_at) redirect("/sign-in");

  // The database supplies the current user's ID and enforces uniqueness.
  const { error } = await supabase.from("profiles").insert({ username });
  if (error?.code === "23505") {
    return { username, error: "That username is taken. Try another." };
  }
  if (error) return { username, error: "Couldn't save your username. Try again." };
  redirect("/");
}
