// Elbise oyunu Service Worker (Unity PWA şablonundan uyarlandı).
// Önbellek adı derleme dosyalarının adlarından oluşur. Player Settings'te
// "Name Files As Hashes" açık olduğu için oyun değişince dosya adları, dolayısıyla
// bu dosya da değişir: tarayıcı yeni çalışanı kurar, eski önbelleği siler.
const cacheName = "elbise-" + "4da47c376ed96a96333f1dde872eb48a-f67fbed2ff1aa758f68029c7e39f33b0-e46d456ab3baa6d089e37af668d56a0b";
const contentToCache = [
    "./",
    "index.html",
    "manifest.webmanifest",
    "Build/772a50d4a7dee2ff163290d9cac2988b.loader.js",
    "Build/4da47c376ed96a96333f1dde872eb48a.framework.js.unityweb",
    "Build/f67fbed2ff1aa758f68029c7e39f33b0.data.unityweb",
    "Build/e46d456ab3baa6d089e37af668d56a0b.wasm.unityweb",
    "TemplateData/style.css",
    "TemplateData/icons/ikon-192.png",
    "TemplateData/icons/ikon-512.png",
    "TemplateData/icons/apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil((async function () {
    const cache = await caches.open(cacheName);
    await cache.addAll(contentToCache.map(u => new Request(u, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", function (e) {
  e.waitUntil((async function () {
    for (const ad of await caches.keys()) {
      if (ad !== cacheName) await caches.delete(ad);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  // Sayfa ve manifest: önce ağ (yeni sürüm hemen gelsin), ağ yoksa önbellek.
  if (e.request.mode === "navigate" || url.pathname.endsWith(".webmanifest")) {
    e.respondWith((async function () {
      const cache = await caches.open(cacheName);
      try {
        const yanit = await fetch(e.request, { cache: "no-cache" });
        if (yanit.ok) cache.put(e.request, yanit.clone());
        return yanit;
      } catch (hata) {
        return (await cache.match(e.request, { ignoreSearch: true })) ||
               (await cache.match("index.html")) || Response.error();
      }
    })());
    return;
  }

  // Derleme dosyaları (adları içerikten üretilir) ve şablon dosyaları: önce önbellek.
  e.respondWith((async function () {
    const cache = await caches.open(cacheName);
    const kayitli = await cache.match(e.request);
    if (kayitli) return kayitli;
    const yanit = await fetch(e.request);
    if (yanit.ok) cache.put(e.request, yanit.clone());
    return yanit;
  })());
});
