import { NextRequest, NextResponse } from "next/server";
import { assistantInstructions, realtimeTools } from "@/lib/tool-definitions";
import { getCurrentDonaUser } from "@/lib/session";
import { getDeanTimezone, withTimezoneInstructions } from "@/lib/timezone";

export async function POST(request: NextRequest) {
  const user = await getCurrentDonaUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });
  }

  const sdp = await request.text();
  if (!sdp.trim()) {
    return NextResponse.json({ error: "Missing WebRTC offer SDP." }, { status: 400 });
  }
  const timezone = await getDeanTimezone();

  const formData = new FormData();
  formData.set("sdp", sdp);
  formData.set(
    "session",
    JSON.stringify({
      type: "realtime",
      model: process.env.OPENAI_REALTIME_MODEL ?? "gpt-realtime-2",
      instructions: withTimezoneInstructions(assistantInstructions, timezone),
      audio: {
        output: {
          voice: "marin",
        },
      },
      tools: realtimeTools,
      tool_choice: "auto",
    }),
  );

  const response = await fetch("https://api.openai.com/v1/realtime/calls", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: formData,
  });

  const answer = await response.text();
  if (!response.ok) {
    return NextResponse.json(
      { error: answer || "Failed to start Realtime voice call." },
      { status: response.status },
    );
  }

  return new NextResponse(answer, {
    headers: {
      "Content-Type": "application/sdp",
    },
  });
}
