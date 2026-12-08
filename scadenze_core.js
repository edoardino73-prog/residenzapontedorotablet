/* Calcolo unico delle scadenze del gestionale (usato da scadenzario.html e dal riquadro della dashboard).
   Funzioni pure: nessun accesso al database, i dati si passano in ingresso. */
(function () {
    const DOCUMENTI = [
        { key: 'autorizzazione', nome: 'Autorizzazione al funzionamento', scad: true },
        { key: 'piano_haccp', nome: 'Piano di autocontrollo HACCP', scad: true },
        { key: 'dvr', nome: 'Documento di Valutazione dei Rischi (DVR)', scad: true },
        { key: 'antincendio', nome: 'Prevenzione incendi (CPI / SCIA)', scad: true },
        { key: 'polizza_rc', nome: 'Polizza assicurativa RC e infortuni', scad: true }
    ];
    const FASCE = { 'Colazione': 480, 'Pranzo': 720, 'Cena': 1140, 'Notte': 1320 };
    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const parse = (s) => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
    const oggi0 = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
    const giorniA = (s) => Math.round((parse(s) - oggi0()) / 86400000);
    const addGg = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
    const arr = (d) => !d ? [] : (Array.isArray(d) ? d : Object.values(d)).filter(x => x !== null && x !== undefined && typeof x === 'object');
    const statoDa = (g, avviso) => g < 0 ? 'scaduta' : (g <= avviso ? 'imminente' : 'ok');
    const RANK = { scaduta: 0, mancante: 1, imminente: 2, ok: 3 };

    /* D = { ospiti, bina, pai, operatori, autosufficienza, documenti (oggetto per chiave), terapie, somministrazioni,
             rette_addebiti, rette_incassi, sicurezza (array), cfg (parametri_conformita), cfgOss (configurazione_oss) }
       opt = { avviso: giorni di preavviso } */
    function calcola(D, opt) {
        const cfg = D.cfg || {}, cfgOss = D.cfgOss || {};
        const avviso = (opt && opt.avviso) || Number(cfg.doc_avviso_giorni) || 60;
        const limiteNA = Number(cfg.limite_giorni) || 360;
        const rivalut = Number(cfgOss.bina_rivalutazione_giorni) || 180;
        const tol = cfgOss.terapia_tolleranza_min !== undefined ? Number(cfgOss.terapia_tolleranza_min) : 60;
        const items = [];
        const add = (cat, titolo, dettaglio, data, stato, link, extra) => {
            items.push(Object.assign({ cat, titolo, dettaglio, data: data || null, giorni: data ? giorniA(data) : null, stato, link: link || '' }, extra || {}));
        };
        const ospiti = arr(D.ospiti).filter(o => o.fine_servizio !== true);
        const nome = (id) => ((arr(D.ospiti).find(o => String(o.id) === String(id))) || {}).nome || 'Ospite';

        // Documenti della struttura
        const docs = D.documenti || {};
        DOCUMENTI.filter(d => d.scad).forEach(def => {
            const d = docs[def.key];
            if (!d || (!d.data_emissione && !d.file)) return add('Documenti struttura', def.nome, 'Documento non caricato', null, 'mancante', 'conformita_rr16.html');
            if (!d.data_scadenza) return add('Documenti struttura', def.nome, 'Manca la data di scadenza', null, 'mancante', 'conformita_rr16.html');
            add('Documenti struttura', def.nome, 'Scadenza del documento', d.data_scadenza, statoDa(giorniA(d.data_scadenza), avviso), 'conformita_rr16.html');
        });

        // Sicurezza e manutenzioni (HACCP / sicurezza)
        arr(D.sicurezza).forEach(s => {
            if (!s.data_scadenza) return;
            add('Sicurezza e manutenzioni', s.nome || 'Scadenza', `${s.categoria || ''}${s.ente ? ' · ' + s.ente : ''}`.replace(/^ · /, ''), s.data_scadenza, statoDa(giorniA(s.data_scadenza), avviso), 'haccp_sicurezza_dash.html');
        });

        // Personale
        arr(D.operatori).filter(op => String(op.attivo) !== 'false' && op.data_scadenza_incarico).forEach(op => {
            add('Personale', `${op.nome || ''} ${op.cognome || ''}`.trim(), `Scadenza incarico (${op.incarico || '-'})`, op.data_scadenza_incarico, statoDa(giorniA(op.data_scadenza_incarico), avviso), 'index.html');
        });

        // Ospiti
        ospiti.forEach(o => {
            const link = 'anagrafica_ospiti.html';
            if (!o.certificato_autosufficienza_mmg) add('Ospiti', o.nome, 'Manca il certificato del MMG di autosufficienza', null, 'mancante', link, { ospite_id: o.id });
            const a = arr(D.autosufficienza).find(x => String(x.ospite_id) === String(o.id));
            if (!a) add('Ospiti', o.nome, 'Valutazione di autosufficienza non registrata', null, 'mancante', 'conformita_rr16.html', { ospite_id: o.id });
            else if (a.stato === 'NON_AUTOSUFFICIENTE' && a.data_accertamento) {
                const lim = addGg(a.data_accertamento, limiteNA);
                add('Ospiti', o.nome, `Termine massimo di permanenza dopo l'accertamento (${limiteNA} giorni)`, lim, statoDa(giorniA(lim), avviso), 'conformita_rr16.html', { ospite_id: o.id });
            }
            // Rivalutazione B.I.N.A. e P.A.I. (intervallo interno configurabile)
            [['bina', 'B.I.N.A.'], ['pai', 'P.A.I.']].forEach(([k, lbl]) => {
                const mie = arr(D[k]).filter(x => String(x.ospite_id) === String(o.id) && x.data).sort((x, y) => String(y.data).localeCompare(String(x.data)));
                if (!mie.length) return add('Ospiti', o.nome, `${lbl} non presente`, null, 'mancante', 'fascicolo_bina_pai.html', { ospite_id: o.id });
                const prossima = addGg(mie[0].data, rivalut);
                add('Ospiti', o.nome, `Rivalutazione ${lbl} (ultima del ${parse(mie[0].data).toLocaleDateString('it-IT')}, ogni ${rivalut} giorni)`, prossima, statoDa(giorniA(prossima), avviso), 'fascicolo_bina_pai.html', { ospite_id: o.id });
            });
            // Pronta accoglienza
            const pronta = o.pronta_accoglienza === true || o.tipo_posto === 'PRONTA_ACCOGLIENZA';
            const ingresso = o.ingresso || o.data_ingresso;
            if (pronta && ingresso && Number(o.giorni_massimi_pronta) > 0) {
                const lim = addGg(ingresso, Number(o.giorni_massimi_pronta));
                add('Ospiti', o.nome, `Fine della pronta accoglienza (${o.giorni_massimi_pronta} giorni)`, lim, statoDa(giorniA(lim), Math.min(avviso, 15)), 'anagrafica_ospiti.html', { ospite_id: o.id });
            }
        });

        // Terapia: avviso «dosi non registrate» disattivato (nella residenza servita la somministrazione non è prevista)
        if (false) {
        const now = new Date(); const minNow = now.getHours() * 60 + now.getMinutes(); const oggiS = iso(now);
        const somm = arr(D.somministrazioni);
        ospiti.forEach(o => {
            let n = 0;
            arr(D.terapie).filter(t => String(t.ospite_id) === String(o.id)).forEach(t => {
                const cr = new Date(Number(t.id)); const crOk = !isNaN(cr.getTime());
                (t.orari || []).filter(f => FASCE[f]).forEach(f => {
                    if (minNow <= FASCE[f] + tol) return;
                    if (crOk && (iso(cr) > oggiS || (iso(cr) === oggiS && FASCE[f] <= cr.getHours() * 60 + cr.getMinutes()))) return;
                    { const sp = t.sospensione, q = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(FASCE[f] / 60), FASCE[f] % 60).getTime(); if (sp && sp.dal && q >= Date.parse(sp.dal) && (!sp.al || q <= Date.parse(sp.al + 'T23:59:59'))) return; }
                    if (!somm.find(s => String(s.terapia_id) === String(t.id) && s.data === oggiS && s.fascia === f)) n++;
                });
            });
            if (n > 0) add('Terapia', o.nome, `${n} ${n === 1 ? 'dose' : 'dosi'} di oggi senza registrazione dal tablet`, oggiS, 'scaduta', 'terapia_farmacologica.html?id=' + encodeURIComponent(o.id), { ospite_id: o.id });
        });

        }
        // Rette non incassate
        const add7 = arr(D.rette_addebiti), inc = arr(D.rette_incassi);
        const gruppi = {};
        add7.forEach(a => { const k = a.ospite_id + '|' + a.mese; (gruppi[k] = gruppi[k] || { ospite_id: a.ospite_id, mese: a.mese, tot: 0, scad: a.scadenza || null, pag: 0 }); gruppi[k].tot += Number(a.importo) || 0; if (a.scadenza && (!gruppi[k].scad || a.scadenza < gruppi[k].scad)) gruppi[k].scad = a.scadenza; });
        inc.forEach(i => { const k = i.ospite_id + '|' + i.mese; if (gruppi[k]) gruppi[k].pag += Number(i.importo) || 0; });
        Object.values(gruppi).forEach(g => {
            const saldo = Math.round((g.tot - g.pag) * 100) / 100;
            if (saldo <= 0.004 || !g.scad) return;
            const gg = giorniA(g.scad);
            add('Rette', nome(g.ospite_id), `Retta ${String(g.mese).split('-').reverse().join('/')}: da incassare € ${saldo.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, g.scad, gg < 0 ? 'scaduta' : (gg <= 7 ? 'imminente' : 'ok'), 'rette.html', { ospite_id: g.ospite_id });
        });

        items.sort((a, b) => RANK[a.stato] - RANK[b.stato] || (a.giorni === null ? 1e9 : a.giorni) - (b.giorni === null ? 1e9 : b.giorni));
        return items;
    }
    window.Scadenze = { calcola, DOCUMENTI };
})();
