/* Animazione e attività ricreative – logica comune (tablet e computer).
   - CATALOGO: attività più comuni, per inserirle con un tocco (nome, categoria, durata tipica).
   - partecipa(att, ospite): riconosce un ospite tra i partecipanti, sia nei record nuovi (partecipanti_id)
     sia in quelli vecchi (partecipanti = nomi).
   - sintesi(attivita, ospite, da, a): riepilogo per il P.A.I. (area socio-relazionale), con testo pronto. */
(function (W) {
    'use strict';
    const CATEGORIE = ['Cognitiva', 'Motoria', 'Ludico-Ricreativa', 'Sociale', 'Espressiva / manuale', 'Spirituale'];
    const CATALOGO = [
        { n: 'Tombola', c: 'Ludico-Ricreativa', d: 60, i: '🎲' },
        { n: 'Giochi di carte', c: 'Ludico-Ricreativa', d: 60, i: '🃏' },
        { n: 'Ginnastica dolce', c: 'Motoria', d: 30, i: '🤸' },
        { n: 'Passeggiata', c: 'Motoria', d: 45, i: '🚶' },
        { n: 'Lettura del giornale', c: 'Cognitiva', d: 45, i: '📰' },
        { n: 'Stimolazione cognitiva', c: 'Cognitiva', d: 45, i: '🧩' },
        { n: 'Laboratorio manuale', c: 'Espressiva / manuale', d: 60, i: '✂️' },
        { n: 'Cucina / merenda insieme', c: 'Sociale', d: 60, i: '🍰' },
        { n: 'Musica e canto', c: 'Sociale', d: 45, i: '🎵' },
        { n: 'Film / TV insieme', c: 'Sociale', d: 90, i: '🎬' },
        { n: 'Festa / compleanno', c: 'Sociale', d: 90, i: '🎉' },
        { n: 'Momento di preghiera', c: 'Spirituale', d: 30, i: '🙏' }
    ];
    const LIVELLI = [
        { k: 'alto', l: 'Attivo', i: '😀' },
        { k: 'medio', l: 'Partecipa', i: '🙂' },
        { k: 'basso', l: 'Solo presente', i: '😐' }
    ];
    const norm = s => String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
    const arr = v => !v ? [] : (Array.isArray(v) ? v : Object.values(v)).filter(Boolean);

    function partecipa(a, o) {
        if (!a || !o) return false;
        const id = String(o.id);
        if (arr(a.partecipanti_id).some(x => String(x) === id)) return true;
        if (a.partecipazione && a.partecipazione[id]) return true;
        const n = norm(o.nome);
        return arr(a.partecipanti).some(p => { const q = norm(p); return q && (q === n || q.includes(n) || n.includes(q)); });
    }
    function livelloDi(a, o) {
        const p = a && a.partecipazione && a.partecipazione[String(o.id)];
        if (p) return p;
        const g = String(a && a.coinvolgimento || '').toLowerCase();
        return g === 'alto' ? 'alto' : g === 'basso' ? 'basso' : 'medio';
    }

    /* da, a: 'AAAA-MM-GG' (compresi). Restituisce numeri e un testo pronto per il P.A.I. */
    function sintesi(attivita, o, da, a) {
        const proposte = arr(attivita).filter(x => x && x.data && (!da || x.data >= da) && (!a || x.data <= a));
        const sue = proposte.filter(x => partecipa(x, o)).sort((p, q) => String(q.data).localeCompare(String(p.data)));
        const perCat = {}, perNome = {}, liv = { alto: 0, medio: 0, basso: 0 }; let minuti = 0;
        sue.forEach(x => {
            const c = x.categoria || 'Altro'; perCat[c] = (perCat[c] || 0) + 1;
            const nn = String(x.nome || '').trim(); if (nn) perNome[nn] = (perNome[nn] || 0) + 1;
            liv[livelloDi(x, o)]++; minuti += Number(x.durata) || 0;
        });
        const giorni = da && a ? Math.max(1, Math.round((Date.parse(a) - Date.parse(da)) / 864e5) + 1) : null;
        const settimane = giorni ? giorni / 7 : null;
        const freq = settimane ? Math.round(sue.length / settimane * 10) / 10 : null;
        const cats = Object.entries(perCat).sort((p, q) => q[1] - p[1]);
        const preferite = Object.entries(perNome).sort((p, q) => q[1] - p[1]).slice(0, 3).map(x => x[0]);
        const tot = sue.length, quota = proposte.length ? Math.round(tot / proposte.length * 100) : 0;
        const prevalente = tot ? (liv.alto >= liv.medio && liv.alto >= liv.basso ? 'alto' : liv.medio >= liv.basso ? 'medio' : 'basso') : '';
        const lbl = { alto: 'attiva', medio: 'buona', basso: 'prevalentemente passiva (presente ma poco coinvolto/a)' };
        const fD = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[3]}/${m[2]}/${m[1]}` : s; };
        let testo;
        if (!proposte.length) testo = `• Nel periodo ${da ? 'dal ' + fD(da) + ' al ' + fD(a) : ''} non risultano attività di animazione registrate.`;
        else if (!tot) testo = `• Nel periodo dal ${fD(da)} al ${fD(a)} non ha partecipato alle ${proposte.length} attività proposte: valutare le cause (interessi, umore, condizioni fisiche) e proporre attività individuali o in piccolo gruppo.`;
        else {
            testo = `• Partecipazione alle attività di animazione dal ${fD(da)} al ${fD(a)}: ${tot} su ${proposte.length} proposte (${quota}%)` + (freq !== null ? `, circa ${String(freq).replace('.', ',')} a settimana` : '') + `.\n`
                + `• Ambiti: ${cats.map(([c, n]) => `${c.toLowerCase()} (${n})`).join(', ')}.\n`
                + (preferite.length ? `• Attività più frequentate: ${preferite.join(', ')}.\n` : '')
                + `• Partecipazione ${lbl[prevalente]}` + (liv.basso && prevalente !== 'basso' ? ` (in ${liv.basso} occasioni solo presente)` : '') + `.\n`
                + (quota < 30 ? '• Obiettivo: aumentare il coinvolgimento proponendo attività vicine ai suoi interessi.' : cats.length === 1 ? `• Obiettivo: proporre anche attività di altri ambiti oltre a quella ${cats[0][0].toLowerCase()}.` : '• Obiettivo: mantenere la partecipazione e la socializzazione raggiunte.');
        }
        return { proposte: proposte.length, partecipate: tot, quota, minuti, perCategoria: perCat, livelli: liv, prevalente, preferite, ultima: sue[0] ? sue[0].data : null, freqSettimanale: freq, da, a, testo };
    }

    W.AnimazioneCore = { CATEGORIE, CATALOGO, LIVELLI, partecipa, livelloDi, sintesi, norm };
})(window);
