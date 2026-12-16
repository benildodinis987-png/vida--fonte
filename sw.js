/* VidaFonte PWA: cache offline das páginas e recursos essenciais.
   Vídeos e conteúdo audiovisual externo permanecem dependentes da internet. */
const CACHE_NAME = "vidafonte-offline-v17";
const APP_SHELL = [
  "/",
  "/offline.html",
  "/93634.png",
  "/APP.JS",
  "/Antes.css",
  "/Comprar.html",
  "/Denuncia.html",
  "/Medir - Copy.js",
  "/Medir.html",
  "/acessibilidade.css",
  "/acessibilidade.html",
  "/adicionar-crianca.html",
  "/admin.html",
  "/anuncio.js",
  "/apre.css",
  "/aprender.html",
  "/aprendi.css",
  "/casa.webp",
  "/comp.css",
  "/conceito-de-design-do-logotipo-da-super-nutricao_761413-6186.avif",
  "/cooonver - Copy (2).js",
  "/cooonver - Copy.css",
  "/cooonver.html",
  "/data/mozambique/all-district.json",
  "/data/mozambique/all-posto.json",
  "/data/mozambique/all-province.json",
  "/denn.js",
  "/dentro - Copy (2).css",
  "/dentro - Copy.js",
  "/dentro.html",
  "/denun.css",
  "/depois.css",
  "/difinicoes.css",
  "/difinicoes.html",
  "/escript.gb.js",
  "/esqueceu.html",
  "/exem.css",
  "/feedback.css",
  "/feedback.html",
  "/history_icon_155273.png",
  "/icons/vidafonte.svg",
  "/index.html",
  "/instalar.html",
  "/institucional.css",
  "/institucional.html",
  "/institucional.js",
  "/log.css",
  "/login-1.css",
  "/login-vidafonte.html",
  "/login.html",
  "/lou.js",
  "/manifest.json",
  "/medi.css",
  "/paaa.css",
  "/pagina.1.css",
  "/paginal.html",
  "/pagna.js",
  "/peg.css",
  "/perfil.jpeg",
  "/pppppp.js",
  "/pre.css",
  "/pro.js",
  "/putao.css",
  "/puto.html",
  "/pwa.js",
  "/recuperar-senha.js",
  "/redefinir-senha.html",
  "/redefinir-senha.js",
  "/salva.js",
  "/scrii.js",
  "/senh.js",
  "/sim.js",
  "/sobree.css",
  "/sobree.html",
  "/sol.jpg",
  "/supabase-config.js",
  "/supabase-login.js",
  "/supabase-register.js",
  "/sw.js",
  "/testann.js",
  "/tresp.js",
  "/trespp.js",
  "/tresppp.js",
  "/vf-auth-guard.js",
  "/vf-camera.js",
  "/vf-global.css",
  "/vf-global.js",
  "/vf-form-validation.js",
  "/vf-health-dashboard.css",
  "/vf-health-dashboard.js",
  "/vf-home-alerts.js",
  "/vf-home-menu.js",
  "/vf-measurements.js",
  "/vf-profile.js",
  "/vf-supabase.js",
  "/vf-videos-home.js",
  "/viiii.html"
];
const EXTERNAL_SCRIPTS = [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"
];
const VIDEO_PATHS = new Set(["/videos.json"]);

async function cacheResponse(cache, request, response) {
  if (response && response.ok && (response.type === "basic" || response.type === "cors")) {
    await cache.put(request, response.clone());
  }
}
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async path => {
      try {
        const response = await fetch(path, {cache:"reload"});
        await cacheResponse(cache, path, response);
      } catch (_) {}
    }));
    await Promise.all(EXTERNAL_SCRIPTS.map(async url => {
      try {
        const response = await fetch(url, {mode:"cors",cache:"reload"});
        await cacheResponse(cache, url, response);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("vidafonte-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const isOwn = url.origin === self.location.origin;
  const isKnownExternalScript = EXTERNAL_SCRIPTS.some(src => url.href === src || url.href.startsWith(src + "/"));
  if (!isOwn && !isKnownExternalScript) return;

  if (isOwn && VIDEO_PATHS.has(url.pathname)) {
    // O catálogo de vídeos só é pedido online. Não apresentar catálogo antigo offline.
    event.respondWith(fetch(request, {cache:"no-store"}).catch(() =>
      new Response(JSON.stringify([]), {headers:{"Content-Type":"application/json"}})
    ));
    return;
  }

  if (request.mode === "navigate" && isOwn) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) await cacheResponse(cache, request, response);
        return response;
      } catch (_) {
        const cached = await caches.match(request, {ignoreSearch:true});
        if (cached) return cached;
        const path = url.pathname;
        const cachedPath = await caches.match(path);
        if (cachedPath) return cachedPath;
        return (await caches.match("/offline.html")) || new Response("VidaFonte indisponível offline.", {status:503});
      }
    })());
    return;
  }

  if (isKnownExternalScript) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        const cache = await caches.open(CACHE_NAME);
        await cacheResponse(cache, request, response);
        return response;
      } catch (_) {
        return new Response("/* Biblioteca externa indisponível offline. */", {status:503,headers:{"Content-Type":"application/javascript"}});
      }
    })());
    return;
  }

  if (isOwn && ["script","style","image","font"].includes(request.destination)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) {
        fetch(request).then(async response => {
          const cache = await caches.open(CACHE_NAME);
          await cacheResponse(cache, request, response);
        }).catch(() => {});
        return cached;
      }
      try {
        const response = await fetch(request);
        const cache = await caches.open(CACHE_NAME);
        await cacheResponse(cache, request, response);
        return response;
      } catch (_) {
        return new Response("", {status:503});
      }
    })());
  }
});
