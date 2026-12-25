"use strict";

const prefix = "roboguard-emergencia-";
const cacheName = `${prefix}3`;
const responsePath = "/resposta";
const staticPaths = ["/app.css", "/resposta.js", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([responsePath, ...staticPaths]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === "navigate" && url.pathname === responsePath) {
    event.respondWith(cachedResponse());
  } else if (event.request.mode === "navigate" && url.pathname === "/") {
    event.respondWith(onlineOrCached(event.request, responsePath));
  } else if (staticPaths.includes(url.pathname)) {
    event.respondWith(onlineOrCached(event.request, url.pathname));
  }
});

async function cachedResponse() {
  const cache = await caches.open(cacheName);
  return (await cache.match(responsePath)) || fetch(responsePath);
}

async function onlineOrCached(request, path) {
  try {
    const response = await fetch(request);
    if (response.status < 500) return response;
    const cache = await caches.open(cacheName);
    return (await cache.match(path)) || response;
  } catch {
    const cache = await caches.open(cacheName);
    return (await cache.match(path)) || Response.error();
  }
}
