"use client";

import { Bell, BellOff } from "lucide-react";
import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}

export function PushManager() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const isSupported =
      "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

    if (isSupported) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    window.setTimeout(() => {
      setSupported(isSupported);
      setEnabled(isSupported && Notification.permission === "granted");
    }, 0);
  }, []);

  async function enableNotifications() {
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setEnabled(false);
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
          ),
        }));

      await fetch("/api/tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "save_push_subscription",
          args: subscription.toJSON(),
        }),
      });
      setEnabled(true);
    } finally {
      setBusy(false);
    }
  }

  if (!supported) {
    return (
      <div className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-xs text-stone-400">
        <BellOff className="size-4" />
        Push unavailable
      </div>
    );
  }

  return (
    <button
      onClick={enableNotifications}
      disabled={busy || enabled}
      className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-2 text-xs text-stone-100 disabled:opacity-70"
    >
      <Bell className="size-4 text-[#ff6b70]" />
      {enabled ? "Notifications on" : busy ? "Enabling" : "Enable reminders"}
    </button>
  );
}
