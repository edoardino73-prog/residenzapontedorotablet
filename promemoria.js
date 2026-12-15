/* PDProm — promemoria con notifiche sul telefono (15/12/2026).
   - Sul telefono (app OSS / cucina / animatore) propone «Attiva i promemoria»; con il permesso, iscrive il telefono al
     servizio promemoria insieme ai turni dell'operatore dei prossimi giorni (per avvisare solo chi è in servizio).
   - Su qualsiasi dispositivo comunica al servizio le registrazioni fatte (igiene, HACCP, consegne, parametri),
     così il promemoria non parte se la cosa è già stata fatta.
   - Toccando una notifica si apre direttamente la scheda giusta.
   Orari: igiene 8:00 · parametri vitali lun/mer/ven 9:00 (e 15:00 se mancano) · HACCP 10:00 · consegne 30 min prima della fine del turno. */
(function () {
    'use strict';
    const SERVIZIO = 'https://pontedoro-promemoria.edoardino73.workers.dev';
    const VAPID_PUB = 'BCLV3h-btTC-Abz9QeOvU9Txy8EUETr9u6KcG-edJtIBDLOHcqcXtcxhHZeM0FNzXyNZfEm1nMXB1WGfikebes4';
    const KEY_NO = 'pd_prom_nascondi';
    try { localStorage.removeItem(KEY_NO); } catch (e) { } // vecchia versione: il ✕ nascondeva il riquadro per 3 giorni
    const p2 = n => String(n).padStart(2, '0');
    const oggi = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
    const supportato = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const sulTelefono = () => document.body.classList.contains('app-op') || document.body.classList.contains('app-cuc') || document.body.classList.contains('app-anim');

    async function biglietto() { try { const u = firebase.auth().currentUser; return u ? await u.getIdToken() : null; } catch (e) { return null; } }
    async function invia(percorso, dati) {
        const token = await biglietto(); if (!token) return null;
        try { const r = await fetch(SERVIZIO + percorso, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token }, dati)) }); return await r.json(); }
        catch (e) { return null; }
    }
    const chiave = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); return Uint8Array.from(b, c => c.charCodeAt(0)); };

    /* ---------- turni dell'operatore (prossimi 8 giorni) ---------- */
    const decK = k => { k = String(k).replace(/%([0-9A-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16))); return /^_n\d+$/.test(k) ? k.slice(2) : k; };
    function daDb(v) {
        if (v === null || typeof v !== 'object') return v;
        if (Array.isArray(v)) return v.map(daDb);
        if (typeof v.__arr === 'number') { const a = []; for (let i = 0; i < v.__arr; i++) a.push(v['i' + i] === undefined ? null : daDb(v['i' + i])); return a; }
        const o = {}; Object.keys(v).forEach(k => { o[decK(k)] = daDb(v[k]); }); return o;
    }
    async function turni() {
        const T = window.NVSTurni, op = window.currentLoggedOp; if (!T || !op) return { conTurni: false, blocchi: [] };
        try {
            const db = firebase.database(), lc = s => String(s || '').trim().toLowerCase();
            const cfg = daDb((await db.ref('gestionale_db/turni_config/main').once('value')).val()) || {};
            const base = T.configBase(), sigle = (cfg.sigle && cfg.sigle.length) ? cfg.sigle : base.sigle, persone = cfg.persone || [];
            const nome = [op.nome, op.cognome].filter(Boolean).join(' ');
            const pers = persone.find(p => p && String(p.opId) === String(op.id)) || persone.find(p => p && (lc(p.nome) === lc(nome) || lc(p.nomeRegistro) === lc(nome)));
            if (!pers) return { conTurni: false, blocchi: [] };
            const mesi = {}, blocchi = [];
            for (let i = -1; i < 8; i++) {
                const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i);
                const ym = d.getFullYear() + '-' + p2(d.getMonth() + 1);
                if (!(ym in mesi)) { const m = daDb((await db.ref('gestionale_db/turni_mesi/' + ym).once('value')).val()); mesi[ym] = m && m.stato === 'pubblicato' ? m : null; }
                if (!mesi[ym]) continue;
                const sig = T.cellaDi(mesi[ym].celle || {}, pers.id, d.getDate());
                const def = T.trovaSigla(sigle, sig, pers.gruppo);
                if (!def || def.tipo !== 'lavoro' || !def.orario) continue;
                T.blocchi(def.orario).forEach(([a, b]) => blocchi.push([d.getTime() + a * 60e3, d.getTime() + b * 60e3]));
            }
            return { conTurni: true, blocchi };
        } catch (e) { console.warn('Promemoria turni:', e); return { conTurni: false, blocchi: [] }; }
    }

    /* ---------- iscrizione del telefono ---------- */
    async function iscrivi(prova) {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chiave(VAPID_PUB) });
        const op = window.currentLoggedOp || {};
        const t = await turni();
        const r = await invia('/iscrivi', { sub: sub.toJSON(), opId: op.id, nome: window.activeOp || '', ruolo: op.incarico || op.qualifica || '', conTurni: t.conTurni, blocchi: t.blocchi });
        if (prova) await invia('/prova', { sub: sub.toJSON() });
        return r && r.ok;
    }
    function banner() {
        if (document.getElementById('promBanner')) return;
        const grid = document.getElementById('dashNavGrid'); if (!grid) return;
        const b = document.createElement('div');
        b.id = 'promBanner';
        b.style.cssText = 'display:flex;gap:10px;align-items:center;background:#eff6ff;border:2px solid #93c5fd;border-radius:14px;padding:12px 14px;margin:0 0 12px;font:600 15px system-ui,sans-serif;color:#1e3a8a;position:relative;z-index:5;touch-action:manipulation;';
        b.innerHTML = '<span style="font-size:28px">🔔</span><span style="flex:1">Ricevi i promemoria sul telefono: igiene, parametri, HACCP e consegne di fine turno.</span>'
            + '<button type="button" id="promSi" style="background:#1d4ed8;color:#fff;border:0;border-radius:10px;padding:10px 14px;font:700 15px system-ui">Attiva</button>'
            + '<button type="button" id="promNo" aria-label="Non ora" style="background:none;border:0;font-size:20px;color:#64748b">✕</button>';
        grid.parentNode.insertBefore(b, grid);
        document.getElementById('promNo').onclick = () => { try { sessionStorage.setItem(KEY_NO, '1'); } catch (e) { } b.remove(); pulsantino(); };
        document.getElementById('promSi').onclick = async () => {
            b.querySelector('#promSi').textContent = '⏳';
            /* Alcuni telefoni non mostrano la richiesta (richiesta «silenziosa» di Chrome, app aperta dentro un'altra app…):
               la risposta non arriva mai. Dopo 6 secondi si spiega cosa fare e si continua a controllare il permesso. */
            let p = Notification.permission;
            try {
                p = await new Promise(res => {
                    let fatto = false; const fine = v => { if (!fatto) { fatto = true; clearInterval(iv); res(v); } };
                    const iv = setInterval(() => { if (Notification.permission !== 'default') fine(Notification.permission); }, 1000);
                    setTimeout(() => { if (!fatto) aiuto(b); }, 6000);
                    try { const r = Notification.requestPermission(fine); if (r && r.then) r.then(fine, () => fine(Notification.permission)); } catch (e) { fine(Notification.permission); }
                });
            } catch (e) { p = Notification.permission; }
            if (p !== 'granted') { b.innerHTML = '<span style="flex:1">🔕 Permesso negato. Per attivarle: impostazioni del telefono → App → Ponte D\'Oro → Notifiche.</span>'; return; }
            b.innerHTML = '<span style="flex:1">⏳ Attivazione…</span>';
            const ok = await Promise.race([iscrivi(true).catch(e => { console.warn(e); return false; }), new Promise(r => setTimeout(() => r(false), 20000))]);
            b.innerHTML = ok ? '<span style="flex:1">✅ Promemoria attivi: ti è arrivata una notifica di prova.</span>' : '<span style="flex:1">⚠️ Non riuscito: riprova più tardi.</span>';
            setTimeout(() => b.remove(), 6000);
        };
    }
    /* chiuso il riquadro con ✕: resta un pulsante piccolo in fondo alla Home per attivarli quando si vuole */
    function pulsantino() {
        if (document.getElementById('promPiccolo') || document.getElementById('promBanner')) return;
        const grid = document.getElementById('dashNavGrid'); if (!grid) return;
        const b = document.createElement('button'); b.type = 'button'; b.id = 'promPiccolo';
        b.style.cssText = 'display:block;width:100%;margin:12px 0 0;background:#fff;border:2px dashed #93c5fd;border-radius:12px;padding:12px;font:700 15px system-ui,sans-serif;color:#1d4ed8;position:relative;z-index:5;touch-action:manipulation;';
        b.textContent = '🔔 Attiva i promemoria sul telefono';
        b.onclick = () => { try { sessionStorage.removeItem(KEY_NO); } catch (e) { } b.remove(); banner(); };
        grid.parentNode.insertBefore(b, grid.nextSibling);
    }
    /* la richiesta di permesso non è comparsa: istruzioni (restano finché il permesso non cambia) */
    function aiuto(b) {
        const dentroAltraApp = /; wv\)|FBAN|FBAV|Instagram|WhatsApp/i.test(navigator.userAgent) || !navigator.serviceWorker.controller;
        b.innerHTML = '<span style="font-size:26px">ℹ️</span><span style="flex:1;font-weight:500">' + (dentroAltraApp
            ? "Il telefono non ha mostrato la richiesta: l'app è aperta dentro un'altra app. Aprila dall'icona <b>Ponte D'Oro</b> sulla schermata Home (o da Chrome) e tocca di nuovo «Attiva»."
            : "Il telefono non ha mostrato la richiesta. Guarda se in alto c'è una campanella 🔔 o un avviso «Notifiche bloccate» e tocca <b>Consenti</b>.<br>Altrimenti: <b>Impostazioni del telefono → App → Ponte D'Oro (o Chrome) → Notifiche → attiva</b>. Appena consentite, i promemoria si attivano da soli.")
            + '</span>';
    }
    async function avvia() {
        if (!supportato() || !sulTelefono()) return;
        if (Notification.permission === 'granted') { iscrivi(false).catch(e => console.warn('Promemoria:', e)); return; } // aggiorna turni e biglietto
        if (Notification.permission === 'default') {
            let no = false; try { no = sessionStorage.getItem(KEY_NO) === '1'; } catch (e) { }
            if (no) pulsantino(); else banner();
        }
    }

    /* ---------- registrazioni fatte (da qualunque dispositivo) ---------- */
    const giaDetti = new Set();
    function fatto(tipo, extra) {
        const k = tipo + ':' + oggi() + (extra ? ':' + JSON.stringify(extra) : '');
        if (giaDetti.has(k)) return; giaDetti.add(k);
        const op = window.currentLoggedOp || {};
        invia('/fatto', Object.assign({ tipo, data: oggi(), opId: op.id }, extra || {}));
    }
    /* Parametri vitali (lun/mer/ven): quanti ospiti hanno i parametri di oggi */
    function contaParametri() {
        const sel = document.getElementById('paramOspite'); if (!sel) return null;
        const ids = Array.from(sel.options).map(o => o.value).filter(Boolean);
        const vit = p => ['fc', 'spo2', 'tc'].some(k => p[k] && p[k] !== '-') || (p.pa && p.pa !== '-' && p.pa !== '/');
        const fatti = new Set((window.globalParametri || []).filter(p => p && p.data === oggi() && vit(p)).map(p => String(p.ospite_id)));
        return { totale: ids.length, fatti: ids.filter(id => fatti.has(String(id))).length };
    }
    function controllaParametri() {
        const c = contaParametri(); if (!c || !c.totale) return;
        if ([1, 3, 5].includes(new Date().getDay())) fatto('parametri', c);
        segnaParametri(c);
    }
    /* sul riquadro Parametri: «Oggi» nei giorni previsti */
    function segnaParametri(c) {
        const t = document.getElementById('tile-parametri'); if (!t) return;
        let s = t.querySelector('.prom-oggi');
        if (![1, 3, 5].includes(new Date().getDay())) { if (s) s.remove(); return; }
        c = c || contaParametri();
        if (!s) { s = document.createElement('div'); s.className = 'prom-oggi'; s.style.cssText = 'margin-top:4px;font:800 12px system-ui;color:#fff;background:#dc2626;border-radius:999px;padding:2px 9px;'; t.appendChild(s); }
        const manca = c && c.totale ? c.totale - c.fatti : null;
        if (manca === 0) { s.style.background = '#16a34a'; s.textContent = '✓ Fatti oggi'; }
        else { s.style.background = '#dc2626'; s.textContent = manca ? `Oggi · mancano ${manca}` : 'Da fare oggi'; }
    }

    /* ---------- aprire la scheda giusta dalla notifica ---------- */
    function apri(cosa) {
        if (!cosa) return;
        const vai = () => {
            if (!window.currentLoggedOp || typeof window.openApp !== 'function') return false;
            if (cosa === 'igiene') { window.openApp('consarg'); setTimeout(() => { try { window.caScegliTopic && window.caScegliTopic('igiene'); } catch (e) { } }, 200); }
            else window.openApp(cosa);
            return true;
        };
        if (!vai()) { try { sessionStorage.setItem('pd_prom_apri', cosa); } catch (e) { } }
    }
    function dopoAccesso() {
        let c = null; try { c = sessionStorage.getItem('pd_prom_apri'); sessionStorage.removeItem('pd_prom_apri'); } catch (e) { }
        if (c) setTimeout(() => apri(c), 400);
        setTimeout(avvia, 1500);
        setTimeout(() => { segnaParametri(); }, 4000);
    }
    try { const q = new URLSearchParams(location.search).get('apri'); if (q) sessionStorage.setItem('pd_prom_apri', q); } catch (e) { }
    if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.tipo === 'pd-apri') apri(e.data.apri); });

    window.PDProm = { dopoAccesso, fatto, controllaParametri, segnaParametri, apri, iscrivi };
})();
