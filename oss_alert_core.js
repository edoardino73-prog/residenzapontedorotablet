/* Avvisi dai registri OSS (docce e evacuazioni), calcolati dalle "Consegne OSS per argomento".
   Stesse regole e stessi parametri del registro sul desktop (registri_oss.html):
   - docce: per ogni ospite presente si contano le docce della settimana (lun-dom, escluse le "Rifiutata");
     se sono meno di quelle previste e si è già al giorno di ritardo impostato → "in ritardo";
   - evacuazioni: giorni consecutivi COMPLETI (fino a ieri) senza alcuna evacuazione, per chi ha già registrazioni;
     ≥ soglia → "da segnalare".
   Se per un ospite c'è una programmazione settimanale delle docce (programma_docce), vale quella:
   le docce dovute sono i giorni programmati già trascorsi; l'elenco "oggi" riporta chi è programmato oggi e non l'ha ancora fatta.
   Uso: OssAlert.calcola(ospiti, righe, configurazione_oss, adesso, programma_docce) */
(function () {
    const pad = n => String(n).padStart(2, '0');
    const fmt = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const piu = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; };
    function config(v) {
        v = v || {};
        return {
            docce: Number(v.docce_per_settimana) >= 1 ? Number(v.docce_per_settimana) : 1,
            ritardo: Number(v.giorno_ritardo) >= 1 && Number(v.giorno_ritardo) <= 7 ? Number(v.giorno_ritardo) : 4,
            evac: Number(v.giorni_senza_evacuazione) >= 1 ? Number(v.giorni_senza_evacuazione) : 3
        };
    }
    function calcola(ospiti, righe, cfgRaw, adesso, programma) {
        const c = config(cfgRaw), oggi = adesso || new Date();
        const wd = ((oggi.getDay() + 6) % 7) + 1;                  // 1 = lunedì
        const lun = piu(oggi, -(wd - 1)), dom = piu(lun, 6);
        const da = fmt(lun), a = fmt(dom);
        const presenti = (ospiti || []).filter(o => o && o.nome && !o.fine_servizio);
        const tutte = (righe || []).filter(r => r && r.ospite_id != null);
        const docce = [], evac = [];

        const prog = programma || {};
        const giorniDi = o => { const p = prog[String(o.id)]; return p && Array.isArray(p.giorni) ? p.giorni.map(Number).filter(g => g >= 1 && g <= 7) : []; };
        const oggi_ = [];
        presenti.forEach(o => {
            const mie = tutte.filter(r => r.argomento === 'docce' && String(r.ospite_id) === String(o.id) && r.data >= da && r.data <= a && r.dettaglio !== 'Rifiutata');
            const gp = giorniDi(o);
            if (gp.length) {
                const dovute = gp.filter(g => g < wd).length;               // giorni programmati già trascorsi
                if (mie.length < dovute) docce.push({ id: String(o.id), nome: o.nome, n: mie.length, tot: dovute });
                else if (gp.includes(wd) && !mie.some(r => r.data === fmt(oggi))) oggi_.push({ id: String(o.id), nome: o.nome });
            } else if (wd >= c.ritardo && mie.length < c.docce) {
                docce.push({ id: String(o.id), nome: o.nome, n: mie.length, tot: c.docce });
            }
        });
        const ev = tutte.filter(r => r.argomento === 'evacuazioni');
        const prima = ev.reduce((m, r) => (!m || r.data < m) ? r.data : m, null);
        if (prima) {
            presenti.forEach(o => {
                const mie = ev.filter(r => String(r.ospite_id) === String(o.id));
                if (!mie.length) return;
                let senza = 0;
                for (let d = piu(oggi, -1); fmt(d) >= prima && senza < 60; d = piu(d, -1)) {
                    if (mie.some(r => r.data === fmt(d))) break;
                    senza++;
                }
                if (senza >= c.evac) evac.push({ id: String(o.id), nome: o.nome, senza: senza });
            });
        }
        docce.sort((x, y) => x.nome.localeCompare(y.nome)); evac.sort((x, y) => y.senza - x.senza);
        return { docce, evac, oggi: oggi_, cfg: c, totale: docce.length + evac.length };
    }
    window.OssAlert = { calcola, config };
})();
