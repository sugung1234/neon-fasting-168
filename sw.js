/* 나의 16:8 건강 루틴 — 오프라인 캐시 서비스 워커
 * GitHub Pages 서브패스(/neon-fasting-168/)에서도 동작하도록 모든 경로가 상대 경로(./) 기준입니다.
 */
var CACHE_NAME = 'neon-fasting-168-v1';
var CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) return caches.delete(key);
        return Promise.resolve();
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  // 외부 요청은 가로채지 않고 그대로 네트워크로 보냅니다.
  if (url.origin !== self.location.origin) return;
  // 이 앱의 범위(서브패스) 안에 있는 요청만 처리합니다.
  var scopePath = new URL('./', self.location.href).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return caches.match('./index.html').then(function (page) {
            return page || caches.match('./');
          });
        }
        return Response.error();
      });
      // 캐시가 있으면 바로 보여 주고, 뒤에서 최신 파일로 조용히 갱신합니다.
      return cached || network;
    })
  );
});
