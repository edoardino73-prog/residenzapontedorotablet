/* ============================================================================
   TIMBRATURE — logica comune (timbratrice, pagina Amministrazione, Turni, «I miei turni»)
   Dati (Realtime Database, nodi alla radice):
     timbrature/<id> = { id, operatore_id, nome, tipo:'E'|'U', ts (ora del server, ms), ts_dispositivo,
                         dispositivo (uid), dispositivo_nome, metodo:'NFC'|'PIN'|'MANUALE',
                         [inserita_da, motivo]  (solo manuali), [annullata: { da, il, motivo }] }
     timbrature_anagrafica/<operatore_id> = { nome, incarico, badge, email, auth_uid, attivo, gestione }
     timbrature_dispositivi/<uid> = { nome, richiesto_il, autorizzato, autorizzato_da, autorizzato_il }
   ============================================================================ */
(function (W) {
    const p2 = n => String(n).padStart(2, '0');
    const isoGiorno = ms => { const d = new Date(ms); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
    const hhmm = ms => { const d = new Date(ms); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
    const RITARDO_INVIO_MS = 5 * 60000;   // oltre 5 minuti tra ora del telefono e ora di arrivo al server: timbratura inviata in ritardo
    const MAX_TURNO_MS = 16 * 3600000;    // un'uscita chiude l'entrata aperta solo se entro 16 ore

    /* Ora «vera» della timbratura: quella del server; se il telefono era senza rete e l'ha inviata dopo, quella del telefono */
    function oraDi(t) {
        if (!t) return 0;
        const s = +t.ts || 0, d = +t.ts_dispositivo || 0;
        if (t.metodo === 'MANUALE') return s || d;
        if (s && d && Math.abs(s - d) > RITARDO_INVIO_MS) return d;
        return s || d;
    }
    const inviataInRitardo = t => t && t.metodo !== 'MANUALE' && t.ts && t.ts_dispositivo && Math.abs(t.ts - t.ts_dispositivo) > RITARDO_INVIO_MS;
    const valide = lista => (lista || []).filter(t => t && !t.annullata && (t.tipo === 'E' || t.tipo === 'U') && oraDi(t));
    const elenco = v => !v ? [] : Array.isArray(v) ? v.filter(Boolean) : Object.values(v).filter(Boolean);

    /* Coppie entrata/uscita di un operatore. Il turno appartiene al giorno dell'ENTRATA (le notti finiscono il giorno dopo). */
    function coppie(lista, opId) {
        const T = valide(lista).filter(t => opId == null || String(t.operatore_id) === String(opId)).sort((a, b) => oraDi(a) - oraDi(b));
        const out = []; let aperta = null;
        T.forEach(t => {
            const ms = oraDi(t);
            if (t.tipo === 'E') {
                if (aperta) out.push({ e: aperta, u: null, anomalia: 'entrata senza uscita' });
                aperta = t;
            } else {
                if (aperta && ms - oraDi(aperta) <= MAX_TURNO_MS) { out.push({ e: aperta, u: t }); aperta = null; }
                else { if (aperta) { out.push({ e: aperta, u: null, anomalia: 'entrata senza uscita' }); aperta = null; } out.push({ e: null, u: t, anomalia: 'uscita senza entrata' }); }
            }
        });
        if (aperta) out.push({ e: aperta, u: null, aperta: true });
        return out.map(c => {
            const me = c.e ? oraDi(c.e) : null, mu = c.u ? oraDi(c.u) : null;
            return Object.assign(c, { giorno: isoGiorno(me != null ? me : mu), msE: me, msU: mu, minuti: me != null && mu != null ? Math.max(0, Math.round((mu - me) / 60000)) : 0 });
        });
    }

    /* Registro per giorno: { 'AAAA-MM-GG': { e1, u1, e2, u2, altre, minuti, anomalie[], coppie[] } } (orari HH:MM) */
    function giorni(lista, opId) {
        const g = {};
        coppie(lista, opId).forEach(c => {
            const r = g[c.giorno] || (g[c.giorno] = { coppie: [], minuti: 0, anomalie: [], altre: 0 });
            r.coppie.push(c); r.minuti += c.minuti;
            if (c.anomalia) r.anomalie.push(c.anomalia);
        });
        Object.values(g).forEach(r => {
            r.coppie.forEach((c, i) => {
                if (i < 2) { r['e' + (i + 1)] = c.msE != null ? hhmm(c.msE) : ''; r['u' + (i + 1)] = c.msU != null ? hhmm(c.msU) : ''; }
                else r.altre++;
            });
            r.aperta = r.coppie.some(c => c.aperta);
        });
        return g;
    }

    /* Ultima timbratura valida dell'operatore (per proporre ENTRATA o USCITA) */
    function ultima(lista, opId) {
        const T = valide(lista).filter(t => String(t.operatore_id) === String(opId)).sort((a, b) => oraDi(b) - oraDi(a));
        return T[0] || null;
    }
    function proposta(lista, opId, adesso) {
        const u = ultima(lista, opId);
        if (!u || u.tipo === 'U') return 'E';
        return (adesso || Date.now()) - oraDi(u) > MAX_TURNO_MS ? 'E' : 'U';
    }
    const oreTesto = min => { min = Math.round(min || 0); return Math.floor(min / 60) + ':' + p2(min % 60); };
    const normBadge = s => String(s || '').trim().toLowerCase().replace(/[^0-9a-f]/g, '');

    /* ---------- timbrature mancanti rispetto ai turni pubblicati ----------
       I turni sono salvati da turni_rtdb.js con chiavi codificate: qui si decodificano.
       mesi: { 'AAAA-MM': dati grezzi di gestionale_db/turni_mesi/<AAAA-MM> }, cfgRaw: gestionale_db/turni_config/main
       Restituisce [{ opId, nome, sigla, inizioMs, fineMs, tipo: 'entrata'|'uscita', ritardoMin }] */
    const decK = k => { k = String(k).replace(/%([0-9A-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16))); return /^_n\d+$/.test(k) ? k.slice(2) : k; };
    function daDb(v) {
        if (v === null || typeof v !== 'object') return v;
        if (Array.isArray(v)) return v.map(daDb);
        if (typeof v.__arr === 'number') { const a = []; for (let i = 0; i < v.__arr; i++) a.push(v['i' + i] === undefined ? null : daDb(v['i' + i])); return a; }
        const o = {}; Object.keys(v).forEach(k => { o[decK(k)] = daDb(v[k]); }); return o;
    }
    function mancanti(opz) {
        const NT = W.NVSTurni; if (!NT) return [];
        const cfg = daDb(opz.cfgRaw) || {}, base = NT.configBase(), cat = (cfg.sigle && cfg.sigle.length) ? cfg.sigle : base.sigle;
        const persone = (cfg.persone || []).filter(p => p && p.opId != null && p.attivo !== false);
        const adesso = opz.adesso || Date.now(), tolE = opz.tolleranzaEntrata == null ? 15 : opz.tolleranzaEntrata, tolU = opz.tolleranzaUscita == null ? 30 : opz.tolleranzaUscita;
        const T = valide(opz.timbrature || []), out = [];
        const giorni = [-1, 0].map(off => { const d = new Date(adesso); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); return d; });
        giorni.forEach(d => {
            const ym = d.getFullYear() + '-' + p2(d.getMonth() + 1), m = daDb((opz.mesi || {})[ym]);
            if (!m || m.stato !== 'pubblicato' || !m.celle) return;
            const mezzanotte = new Date(d); mezzanotte.setHours(0, 0, 0, 0);
            persone.forEach(p => {
                const sig = ((m.celle[p.id] || {})[d.getDate()]) || ((m.celle[p.id] || {})[String(d.getDate())]);
                const def = sig ? NT.trovaSigla(cat, sig, p.gruppo) : null;
                if (!def || def.tipo !== 'lavoro' || !def.orario) return;
                const bl = NT.blocchi(def.orario); if (!bl.length) return;
                const inizio = +mezzanotte + bl[0][0] * 60000, fine = +mezzanotte + bl[bl.length - 1][1] * 60000;
                const mie = T.filter(t => String(t.operatore_id) === String(p.opId)), ora = t => oraDi(t);
                const entrata = mie.find(t => t.tipo === 'E' && ora(t) >= inizio - 3 * 3600000 && ora(t) <= fine);
                const nome = (opz.nomi && opz.nomi[p.opId]) || p.nome || ('Operatore ' + p.opId);
                if (!entrata) {
                    if (adesso >= inizio + tolE * 60000 && adesso <= fine) out.push({ opId: String(p.opId), nome, sigla: NT.normSigla(sig), inizioMs: inizio, fineMs: fine, tipo: 'entrata', ritardoMin: Math.round((adesso - inizio) / 60000) });
                    return;
                }
                const uscita = mie.find(t => t.tipo === 'U' && ora(t) > ora(entrata));
                if (!uscita && adesso >= fine + tolU * 60000 && adesso <= fine + 18 * 3600000) out.push({ opId: String(p.opId), nome, sigla: NT.normSigla(sig), inizioMs: inizio, fineMs: fine, tipo: 'uscita', ritardoMin: Math.round((adesso - fine) / 60000) });
            });
        });
        return out.sort((a, b) => a.inizioMs - b.inizioMs);
    }

    W.TimbratureCore = { mancanti, daDb, oraDi, inviataInRitardo, valide, elenco, coppie, giorni, ultima, proposta, isoGiorno, hhmm, oreTesto, normBadge, RITARDO_INVIO_MS, MAX_TURNO_MS };
    if (typeof module !== 'undefined' && module.exports) module.exports = W.TimbratureCore;
})(typeof window !== 'undefined' ? window : globalThis);
