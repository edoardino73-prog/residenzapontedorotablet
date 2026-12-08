/* ============================================================================
   PIANO PRESIDI — logica comune (pagina Presidi e alert della dashboard)
   gestionale_db/presidi/<id> = { id, ospite_id, ospite_nome, tipo, dettaglio, quantita, periodo ('giorno'|'settimana'|'mese'),
       fornito_da ('ASL'|'Famiglia'|'Struttura'), autorizzazione, inizio, scadenza, preavviso (giorni), giacenza, giacenza_il,
       note, attivo, creato_da, creato_il, aggiornato_da, aggiornato_il }
   ============================================================================ */
(function (W) {
    const TIPI = [
        { k: 'pannoloni', t: 'Pannoloni', i: '🩲' },
        { k: 'mutandine', t: 'Mutandine assorbenti (pull-up)', i: '🩲' },
        { k: 'sagomati', t: 'Pannoloni sagomati', i: '🩲' },
        { k: 'traverse', t: 'Traverse', i: '🛏️' },
        { k: 'stick_glicemia', t: 'Stick / strisce glicemia', i: '🩸' },
        { k: 'lancette', t: 'Lancette pungidito', i: '📍' },
        { k: 'aghi_penna', t: 'Aghi per penna insulina', i: '💉' },
        { k: 'cateteri', t: 'Cateteri vescicali', i: '🧪' },
        { k: 'sacche', t: 'Sacche raccolta urina', i: '🧪' },
        { k: 'stomia', t: 'Ausili per stomia', i: '⭕' },
        { k: 'medicazioni', t: 'Medicazioni avanzate', i: '🩹' },
        { k: 'altro', t: 'Altro', i: '📦' }
    ];
    const GIORNI_PERIODO = { giorno: 1, settimana: 7, mese: 30 };
    const tipoDi = k => TIPI.find(x => x.k === k) || { k, t: k || 'Presidio', i: '📦' };
    const p2 = n => String(n).padStart(2, '0');
    const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
    const oggiIso = () => iso(new Date());
    const giorniTra = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
    const elenco = v => !v ? [] : Array.isArray(v) ? v.filter(Boolean) : Object.values(v).filter(Boolean);

    /* consumo medio al giorno */
    function consumoGiorno(p) { const q = parseFloat(p && p.quantita) || 0, g = GIORNI_PERIODO[p && p.periodo] || 1; return q / g; }

    /* stato di un piano: scadenza dell'autorizzazione e scorta stimata */
    function stato(p, oggi) {
        oggi = oggi || oggiIso();
        const r = { scadenza: null, giorniScadenza: null, scorta: null, giorniScorta: null, pezziStimati: null };
        if (!p || p.attivo === false) return r;
        if (p.scadenza) {
            const g = giorniTra(oggi, p.scadenza), pre = parseInt(p.preavviso, 10) || 30;
            r.giorniScadenza = g;
            r.scadenza = g < 0 ? 'scaduto' : g <= pre ? 'in_scadenza' : 'ok';
        }
        const c = consumoGiorno(p);
        if (p.giacenza !== undefined && p.giacenza !== null && p.giacenza !== '' && c > 0) {
            const passati = p.giacenza_il ? Math.max(0, giorniTra(p.giacenza_il, oggi)) : 0;
            const pezzi = Math.max(0, Math.round((parseFloat(p.giacenza) || 0) - c * passati));
            r.pezziStimati = pezzi;
            r.giorniScorta = Math.floor(pezzi / c);
            r.scorta = r.giorniScorta <= 0 ? 'finita' : r.giorniScorta <= 7 ? 'bassa' : 'ok';
        }
        return r;
    }

    /* avvisi per la dashboard: [{ livello: 'rosso'|'arancio', testo, ospite_id, id }] */
    function avvisi(presidi, ospitiPresenti, oggi) {
        const pres = new Set((ospitiPresenti || []).map(o => String(o.id)));
        const out = [];
        elenco(presidi).filter(p => p.attivo !== false && (!pres.size || pres.has(String(p.ospite_id)))).forEach(p => {
            const s = stato(p, oggi), T = tipoDi(p.tipo), nome = p.ospite_nome || '';
            if (s.scadenza === 'scaduto') out.push({ livello: 'rosso', ordine: s.giorniScadenza, testo: `${T.i} <b>${nome}</b> — ${T.t}: piano SCADUTO da ${-s.giorniScadenza} gg`, ospite_id: p.ospite_id, id: p.id });
            else if (s.scadenza === 'in_scadenza') out.push({ livello: 'arancio', ordine: s.giorniScadenza, testo: `${T.i} <b>${nome}</b> — ${T.t}: piano scade ${s.giorniScadenza === 0 ? 'OGGI' : 'tra ' + s.giorniScadenza + ' gg'}`, ospite_id: p.ospite_id, id: p.id });
            if (s.scorta === 'finita') out.push({ livello: 'rosso', ordine: -1000, testo: `📦 <b>${nome}</b> — ${T.t}: scorta FINITA (stima)`, ospite_id: p.ospite_id, id: p.id });
            else if (s.scorta === 'bassa') out.push({ livello: 'arancio', ordine: s.giorniScorta - 100, testo: `📦 <b>${nome}</b> — ${T.t}: scorta per ${s.giorniScorta} gg (~${s.pezziStimati} pz)`, ospite_id: p.ospite_id, id: p.id });
        });
        return out.sort((a, b) => (a.livello === b.livello ? 0 : a.livello === 'rosso' ? -1 : 1) || a.ordine - b.ordine);
    }

    W.PresidiCore = { TIPI, GIORNI_PERIODO, tipoDi, consumoGiorno, stato, avvisi, elenco, oggiIso, giorniTra };
})(typeof window !== 'undefined' ? window : globalThis);
