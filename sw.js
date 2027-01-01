// 인터넷이 되면 최신 파일을 받고, 안 되면 저장해 둔 것을 쓴다.
const CACHE = 'goal2027-v2';
const FILES = ['./', './index.html', './style.css', './app.js', './logic.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
// 인터넷이 약해 화면이 3초 안에 안 오면 저장해 둔 파일로 연다. 파일이 섞이지 않게 나머지도 저장본을 쓴다.
let slow = false;
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const page = e.request.mode === 'navigate';
  if (page) slow = false;
  const network = fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
    }
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(async (saved) => {
    if (!saved) return network;
    if (slow) return saved;
    const attempt = network.catch(() => saved);
    if (!page) return attempt;
    const late = new Promise((r) => setTimeout(r, 3000));
    const res = await Promise.race([attempt, late]);
    if (res) return res;
    slow = true;
    return saved;
  }));
});
