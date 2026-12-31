const CACHE_NAME = "nepali-calendar-v10";
const CACHE_PREFIX = "nepali-calendar-";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./sw.js",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./js/calendar.js",
  "./js/analytics.js",
  "./js/config.js",
  "./js/history.js",
  "./js/install-reminder.js",
  "./js/main.js",
  "./js/language.js",
  "./js/theme.js",
  "./js/tithi.js",
  "./js/ui.js",
  "./js/data/history.js",
  "./js/data/translations.js",
  "./js/data/years.js",
  "./js/data/holidays/index.js",
  "./js/data/holidays/2083.js",
  "./js/vendor/astronomy.browser.min.js",
  "./js/vendor/astronomy-engine.LICENSE",
  "./js/vendor/nepali-theme-toggle.js",
  "./js/vendor/nepali-theme-toggle.LICENSE",
  "./js/vendor/goatcounter-count.v5.js",
  "./js/vendor/goatcounter-count.LICENSE",
  "./icons/favicon.ico",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await Promise.all(
          APP_ASSETS.map(async (asset) => {
            const request = new Request(
              new URL(asset, self.registration.scope),
              {
                cache: "reload",
              },
            );
            const response = await fetch(request);
            if (!response.ok)
              throw new Error(
                `Failed to precache ${asset}: ${response.status}`,
              );
            await cache.put(request, response);
          }),
        );
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
            )
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (!url.href.startsWith(self.registration.scope)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })(),
  );
});
