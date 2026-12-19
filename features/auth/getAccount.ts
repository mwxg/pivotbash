import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// share the lookup between the main layout and settings within one request
export const getAccount = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("username, display_name")
    .eq("id", user.id)
    .maybeSingle();

  return {
    username: error ? "Account" : data?.username ?? null,
    displayName: data?.display_name ?? "",
    email: user.email,
    createdAt: user.created_at,
    profileError: Boolean(error),
  };
});
