import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, adminSecret, verifySession } from "@/server/admin/session-token";

/** Barra o /admin sem sessão válida (as páginas e actions checam de novo). */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  const ok = await verifySession(
    adminSecret(process.env),
    request.cookies.get(ADMIN_COOKIE)?.value,
  );
  if (ok) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
