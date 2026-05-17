import { NextRequest, NextResponse } from "next/server";
import { assistantInstructions, realtimeTools } from "@/lib/tool-definitions";
import { getCurrentDonaUser } from "@/lib/session";
import { getDeanTimezone, withTimezoneInstructions } from "@/lib/timezone";
import { runDonaTool } from "@/lib/tools";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function toResponsesTools() {
  return realtimeTools.map((tool) => ({
    type: "function",
    name: tool.name,
    description: tool.description,
    parameters: tool.parameters,
  }));
}

function outputText(payload: unknown) {
  const response = payload as { output_text?: string; output?: Array<Record<string, unknown>> };
  if (response.output_text) return response.output_text;

  return (
    response.output
      ?.flatMap((item) => (Array.isArray(item.content) ? item.content : []))
      .map((content) =>
        typeof content === "object" &&
        content !== null &&
        "text" in content &&
        typeof content.text === "string"
          ? content.text
          : "",
      )
      .join("")
      .trim() ?? ""
  );
}

export async function POST(request: NextRequest) {
  const user = await getCurrentDonaUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });
  }

  const { messages = [] } = (await request.json().catch(() => ({}))) as {
    messages?: ChatMessage[];
  };
  const timezone = await getDeanTimezone();

  const input = [
    {
      role: "developer",
      content: withTimezoneInstructions(assistantInstructions, timezone),
    },
    ...messages.slice(-12).map((message) => ({
      role: message.role,
      content: message.content,
    })),
  ];

  const model = process.env.OPENAI_CHAT_MODEL ?? "gpt-5.2";
  let response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      input,
      tools: toResponsesTools(),
      tool_choice: "auto",
    }),
  });

  let payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    return NextResponse.json(
      { error: payload?.error?.message ?? "OpenAI chat request failed.", detail: payload },
      { status: response.status },
    );
  }

  const toolCalls = ((payload as { output?: Array<Record<string, unknown>> }).output ?? []).filter(
    (item) => item.type === "function_call",
  );

  if (toolCalls.length > 0) {
    const toolOutputs = await Promise.all(
      toolCalls.map(async (call) => {
        const name = typeof call.name === "string" ? call.name : "";
        const args =
          typeof call.arguments === "string" && call.arguments
            ? JSON.parse(call.arguments)
            : {};
        const result = await runDonaTool(user.id, name, args);

        return {
          type: "function_call_output",
          call_id: call.call_id,
          output: JSON.stringify(result),
        };
      }),
    );

    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        previous_response_id: payload.id,
        input: toolOutputs,
      }),
    });

    payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return NextResponse.json(
        { error: payload?.error?.message ?? "OpenAI tool follow-up failed.", detail: payload },
        { status: response.status },
      );
    }
  }

  return NextResponse.json({
    message: outputText(payload) || "Done.",
  });
}
