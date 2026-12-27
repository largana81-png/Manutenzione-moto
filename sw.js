/* Fa funzionare Box 790 senza internet. */
const VERSIONE = "box790-1";
const FILE = ["./", "manifest.webmanifest", "icona-180.png", "icona-192.png", "icona-512.png", "pdf.min.js", "pdf.worker.min.js", "jspdf.umd.min.js"];
const prendi = (f) => fetch(new Request(f, { cache: "reload" })).then((r) => { if (!r.ok) throw new Error(f); return r; });
async function riempi(solo) {
  const c = await caches.open(VERSIONE);
  await Promise.all(FILE.map(async (f) => { if (!solo || !(await c.match(f))) await c.put(f, await prendi(f)); }));
}
self.addEventListener("install", (e) => e.waitUntil(riempi().then(() => self.skipWaiting())));
self.addEventListener("activate", (e) =>
  // tocca solo le memorie di questa app: sullo stesso indirizzo possono viverne altre
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("box790-") && x !== VERSIONE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("message", (e) => { if (e.data === "controlla") e.waitUntil(riempi(true).catch(() => {})); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (r.mode === "navigate")
    // con la rete prende l'ultima versione; senza, o se è lenta, apre quella salvata
    e.respondWith((async () => {
      const c = await caches.open(VERSIONE), salvata = await c.match("./");
      const rete = fetch(r).then((x) => { if (x.ok) c.put("./", x.clone()); return x; });
      if (!salvata) return rete;
      const lenta = new Promise((ok) => setTimeout(ok, 2500, salvata));
      return Promise.race([rete.then((x) => (x.ok ? x : salvata), () => salvata), lenta]);
    })());
  else
    e.respondWith((async () => {
      const c = await caches.open(VERSIONE), s = await c.match(r, { ignoreSearch: true });
      return s || fetch(r);
    })());
});
