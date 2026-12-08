/* Guardaroba e inventario personale dell'ospite - logica condivisa tra gestionale desktop e tablet.
   Registro a MOVIMENTI (nodo gestionale_db/guardaroba): la giacenza si ricava sommando i movimenti.
   Tipi di record:
     CARICO       capi portati dalla famiglia (ingresso o reintegro)
     SCARICO      capi ritirati dalla famiglia
     RICONSEGNA   riconsegna finale (dimissione/decesso): scarica tutto ciò che risulta in giacenza
     AUSILI       fotografia di ausili, protesi e oggetti personali (vale l'ultima registrata)
   I vecchi record (campi maglie/pantaloni/intimo/pigiami) restano validi e vengono contati nelle voci corrispondenti. */
(function (root) {
    'use strict';

    const CAPI = [
        { n: 'Mutande', ic: '🩲' }, { n: 'Calzini', ic: '🧦' }, { n: 'Maglia intima', ic: '👕' }, { n: 'Pigiama', ic: '🛌' },
        { n: 'Camicia da notte', ic: '👗' }, { n: 'Pantalone', ic: '👖' }, { n: 'Gonna', ic: '👗' }, { n: 'Tuta', ic: '🏃' },
        { n: 'T-shirt', ic: '👕' }, { n: 'Camicia', ic: '👔' }, { n: 'Maglione', ic: '🧶' }, { n: 'Golfino', ic: '🧥' },
        { n: 'Felpa', ic: '🧥' }, { n: 'Pantofole', ic: '🩴' }, { n: 'Scarpe', ic: '👟' }
    ];
    const AUSILI = [
        { n: 'Carrozzina', ic: '♿' }, { n: 'Deambulatore', ic: '🦯' }, { n: 'Materasso antidecubito', ic: '🛏️' },
        { n: 'Protesi dentaria', ic: '🦷' }, { n: 'Protesi acustica', ic: '🦻' }, { n: 'Occhiali', ic: '👓' },
        { n: 'Arredi e oggetti personali in camera', ic: '🖼️' }
    ];
    const STATI = ['Buono', 'Usurato', 'Danneggiato'];
    /* corrispondenza dei vecchi campi con le nuove voci */
    const LEGACY = { maglie: 'T-shirt', pantaloni: 'Pantalone', intimo: 'Mutande', pigiami: 'Pigiama' };
    const PREFISSO_ALTRO = 'Altro: ';

    const num = (v) => { const n = parseInt(v, 10); return isFinite(n) && n > 0 ? n : 0; };
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const arr = (x) => Array.isArray(x) ? x : (x && typeof x === 'object' ? Object.keys(x).map(k => x[k]) : []);

    /* capi contenuti in un singolo movimento: { 'Mutande': 5, 'Altro: scialle': 1 } */
    function capiDi(r) {
        const out = {};
        const add = (k, q) => { q = num(q); if (q) out[k] = (out[k] || 0) + q; };
        Object.keys(r && r.capi && typeof r.capi === 'object' ? r.capi : {}).forEach(k => add(k, r.capi[k]));
        arr(r && r.altri).forEach(a => { if (a && a.n) add(PREFISSO_ALTRO + String(a.n).trim(), a.q); });
        Object.keys(LEGACY).forEach(k => add(LEGACY[k], r && r[k]));
        return out;
    }
    const segno = (tipo) => tipo === 'CARICO' ? 1 : (tipo === 'SCARICO' || tipo === 'RICONSEGNA') ? -1 : 0;
    const ordina = (l) => l.slice().sort((a, b) => String(a.data || '').localeCompare(String(b.data || '')) || (Number(a.id) || 0) - (Number(b.id) || 0));

    /* giacenza attuale dell'ospite: { mappa: {capo: quantità}, totale, negativi: [capi sotto zero] } */
    function giacenza(lista) {
        const mappa = {};
        ordina(arr(lista)).forEach(r => {
            const s = segno(r.tipo); if (!s) return;
            const c = capiDi(r);
            Object.keys(c).forEach(k => { mappa[k] = (mappa[k] || 0) + s * c[k]; });
        });
        let totale = 0; const negativi = [];
        Object.keys(mappa).forEach(k => { if (mappa[k] === 0) delete mappa[k]; else if (mappa[k] < 0) negativi.push(k); else totale += mappa[k]; });
        return { mappa, totale, negativi };
    }
    /* testo "Mutande ×5, Calzini ×3" */
    function voci(mappa) {
        return Object.keys(mappa || {}).filter(k => mappa[k] !== 0).sort((a, b) => a.localeCompare(b))
            .map(k => k.replace(PREFISSO_ALTRO, '') + ' ×' + mappa[k]).join(', ');
    }
    /* ultimo registro ausili: { ausili: {nome: {on, stato, nome}}, altriAus: [{n, stato, nome}], data } */
    function ausiliAttuali(lista) {
        const l = ordina(arr(lista)).filter(r => r.tipo === 'AUSILI');
        const u = l[l.length - 1];
        return u ? { ausili: u.ausili || {}, altriAus: arr(u.altriAus), data: u.data, operatore: u.operatore } : { ausili: {}, altriAus: [], data: '', operatore: '' };
    }
    function etichettaTipo(t) { return t === 'CARICO' ? '🟢 Carico (ingresso/reintegro)' : t === 'SCARICO' ? '🔴 Scarico (ritiro)' : t === 'RICONSEGNA' ? '📦 Riconsegna finale' : t === 'AUSILI' ? '🦯 Ausili e oggetti' : (t || ''); }
    function descrizioneAusili(a) {
        const p = [];
        AUSILI.forEach(x => { const v = (a.ausili || {})[x.n]; if (v && v.on) p.push(x.n + (v.stato ? ' (' + v.stato + (v.nome ? ', col nome' : '') + ')' : '')); });
        arr(a.altriAus).forEach(x => p.push(x.n + (x.stato ? ' (' + x.stato + (x.nome ? ', col nome' : '') + ')' : '')));
        return p.join(' • ');
    }
    /* sintesi di un movimento per la tabella */
    function sintesiMovimento(r) {
        if (r.tipo === 'AUSILI') return descrizioneAusili(r) || 'Nessun ausilio presente';
        const t = voci(capiDi(r));
        return t || '-';
    }
    /* controlli prima del salvataggio; restituisce l'elenco degli errori */
    function valida(m) {
        const e = [];
        if (!m.ospite_id) e.push('ospite');
        if (!m.data) e.push('data');
        if (m.tipo === 'AUSILI') return e;
        if (!Object.keys(capiDi(m)).length && !(m.note && m.note !== '-')) e.push('almeno un capo o una nota');
        if (m.tipo === 'RICONSEGNA' && !String(m.riconsegna && m.riconsegna.a || '').trim()) e.push('a chi si riconsegna');
        return e;
    }

    root.GuardarobaCore = { CAPI, AUSILI, STATI, LEGACY, PREFISSO_ALTRO, esc, arr, capiDi, giacenza, voci, ausiliAttuali, etichettaTipo, descrizioneAusili, sintesiMovimento, valida, ordina };
    if (typeof module !== 'undefined' && module.exports) module.exports = root.GuardarobaCore;
})(typeof window !== 'undefined' ? window : this);
