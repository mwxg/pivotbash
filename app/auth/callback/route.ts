import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  if (!code || params.has("error")) redirect("/forgot-password?expired=1");

  const supabase = await createClient("recovery");
  const flowId = params.get("sb_flow_id");
  const { data, error } = await supabase.auth.exchangeCodeForSession(
    code,
    flowId ? { flowId } : undefined,
  );
  if (error || !("redirectType" in data) || data.redirectType !== "recovery") {
    if (data.session) await supabase.auth.signOut({ scope: "local" });
    redirect("/forgot-password?expired=1");
  }
  redirect("/reset-password");
}
