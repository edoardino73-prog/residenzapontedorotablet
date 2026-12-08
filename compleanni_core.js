/* Compleanni degli ospiti: prossimi compleanni (avviso in Animazione e nella dashboard) e dati per il portale familiari.
   Va tenuto nella stessa cartella di index.html. Nessuna dipendenza. */
(function () {
    'use strict';
    const GIORNI_PREAVVISO = 4; // i compleanni compaiono a partire da 4 giorni prima
    const pad = (n) => String(n).padStart(2, '0');
    const g0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const isoD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const bisestile = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function parseDob(dob) {
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dob || ''));
        if (!m) return null;
        const y = +m[1], mo = +m[2], d = +m[3];
        if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1850) return null;
        return { y, m: mo, d };
    }
    // chi è nato il 29 febbraio festeggia il 28 febbraio negli anni non bisestili
    function dataInAnno(p, anno) { let d = p.d; if (p.m === 2 && d === 29 && !bisestile(anno)) d = 28; return new Date(anno, p.m - 1, d); }

    /* Prossimo compleanno a partire da oggi (oggi compreso): { data, iso, giorni, anni } oppure null */
    function prossimo(dob, oggi) {
        const p = parseDob(dob); if (!p) return null;
        const o = g0(oggi || new Date());
        let a = o.getFullYear(), d = dataInAnno(p, a);
        if (d < o) { a++; d = dataInAnno(p, a); }
        return { data: d, iso: isoD(d), giorni: Math.round((d - o) / 86400000), anni: a - p.y };
    }

    /* Ospiti presenti con compleanno entro "giorni" giorni (oggi compreso), in ordine di data */
    function inArrivo(ospiti, giorni, oggi) {
        const lim = giorni == null ? GIORNI_PREAVVISO : giorni;
        return (ospiti || []).filter(o => o && !o.fine_servizio).map(o => {
            const p = prossimo(o.dob, oggi); return p ? Object.assign({ ospite: o }, p) : null;
        }).filter(x => x && x.giorni <= lim).sort((a, b) => a.giorni - b.giorni || String(a.ospite.nome).localeCompare(String(b.ospite.nome)));
    }

    function etichetta(c) {
        const gm = `${pad(c.data.getDate())}/${pad(c.data.getMonth() + 1)}`;
        return c.giorni === 0 ? 'OGGI' : c.giorni === 1 ? `domani (${gm})` : `tra ${c.giorni} giorni (${gm})`;
    }

    /* Elenco pronto da mostrare (HTML). classeNome: classe da dare al nome (es. "dati-sensibili") */
    function html(lista, classeNome) {
        if (!lista.length) return `<small style="color:#64748b;">Nessun compleanno nei prossimi ${GIORNI_PREAVVISO} giorni.</small>`;
        return lista.map(c => {
            const oggi = c.giorni === 0;
            return `<div style="font-size:14px;margin-bottom:6px;padding:6px 8px;border-radius:6px;${oggi ? 'background:#fce7f3;border:1px solid #f9a8d4;font-weight:700;' : 'background:#fdf2f8;'}">
                🎂 <span class="${esc(classeNome || '')}"><strong>${esc(c.ospite.nome)}</strong></span> compie <strong>${c.anni}</strong> anni
                <span style="color:${oggi ? '#be185d' : '#9d174d'};">· ${esc(etichetta(c))}</span></div>`;
        }).join('');
    }

    /* Dati per il portale familiari: giorno del prossimo compleanno e anni che compie (solo questo, non la data di nascita) */
    function perPortale(dob, oggi) { const p = prossimo(dob, oggi); return p ? { data: p.iso, anni: p.anni } : null; }

    window.Compleanni = { GIORNI_PREAVVISO, prossimo, inArrivo, etichetta, html, perPortale, parseDob };
})();
