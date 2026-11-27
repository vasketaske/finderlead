import { NextResponse } from "next/server";
import { currentUser, toPublic } from "@/lib/auth";

export async function GET() {
  const u = await currentUser();
  return NextResponse.json({ user: u ? toPublic(u) : null });
}
