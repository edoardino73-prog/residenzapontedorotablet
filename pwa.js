/* Installazione come app (PWA): registra il service worker, mostra il tasto "Installa app"
   quando il browser lo consente e avvisa quando c'è una versione nuova. Nessun dato viene toccato. */
(function () {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    let promptInstall = null, nuovoSW = null;
    function stile() {
        if (document.getElementById('pwa-stile')) return;
        const s = document.createElement('style'); s.id = 'pwa-stile';
        s.textContent = '#pwa-installa,#pwa-aggiorna{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:99990;border:0;border-radius:14px;padding:14px 22px;font:700 16px/1.2 "Segoe UI",system-ui,sans-serif;color:#fff;background:#0f766e;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer;display:flex;gap:10px;align-items:center;max-width:92vw}#pwa-aggiorna{background:#1d4ed8;bottom:84px}#pwa-installa small,#pwa-aggiorna small{font-weight:400;opacity:.9}#pwa-installa .x{margin-left:6px;opacity:.8;font-weight:400}@media print{#pwa-installa,#pwa-aggiorna{display:none!important}}';
        document.head.appendChild(s);
    }
    function pulsante(id, html, onClick) {
        stile(); let b = document.getElementById(id); if (b) return b;
        b = document.createElement('button'); b.id = id; b.type = 'button'; b.innerHTML = html; b.onclick = onClick;
        (document.body || document.documentElement).appendChild(b); return b;
    }
    const togli = (id) => { const b = document.getElementById(id); if (b) b.remove(); };
    const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const rimandato = () => { try { return Number(localStorage.getItem('pwa_installa_rimandato') || 0) > Date.now(); } catch (e) { return false; } };

    window.addEventListener('beforeinstallprompt', e => {
        e.preventDefault(); promptInstall = e;
        if (standalone() || rimandato()) return;
        const mostra = () => pulsante('pwa-installa', '📲 Installa come app <small>(icona sul desktop o sulla Home)</small><span class="x" title="Non ora">✕</span>', async (ev) => {
            if (ev.target && ev.target.classList.contains('x')) { try { localStorage.setItem('pwa_installa_rimandato', String(Date.now() + 7 * 864e5)); } catch (x) { } togli('pwa-installa'); return; }
            if (!promptInstall) return; promptInstall.prompt(); try { await promptInstall.userChoice; } catch (x) { } promptInstall = null; togli('pwa-installa');
        });
        if (document.body) mostra(); else document.addEventListener('DOMContentLoaded', mostra);
    });
    window.addEventListener('appinstalled', () => { togli('pwa-installa'); promptInstall = null; });

    navigator.serviceWorker.register('./sw.js', { scope: './' }).then(reg => {
        setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
        const attendi = (sw) => { if (!sw) return; sw.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) { nuovoSW = sw; pulsante('pwa-aggiorna', '🔄 Nuova versione disponibile <small>tocca per aggiornare</small>', () => { if (nuovoSW) { aggiornamentoChiesto = true; nuovoSW.postMessage('AGGIORNA'); } }); } }); };
        attendi(reg.installing); reg.addEventListener('updatefound', () => attendi(reg.installing));
    }).catch(e => console.warn('PWA: service worker non registrato:', e.message));
    /* Ricarica solo quando è l'utente a chiedere l'aggiornamento (mai da sola durante l'accesso o il lavoro) */
    let ricaricato = false, aggiornamentoChiesto = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (ricaricato || !aggiornamentoChiesto) return; ricaricato = true; location.reload(); });

    /* Chi non ha il tasto (Safari/iPad): istruzioni al primo avvio dall'app non installata */
    window.PWA = { installa: () => promptInstall ? promptInstall.prompt() : alert('Per installare: nel menu del browser scegli "Installa app" (Chrome/Edge) oppure "Aggiungi a schermata Home" (Safari su iPad).') };
})();
