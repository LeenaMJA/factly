// Shared, immutable brand assets only. Never cache an account or a social response.
const bucket = "factly-shell-v2";
const files = [
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/dm-sans.woff2",
  "/fraunces.woff2",
  "/fraunces-italic.woff2",
  "/quiz-bird.svg",
  "/offline.html",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(bucket)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    Promise.all([caches.delete("factly-shell-v1"), self.clients.claim()]),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || e.request.method !== "GET") return;
  if (e.request.mode === "navigate" && url.pathname === "/")
    e.respondWith(
      fetch(e.request).catch(async () => {
        // The asset server redirects .html URLs. Navigations need a fresh response.
        const page = await caches.match("/offline.html");
        if (page)
          return new Response(page.body, {
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        return new Response("Reconnect to open Factly.", { status: 503 });
      }),
    );
  else if (files.includes(url.pathname))
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request)),
    );
});
