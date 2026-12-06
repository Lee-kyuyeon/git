/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { createPartialResponse } from 'workbox-range-requests';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

declare let self: ServiceWorkerGlobalScope;
self.skipWaiting();
clientsClaim();

// Register first: Safari requests videos with Range and needs a 206 response
// even when the complete video is already in the precache.
registerRoute(
  ({ url, request }) => url.origin === self.location.origin && url.pathname.includes('/demos/') && request.headers.has('range'),
  async ({ request }) => {
    const cached = await matchPrecache(request.url);
    return cached ? createPartialResponse(request, cached) : fetch(request);
  },
);
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
const index = new URL('index.html', self.registration.scope).pathname;
registerRoute(new NavigationRoute(createHandlerBoundToURL(index)));
registerRoute(/\/(exercises3d|muscles3d)\/.*\.webp$/, new CacheFirst({
  cacheName: 'anatomy-3d', plugins: [new ExpirationPlugin({ maxEntries: 300 })],
}));
