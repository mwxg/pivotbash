import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  const pendingCookies: Parameters<SetAllCookies>[0] = [];
  const headers = new Headers();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookies, cacheHeaders) {
          // server components need the refreshed cookies on this request
          for (const { name, value } of cookies) {
            request.cookies.set(name, value);
          }

          // supabase sends cache headers only on the first cookie write
          pendingCookies.push(...cookies);
          for (const [name, value] of Object.entries(cacheHeaders)) {
            headers.set(name, value);
          }
        },
      },
    },
  );

  // refresh an existing session without requiring guests to sign in
  await supabase.auth.getClaims();

  const response = NextResponse.next({ request, headers });
  for (const { name, value, options } of pendingCookies) {
    response.cookies.set(name, value, options);
  }
  return response;
}
