const CACHE = "address-app-v2";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "./index.html", "./manifest.webmanifest"])));
  self.skipWaiting();
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // Google Maps・GitHub API等はキャッシュしない
  // 通信できたら最新を返して控えを更新し、できないときだけ控えを返す
  // ページを開く要求に ?q=住所 が付いていても、控えは「?」より前の名前で 1 つだけ持つ（検索した住所が、開くたびに控えの名前として端末に溜まらないように。通信できないときも、同じ名前で控えを返す）
  const key = e.request.mode === "navigate" && url.search ? url.origin + url.pathname : e.request;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) {
        const copy = res.clone();
        // 応答を返したあとに終了されても控えの更新が終わるまで待つ。206 などで失敗しても握りつぶす
        e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}));
      }
      return res;
    }).catch(() => caches.match(key))
  );
});
