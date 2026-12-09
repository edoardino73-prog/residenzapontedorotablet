/* Service worker - Gestionale Ponte D'Oro (PWA)
   Strategia (08/12/2026, per la velocità): i file dell'app (pagine, script, icone) si aprono subito dalla cache della
   VERSIONE corrente; la rete si usa solo la prima volta. I dati (Firebase, Google) non vengono mai messi in cache:
   arrivano sempre dal server.
   VERSIONE cambia a ogni pubblicazione: la aggiorna da sola l'automazione GitHub (.github/workflows/pubblica.yml).
   Se si pubblica a mano, va cambiata a mano (data e ora), altrimenti gli utenti continuano a vedere i file vecchi.
   Con la VERSIONE nuova compare il pulsante «Nuova versione»; alla riapertura dell'app la cache vecchia viene cancellata. */
const VERSIONE = 'pd-v' + '202612091946';
const PROPRI = (u) => u.origin === self.location.origin;
self.addEventListener('install', e => { /* la nuova versione aspetta: si attiva dal pulsante «Nuova versione» o alla riapertura dell'app */ });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSIONE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
    const req = e.request; if (req.method !== 'GET') return;
    const u = new URL(req.url);
    if (!PROPRI(u) && !/gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/.test(u.href)) return;  // Firebase dati, Google, API: sempre rete
    /* Librerie con versione nel nome (Firebase 8.10.1, lib/…-x.y.z): non cambiano mai, si prendono subito dalla cache */
    const IMMUTABILI = /gstatic\.com\/firebasejs\/\d|cdnjs\.cloudflare\.com\/ajax\/libs\/[^/]+\/\d|cdn\.jsdelivr\.net\/.+@\d|\/lib\/[^/]+-\d+\.\d+/.test(u.href);
    if (IMMUTABILI) {
        e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => { if (r && r.ok) { const k = r.clone(); caches.open(VERSIONE).then(x => x.put(req, k)).catch(() => {}); } return r; })));
        return;
    }
    const daRete = () => fetch(req).then(r => {
        if (r && r.ok && (PROPRI(u) || r.type === 'basic' || r.type === 'cors')) { const c = r.clone(); caches.open(VERSIONE).then(x => x.put(req, c)).catch(() => {}); }
        return r;
    });
    /* File dell'app: prima la cache di questa versione (apertura immediata), poi la rete */
    const riserva = () => caches.match(req).then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || (req.mode === 'navigate' ? caches.match(/timbratrice\.html$/.test(u.pathname) ? './timbratrice.html' : './index.html', { ignoreSearch: true }) : undefined));
    /* File dell'app: prima la cache di questa versione (apertura immediata), poi la rete; senza rete la copia salvata */
    if (PROPRI(u)) { e.respondWith(caches.open(VERSIONE).then(x => x.match(req)).catch(() => null).then(c => c || daRete().catch(riserva))); return; }
    e.respondWith(daRete().catch(riserva));
});
self.addEventListener('message', e => { if (e.data === 'AGGIORNA') self.skipWaiting(); });
