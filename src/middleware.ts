import { NextResponse, type NextRequest } from "next/server";


export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = Boolean(req.cookies.get("gpg_session")?.value);

  // Fast redirect for signed-out visitors. Real authorisation happens on the
  // server in every page and action (requireAdmin).
  // Only the admin needs signing in; customers check out as guests.
  const protectedPath = pathname.startsWith("/admin");
  if (protectedPath && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/account/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  const res = NextResponse.next();
  // Remember the visitor's country (from the host's geo header) to suggest a currency.
  if (!req.cookies.get("gpg_country")) {
    const country = req.headers.get("x-vercel-ip-country") || req.headers.get("cf-ipcountry");
    if (country && /^[A-Z]{2}$/.test(country)) {
      res.cookies.set("gpg_country", country, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
    }
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/|api/|images/|media/|uploads/|favicon|icon|apple-icon|og\.jpg|robots\.txt|sitemap\.xml).*)"],
};
