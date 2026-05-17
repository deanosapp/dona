import { NextResponse } from "next/server";
import { clearDonaSession } from "@/lib/session";

export async function POST() {
  await clearDonaSession();
  return NextResponse.json({ ok: true });
}
