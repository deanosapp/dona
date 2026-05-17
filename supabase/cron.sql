-- Paste this after deploying the `reminders` Edge Function and setting REMINDER_WORKER_SECRET.
-- Replace SUPABASE_URL with your actual Supabase URL
-- Replace REMINDER_WORKER_SECRET_HERE with the value from your environment variables
select cron.schedule(
  'dona-reminders-every-minute',
  '* * * * *',
  $$
  select
    net.http_post(
      url := 'SUPABASE_URL/functions/v1/reminders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-dona-worker-secret', 'REMINDER_WORKER_SECRET_HERE'
      ),
      body := '{}'::jsonb
    );
  $$
);
