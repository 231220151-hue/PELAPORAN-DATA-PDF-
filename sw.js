const CACHE_NAME = 'toko-pwa-pdf-final-2026-v1';

const STATIC_FILES = [
    './',
    './index.html',
    './login.html',
    './cetak.html',
    './app.js',
    './manifest.json'
];

/*
|--------------------------------------------------------------------------
| INSTALL SERVICE WORKER
|--------------------------------------------------------------------------
*/

self.addEventListener('install', function (event) {
    self.skipWaiting();

    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then(function (cache) {
                return cache.addAll(STATIC_FILES);
            })
    );
});

/*
|--------------------------------------------------------------------------
| HAPUS CACHE LAMA
|--------------------------------------------------------------------------
*/

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches
            .keys()
            .then(function (cacheNames) {
                return Promise.all(
                    cacheNames
                        .filter(function (cacheName) {
                            return cacheName !== CACHE_NAME;
                        })
                        .map(function (cacheName) {
                            return caches.delete(cacheName);
                        })
                );
            })
            .then(function () {
                return self.clients.claim();
            })
    );
});

/*
|--------------------------------------------------------------------------
| STRATEGI FETCH
|--------------------------------------------------------------------------
|
| File PHP, HTML, dan JavaScript diambil dari jaringan terlebih dahulu
| agar browser tidak terus menggunakan kode lama.
|
*/

self.addEventListener('fetch', function (event) {
    if (event.request.method !== 'GET') {
        return;
    }

    const requestURL = new URL(event.request.url);

    if (requestURL.origin !== self.location.origin) {
        return;
    }

    const pathname = requestURL.pathname;

    const harusTerbaru =
        pathname.endsWith('.php') ||
        pathname.endsWith('.html') ||
        pathname.endsWith('.js') ||
        event.request.mode === 'navigate';

    if (harusTerbaru) {
        event.respondWith(
            fetch(event.request, {
                cache: 'no-store'
            })
            .catch(function () {
                return caches.match(event.request);
            })
        );

        return;
    }

    event.respondWith(
        caches
            .match(event.request)
            .then(function (cachedResponse) {
                if (cachedResponse) {
                    return cachedResponse;
                }

                return fetch(event.request);
            })
    );
});