import { decryptMemory, encryptMemory } from "@/lib/crypto";
import { createServiceSupabase } from "@/lib/supabase-server";
import type { CalendarEvent, ContextNote, Todo, ToolResult } from "@/lib/types";

type Args = Record<string, unknown>;

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function iso(value: unknown) {
  const raw = text(value);
  if (!raw) return undefined;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function compactUpdate(input: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  );
}

function startOfDay(dateLike?: string) {
  const date = dateLike ? new Date(dateLike) : new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfDay(dateLike?: string) {
  const date = startOfDay(dateLike);
  date.setDate(date.getDate() + 1);
  return date;
}

export async function runDonaTool(
  userId: string,
  name: string,
  args: Args = {},
): Promise<ToolResult> {
  const supabase = createServiceSupabase();

  try {
    if (name === "list_calendar_events") {
      const start = iso(args.start) ?? startOfDay().toISOString();
      const end = iso(args.end) ?? endOfDay().toISOString();
      const { data, error } = await supabase
        .from("calendar_events")
        .select("*")
        .eq("user_id", userId)
        .gte("starts_at", start)
        .lt("starts_at", end)
        .order("starts_at", { ascending: true });

      if (error) throw error;
      return { ok: true, data: (data ?? []) as CalendarEvent[] };
    }

    if (name === "create_calendar_event") {
      const title = text(args.title);
      const startsAt = iso(args.starts_at);
      if (!title || !startsAt) {
        return { ok: false, error: "Calendar events need a title and valid starts_at datetime." };
      }

      const { data, error } = await supabase
        .from("calendar_events")
        .insert({
          user_id: userId,
          title,
          starts_at: startsAt,
          ends_at: iso(args.ends_at) ?? null,
          recurrence: text(args.recurrence) ?? "none",
          notes: text(args.notes) ?? null,
        })
        .select("*")
        .single();

      if (error) throw error;
      return { ok: true, data };
    }

    if (name === "update_calendar_event") {
      const id = text(args.id);
      if (!id) return { ok: false, error: "Missing calendar event id." };

      const updates = compactUpdate({
        title: text(args.title),
        starts_at: iso(args.starts_at),
        ends_at: args.ends_at === null ? null : iso(args.ends_at),
        recurrence: text(args.recurrence),
        notes: args.notes === null ? null : text(args.notes),
        updated_at: new Date().toISOString(),
      });

      const { data, error } = await supabase
        .from("calendar_events")
        .update(updates)
        .eq("user_id", userId)
        .eq("id", id)
        .select("*")
        .single();

      if (error) throw error;
      return { ok: true, data };
    }

    if (name === "delete_calendar_event") {
      const id = text(args.id);
      if (!id) return { ok: false, error: "Missing calendar event id." };
      const { error } = await supabase
        .from("calendar_events")
        .delete()
        .eq("user_id", userId)
        .eq("id", id);

      if (error) throw error;
      return { ok: true, data: { id } };
    }

    if (name === "list_todos") {
      let query = supabase
        .from("todos")
        .select("*")
        .eq("user_id", userId)
        .order("completed_at", { ascending: true, nullsFirst: true })
        .order("reminder_at", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (args.include_completed !== true) {
        query = query.is("completed_at", null);
      }

      const { data, error } = await query;
      if (error) throw error;
      return { ok: true, data: (data ?? []) as Todo[] };
    }

    if (name === "create_todo") {
      const title = text(args.title);
      if (!title) return { ok: false, error: "To-dos need a title." };

      const { data, error } = await supabase
        .from("todos")
        .insert({
          user_id: userId,
          title,
          reminder_at: iso(args.reminder_at) ?? null,
        })
        .select("*")
        .single();

      if (error) throw error;
      return { ok: true, data };
    }

    if (name === "update_todo") {
      const id = text(args.id);
      if (!id) return { ok: false, error: "Missing to-do id." };

      const updates = compactUpdate({
        title: text(args.title),
        reminder_at: args.reminder_at === null ? null : iso(args.reminder_at),
        completed_at:
          typeof args.completed === "boolean"
            ? args.completed
              ? new Date().toISOString()
              : null
            : undefined,
        updated_at: new Date().toISOString(),
      });

      const { data, error } = await supabase
        .from("todos")
        .update(updates)
        .eq("user_id", userId)
        .eq("id", id)
        .select("*")
        .single();

      if (error) throw error;
      return { ok: true, data };
    }

    if (name === "delete_todo") {
      const id = text(args.id);
      if (!id) return { ok: false, error: "Missing to-do id." };
      const { error } = await supabase.from("todos").delete().eq("user_id", userId).eq("id", id);
      if (error) throw error;
      return { ok: true, data: { id } };
    }

    if (name === "remember_context") {
      const body = text(args.body);
      const searchSummary = text(args.search_summary) ?? body?.slice(0, 140);
      if (!body || !searchSummary) {
        return { ok: false, error: "Context memories need a body and search summary." };
      }

      const { data, error } = await supabase
        .from("context_notes")
        .insert({
          user_id: userId,
          encrypted_body: encryptMemory(body),
          search_summary: searchSummary,
        })
        .select("id, search_summary, created_at, updated_at")
        .single();

      if (error) throw error;
      return { ok: true, data };
    }

    if (name === "search_context") {
      const query = text(args.query);
      let request = supabase
        .from("context_notes")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(12);

      if (query) request = request.ilike("search_summary", `%${query}%`);
      const { data, error } = await request;
      if (error) throw error;

      const notes: ContextNote[] = (data ?? []).map((note) => ({
        id: note.id,
        search_summary: note.search_summary,
        body: decryptMemory(note.encrypted_body),
        created_at: note.created_at,
        updated_at: note.updated_at,
      }));

      return { ok: true, data: notes };
    }

    if (name === "update_context") {
      const id = text(args.id);
      if (!id) return { ok: false, error: "Missing context note id." };

      const updates = compactUpdate({
        encrypted_body: text(args.body) ? encryptMemory(text(args.body)!) : undefined,
        search_summary: text(args.search_summary),
        updated_at: new Date().toISOString(),
      });

      const { data, error } = await supabase
        .from("context_notes")
        .update(updates)
        .eq("user_id", userId)
        .eq("id", id)
        .select("id, search_summary, created_at, updated_at")
        .single();

      if (error) throw error;
      return { ok: true, data };
    }

    if (name === "delete_context") {
      const id = text(args.id);
      if (!id) return { ok: false, error: "Missing context note id." };
      const { error } = await supabase
        .from("context_notes")
        .delete()
        .eq("user_id", userId)
        .eq("id", id);

      if (error) throw error;
      return { ok: true, data: { id } };
    }

    if (name === "daily_briefing") {
      const start = startOfDay(text(args.date)).toISOString();
      const end = endOfDay(text(args.date)).toISOString();
      const [events, todos] = await Promise.all([
        runDonaTool(userId, "list_calendar_events", { start, end }),
        runDonaTool(userId, "list_todos", { include_completed: false }),
      ]);

      const now = new Date().toISOString();
      const overdue = ((todos.data as Todo[] | undefined) ?? []).filter(
        (todo) => todo.reminder_at && todo.reminder_at < now,
      );

      return {
        ok: true,
        data: {
          date: start.slice(0, 10),
          events: events.data,
          todos: todos.data,
          overdue,
        },
      };
    }

    if (name === "save_push_subscription") {
      const endpoint = text(args.endpoint);
      const keys = args.keys as Record<string, unknown> | undefined;
      const p256dh = text(keys?.p256dh);
      const auth = text(keys?.auth);

      if (!endpoint || !p256dh || !auth) {
        return { ok: false, error: "Push subscription is missing endpoint or keys." };
      }

      const { data, error } = await supabase
        .from("push_subscriptions")
        .upsert(
          {
            user_id: userId,
            endpoint,
            p256dh,
            auth,
            user_agent: text(args.user_agent) ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "endpoint" },
        )
        .select("id, endpoint, created_at, updated_at")
        .single();

      if (error) throw error;
      return { ok: true, data };
    }

    return { ok: false, error: `Unknown Dona tool: ${name}` };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unexpected tool failure.",
    };
  }
}
