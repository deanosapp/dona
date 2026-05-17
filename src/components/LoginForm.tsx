"use client";

import { FormEvent, useState } from "react";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Sign in failed.");

      window.location.href = "/";
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Dona could not check that email. Check your environment variables.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_10%,rgba(239,63,69,0.28),transparent_34%)]" />
      <form
        onSubmit={submit}
        className="glass relative w-full max-w-sm rounded-[28px] p-6"
        suppressHydrationWarning
      >
        <p className="text-sm text-[#ff8d91]">Private access</p>
        <h1 className="mt-1 text-3xl font-semibold">Sign in to Dona</h1>
        <p className="mt-2 text-sm text-stone-400">
          Enter an email that already exists in your Supabase users list.
        </p>
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          required
          placeholder="Allowed email"
          className="mt-6 w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 outline-none placeholder:text-stone-500"
          suppressHydrationWarning
        />
        <button
          disabled={busy}
          className="mt-4 w-full rounded-2xl bg-[#ef3f45] px-4 py-3 font-medium text-white disabled:opacity-70"
        >
          {busy ? "Checking email" : "Enter Dona"}
        </button>
        {message ? <p className="mt-4 text-sm text-stone-300">{message}</p> : null}
      </form>
    </main>
  );
}
