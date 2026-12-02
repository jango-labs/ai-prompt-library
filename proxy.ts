import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Guards the API against other websites talking to this app through your browser.
// 1. Host must be this Mac (localhost) or your Tailscale private network (*.ts.net / 100.x.x.x).
//    Extra hosts can be allowed with ALLOWED_HOSTS="a.example,b.example" (comma-separated).
// 2. Any request that changes data must come from this app's own pages (Origin matches Host).
const EXTRA = (process.env.ALLOWED_HOSTS ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);

function hostAllowed(hostHeader: string): boolean {
  const host = hostHeader.toLowerCase().replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
  return (
    host === "localhost" || host === "127.0.0.1" || host === "::1" ||
    host.endsWith(".ts.net") || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.\d+$/.test(host) ||
    EXTRA.includes(host)
  );
}

export function proxy(req: NextRequest) {
  const host = req.headers.get("host") ?? "";
  if (!hostAllowed(host)) return NextResponse.json({ error: "Host not allowed" }, { status: 403 });
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.headers.get("origin");
    if (!origin) return NextResponse.json({ error: "Missing Origin" }, { status: 403 });
    let originHost = "";
    try { originHost = new URL(origin).host; } catch { /* invalid */ }
    if (originHost !== host) return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
