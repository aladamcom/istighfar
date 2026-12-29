/* استغفارات سيدي حسن البصري — service worker خفيف
   الشبكة أولاً للصفحة حتى لا تصل نسخة قديمة بعد أي تحديث،
   والنسخة المحفوظة للعمل دون اتصال فقط. لا يمسّ حفظ
   المشارك على جهازه (localStorage) ولا بيانات حسابه. */
const CACHE = "istighfar-v1";
const CORE = ["./", "./index.html", "./manifest.json",
  "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  /* بيانات Firebase والروابط الخارجية: شبكة فقط، لا حفظ */
  if (url.origin !== self.location.origin) return;
  /* لوحة التحكم لا تُحفظ أبداً */
  if (url.pathname.endsWith("/admin.html")) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then((hit) => hit || caches.match("./index.html")))
  );
});
