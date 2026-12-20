// Elbise oyunu Service Worker (Unity PWA şablonundan uyarlandı).
// Önbellek adı derleme dosyalarının adlarından oluşur. Player Settings'te
// "Name Files As Hashes" açık olduğu için oyun değişince dosya adları, dolayısıyla
// bu dosya da değişir: tarayıcı yeni çalışanı kurar, eski önbelleği siler.
const cacheName = "elbise-" + "a0062abf9d55046fc4e3839a06894aca-942ee41948a509256dc39f2b7e2390fc-93f5d0f0f2fe1ca329f535de51228002";
const contentToCache = [
    "./",
    "index.html",
    "manifest.webmanifest",
    "Build/55c718c5ecb741ffa20265fbde2d3c98.loader.js",
    "Build/a0062abf9d55046fc4e3839a06894aca.framework.js.unityweb",
    "Build/942ee41948a509256dc39f2b7e2390fc.data.unityweb",
    "Build/93f5d0f0f2fe1ca329f535de51228002.wasm.unityweb",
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
