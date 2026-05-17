import { NextRequest, NextResponse } from "next/server";
import { getCurrentDonaUser } from "@/lib/session";
import { runDonaTool } from "@/lib/tools";

export async function POST(request: NextRequest) {
  const user = await getCurrentDonaUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const result = await runDonaTool(user.id, body.name, body.args ?? {});

  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
