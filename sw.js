'use strict';

// 更新插畫、程式或配樂時調高版本。同一台主機的其他網站保留原本的快取。
const scopeURL = new URL(self.registration.scope);
const prefix = 'money-fountain:' + scopeURL.pathname + ':';
const cacheName = prefix + 'v12';
const entry = 'moneymoney.html';
const core = [
  entry, 'guide.html', 'assets/guide.js', 'assets/guide-copy.js', 'assets/guide.css',
  'manifest.webmanifest', 'coin.mp3', 'assets/blessing.wav',
  'assets/languages.js', 'assets/classic-tips.js', 'assets/card-art.js',
  'assets/ladder-studio.js', 'assets/fortune-studio.js',
  ...['en','zh-CN','ja','ko'].map(code => 'manifest.' + code + '.webmanifest'),
  'assets/apple-touch-icon.png', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/maskable-512.png', 'assets/install-qr.js',
  ...['tree','press','vault','caishen','volcano','bowl','pusher','pouch',
      'cat','dragon','koi','galaxy','whale','crystal','pig','hive'].map(id => 'assets/' + id + '.png')
];
const tracks = ['carefree','elevator','monkeys','polka'].map(id => 'music/' + id + '.mp3');
const assetNames = new Set([...core, ...tracks]);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(core.map(file => new Request(new URL(file,scopeURL), {cache:'no-cache'})))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// 快取完整的音訊檔，避免將瀏覽器的部分下載當成整首配樂。
self.addEventListener('message', event => {
  if (event.data?.type !== 'cache-music') return;
  const file = event.data.file;
  if (file && !tracks.includes(file)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    for (const name of file ? [file] : tracks) {
      try {
        if (!await cache.match(name)) await cache.add(name);
      } catch { /* 網路中斷或儲存空間不足時，下次開啟再試。 */ }
    }
  })());
});

async function playRange(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return response;
  const blob = await response.blob();
  const size = blob.size;
  const start = match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size-1,Number(match[2])) : size-1;
  if (start > end || start >= size) {
    return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  }
  return new Response(blob.slice(start,end+1),{
    status:206,
    headers:{
      'Content-Type':blob.type || 'audio/mpeg',
      'Content-Length':String(end-start+1),
      'Content-Range':'bytes '+start+'-'+end+'/'+size,
      'Accept-Ranges':'bytes'
    }
  });
}

async function serve(request,file) {
  const cache = await caches.open(cacheName);
  if (file === entry) {
    // 連線時優先取得新版，斷線時使用最後成功載入的入口。
    try {
      const live = await fetch(new URL(entry,scopeURL),{cache:'no-cache'});
      if (live.ok && live.headers.get('content-type')?.includes('text/html')) {
        // 某些主機會將 .html 轉址到無副檔名的路徑，移除轉址資訊再回應導覽。
        const clean = live.redirected ? new Response(live.body,{headers:live.headers}) : live;
        await cache.put(entry,clean.clone()).catch(() => {});
        return clean;
      }
    } catch { /* 使用快取 */ }
  }
  const cached = await cache.match(file);
  if (!cached) return fetch(request);
  if (cached.redirected && file === entry) return new Response(cached.body,{headers:cached.headers});
  const range = request.headers.get('range');
  return range && /\.(mp3|wav)$/.test(file) ? playRange(cached,range) : cached;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scopeURL.origin || !url.pathname.startsWith(scopeURL.pathname)) return;
  let file = url.pathname.slice(scopeURL.pathname.length);
  if (request.mode === 'navigate' && ['', 'index.html', 'moneymoney'].includes(file)) file = entry;
  if (assetNames.has(file)) event.respondWith(serve(request,file));
});
