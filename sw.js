const CACHE_NAME = "vidafonte-shell-v13";
const APP_SHELL = [
  "/",
  "/index.html",
  "/paginal.html",
  "/sobree.html",
  "/paaa.css",
  "/vf-global.css",
  "/vf-global.js",
  "/vf-home-menu.js",
  "/sobree.css",
  "/manifest.json",
  "/pwa.js",
  "/icons/vidafonte.svg"
];
const PUBLIC_NAVIGATIONS = new Set(["/", "/index.html", "/paginal.html", "/sobree.html"]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(APP_SHELL.map(async (url) => {
        try {
          const response = await fetch(url, { cache: "reload" });
          if (response.ok) await cache.put(url, response);
        } catch (_) {
          // Um recurso indisponível não deve impedir a instalação do SW.
        }
      }));
      await self.skipWaiting();
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Código e páginas da aplicação nunca devem ficar presos numa cópia antiga.
  // Isto evita que o navegador execute JavaScript incompatível com a versão actual.
  if (/\\.(?:js|mjs|css|html)$/.test(url.pathname) || url.pathname === "/supabase-config.js") {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }

  // O catálogo editorial deve ser actualizado pela rede em cada visita.
  if (url.pathname === "/videos.json") {
    event.respondWith(
      fetch(request, { cache: "no-store" }).then(async (response) => {
        if (response.ok) {
          const copy = response.clone();
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, copy);
        }
        return response;
      }).catch(async () => (await caches.match(request)) || Response.error())
    );
    return;
  }

  // Apenas páginas públicas e o ecrã principal genérico podem ser guardados.
  // Perfis, administração, relatórios e outros dados pessoais nunca são colocados em cache.
  if (request.mode === "navigate") {
    if (!PUBLIC_NAVIGATIONS.has(url.pathname)) {
      event.respondWith(
        fetch(request).catch(async () =>
          (await caches.match("/sobree.html")) || Response.error()
        )
      );
      return;
    }

    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match(request);
        return cached || await caches.match("/sobree.html") || Response.error();
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});