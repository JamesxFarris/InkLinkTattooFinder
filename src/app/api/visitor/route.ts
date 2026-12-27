import { NextRequest, NextResponse } from "next/server";
import { shouldTrack } from "@/lib/request";

export const dynamic = "force-dynamic";

/** Tells the browser whether this visit should be counted in analytics. */
export function GET(req: NextRequest) {
  return NextResponse.json(
    { count: shouldTrack(req.headers) },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
