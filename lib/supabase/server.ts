import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient(mode: "default" | "recovery" = "default") {
  const cookieStore = await cookies();
  const recovery = mode === "recovery";

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      // A reset link must not replace the visitor's normal login session.
      cookieOptions: recovery
        ? { name: "pivotbash-recovery", httpOnly: true, secure: process.env.NODE_ENV === "production" }
        : undefined,
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              if (recovery && options.maxAge) {
                const lifetime = name.includes("code-verifier") ? 3600 : 900;
                cookieStore.set(name, value, { ...options, maxAge: lifetime });
              } else {
                cookieStore.set(name, value, options);
              }
            }
          } catch (error) {
            if (recovery) throw error;
            // server components cannot write cookies
            // proxy will handle session refresh
          }
        },
      },
    },
  );
}
