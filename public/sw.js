// Service Worker for Shery's Study Hub
const CACHE_NAME = 'shery-study-cache-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Let the browser handle standard requests, fallback to network
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
