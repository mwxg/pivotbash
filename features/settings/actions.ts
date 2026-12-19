"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveDisplayName(form: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const value = form.get("displayName");
  const name = typeof value === "string" ? value.trim() : "";
  if (typeof value !== "string" || Array.from(name).length > 30) {
    return { name, error: "Use up to 30 characters.", saved: false };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: name || null })
    .eq("id", user.id)
    .select("id")
    .single();

  if (error) {
    return { name, error: "Unable to save your display name. Try again.", saved: false };
  }

  revalidatePath("/(main)", "layout");
  return { name, error: "", saved: true };
}
