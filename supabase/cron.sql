-- Paste this after deploying the `reminders` Edge Function and setting REMINDER_WORKER_SECRET.
select cron.schedule(
  'dona-reminders-every-minute',
  '* * * * *',
  $$
  select
    net.http_post(
      url := 'https://oexiylvmvyosvwykbdqx.supabase.co/functions/v1/reminders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-dona-worker-secret', 'zBaE9MkF40Lrjw3XYcj6MgowueQRgvhWcOmCBxqey9g'
      ),
      body := '{}'::jsonb
    );
  $$
);
