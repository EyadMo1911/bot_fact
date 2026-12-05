import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);

  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const next = requestUrl.searchParams.get("next") || "/update-password";

  const safeNext =
    next.startsWith("/") && !next.startsWith("//")
      ? next
      : "/update-password";

  if (!tokenHash || type !== "recovery") {
    return NextResponse.redirect(
      new URL("/forgot-password?error=invalid_link", requestUrl.origin)
    );
  }

  const cookieStore = await cookies();

  const response = NextResponse.redirect(
    new URL(safeNext, requestUrl.origin)
  );

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
            response.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: "recovery",
  });

  if (error) {
    return NextResponse.redirect(
      new URL("/forgot-password?error=invalid_link", requestUrl.origin)
    );
  }

  return response;
}