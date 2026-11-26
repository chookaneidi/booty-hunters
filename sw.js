self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

function extractDateKey(payload) {
  if (payload && payload.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(payload.dateKey)) {
    return payload.dateKey;
  }
  const tagStr = (payload && payload.tag) ? String(payload.tag) : "";
  const match = tagStr.match(/(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

self.addEventListener("push", event => {
  let data = {
    title: "🏴‍☠️ Booty Hunters",
    body: "Ahoy! New crew activity awaits!",
    tag: "bh-push"
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch (e) {
      data.body = event.data.text() || data.body;
    }
  }

  const dateKey = extractDateKey(data);
  const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='22' fill='%2308434d'/%3E%3Ctext x='50' y='68' font-size='55' text-anchor='middle'%3E%F0%9F%8F%B4%E2%80%8D%E2%98%A0%EF%B8%8F%3C/text%3E%3C/svg%3E";

  event.waitUntil(
    self.registration.showNotification(data.title || "🏴‍☠️ Booty Hunters", {
      body: data.body || "",
      icon: icon,
      badge: icon,
      tag: data.tag || `bh-${Date.now()}`,
      renotify: true,
      data: { dateKey: dateKey }
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const notifData = event.notification.data || {};
  const tagMatch = (event.notification.tag || "").match(/(\d{4}-\d{2}-\d{2})/);
  const dateKey = notifData.dateKey || (tagMatch ? tagMatch[1] : null);
  const targetUrl = dateKey
    ? new URL(`./?date=${encodeURIComponent(dateKey)}`, self.registration.scope).href
    : self.registration.scope;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if (client.url.startsWith(self.registration.scope) && "focus" in client) {
          if (dateKey) {
            client.postMessage({ type: "OPEN_HUNT_DATE", dateKey: dateKey });
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
