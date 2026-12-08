/* Portale familiari: costruzione e pubblicazione delle pagine personali.
   I familiari NON leggono mai i dati del gestionale: leggono solo la loro "vetrina" (portale/<codice>), preparata
   da qui con i soli contenuti per cui esiste il consenso. Revocare un accesso significa cancellare la sua vetrina. */
(function () {
    'use strict';
    const NODO = 'gestionale_db';
    const CODICE_ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // senza caratteri ambigui (0/O, 1/I/L)

    const arr = (d) => !d ? [] : (Array.isArray(d) ? d : Object.values(d)).filter(x => x !== null && x !== undefined && typeof x === 'object');
    const pad = (n) => String(n).padStart(2, '0');
    const isoD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const num = (v) => Number(v) || 0;
    const r2 = (n) => Math.round(n * 100) / 100;
    const maiuscIniz = (t) => String(t || '').toLowerCase().replace(/(^|[\s'-])(\S)/g, (m, a, b) => a + b.toUpperCase());

    function nuovoCodice(lunghezza) {
        lunghezza = lunghezza || 16;
        const out = [];
        const lim = 256 - (256 % CODICE_ALFABETO.length);
        while (out.length < lunghezza) {
            const b = new Uint8Array(32);
            (window.crypto || window.msCrypto).getRandomValues(b);
            for (const x of b) { if (x < lim && out.length < lunghezza) out.push(CODICE_ALFABETO[x % CODICE_ALFABETO.length]); }
        }
        return out.join('');
    }

    /* Foto dei lavoretti/giornate visibili alla famiglia: solo ospiti indicati o "tutte le famiglie", mai se l'ospite non ha dato il consenso */
    const elenco = (d) => !d ? [] : (Array.isArray(d) ? d : Object.values(d));
    function costruisciGalleria(galleria, ospite) {
        const p = ospite.privacy || {};
        if (p.comunicazione_referenti === false || p.foto_archivio === false) return [];
        return arr(galleria).filter(g => g.condiviso !== false && g.foto && (g.tutti === true || elenco(g.ospiti).map(String).indexOf(String(ospite.id)) >= 0))
            .sort((a, b) => String(b.data).localeCompare(String(a.data)) || (b.id - a.id)).slice(0, 36)
            .map(g => ({ id: g.id, data: g.data, titolo: g.titolo || '', foto: g.foto }));
    }
    /* Compleanno: solo il giorno del prossimo compleanno e gli anni che compie (il portale mostra il layout di festa in quel giorno) */
    function compleannoPortale(dob, ora) {
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dob || '')); if (!m) return null;
        const y = +m[1], mo = +m[2], d = +m[3]; if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1850) return null;
        const o = new Date(ora.getFullYear(), ora.getMonth(), ora.getDate());
        const bis = (a) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
        const inAnno = (a) => new Date(a, mo - 1, (mo === 2 && d === 29 && !bis(a)) ? 28 : d);
        let a = o.getFullYear(), c = inAnno(a); if (c < o) { a++; c = inAnno(a); }
        return { data: isoD(c), anni: a - y };
    }

    function nomeCortoOspite(o) {
        if (o.nome_puro) return maiuscIniz(o.nome_puro);
        const parti = String(o.nome || '').trim().split(/\s+/);
        return maiuscIniz(parti.length > 1 ? parti[parti.length - 1] : parti[0]);
    }

    /* ---- Sintesi della giornata: solo informazioni di vita quotidiana, nulla di clinico ---- */
    const TESTI_PASTO = { 'Pasto consumato per intero': 'ha consumato il pasto per intero', 'Consumato in parte': 'ha mangiato in parte', 'Non consumato': 'oggi non ha mangiato' };
    const BICCHIERI = { '1 bicchiere': 1, '2 bicchieri': 2, '3 bicchieri': 3, '4 o più bicchieri': 4 };
    const nomePasto = (ora) => { const h = parseInt(String(ora || '12').slice(0, 2), 10); return h < 11 ? 'Colazione' : h < 16 ? 'Pranzo' : h < 21 ? 'Cena' : 'Sera'; };

    function costruisciStato(D, ospite, oggi, imp) {
        const giorni = [];
        for (let k = 0; k < 5; k++) {
            const d = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - k);
            const ds = isoD(d);
            const righe = [];
            const ca = arr(D.consegne_argomento).filter(x => String(x.ospite_id) === String(ospite.id) && x.data === ds);
            if (imp.pasti !== false) {
                ca.filter(x => x.argomento === 'alimentazione').sort((a, b) => String(a.ora).localeCompare(String(b.ora))).forEach(x => {
                    righe.push(`${nomePasto(x.ora)}: ${TESTI_PASTO[x.dettaglio] || String(x.dettaglio || '').toLowerCase()}`);
                });
            }
            if (imp.idratazione !== false) {
                const idr = ca.filter(x => x.argomento === 'idratazione');
                if (idr.length) {
                    const tot = idr.reduce((s, x) => s + (BICCHIERI[x.dettaglio] || 0), 0);
                    righe.push(`Ha bevuto circa ${tot >= 4 && idr.some(x => x.dettaglio === '4 o più bicchieri') ? tot + ' o più' : tot} bicchieri`);
                }
            }
            if (imp.cura !== false) {
                ca.filter(x => x.argomento === 'docce').forEach(x => righe.push(x.dettaglio === 'Rifiutata' ? 'Doccia rimandata' : 'Doccia fatta'));
                const cura = [];
                ca.filter(x => x.argomento === 'igiene' || x.argomento === 'capelli').forEach(x => { if (x.dettaglio && cura.indexOf(x.dettaglio) < 0) cura.push(x.dettaglio); });
                if (cura.length) righe.push('Cura della persona: ' + cura.join(', ').toLowerCase());
            }
            if (imp.attivita !== false) {
                arr(D.attivita).filter(a => a.data === ds && (a.partecipanti || []).map(String).indexOf(String(ospite.id)) >= 0)
                    .forEach(a => righe.push(`Attività: ${a.nome}`));
            }
            if (righe.length) giorni.push({ data: ds, righe });
        }
        return { giorni };
    }

    function costruisciRette(D, ospite, oggi, contenuti) {
        const add = arr(D.rette_addebiti).filter(x => String(x.ospite_id) === String(ospite.id));
        const inc = arr(D.rette_incassi).filter(x => String(x.ospite_id) === String(ospite.id));
        const tot = (l) => l.reduce((s, x) => s + num(x.importo), 0);
        const mesi = {};
        add.forEach(x => { (mesi[x.mese] = mesi[x.mese] || { mese: x.mese, addebitato: 0, incassato: 0 }).addebitato += num(x.importo); });
        inc.forEach(x => { (mesi[x.mese] = mesi[x.mese] || { mese: x.mese, addebitato: 0, incassato: 0 }).incassato += num(x.importo); });
        const lista = Object.values(mesi).sort((a, b) => String(b.mese).localeCompare(String(a.mese))).slice(0, 6)
            .map(m => ({ mese: m.mese, addebitato: r2(m.addebitato), incassato: r2(m.incassato) }));
        const saldo = r2(tot(add) - tot(inc));
        const scaduti = add.filter(x => x.scadenza && x.scadenza < isoD(oggi));
        return { saldo, mesi: lista, coordinate: (contenuti.info && contenuti.info.coordinate_pagamento) || '' , scaduto: saldo > 0.004 && scaduti.length > 0 };
    }

    /* Costruisce la vetrina di un accesso. D = dati letti dal database. */
    function costruisci(D, accesso, ora) {
        ora = ora || new Date();
        const ospiti = arr(D.ospiti);
        const ospite = ospiti.find(o => String(o.id) === String(accesso.ospite_id));
        if (!ospite || ospite.fine_servizio === true) return null;
        const c = D.contenuti || {};
        const imp = c.impostazioni_stato || {};
        const ammessoStato = accesso.consensi && accesso.consensi.stato === true && !(ospite.privacy && ospite.privacy.comunicazione_referenti === false);
        const ammessoRette = accesso.consensi && accesso.consensi.rette === true && !(ospite.privacy && ospite.privacy.comunicazione_referenti === false);
        const bacheca = arr(c.bacheca).filter(b => b.pubblicato !== false).sort((a, b) => String(b.data).localeCompare(String(a.data))).slice(0, 15)
            .map(b => ({ id: b.id, data: b.data, tipo: b.tipo || 'notizia', titolo: b.titolo || '', testo: b.testo || '', foto: b.foto || null }));
        const messaggi = arr(D.messaggi).filter(m => !m.ospite_id || m.ospite_id === 'tutti' || String(m.ospite_id) === String(ospite.id))
            .sort((a, b) => String(b.data).localeCompare(String(a.data))).slice(0, 10).map(m => ({ data: m.data, testo: m.testo }));
        const out = {
            versione: 1,
            aggiornato_il: ora.toISOString(),
            familiare: { nome: accesso.familiare || '', parentela: accesso.parentela || '' },
            ospite: { nome: nomeCortoOspite(ospite) },
            consensi: { stato: !!ammessoStato, rette: !!ammessoRette },
            info: {
                nome_struttura: (c.info && c.info.nome_struttura) || "Residenza Servita Ponte D'Oro",
                telefono: (c.info && c.info.telefono) || '', email: (c.info && c.info.email) || '',
                indirizzo: (c.info && c.info.indirizzo) || '', orari_visite: (c.info && c.info.orari_visite) || '',
                note_visite: (c.info && c.info.note_visite) || ''
            },
            menu: c.menu || null,
            bacheca,
            messaggi,
            galleria: costruisciGalleria(c.galleria, ospite),
            compleanno: (ospite.privacy && ospite.privacy.comunicazione_referenti === false) ? null : compleannoPortale(ospite.dob, ora)
        };
        if (ammessoStato) out.stato = costruisciStato(D, ospite, ora, imp);
        if (ammessoRette) out.rette = costruisciRette(D, ospite, ora, c);
        return JSON.parse(JSON.stringify(out, (k, v) => v === undefined ? null : v));
    }

    function sicuro(o) { return JSON.parse(JSON.stringify(o, (k, v) => v === undefined ? null : v)); }

    async function leggi(rdb, percorso) { return (await rdb.ref(`${NODO}/${percorso}`).once('value')).val(); }

    /* Legge i dati necessari, ricostruisce tutte le vetrine e scrive in un solo aggiornamento. */
    async function pubblica(opzioni) {
        const rdb = firebase.database();
        const nodi = ['ospiti', 'consegne_argomento', 'attivita', 'rette_addebiti', 'rette_incassi', 'portale_accessi', 'portale_contenuti', 'portale_messaggi'];
        const letti = await Promise.all(nodi.map(n => leggi(rdb, n)));
        const D = {
            ospiti: letti[0], consegne_argomento: letti[1], attivita: letti[2], rette_addebiti: letti[3], rette_incassi: letti[4],
            contenuti: letti[6] || {}, messaggi: letti[7]
        };
        const accessi = arr(letti[5]).filter(a => a.attivo !== false && !a.revocato_il && a.codice);
        const esistenti = (await rdb.ref('portale').once('value').then(s => s.val()).catch(() => null)) || {};
        const aggiorna = {};
        const attivi = {};
        let n = 0;
        accessi.forEach(a => {
            const v = costruisci(D, a, new Date());
            if (v) { aggiorna[`portale/${a.codice}`] = v; attivi[a.codice] = true; n++; }
        });
        // vetrine non più valide (revocate, ospite dimesso, accesso eliminato)
        Object.keys(esistenti).forEach(k => { if (!attivi[k]) aggiorna[`portale/${k}`] = null; });
        const c = D.contenuti;
        aggiorna['portale_pubblico'] = sicuro({
            tema: c.tema || { modalita: 'auto' },
            struttura: { nome: (c.info && c.info.nome_struttura) || "Residenza Servita Ponte D'Oro", telefono: (c.info && c.info.telefono) || '' },
            aggiornato_il: new Date().toISOString()
        });
        aggiorna[`${NODO}/portale_contenuti/ultima_pubblicazione`] = new Date().toISOString();
        await rdb.ref().update(aggiorna);
        return { pubblicate: n, rimosse: Object.keys(esistenti).filter(k => !attivi[k]).length };
    }

    /* Pubblica solo se l'ultima pubblicazione è più vecchia di maxMin minuti e c'è almeno un accesso attivo. */
    async function pubblicaSeNecessario(maxMin) {
        const rdb = firebase.database();
        const [acc, ultima] = await Promise.all([leggi(rdb, 'portale_accessi'), leggi(rdb, 'portale_contenuti/ultima_pubblicazione')]);
        if (!arr(acc).some(a => a.attivo !== false && !a.revocato_il)) return null;
        if (ultima && (Date.now() - new Date(ultima).getTime()) < (maxMin == null ? 30 : maxMin) * 60000) return null;
        return pubblica();
    }

    window.PortaleCore = { nuovoCodice, costruisci, pubblica, pubblicaSeNecessario, nomeCortoOspite };
})();
