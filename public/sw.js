self.addEventListener("push", (event) => {
  const payload = event.data
    ? event.data.json()
    : {
        title: "Dona",
        body: "You have a reminder.",
        url: "/",
      };

  event.waitUntil(
    self.registration.showNotification(payload.title || "Dona", {
      body: payload.body || "You have a reminder.",
      icon: "/icon.svg",
      badge: "/icon.svg",
      data: {
        url: payload.url || "/",
      },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(url);
      }
    }),
  );
});
