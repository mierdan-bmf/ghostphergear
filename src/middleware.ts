import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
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
  matcher: ["/((?!_next/|api/|images/|media/|favicon|icon|apple-icon|og\\.jpg|robots\\.txt|sitemap\\.xml).*)"],
};
