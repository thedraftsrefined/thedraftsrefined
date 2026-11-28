/**
 * The Drafts Refined — Service Worker
 * ------------------------------------
 * Offline rules:
 * - App shell + last home page always available offline (no silent updates).
 * - Individual posts cached when opened / saved for offline stay readable.
 * - Network-first for live content when online; cache fallback when offline.
 */

const CACHE_VERSION = "tdr-v1";
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const CONTENT_CACHE = `${CACHE_VERSION}-content`;

const SHELL_URLS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/config.js",
  "./js/supabase-client.js",
  "./js/data.js",
  "./js/auth.js",
  "./js/offline.js",
  "./js/app.js",
  "./images/logo.png",
  "./manifest.json",
  "./pages/about.html",
  "./pages/writer.html",
  "./pages/poems.html",
  "./pages/notes.html",
  "./pages/thoughts.html",
  "./pages/stories.html",
  "./pages/contact.html",
  "./pages/login.html",
  "./pages/post.html",
  "./pages/profile.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("tdr-") && k !== SHELL_CACHE && k !== CONTENT_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

function isNavigationRequest(request) {
  return request.mode === "navigate" || (request.method === "GET" && request.headers.get("accept")?.includes("text/html"));
}

function isSameOrigin(url) {
  try {
    return new URL(url).origin === self.location.origin;
  } catch {
    return false;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never cache Supabase / API / non-GET
  if (request.method !== "GET") return;
  if (url.hostname.includes("supabase.co") || url.hostname.includes("googleapis.com") || url.hostname.includes("gstatic.com") || url.hostname.includes("cdn.jsdelivr.net") || url.hostname.includes("cdnjs.cloudflare.com")) {
    return; // network only
  }

  // Navigation / HTML pages: network-first, fall back to cache (home shows offline, no update)
  if (isNavigationRequest(request) && isSameOrigin(request.url)) {
    event.respondWith(networkFirstHtml(request));
    return;
  }

  // Same-origin static assets: cache-first
  if (isSameOrigin(request.url)) {
    event.respondWith(cacheFirst(request));
    return;
  }
});

async function networkFirstHtml(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) {
      cache.put(request, fresh.clone());
    }
    return fresh;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    // Fallback to home when a deep page isn't cached
    const home = await cache.match("./index.html") || await cache.match("/index.html") || await cache.match("./");
    if (home) return home;
    return new Response(
      "<!DOCTYPE html><html><body style='font-family:serif;padding:2rem;text-align:center'><h1>Offline</h1><p>This page is not available offline yet. Open it once while online to keep it.</p></body></html>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch {
    return new Response("", { status: 503 });
  }
}

// Allow the page to ask the SW to cache a specific post URL (for offline reading)
self.addEventListener("message", (event) => {
  if (event.data?.type === "CACHE_URLS" && Array.isArray(event.data.urls)) {
    event.waitUntil(
      caches.open(CONTENT_CACHE).then((cache) =>
        Promise.all(
          event.data.urls.map((u) =>
            fetch(u)
              .then((r) => (r.ok ? cache.put(u, r) : null))
              .catch(() => null)
          )
        )
      )
    );
  }
});
