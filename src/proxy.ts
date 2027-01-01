import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { crawlerName } from "@/lib/analytics/device";
import { saveBatch } from "@/lib/analytics/save";

/**
 * AI crawlers and search bots usually do not run JavaScript, so the browser tracker never sees them.
 * This records their page requests on the server. People are passed straight through and not recorded here.
 */
export function proxy(req: NextRequest, event: NextFetchEvent) {
  const ua = req.headers.get("user-agent") ?? "";
  const bot = crawlerName(ua);
  if (bot && req.method === "GET") {
    event.waitUntil(
      saveBatch(req.headers, `bot:${bot.name}`, ua.slice(0, 300), [
        { t: Date.now(), type: "visit", path: req.nextUrl.pathname.slice(0, 120), label: "" },
      ]),
    );
  }
  return NextResponse.next();
}

export const config = {
  // Pages only: skip the API, the Control Center, Next.js files and anything with a file extension.
  matcher: ["/((?!api|_next|control-center|.*\\..*).*)"],
};
