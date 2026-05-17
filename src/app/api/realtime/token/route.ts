import { NextResponse } from "next/server";
import { assistantInstructions, realtimeTools } from "@/lib/tool-definitions";
import { getCurrentDonaUser } from "@/lib/session";

export async function POST() {
  const user = await getCurrentDonaUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });
  }

  const model = process.env.OPENAI_REALTIME_MODEL ?? "gpt-realtime-2";
  const response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      session: {
        type: "realtime",
        model,
        instructions: assistantInstructions,
        audio: {
          output: {
            voice: "marin",
          },
        },
        tools: realtimeTools,
        tool_choice: "auto",
      },
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return NextResponse.json(
      { error: data?.error?.message ?? "Failed to create Realtime client secret.", detail: data },
      { status: response.status },
    );
  }

  return NextResponse.json(data);
}
