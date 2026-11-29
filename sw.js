// Guarda los archivos de la app en el celular para que abra sin internet.
// Con internet siempre busca primero la versión más nueva; sin internet usa la guardada.
// Cada vez que cambies algún archivo de la app, sube este número (v11, v12...).
const VERSION = "kuma-day-v10";

const ARCHIVOS = [
  "./",
  "index.html",
  "css/style.css",
  "js/app.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/kuma.svg"
];

// Si la red tarda más que esto, se usa lo guardado para que la app abra rápido.
const ESPERA_MS = 4000;

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      // cache: "reload" evita que se guarde una copia vieja que el navegador tuviera en memoria.
      return c.addAll(ARCHIVOS.map(function (u) { return new Request(u, { cache: "reload" }); }));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (llaves) {
      return Promise.all(llaves.filter(function (k) { return k !== VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  // Solo los archivos de la propia app; lo de Spotify siempre va directo a internet.
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;

  // ignoreSearch: al regresar de Spotify la dirección trae "?code=...", y debe abrir la misma página.
  const guardado = function () { return caches.match(e.request, { ignoreSearch: true }); };

  const red = fetch(e.request, { cache: "no-cache" }).then(function (r) {
    if (r && r.ok) {
      const copia = r.clone();
      caches.open(VERSION).then(function (c) { c.put(e.request, copia); });
    }
    return r;
  });

  e.respondWith(new Promise(function (resolver) {
    let listo = false;
    const usar = function (r) { if (!listo && r) { listo = true; resolver(r); } };
    const temporizador = setTimeout(function () { guardado().then(usar); }, ESPERA_MS);
    red.then(function (r) { clearTimeout(temporizador); usar(r); })
      .catch(function () {
        clearTimeout(temporizador);
        guardado().then(function (r) { usar(r || Response.error()); });
      });
  }));
});
