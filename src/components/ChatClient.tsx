"use client";

import { ArrowLeft, SendHorizonal } from "lucide-react";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export function ChatClient({ initialPrompt = "" }: { initialPrompt?: string }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "I'm here, Dean. Tell me what to handle.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const initialSentRef = useRef(false);

  const sendText = useCallback(async (text: string) => {
    if (!text || busy) return;

    const nextMessages = [...messages, { role: "user" as const, content: text }];
    setMessages(nextMessages);
    setDraft("");
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const body = await response.json();
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: response.ok ? body.message : body.error ?? "Something went wrong.",
        },
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }, [busy, messages]);

  async function send(event: FormEvent) {
    event.preventDefault();
    await sendText(draft.trim());
  }

  useEffect(() => {
    if (!initialPrompt || initialSentRef.current) return;
    initialSentRef.current = true;
    window.setTimeout(() => {
      sendText(initialPrompt).catch(() => undefined);
    }, 0);
  }, [initialPrompt, sendText]);

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden px-4 py-5">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_0%,rgba(239,63,69,0.24),transparent_35%)]" />
      <header className="relative mx-auto flex w-full max-w-md items-center justify-between">
        <Link className="grid size-11 place-items-center rounded-full bg-white/10" href="/" aria-label="Back">
          <ArrowLeft className="size-5" />
        </Link>
        <div className="text-center">
          <p className="text-xs text-[#ff8d91]">Text mode</p>
          <h1 className="text-xl font-semibold">Dona</h1>
        </div>
        <div className="size-11" />
      </header>

      <section className="relative mx-auto mt-5 flex w-full max-w-md flex-1 flex-col gap-3 overflow-y-auto pb-4">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={
              message.role === "user"
                ? "ml-auto max-w-[84%] rounded-[24px] rounded-br-md bg-[#ef3f45] px-4 py-3 text-sm text-white"
                : "glass mr-auto max-w-[84%] rounded-[24px] rounded-bl-md px-4 py-3 text-sm text-stone-100"
            }
          >
            {message.content}
          </div>
        ))}
        {busy ? (
          <div className="glass mr-auto rounded-[24px] rounded-bl-md px-4 py-3 text-sm text-stone-400">
            Dona is thinking...
          </div>
        ) : null}
      </section>

      <form
        onSubmit={send}
        className="glass relative mx-auto flex w-full max-w-md gap-2 rounded-[24px] p-2"
        suppressHydrationWarning
      >
        <input
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask Dona anything"
          className="min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-stone-500"
          suppressHydrationWarning
        />
        <button
          className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#ef3f45] text-white disabled:opacity-60"
          disabled={busy}
          aria-label="Send"
        >
          <SendHorizonal className="size-5" />
        </button>
      </form>
    </main>
  );
}
