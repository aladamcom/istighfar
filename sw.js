/* استغفارات سيدي حسن البصري — service worker محسّن (v2)
   - الصفحات (HTML): الشبكة أولاً حتى تصل كل التحديثات فوراً مع عمل دون اتصال.
   - الأصول الثابتة (CSS/JS/خطوط/صور): الكاش أولاً لأنها مرتبطة برقم نسخة (?v=2)،
     مما يجعل فتح الموقع اللاحق شبه فوري ويقلّل استهلاك البيانات.
   - بيانات Firebase ولوحة التحكم والروابط الخارجية: شبكة فقط ولا تُحفظ أبداً.
   - لا يمسّ حفظ المشارك على جهازه (localStorage) ولا بيانات حسابه. */
const CACHE = "istighfar-v2";
const CORE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css?v=2",
  "./js/data.js?v=2",
  "./js/app.js?v=2",
  "./assets/fonts/cairo-arabic.woff2",
  "./assets/fonts/cairo-latin.woff2",
  "./assets/img/hero.webp",
  "./icon-192.png",
  "./icon-512.png",
  "./assets/img/icon-maskable-512.png"
];

function isStaticAsset(pathname) {
  return (
    pathname.includes("/css/") ||
    pathname.includes("/js/") ||
    pathname.includes("/assets/") ||
    pathname.endsWith(".png") ||
    pathname.endsWith(".jpg") ||
    pathname.endsWith(".webp") ||
    pathname.endsWith(".woff2") ||
    pathname.endsWith("/manifest.json")
  );
}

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
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* بيانات Firebase والروابط الخارجية: شبكة فقط */
  if (url.origin !== self.location.origin) return;
  /* لوحة التحكم لا تُحفظ أبداً */
  if (url.pathname.endsWith("/admin.html")) return;

  /* الأصول الثابتة المرقّمة: الكاش أولاً لسرعة فائقة */
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  /* HTML والتنقل: الشبكة أولاً مع رجوع للكاش دون اتصال */
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then((hit) => hit || caches.match("./index.html"))
      )
  );
});
