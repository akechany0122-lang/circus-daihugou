// 画面（html・js・css）は、いつも新しいものを先に取りに行く。つながらない時だけ、前に見たものを出す。
// 絵は、手元のものをすぐ出しながら、裏で新しくする。
const CACHE = 'crown-circus-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('crown-circus-') && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  // 対戦の通信・広告・ほかのサイトには手を出さない。音は途中から読むことがあるので任せる
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin) || req.headers.has('range') || /\.(m4a|mp3|wav)$/.test(new URL(req.url).pathname)) return;

  const fresh = async (cache) => {
    const res = await fetch(req);
    if (res.ok) {
      await cache.put(req, res.clone());
      // 更新のたびに ?v= の違う古いものがたまらないように、同じファイルの前の版を消す
      const here = new URL(req.url);
      if (here.searchParams.has('v')) for (const old of await cache.keys()) { const u = new URL(old.url); if (u.pathname === here.pathname && u.search !== here.search) await cache.delete(old); }
    }
    return res;
  };
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const kept = await cache.match(req);
    if (kept && req.destination === 'image') {
      event.waitUntil(fresh(cache).catch(() => {}));
      return kept;
    }
    try { return await fresh(cache); } catch (e) { if (kept) return kept; throw e; }
  })());
});
