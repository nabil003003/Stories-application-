const cachePrefix = "storyforge-phone-";
const cacheName = cachePrefix + "__CACHE_VERSION__";
const bundleFiles = ["__BUNDLE_FILES__"];
const shellFiles = ["/", "/storyforge.webmanifest", "/phone-192.png", "/phone-512.png", "/phone-maskable.png", ...bundleFiles];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shellFiles)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate" && url.pathname === "/") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok || response.status < 500) return response;
      } catch {
        // The cached shell includes the editor and local draft recovery.
      }
      const cache = await caches.open(cacheName);
      return (await cache.match("/")) ?? Response.error();
    })());
  } else if (shellFiles.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(url.pathname)) ?? fetch(request);
    })());
  }
});
