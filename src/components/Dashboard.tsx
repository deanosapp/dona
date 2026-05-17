"use client";

import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MessageCircle,
  Mic,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { IconButton } from "@/components/IconButton";
import { PushManager } from "@/components/PushManager";
import type { CalendarEvent, Todo } from "@/lib/types";

function dayBounds(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

function displayTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

async function callTool(name: string, args: Record<string, unknown> = {}) {
  const response = await fetch("/api/tools", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, args }),
  });
  const body = await response.json();
  if (!response.ok || !body.ok) throw new Error(body.error ?? "Dona tool failed.");
  return body.data;
}

export function Dashboard() {
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [timezone, setTimezone] = useState("America/New_York");
  const [nowMs, setNowMs] = useState(0);

  const dayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        month: "short",
        day: "numeric",
      }).format(selectedDay),
    [selectedDay],
  );

  const nextEvent = useMemo(() => {
    if (!nowMs) return events[0];
    return events.find((event) => new Date(event.starts_at).getTime() >= nowMs) ?? events[0];
  }, [events, nowMs]);

  const overdueTodos = useMemo(
    () =>
      todos.filter(
        (todo) => todo.reminder_at && new Date(todo.reminder_at).getTime() < nowMs,
      ),
    [nowMs, todos],
  );

  const quickPrompts = [
    "Give me my daily briefing and tell me what matters most.",
    "Plan my next three hours around my calendar and to-dos.",
    "Add a to-do to follow up on the most important unfinished thing today.",
    "What should I do next?",
  ];

  useEffect(() => {
    window.setTimeout(() => {
      setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York");
      setNowMs(Date.now());
    }, 0);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const { start, end } = dayBounds(selectedDay);

    Promise.all([
      callTool("list_calendar_events", { start, end }),
      callTool("list_todos", { include_completed: false }),
    ])
      .then(([nextEvents, nextTodos]) => {
        if (cancelled) return;
        setEvents(nextEvents ?? []);
        setTodos(nextTodos ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDay]);

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-5">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(239,63,69,0.24),transparent_34%),radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.10),transparent_25%)]" />
      <div className="relative mx-auto flex min-h-[calc(100vh-40px)] w-full max-w-md flex-col gap-5">
        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-stone-400">Good day, Dean</p>
            <h1 className="text-3xl font-semibold tracking-normal">Dona</h1>
          </div>
          <div className="flex items-center gap-2">
            <IconButton label="Open voice" href="/voice" icon={Mic} variant="primary" />
            <IconButton label="Open chat" href="/chat" icon={MessageCircle} />
          </div>
        </header>

        <section className="glass rounded-[28px] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm text-[#ff7a7f]">
                <Sparkles className="size-4" />
                Command center
              </div>
              <h2 className="mt-1 text-xl font-semibold">Ask once. Dona handles it.</h2>
              <p className="mt-1 text-sm text-stone-400">
                Timezone set to {timezone}. Calendar and reminders are managed through AI.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3 py-2 text-center">
              <p className="text-xl font-semibold">{todos.length}</p>
              <p className="text-[11px] text-stone-400">open</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {quickPrompts.map((prompt) => (
              <Link
                key={prompt}
                href={`/chat?prompt=${encodeURIComponent(prompt)}`}
                className="rounded-2xl border border-white/10 bg-white/8 p-3 text-sm text-stone-100 transition active:scale-[0.98]"
              >
                {prompt}
              </Link>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3">
          <div className="glass rounded-[24px] p-4">
            <div className="mb-3 flex items-center gap-2 text-sm text-[#ff7a7f]">
              <Clock3 className="size-4" />
              Next up
            </div>
            {nextEvent ? (
              <>
                <p className="text-sm text-stone-400">{displayTime(nextEvent.starts_at)}</p>
                <h3 className="mt-1 line-clamp-2 font-medium">{nextEvent.title}</h3>
              </>
            ) : (
              <p className="text-sm text-stone-400">No more events today.</p>
            )}
          </div>
          <Link
            href="/voice"
            className="glass rounded-[24px] p-4 transition active:scale-[0.98]"
          >
            <div className="mb-3 flex items-center justify-between text-sm text-[#ff7a7f]">
              <span>Voice</span>
              <ArrowRight className="size-4" />
            </div>
            <h3 className="text-lg font-semibold">Talk to Dona</h3>
            <p className="mt-1 text-sm text-stone-400">Starts automatically.</p>
          </Link>
        </section>

        <section className="glass rounded-[28px] p-4">
          <div className="mb-4 flex items-center justify-between">
            <button
              className="grid size-10 place-items-center rounded-full bg-white/10"
              aria-label="Previous day"
              onClick={() => {
                setLoading(true);
                setSelectedDay((day) => new Date(day.getTime() - 86_400_000));
              }}
            >
              <ChevronLeft className="size-5" />
            </button>
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 text-sm text-[#ff7a7f]">
                <CalendarDays className="size-4" />
                Daily view
              </div>
              <h2 className="text-lg font-semibold">{dayLabel}</h2>
            </div>
            <button
              className="grid size-10 place-items-center rounded-full bg-white/10"
              aria-label="Next day"
              onClick={() => {
                setLoading(true);
                setSelectedDay((day) => new Date(day.getTime() + 86_400_000));
              }}
            >
              <ChevronRight className="size-5" />
            </button>
          </div>

          <div className="space-y-3">
            {loading ? (
              <p className="rounded-2xl bg-white/5 p-4 text-sm text-stone-400">Loading the day...</p>
            ) : events.length ? (
              events.map((event) => (
                <div key={event.id} className="rounded-2xl border border-white/10 bg-black/18 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-[#ff9a9d]">{displayTime(event.starts_at)}</p>
                      <h3 className="font-medium">{event.title}</h3>
                      {event.notes ? <p className="mt-1 text-sm text-stone-400">{event.notes}</p> : null}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-2xl bg-white/5 p-4 text-sm text-stone-400">
                No events scheduled for this day.
              </p>
            )}
          </div>
        </section>

        <section className="glass rounded-[28px] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">To-do list</h2>
              {overdueTodos.length ? (
                <p className="text-xs text-[#ff8d91]">{overdueTodos.length} overdue</p>
              ) : null}
            </div>
            <PushManager />
          </div>
          <div className="space-y-2">
            {todos.length ? (
              todos.map((todo) => (
                <div key={todo.id} className="flex items-center gap-3 rounded-2xl bg-white/7 p-3">
                  <span className="size-2 shrink-0 rounded-full bg-[#ef3f45]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{todo.title}</p>
                    {todo.reminder_at ? (
                      <p className="text-xs text-stone-400">
                        Reminder {new Date(todo.reminder_at).toLocaleString()}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-2xl bg-white/5 p-4 text-sm text-stone-400">Nothing open right now.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
