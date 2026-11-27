import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** The build id of the version the server is running now. */
export async function GET() {
  return NextResponse.json({ id: process.env.NEXT_PUBLIC_BUILD_ID ?? "" }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
