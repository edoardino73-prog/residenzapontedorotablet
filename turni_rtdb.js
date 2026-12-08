/* Turni del personale – collegamento al database di Ponte D'Oro (Firebase Realtime Database v8).
   La pagina dei turni nasce sul gestionale di Villa Silvana (Firestore): qui le stesse funzioni
   (doc, collection, getDoc, setDoc, addDoc, onSnapshot, query, where, runTransaction) lavorano
   sui nodi gestionale_db/<raccolta>/<documento>.
   Per conservare i dati così come sono:
   - gli elenchi (array) diventano { __arr: n, i0: …, i1: … } e tornano elenchi alla lettura (anche quelli vuoti);
   - le chiavi numeriche (i giorni del mese: 1, 2, 3…) diventano «_n1», «_n2»… così il database non le trasforma in elenchi;
   - i caratteri che il database non accetta nelle chiavi (. # $ / [ ]) vengono codificati. */
(function (W) {
    'use strict';
    const NODO = 'gestionale_db';
    const rdb = () => W.firebase.database();

    const encK = k => { k = String(k); if (/^\d+$/.test(k)) k = '_n' + k; return k.replace(/[.#$\/\[\]%]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')); };
    const decK = k => { k = String(k).replace(/%([0-9A-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16))); return /^_n\d+$/.test(k) ? k.slice(2) : k; };
    function aDb(v) {
        if (v === undefined || (typeof v === 'number' && !isFinite(v))) return undefined;
        if (v === null || typeof v !== 'object') return v;
        if (Array.isArray(v)) { const o = { __arr: v.length }; v.forEach((x, i) => { const y = aDb(x); if (y !== undefined && y !== null) o['i' + i] = y; }); return o; }
        const o = {}; Object.keys(v).forEach(k => { const y = aDb(v[k]); if (y !== undefined && y !== null) o[encK(k)] = y; }); return o;
    }
    function daDb(v) {
        if (v === null || typeof v !== 'object') return v;
        if (Array.isArray(v)) return v.map(daDb); // dati scritti da altre pagine
        if (typeof v.__arr === 'number') { const a = []; for (let i = 0; i < v.__arr; i++) a.push(v['i' + i] === undefined ? null : daDb(v['i' + i])); return a; }
        const o = {}; Object.keys(v).forEach(k => { o[decK(k)] = daDb(v[k]); }); return o;
    }

    /* Dati riservati alla Direzione (tariffe e costi del personale): stanno FUORI da gestionale_db, in un nodo
       che le regole fanno leggere e scrivere solo ai profili di gestione (gestionale_db è leggibile da tutti gli operatori attivi). */
    const RISERVATI = { turni_economia: 'gestionale_riservato' };
    const percorso = (coll, id) => (RISERVATI[coll] || NODO) + '/' + coll + (id !== undefined ? '/' + encK(id) : '');
    const db = { tipo: 'rtdb' };
    const doc = (_db, coll, id) => ({ tipo: 'doc', coll, id: String(id), path: percorso(coll, id) });
    const collection = (_db, coll) => ({ tipo: 'coll', coll, path: percorso(coll), filtri: [] });
    const where = (campo, op, val) => ({ campo, op, val });
    const query = (c, ...f) => Object.assign({}, c, { filtri: (c.filtri || []).concat(f) });
    const passa = (d, f) => f.every(x => { const v = d[x.campo]; switch (x.op) { case '==': return v === x.val; case '>=': return v >= x.val; case '<=': return v <= x.val; case '>': return v > x.val; case '<': return v < x.val; default: return true; } });

    const snapDoc = (id, raw) => { const dati = raw == null ? null : daDb(raw); return { id, exists: () => dati != null, data: () => dati == null ? undefined : JSON.parse(JSON.stringify(dati)) }; };
    const snapColl = (raw, filtri) => {
        const docs = [];
        Object.keys(raw || {}).forEach(k => { const d = daDb(raw[k]); if (!d || typeof d !== 'object' || !passa(d, filtri || [])) return; const id = decK(k); docs.push({ id, data: () => JSON.parse(JSON.stringify(d)) }); });
        return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) };
    };

    function onSnapshot(ref, cb, errCb) {
        const r = rdb().ref(ref.path);
        const h = s => { try { cb(ref.tipo === 'doc' ? snapDoc(ref.id, s.val()) : snapColl(s.val(), ref.filtri)); } catch (e) { console.error(e); } };
        const he = e => { if (errCb) errCb(e); else console.warn('Lettura non riuscita', ref.path, e); };
        r.on('value', h, he);
        return () => { try { if (r.off) r.off('value', h); } catch (e) { } };
    }
    async function getDoc(ref) { const s = await rdb().ref(ref.path).once('value'); return snapDoc(ref.id, s.val()); }
    async function setDoc(ref, dati, opz) {
        if (opz && opz.merge) { const cur = (await getDoc(ref)).data() || {}; dati = Object.assign(cur, dati); }
        await rdb().ref(ref.path).set(aDb(dati));
    }
    const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    async function addDoc(collRef, dati) { const id = nuovoId(); await rdb().ref(collRef.path + '/' + id).set(aDb(dati)); return { id }; }

    /* Transazione ottimista: legge, calcola, poi scrive solo se nel frattempo nessuno ha cambiato il documento (altrimenti ricomincia). */
    async function runTransaction(_db, fn) {
        for (let giro = 0; giro < 6; giro++) {
            const letti = {}, scritture = [];
            const tx = {
                get: async ref => { const s = await rdb().ref(ref.path).once('value'); letti[ref.path] = s.val(); return snapDoc(ref.id, s.val()); },
                set: (ref, dati) => { scritture.push({ ref, dati }); },
                update: (ref, dati) => { scritture.push({ ref, dati, merge: true }); }
            };
            const out = await fn(tx);
            let conflitto = false;
            for (const w of scritture) {
                const atteso = letti[w.ref.path], uguale = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);
                const nuovo = w.merge ? aDb(Object.assign(daDb(atteso) || {}, w.dati)) : aDb(w.dati);
                const res = await rdb().ref(w.ref.path).transaction(cur => {
                    if (atteso === undefined || uguale(cur, atteso)) return nuovo;
                    if (cur === null) return nuovo; // cache locale vuota: il server la confronta e, se diversa, richiama con il valore vero
                    return undefined; // qualcun altro ha scritto nel frattempo
                });
                if (res && res.committed === false) { conflitto = true; break; }
            }
            if (!conflitto) return out;
        }
        throw new Error('Troppe modifiche contemporanee: riprova.');
    }

    /* ---- chi è collegato (dalla sessione di accesso del gestionale) ---- */
    function operatore() {
        try { const raw = W.localStorage.getItem('ponte_doro_logged_op') || W.sessionStorage.getItem('ponte_doro_desktop_op'); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
    }
    const nomeOp = o => o ? (String(o.nome || '') + ' ' + String(o.cognome || '')).trim() : '';
    function audit(tipo, dettaglio) {
        const o = operatore(), id = Date.now() + Math.floor(Math.random() * 1000);
        return rdb().ref(NODO + '/audit_logs/' + id).set({
            id, timestamp: new Date().toISOString(), operatore_id: o ? o.id : 'NON_ID',
            operatore_nome: o ? nomeOp(o) + ' [' + (o.incarico || '-') + ']' : 'Sistema',
            ospite_id: '-', ospite_nome: 'Generale / Struttura', tipo_operazione: tipo, modulo: 'TURNI DEL PERSONALE', dettaglio: String(dettaglio || '').slice(0, 900)
        });
    }
    /* responsabili dei turni: gestionale_db/turni_responsabili/<id operatore> = true (li sceglie la Direzione) */
    function seguiResponsabili(cb) { const r = rdb().ref(NODO + '/turni_responsabili'); r.on('value', s => cb(s.val() || {}), () => cb({})); }
    function impostaResponsabile(opId, si) { return rdb().ref(NODO + '/turni_responsabili/' + opId).set(si ? true : null); }
    function seguiOperatori(cb) {
        rdb().ref(NODO + '/operatori').on('value', s => {
            const v = s.val() || {}, l = (Array.isArray(v) ? v : Object.values(v)).filter(o => o && o.id !== undefined && String(o.attivo) !== 'false');
            cb(l.map(o => ({ id: String(o.id), name: nomeOp(o), incarico: o.incarico || '' })).filter(o => o.name).sort((a, b) => a.name.localeCompare(b.name)));
        }, () => cb([]));
    }

    W.TurniDB = { db, doc, collection, getDoc, setDoc, addDoc, onSnapshot, query, where, runTransaction, operatore, nomeOp, audit, seguiResponsabili, impostaResponsabile, seguiOperatori, _aDb: aDb, _daDb: daDb };
})(window);
