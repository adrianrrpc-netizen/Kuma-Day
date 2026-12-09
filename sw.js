// Guarda los archivos de la app en el celular para que abra sin internet.
// Cada vez que cambies algún archivo de la app, sube este número (v11, v12...).
const VERSION = "kuma-day-v23";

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
  // Abre al instante con lo guardado. Las versiones nuevas llegan cuando cambia VERSION:
  // el celular baja todo de nuevo en segundo plano y la página se recarga sola.
  // ignoreSearch: al regresar de Spotify la dirección trae "?code=...", y debe abrir la misma página.
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request); })
  );
});
