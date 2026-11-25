const CACHE_NAME = 'voxa-v3';

const FILES_TO_CACHE = [
'./',
'./index.html',
'./manifest.json',
'./icon-32.png',
'./icon-180.png',
'./icon-192.png',
'./icon-512.png',
'./call.wav',
'./hotel.json
];

// Установка
self.addEventListener('install', event => {

event.waitUntil(
    caches.open(CACHE_NAME)
        .then(cache => cache.addAll(FILES_TO_CACHE))
        .then(() => self.skipWaiting())
);
});

// Активация
self.addEventListener('activate', event => {

event.waitUntil(
    caches.keys().then(keys =>
        Promise.all(
            keys
                .filter(key => key !== CACHE_NAME)
                .map(key => caches.delete(key))
        )
    ).then(() => self.clients.claim())
);
});

// Загрузка ресурсов
self.addEventListener('fetch', event => {

const request = event.request;

if (request.method !== 'GET') return;

const url = new URL(request.url);

// Не перехватываем внешние сайты
if (url.origin !== self.location.origin) return;

// HTML: сначала интернет, затем кэш
if (request.mode === 'navigate') {

    event.respondWith(
        fetch(request)
            .then(response => {

                if (response.ok) {
                    const copy = response.clone();

                    caches.open(CACHE_NAME)
                        .then(cache =>
                            cache.put('./index.html', copy)
                        );
                }

                return response;
            })
            .catch(async () => {

                const cache = await caches.open(CACHE_NAME);

                return await cache.match('./index.html')
                    || Response.error();

            })
    );

    return;
}

// Остальные ресурсы: сначала кэш
event.respondWith(

    caches.match(request).then(cached => {

        if (cached) return cached;

        return fetch(request).then(response => {

            if (response.ok) {

                const copy = response.clone();

                caches.open(CACHE_NAME)
                    .then(cache =>
                        cache.put(request, copy)
                    );

            }

            return response;

        });

    })

);
});
