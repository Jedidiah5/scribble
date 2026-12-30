import { type NextRequest, NextResponse } from "next/server";
import { isAuthEntryPath, isProtectedPath } from "@/lib/auth/routes";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { user, checked, supabaseResponse } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // A slow answer is not "signed out". The app preloads each tab and remembers
  // where it leads, so one wrong redirect here leaves that tab stuck. Every
  // protected page checks again before it shows anything personal.
  if (!checked) return supabaseResponse;

  if (isProtectedPath(pathname) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && isAuthEntryPath(pathname)) {
    const todayUrl = request.nextUrl.clone();
    todayUrl.pathname = "/today";
    todayUrl.search = "";
    return NextResponse.redirect(todayUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons/|sw.js|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
