import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

type PushSubscriptionRow = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

type Reminder = {
  user_id: string;
  source_type: "todo" | "calendar";
  source_id: string;
  notify_at: string;
  title: string;
  body: string;
  url: string;
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const workerSecret = Deno.env.get("REMINDER_WORKER_SECRET")!;
const vapidSubject = Deno.env.get("VAPID_SUBJECT")!;
const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY") ?? Deno.env.get("NEXT_PUBLIC_VAPID_PUBLIC_KEY")!;
const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY")!;

webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

Deno.serve(async (request) => {
  if (request.headers.get("x-dona-worker-secret") !== workerSecret) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const now = new Date();
  const windowEnd = new Date(now.getTime() + 60_000);
  const eventNotifyStart = new Date(now.getTime() + 15 * 60_000);
  const eventNotifyEnd = new Date(eventNotifyStart.getTime() + 60_000);

  const [todosResult, eventsResult] = await Promise.all([
    supabase
      .from("todos")
      .select("id,user_id,title,reminder_at")
      .is("completed_at", null)
      .gte("reminder_at", now.toISOString())
      .lt("reminder_at", windowEnd.toISOString()),
    supabase
      .from("calendar_events")
      .select("id,user_id,title,starts_at")
      .gte("starts_at", eventNotifyStart.toISOString())
      .lt("starts_at", eventNotifyEnd.toISOString()),
  ]);

  if (todosResult.error) throw todosResult.error;
  if (eventsResult.error) throw eventsResult.error;

  const reminders: Reminder[] = [
    ...(todosResult.data ?? []).map((todo) => ({
      user_id: todo.user_id,
      source_type: "todo" as const,
      source_id: todo.id,
      notify_at: todo.reminder_at,
      title: "Dona reminder",
      body: todo.title,
      url: "/",
    })),
    ...(eventsResult.data ?? []).map((event) => ({
      user_id: event.user_id,
      source_type: "calendar" as const,
      source_id: event.id,
      notify_at: new Date(new Date(event.starts_at).getTime() - 15 * 60_000).toISOString(),
      title: "Upcoming event",
      body: `${event.title} starts in 15 minutes.`,
      url: "/",
    })),
  ];

  let sent = 0;

  for (const reminder of reminders) {
    const delivery = await supabase
      .from("notification_deliveries")
      .insert({
        user_id: reminder.user_id,
        source_type: reminder.source_type,
        source_id: reminder.source_id,
        notify_at: reminder.notify_at,
      })
      .select("id")
      .single();

    if (delivery.error) continue;

    const { data: subscriptions } = await supabase
      .from("push_subscriptions")
      .select("endpoint,p256dh,auth")
      .eq("user_id", reminder.user_id);

    await Promise.all(
      ((subscriptions ?? []) as PushSubscriptionRow[]).map((subscription) =>
        webpush
          .sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.p256dh,
                auth: subscription.auth,
              },
            },
            JSON.stringify(reminder),
          )
          .then(() => {
            sent += 1;
          })
          .catch(() => undefined),
      ),
    );
  }

  return Response.json({ ok: true, reminders: reminders.length, sent });
});
