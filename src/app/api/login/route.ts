import { NextRequest, NextResponse } from "next/server";
import { createDonaSession, findSupabaseUserByEmail } from "@/lib/session";

export async function POST(request: NextRequest) {
  const { email } = (await request.json().catch(() => ({}))) as { email?: string };
  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }

  const user = await findSupabaseUserByEmail(email);
  if (!user) {
    return NextResponse.json(
      { error: "That email is not allowed into Dona." },
      { status: 403 },
    );
  }

  await createDonaSession(user.id, user.email);
  return NextResponse.json({ ok: true });
}
