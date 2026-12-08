/* ============================================================================
   DbNodi — carica dal database SOLO le sezioni che la pagina usa, invece dell'intero archivio.
   Prima ogni pagina ascoltava tutto «gestionale_db» (registro attività, firme, foto, tutto),
   lo riscaricava per intero e ridisegnava tutto a ogni modifica fatta da chiunque.
   Ora: un ascolto per sezione, prima visualizzazione quando sono arrivate tutte,
   poi ridisegno raggruppato (una volta ogni 150 ms al massimo) solo quando cambia qualcosa che la pagina usa.
   Uso:  DbNodi.on(fbDb, ['ospiti','terapie','audit_logs:500'], snap => { const d = snap.val(); ... })   («:500» = solo gli ultimi 500)
         DbNodi.una(fbDb, ['ospiti','pai']).then(snap => ...)
   ============================================================================ */
(function () {
    function finto(dati) {
        const copia = Object.assign({}, dati);
        return { key: 'gestionale_db', val: () => copia, exists: () => Object.keys(copia).length > 0, child: (k) => ({ key: k, val: () => (copia[k] === undefined ? null : copia[k]) }) };
    }
    function rif(fbDb, n, opz) {
        const m = String(n).split(':'); n = m[0];
        if (m[1]) { opz = { ultimi: Object.assign({}, opz && opz.ultimi, { [n]: parseInt(m[1]) }) }; }
        let r = fbDb.ref('gestionale_db/' + n);
        const lim = (opz && opz.ultimi && opz.ultimi[n]) || 0;
        if (lim) r = r.orderByKey().limitToLast(lim);
        return r;
    }
    function on(fbDb, nodi, cb, errCb, opz) {
        if (errCb && typeof errCb === 'object') { opz = errCb; errCb = null; }
        const dati = {}, arrivati = new Set(), refs = [];
        let pronto = false, timer = null;
        const lancia = () => { timer = null; try { cb(finto(dati)); } catch (e) { console.error(e); } };
        const segna = (n) => {
            arrivati.add(n);
            if (!pronto) { if (arrivati.size >= nodi.length) { pronto = true; lancia(); } return; }
            clearTimeout(timer); timer = setTimeout(lancia, 150);
        };
        nodi.forEach(n => {
            const r = rif(fbDb, n, opz); refs.push(r);
            r.on('value', s => { const v = s.val(); const k = String(n).split(':')[0]; if (v === null || v === undefined) delete dati[k]; else dati[k] = v; segna(n); },
                e => { console.warn('DbNodi: ' + n, e && e.message); if (errCb && !pronto) errCb(e); segna(n); });
        });
        return () => refs.forEach(r => r.off());
    }
    function una(fbDb, nodi, opz) {
        return Promise.all(nodi.map(n => rif(fbDb, n, opz).once('value').then(s => [String(n).split(':')[0], s.val()]).catch(() => [String(n).split(':')[0], null])))
            .then(lst => { const d = {}; lst.forEach(([n, v]) => { if (v !== null && v !== undefined) d[n] = v; }); return finto(d); });
    }
    window.DbNodi = { on, una };
})();
