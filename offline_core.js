/* ============================================================================
   PDOffline — il gestionale continua a funzionare anche quando cade la rete (11/12/2026).
   Va incluso SUBITO DOPO firebase-database.js (e prima di auth_gate.js / db_nodi.js) in ogni pagina del personale.

   Cosa fa, senza cambiare le pagine:
   1. LETTURA: ogni dato che arriva dal server viene copiato nel dispositivo (IndexedDB). Se manca la rete,
      le pagine ricevono l'ultima copia salvata (elenco ospiti, terapie, consegne, profili per l'accesso…).
   2. SCRITTURA: senza rete ogni registrazione va in una «coda» salvata nel dispositivo (resiste anche alla
      chiusura dell'app o allo spegnimento del tablet) e la pagina prosegue subito, senza restare bloccata su
      «salvataggio». Appena torna la rete la coda viene inviata da sola, nell'ordine in cui è stata scritta.
      Gli orari «del server» vengono fissati all'ora reale della registrazione, non a quella dell'invio.
   3. FIRME: senza rete l'immagine della firma viene tenuta dentro la registrazione stessa (e caricata
      nell'archivio quando torna la rete). Foto e documenti grandi invece richiedono la rete.
   4. HACCP (Firestore): copia locale attiva; le registrazioni senza rete restano nel dispositivo e partono dopo.
   Un'etichetta in basso a sinistra dice «Senza rete · N in attesa» e poi «Invio…» / «Tutto inviato».
   ============================================================================ */
(function () {
    'use strict';
    if (!window.firebase || !firebase.database || !firebase.database.Reference || !firebase.database.Query) return;
    if (window.PDOffline) return;

    /* ---------------- IndexedDB (cache dei dati + coda delle scritture) ---------------- */
    let dbP = null;
    function idb() {
        if (dbP) return dbP;
        dbP = new Promise((res, rej) => {
            try {
                const r = indexedDB.open('pd_offline', 1);
                r.onupgradeneeded = () => {
                    const d = r.result;
                    if (!d.objectStoreNames.contains('cache')) d.createObjectStore('cache', { keyPath: 'k' });
                    if (!d.objectStoreNames.contains('coda')) d.createObjectStore('coda', { keyPath: 'n', autoIncrement: true });
                };
                r.onsuccess = () => res(r.result);
                r.onerror = () => rej(r.error);
            } catch (e) { rej(e); }
        });
        dbP.catch(() => {});
        return dbP;
    }
    function tx(store, modo, fn) {
        return idb().then(d => new Promise((res, rej) => {
            const t = d.transaction(store, modo), s = t.objectStore(store);
            let out; const r = fn(s);
            if (r) r.onsuccess = () => { out = r.result; };
            t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
        }));
    }
    const leggiCache = (k) => tx('cache', 'readonly', s => s.get(k)).catch(() => null);
    const scriviCache = (k, v) => tx('cache', 'readwrite', s => s.put({ k, v, t: Date.now() })).catch(() => {});
    const tuttaCoda = () => tx('coda', 'readonly', s => s.getAll()).then(l => l || []).catch(() => []);
    const accodaR = (x) => tx('coda', 'readwrite', s => s.add(x)).then(() => aggiornaEtichetta()).catch(e => console.error('Coda offline:', e));
    const togliDaCoda = (n) => tx('coda', 'readwrite', s => s.delete(n)).catch(() => {});
    const aggiornaInCoda = (x) => tx('coda', 'readwrite', s => s.put(x)).catch(() => {});

    /* ---------------- Stato della connessione ---------------- */
    const Q = firebase.database.Query.prototype, R = firebase.database.Reference.prototype;
    const orig = { on: Q.on, off: Q.off, once: Q.once, set: R.set, update: R.update, remove: R.remove, push: R.push };
    let connesso = false, monitor = false, offsetServer = 0, inizioMonitor = 0;
    const alCambio = [];
    function avviaMonitor() {
        if (monitor) return;
        try {
            if (!firebase.apps || !firebase.apps.length) return;
            const d = firebase.database();
            monitor = true; inizioMonitor = Date.now();
            orig.on.call(d.ref('.info/serverTimeOffset'), 'value', s => { offsetServer = Number(s.val()) || 0; });
            orig.on.call(d.ref('.info/connected'), 'value', s => {
                const prima = connesso; connesso = !!s.val();
                if (connesso !== prima) { alCambio.forEach(f => { try { f(connesso); } catch (e) { } }); aggiornaEtichetta(); if (connesso) setTimeout(svuotaCoda, 1500); }
            });
            setTimeout(aggiornaEtichetta, 2500);
        } catch (e) { monitor = false; }
    }
    /* «senza rete» = il browser lo dice, oppure Firebase non riesce a collegarsi da più di 3,5 secondi
       (all'apertura serve un attimo per collegarsi: in quel momento NON si usa la copia salvata) */
    const senzaRete = () => {
        avviaMonitor();
        if (navigator.onLine === false) return true;
        return monitor && !connesso && (Date.now() - inizioMonitor) > 3500;
    };

    /* ---------------- Utilità sui percorsi ---------------- */
    const suffissi = new WeakMap(); // query → filtri (limitToLast, orderBy…), per tenere copie distinte
    ['orderByKey', 'orderByChild', 'orderByValue', 'orderByPriority', 'limitToFirst', 'limitToLast', 'startAt', 'startAfter', 'endAt', 'endBefore', 'equalTo'].forEach(m => {
        const o = Q[m]; if (typeof o !== 'function') return;
        Q[m] = function () {
            const q = o.apply(this, arguments);
            try { suffissi.set(q, (suffissi.get(this) || '') + '|' + m + JSON.stringify(Array.from(arguments))); } catch (e) { }
            return q;
        };
    });
    function percorso(q) {
        try {
            const r = q.ref || q, tot = r.toString(), rad = r.root.toString();
            let p = decodeURIComponent(tot.slice(rad.length));
            if (!p.startsWith('/')) p = '/' + p;
            return p.replace(/\/+$/, '') || '/';
        } catch (e) { return null; }
    }
    const chiave = (q) => { const p = percorso(q); return p === null ? null : p + (suffissi.get(q) || ''); };
    const escluso = (q) => { const p = percorso(q); return !p || p.startsWith('/.info'); };
    const copia = (v) => (v === undefined || v === null) ? null : JSON.parse(JSON.stringify(v));

    /* Ordine delle chiavi come Firebase: prima i numeri interi (crescenti), poi il resto in ordine alfabetico */
    function ordina(keys) {
        const num = k => /^-?\d{1,15}$/.test(k);
        return keys.sort((a, b) => { const na = num(a), nb = num(b); if (na && nb) return Number(a) - Number(b); if (na) return -1; if (nb) return 1; return a < b ? -1 : a > b ? 1 : 0; });
    }
    /* Istantanea «finta» con la stessa forma di quella di Firebase */
    function istantanea(val, key, ref) {
        const v = (val === undefined) ? null : val;
        const s = {
            key: key === undefined ? null : key, ref: ref || null, __daCopiaLocale: true,
            val: () => copia(v), exportVal: () => copia(v),
            exists: () => v !== null,
            child: (p) => {
                let x = v; const parti = String(p).split('/').filter(Boolean);
                for (const k of parti) x = (x && typeof x === 'object') ? x[k] : undefined;
                return istantanea(x === undefined ? null : x, parti[parti.length - 1], ref && ref.child ? ref.child(String(p)) : null);
            },
            hasChild: (p) => s.child(p).exists(),
            hasChildren: () => !!(v && typeof v === 'object' && Object.keys(v).length),
            numChildren: () => (v && typeof v === 'object') ? Object.keys(v).length : 0,
            forEach: (cb) => {
                if (!v || typeof v !== 'object') return false;
                for (const k of ordina(Object.keys(v))) if (cb(istantanea(v[k], k, ref && ref.child ? ref.child(k) : null)) === true) return true;
                return false;
            },
            toJSON: () => copia(v)
        };
        return s;
    }
    const nomeDa = (q) => { try { return (q.ref || q).key; } catch (e) { return null; } };

    /* Salvataggio (raggruppato) delle copie locali */
    const inAttesaCache = new Map(); let timerCache = null;
    function salvaPoi(k, v) {
        if (!k) return;
        inAttesaCache.set(k, v);
        if (!timerCache) timerCache = setTimeout(() => { timerCache = null; const l = Array.from(inAttesaCache); inAttesaCache.clear(); l.forEach(([kk, vv]) => scriviCache(kk, vv)); }, 1200);
    }

    /* ---------------- LETTURE ---------------- */
    const serviteDaCopia = new Set(); // ascolti a cui abbiamo dato la copia locale: le scritture fatte senza rete vanno mostrate anche lì
    const involucri = new WeakMap(); // callback originale → { chiave: involucro }

    Q.on = function (tipo, cb, annulla, ctx) {
        if (tipo !== 'value' || typeof cb !== 'function' || escluso(this)) return orig.on.apply(this, arguments);
        const q = this, k = chiave(q);
        const stato = { reale: false, q, k, p: percorso(q), cb, ctx: (annulla && typeof annulla === 'object') ? annulla : ctx, valore: null, attivo: true };
        const inv = function (s) {
            stato.reale = true; serviteDaCopia.delete(stato);
            try { salvaPoi(k, s.val()); } catch (e) { }
            return cb.apply(this, arguments);
        };
        let m = involucri.get(cb); if (!m) { m = {}; involucri.set(cb, m); }
        m[k] = { inv, stato };
        const r = orig.on.call(q, tipo, inv, annulla, ctx);
        avviaMonitor();
        const prova = () => {
            if (stato.reale || !stato.attivo) return;
            if (!senzaRete()) { if (!connesso) setTimeout(prova, 700); else setTimeout(prova, 5000); return; }
            leggiCache(k).then(c => {
                if (!c || stato.reale || !stato.attivo) return;
                stato.valore = c.v; serviteDaCopia.add(stato);
                try { cb.call(stato.ctx || null, istantanea(c.v, nomeDa(q), q.ref || q)); } catch (e) { console.error(e); }
            });
        };
        setTimeout(prova, 300);
        return r === inv ? cb : r;
    };
    Q.off = function (tipo, cb, ctx) {
        try {
            if (typeof cb === 'function') {
                const m = involucri.get(cb), k = chiave(this);
                if (m && m[k]) { m[k].stato.attivo = false; serviteDaCopia.delete(m[k].stato); const inv = m[k].inv; delete m[k]; return orig.off.call(this, tipo, inv, ctx); }
            } else {
                const p = chiave(this); serviteDaCopia.forEach(s => { if (s.k === p && (!tipo || tipo === 'value')) { s.attivo = false; serviteDaCopia.delete(s); } });
            }
        } catch (e) { }
        return orig.off.apply(this, arguments);
    };
    Q.once = function (tipo, ok, ko, ctx) {
        if (tipo !== 'value' || escluso(this)) return orig.once.apply(this, arguments);
        const q = this, k = chiave(q);
        const okFn = typeof ok === 'function' ? ok : null;
        const koFn = typeof ko === 'function' ? ko : null;
        const ctxReale = (ko && typeof ko === 'object') ? ko : ctx;
        avviaMonitor();
        const p = new Promise((res, rej) => {
            let fatto = false;
            orig.once.call(q, 'value').then(s => { try { salvaPoi(k, s.val()); } catch (e) { } if (!fatto) { fatto = true; res(s); } },
                e => { if (fatto) return; leggiCache(k).then(c => { if (fatto) return; fatto = true; if (c) res(istantanea(c.v, nomeDa(q), q.ref || q)); else rej(e); }); });
            const prova = () => {
                if (fatto) return;
                if (!senzaRete()) return setTimeout(prova, 700);  // collegati (o in collegamento): aspetto il server
                leggiCache(k).then(c => { if (fatto || !c) return; fatto = true; res(istantanea(c.v, nomeDa(q), q.ref || q)); });
            };
            setTimeout(prova, 300);
        });
        if (okFn || koFn) p.then(s => okFn && okFn.call(ctxReale || null, s), e => koFn && koFn.call(ctxReale || null, e));
        return p;
    };

    /* Applica una scrittura fatta senza rete alle copie già mostrate (così la pagina la vede subito) */
    function applica(sotto, op, rel, v) {
        const parti = rel.split('/').filter(Boolean);
        if (!parti.length) return op === 'remove' ? null : (op === 'update' ? Object.assign({}, (sotto && typeof sotto === 'object') ? sotto : {}, v) : v);
        const base = (sotto && typeof sotto === 'object') ? Object.assign({}, sotto) : {};
        const [h, ...t] = parti;
        const nuovo = applica(base[h], op, t.join('/'), v);
        if (nuovo === null || nuovo === undefined) delete base[h]; else base[h] = nuovo;
        return Object.keys(base).length ? base : null;
    }
    function rifletti(op, p, v) {
        const tocca = [];
        serviteDaCopia.forEach(s => {
            if (!s.attivo || s.reale || !s.p) return;
            if (p === s.p || p.startsWith(s.p === '/' ? '/' : s.p + '/')) tocca.push(s);
        });
        tocca.forEach(s => {
            const rel = p.slice(s.p.length);
            if (op === 'update' && v && typeof v === 'object') Object.keys(v).forEach(kk => { s.valore = applica(s.valore, 'set', rel + '/' + kk, v[kk]); });
            else s.valore = applica(s.valore, op, rel, v);
            scriviCache(s.k, s.valore);
            try { s.cb.call(s.ctx || null, istantanea(s.valore, nomeDa(s.q), s.q.ref || s.q)); } catch (e) { console.error(e); }
        });
    }

    /* ---------------- SCRITTURE ---------------- */
    // {".sv":"timestamp"} va fissato ADESSO: inviato più tardi diventerebbe l'ora dell'invio
    function fissaOrari(v) {
        if (v && typeof v === 'object') {
            if (v['.sv'] === 'timestamp' && Object.keys(v).length === 1) return Date.now() + offsetServer;
            const o = Array.isArray(v) ? [] : {};
            Object.keys(v).forEach(k => { o[k] = fissaOrari(v[k]); });
            return o;
        }
        return v;
    }
    function campiOrario(v, base, out) {
        if (v && typeof v === 'object') {
            if (v['.sv'] === 'timestamp' && Object.keys(v).length === 1) out.push(base);
            else Object.keys(v).forEach(k => campiOrario(v[k], base ? base + '/' + k : k, out));
        }
        return out;
    }
    function inCoda(op, ref, v, cbFine) {
        const p = percorso(ref);
        const val = op === 'remove' ? null : fissaOrari(copia(v === undefined ? null : v));
        accodaR({ op, p, v: val, t: Date.now(), prove: 0, sv: op === 'remove' ? [] : campiOrario(v, '', []) });
        if (op === 'update' && val) Object.keys(val).forEach(k => rifletti('set', (p === '/' ? '' : p) + '/' + k.replace(/^\/+/, ''), val[k]));
        else rifletti(op, p, val);
        if (typeof cbFine === 'function') setTimeout(() => { try { cbFine(null); } catch (e) { } }, 0);
        return Promise.resolve();
    }
    const silenzia = (pr) => { try { if (pr && pr.catch) pr.catch(() => { }); } catch (e) { } };

    R.set = function (v, cb) {
        if (escluso(this) || !senzaRete()) return orig.set.apply(this, arguments);
        silenzia(orig.set.call(this, v));            // Firebase aggiorna subito le pagine aperte; la coda garantisce l'invio
        return inCoda('set', this, v, cb);
    };
    R.update = function (v, cb) {
        if (escluso(this) || !senzaRete()) return orig.update.apply(this, arguments);
        silenzia(orig.update.call(this, v));
        return inCoda('update', this, v, cb);
    };
    R.remove = function (cb) {
        if (escluso(this) || !senzaRete()) return orig.remove.apply(this, arguments);
        silenzia(orig.remove.call(this));
        return inCoda('remove', this, null, cb);
    };
    R.push = function (v, cb) {
        if (v === undefined || escluso(this) || !senzaRete()) return orig.push.apply(this, arguments);
        const nuovo = orig.push.call(this);            // solo la chiave, nessuna scrittura
        nuovo.set(v, cb);                              // passa dalla coda
        const pulito = this.child(nuovo.key);
        const pr = Promise.resolve(pulito);
        nuovo.then = (a, b) => pr.then(a, b);
        nuovo.catch = (b) => pr.catch(b);
        return nuovo;
    };

    /* ---------------- Invio della coda quando torna la rete ---------------- */
    let svuotando = false, ultimoErrore = '';
    // Firebase invia per conto suo anche la scrittura fatta senza rete; per i registri che si possono solo
    // aggiungere (audit, archivio) il secondo invio dalla coda viene rifiutato perché il dato esiste già.
    // In quel caso, se sul server c'è esattamente quanto era in coda, la registrazione è arrivata: la tolgo.
    function normale(v) {
        if (v === null || v === undefined) return null;
        if (typeof v !== 'object') return v;
        const o = {};
        Object.keys(v).sort().forEach(k => { const n = normale(v[k]); if (n !== null) o[k] = n; });
        return Object.keys(o).length ? o : null;
    }
    function senzaOrari(v, campi) {
        if (!campi || !campi.length || !v || typeof v !== 'object') return v;
        const o = copia(v);
        campi.forEach(c => { const parti = c.split('/'); let x = o; for (let i = 0; i < parti.length - 1 && x; i++) x = x[parti[i]]; if (x && typeof x === 'object') delete x[parti[parti.length - 1]]; });
        return o;
    }
    async function giaArrivata(x) {
        if (x.op === 'file') return false;
        const base = x.p === '/' ? '' : x.p.slice(1);
        const leggi = async (rel) => { const r = firebase.database().ref(rel || undefined); return (await orig.once.call(r, 'value')).val(); };
        const uguale = (a, b, campi) => JSON.stringify(normale(senzaOrari(a, campi))) === JSON.stringify(normale(senzaOrari(b, campi)));
        if (x.op === 'remove') return (await leggi(base)) === null;
        if (x.op === 'set') return uguale(await leggi(base), x.v, x.sv);
        for (const k of Object.keys(x.v || {})) {
            const rel = (base ? base + '/' : '') + k.replace(/^\/+/, '');
            const campi = (x.sv || []).filter(c => c === k || c.startsWith(k + '/')).map(c => c.slice(k.length + 1)).filter(Boolean);
            if ((x.sv || []).includes(k)) { if ((await leggi(rel)) === null) return false; continue; }
            if (!uguale(await leggi(rel), x.v[k], campi)) return false;
        }
        return true;
    }
    async function svuotaCoda() {
        if (svuotando || senzaRete()) return;
        try { if (firebase.auth && !firebase.auth().currentUser) { aggiornaEtichetta(); return; } } catch (e) { }
        svuotando = true; aggiornaEtichetta();
        const lavora = async () => {
            const lista = (await tuttaCoda()).sort((a, b) => a.n - b.n);
            for (const x of lista) {
                if (senzaRete()) break;
                try {
                    if (x.op === 'file') { await caricaFile(x); }
                    else {
                        const r = firebase.database().ref(x.p === '/' ? undefined : x.p.slice(1));
                        if (x.op === 'set') await orig.set.call(r, x.v);
                        else if (x.op === 'update') await orig.update.call(r, x.v);
                        else if (x.op === 'remove') await orig.remove.call(r);
                    }
                    await togliDaCoda(x.n);
                } catch (e) {
                    if (/permission/i.test(String((e && (e.code || e.message)) || e))) {
                        let ok = false; try { ok = await giaArrivata(x); } catch (e2) { }
                        if (ok) { await togliDaCoda(x.n); continue; }
                    }
                    x.prove = (x.prove || 0) + 1; x.errore = String((e && (e.code || e.message)) || e).slice(0, 200);
                    ultimoErrore = x.errore; await aggiornaInCoda(x);
                    console.warn('Coda offline: invio non riuscito', x.p, x.errore);
                    if (/network|disconnect|offline/i.test(x.errore)) break;
                }
            }
        };
        try {
            if (navigator.locks && navigator.locks.request) await navigator.locks.request('pd-coda-offline', lavora);
            else await lavora();
        } finally { svuotando = false; aggiornaEtichetta(); }
    }
    setInterval(() => { if (!senzaRete()) svuotaCoda(); }, 30000);
    window.addEventListener('online', () => setTimeout(svuotaCoda, 2000));

    /* ---------------- Firme e file (Firebase Storage) ---------------- */
    const LIMITE_FILE = 400 * 1024;
    const blobADati = (b) => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = () => rej(f.error); f.readAsDataURL(b); });
    function datiABlob(u) { const [h, b] = u.split(','); const ct = (h.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream'; const bin = atob(b); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: ct }); }
    async function caricaFile(x) {
        const r = firebase.storage().ref(x.p);
        await r.put(datiABlob(x.d), x.ct ? { contentType: x.ct } : undefined);
    }
    function compitoFinto(ref, pr) {
        const t = pr.then(() => ({ ref, state: 'success', bytesTransferred: 1, totalBytes: 1, metadata: {} }));
        return { then: (a, b) => t.then(a, b), catch: (b) => t.catch(b), on: (ev, avanz, err, fine) => { t.then(s => { if (typeof fine === 'function') fine(); else if (avanz && typeof avanz.complete === 'function') avanz.complete(); }, e => { if (typeof err === 'function') err(e); else if (avanz && typeof avanz.error === 'function') avanz.error(e); }); return () => { }; }, cancel: () => false, pause: () => false, resume: () => false, get snapshot() { return { ref, state: 'running' }; } };
    }
    function patchStorage() {
        try {
            if (!firebase.storage) return;
            const P = Object.getPrototypeOf(firebase.storage().ref());
            if (!P || P.__pdOffline) return;
            P.__pdOffline = true;
            const put = P.put, putString = P.putString, url = P.getDownloadURL;
            const offlinePut = function (blob, meta) {
                const ref = this;
                const pr = (async () => {
                    if (!blob || blob.size > LIMITE_FILE) throw { code: 'storage/offline', message: 'Senza rete non si possono caricare foto o documenti: riprova quando torna la connessione.' };
                    const d = await blobADati(blob);
                    ref.__datiLocali = d;
                    await accodaR({ op: 'file', p: ref.fullPath, d, ct: (meta && meta.contentType) || blob.type || '', t: Date.now(), prove: 0 });
                })();
                return compitoFinto(ref, pr);
            };
            P.put = function (blob, meta) { return senzaRete() ? offlinePut.call(this, blob, meta) : put.apply(this, arguments); };
            if (putString) P.putString = function (s, fmt, meta) {
                if (!senzaRete()) return putString.apply(this, arguments);
                let b;
                try { b = (fmt === 'data_url' || /^data:/.test(s)) ? datiABlob(s) : new Blob([s], { type: (meta && meta.contentType) || 'text/plain' }); } catch (e) { b = null; }
                return offlinePut.call(this, b, meta);
            };
            P.getDownloadURL = function () { return this.__datiLocali ? Promise.resolve(this.__datiLocali) : url.apply(this, arguments); };
        } catch (e) { console.warn('Offline storage:', e); }
    }

    /* ---------------- HACCP (Firestore) ---------------- */
    function patchFirestore() {
        try {
            if (!firebase.firestore) return;
            const fs = firebase.firestore();
            if (fs.__pdOffline) return;
            fs.__pdOffline = true;
            fs.enablePersistence({ synchronizeTabs: true }).catch(e => console.warn('Copia locale HACCP non attiva:', e && e.code));
            const DP = Object.getPrototypeOf(fs.doc('pd_offline/prova')), CP = Object.getPrototypeOf(fs.collection('pd_offline'));
            ['set', 'update', 'delete'].forEach(m => {
                const o = DP[m]; if (typeof o !== 'function') return;
                DP[m] = function () { if (!senzaRete()) return o.apply(this, arguments); silenzia(o.apply(this, arguments)); conteggioFS++; aggiornaEtichetta(); return Promise.resolve(); };
            });
            const add = CP.add;
            if (typeof add === 'function') CP.add = function (dati) { if (!senzaRete()) return add.apply(this, arguments); const d = this.doc(); d.set(dati); return Promise.resolve(d); };
        } catch (e) { console.warn('Offline HACCP:', e); }
    }
    let conteggioFS = 0;

    /* Attivazione: subito dopo initializeApp dell'app principale */
    const init = firebase.initializeApp;
    firebase.initializeApp = function (opz, nome) {
        const app = init.apply(this, arguments);
        if (!nome || nome === '[DEFAULT]') { try { avviaMonitor(); patchFirestore(); patchStorage(); } catch (e) { } }
        return app;
    };
    if (firebase.apps && firebase.apps.length) { avviaMonitor(); patchFirestore(); patchStorage(); }

    /* ---------------- Etichetta di stato ---------------- */
    let etichetta = null, timerEt = null;
    function aggiornaEtichetta() {
        if (window.top !== window) return;
        clearTimeout(timerEt);
        timerEt = setTimeout(async () => {
            const n = (await tuttaCoda()).length;
            if (!etichetta && document.body) {
                etichetta = document.createElement('div');
                etichetta.id = 'pdOfflineStato';
                etichetta.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:2147483000;padding:7px 12px;border-radius:999px;font:700 13px system-ui,Segoe UI,Arial,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25);display:none;pointer-events:auto;cursor:default;';
                etichetta.title = 'Le registrazioni fatte senza rete restano salvate in questo dispositivo e vengono inviate da sole appena torna la connessione.';
                document.body.appendChild(etichetta);
            }
            if (!etichetta) return;
            const sr = senzaRete() && monitor;
            let senzaUtente = false; try { senzaUtente = !!(firebase.auth && !firebase.auth().currentUser); } catch (e) { }
            let testo = '', colore = '';
            if (sr) { testo = '📴 Senza rete' + (n ? ` · ${n} in attesa` : ' · si lavora sulla copia salvata'); colore = '#b45309'; }
            else if (n && svuotando) { testo = `🔄 Invio di ${n} registrazioni…`; colore = '#1d4ed8'; }
            else if (n && senzaUtente) { testo = `🔑 ${n} in attesa: rifai l'accesso per inviarle`; colore = '#b91c1c'; }
            else if (n) { testo = `⚠️ ${n} in attesa di invio` ; colore = '#b91c1c'; etichetta.title = 'Ultimo errore: ' + (ultimoErrore || '—'); }
            etichetta.textContent = testo;
            etichetta.style.background = colore; etichetta.style.color = '#fff';
            etichetta.style.display = testo ? 'block' : 'none';
        }, 200);
    }
    document.addEventListener('DOMContentLoaded', () => setTimeout(aggiornaEtichetta, 1500));
    if (window.top === window) setInterval(aggiornaEtichetta, 8000); // le pagine interne (riquadri) scrivono nella stessa coda

    /* attendiRete(ms): true appena Firebase è collegato, false se entro ms non si collega (o il browser è senza rete) */
    function attendiRete(ms) {
        avviaMonitor();
        if (navigator.onLine === false) return Promise.resolve(false);
        if (connesso) return Promise.resolve(true);
        return new Promise(res => {
            let fatto = false; const f = (c) => { if (c && !fatto) { fatto = true; res(true); } };
            alCambio.push(f);
            setTimeout(() => { if (!fatto) { fatto = true; res(connesso); } }, ms || 4000);
        });
    }
    window.PDOffline = {
        attendiRete,
        connesso: () => !senzaRete(),
        alCambio: (f) => { alCambio.push(f); },
        inAttesa: () => tuttaCoda().then(l => l.length),
        svuotaCoda,
        aggiornaEtichetta
    };
})();
