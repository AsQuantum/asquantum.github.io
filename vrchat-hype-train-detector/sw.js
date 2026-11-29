// Ordinary browser notifications only; no background scanning or Web Push.
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = event.notification.data?.url;
  if (typeof url === "string" && url.startsWith("https://vrchat.com/home/launch?")) {
    event.waitUntil(clients.openWindow(url));
  }
});
