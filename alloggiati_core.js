/* ============================================================================
   ALLOGGIATI WEB — costruzione e controllo del file per il portale della Questura
   Tracciato ufficiale «file precompilato» (manuale Alloggiati Web, Polizia di Stato):
     pos.   0-1   2  Tipo alloggiato (16 ospite singolo)
            2-11 10  Data arrivo gg/mm/aaaa  (solo OGGI o IERI)
           12-13  2  Giorni di permanenza (max 30)
           14-63 50  Cognome            64-93 30  Nome
           94     1  Sesso (1 M, 2 F)   95-104 10 Data di nascita gg/mm/aaaa
          105-113 9  Comune di nascita (codice; 9 spazi se nato all'estero)
          114-115 2  Provincia di nascita (sigla; 2 spazi se nato all'estero)
          116-124 9  Stato di nascita (codice, anche per l'Italia)
          125-133 9  Cittadinanza (codice stato)
          134-138 5  Tipo documento     139-158 20 Numero documento
          159-167 9  Luogo rilascio documento (codice comune o stato)
   Totale 168 caratteri; righe separate da CR+LF, nessun a capo dopo l'ultima; max 1000 righe.
   Codici luoghi: tabella Comuni/Stati di Alloggiati Web (comuni_alloggiati.js, se caricata).
   ============================================================================ */
(function () {
    const ITALIA = '100000100';
    // Tabella «Tipi documento» di Alloggiati Web
    const TIPI_DOC = { "Carta d'Identità": 'IDENT', "Carta d’Identità": 'IDENT', 'Carta di identità': 'IDENT', 'CIE': 'IDELE', 'Carta d\'Identità Elettronica': 'IDELE', 'Passaporto': 'PASOR', 'Patente': 'PATEN' };
    const NOMI_DOC = { IDENT: "Carta d'identità", IDELE: "Carta d'identità elettronica", PASOR: 'Passaporto ordinario', PATEN: 'Patente di guida' };
    const MAX_RIGHE = 1000;

    const isoLocale = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
    const oggiIso = () => isoLocale(new Date());
    const ieriIso = (oggi) => { const d = new Date((oggi || oggiIso()) + 'T12:00:00'); d.setDate(d.getDate() - 1); return isoLocale(d); };
    const dataValida = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso || '') && !isNaN(new Date(iso + 'T12:00:00')) && isoLocale(new Date(iso + 'T12:00:00')) === iso;
    const gma = (iso) => { const p = iso.split('-'); return `${p[2]}/${p[1]}/${p[0]}`; };

    // Testo: maiuscolo, accenti tolti (È -> E), ammessi solo lettere, spazio, apostrofo, trattino
    const testo = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
        .replace(/[’`´]/g, "'").replace(/[^A-Z '\-]/g, ' ').replace(/\s+/g, ' ').trim();
    const campo = (s, n) => String(s || '').substring(0, n).padEnd(n, ' ');

    function nomi(o) {
        if (o.cognome && (o.nome_puro || o.nome_proprio)) return { cognome: o.cognome, nome: o.nome_puro || o.nome_proprio, ricavato: false };
        const p = String(o.nome || '').trim().split(/\s+/);
        return { cognome: o.cognome || p[0] || '', nome: o.nome_puro || p.slice(1).join(' '), ricavato: true };
    }
    function sesso(o) {
        const s = String(o.sesso == null ? '' : o.sesso).toUpperCase();
        if (s === '1' || s === 'M') return { v: '1', daCf: false };
        if (s === '2' || s === 'F') return { v: '2', daCf: false };
        if (o.cf && String(o.cf).length === 16) { const g = parseInt(String(o.cf).substring(9, 11), 10); if (!isNaN(g)) return { v: g > 40 ? '2' : '1', daCf: true }; }
        return { v: '', daCf: false };
    }
    const luogo = (cod) => (window.LuoghiAlloggiati && cod) ? window.LuoghiAlloggiati.perCodice(cod) : undefined; // undefined = tabella non disponibile

    /* Prepara la riga di un ospite. opz: { dataArrivo (ISO), giorni, oggi (ISO, per prove) }
       Restituisce { errori[], avvisi[], riga, dati } — riga è null se ci sono errori */
    function prepara(o, opz) {
        opz = opz || {};
        const errori = [], avvisi = [];
        const oggi = opz.oggi || oggiIso(), ieri = ieriIso(oggi);
        const N = nomi(o);
        const cognome = testo(N.cognome), nome = testo(N.nome);
        if (!cognome) errori.push('Manca il cognome');
        if (!nome) errori.push('Manca il nome');
        if (N.ricavato && cognome && nome) avvisi.push('Cognome e nome ricavati dal nominativo: controlla in Anagrafica che siano separati bene');
        if (cognome.length > 50) avvisi.push('Cognome più lungo di 50 caratteri: verrà troncato');
        if (nome.length > 30) avvisi.push('Nome più lungo di 30 caratteri: verrà troncato');

        const S = sesso(o);
        if (!S.v) errori.push('Manca il sesso'); else if (S.daCf) avvisi.push('Sesso ricavato dal codice fiscale');

        const arrivo = opz.dataArrivo || '';
        if (!dataValida(arrivo)) errori.push('Data di arrivo mancante o non valida');
        else if (arrivo !== oggi && arrivo !== ieri) errori.push(`Data di arrivo ${gma(arrivo)} non accettata dal portale: deve essere OGGI (${gma(oggi)}) o IERI (${gma(ieri)})`);
        const gg = parseInt(opz.giorni, 10);
        if (!(gg >= 1 && gg <= 30)) errori.push('Giorni di permanenza: da 1 a 30');

        if (!dataValida(o.dob)) errori.push('Data di nascita mancante o non valida');
        else if (o.dob > oggi) errori.push('Data di nascita nel futuro');
        else if (o.dob < '1900-01-01') errori.push('Data di nascita non plausibile');

        // Luogo di nascita
        const ln = o.luogo_nascita || {};
        const codNas = String(ln.codice_alloggiati || '').trim();
        let comNas = '', provNas = '', statoNas = '';
        if (!/^\d{9}$/.test(codNas)) errori.push('Manca il codice (9 cifre) del comune o stato di nascita');
        else if (codNas.startsWith('1')) {
            if (codNas === ITALIA) errori.push('Nato in Italia: serve il COMUNE di nascita, non lo stato');
            statoNas = codNas;
            const L = luogo(codNas); if (L === null) errori.push(`Codice stato di nascita ${codNas} non presente nella tabella Alloggiati`);
        } else {
            comNas = codNas; statoNas = ITALIA;
            provNas = String(ln.prov || '').trim().toUpperCase();
            const L = luogo(codNas);
            if (L === null) errori.push(`Codice comune di nascita ${codNas} non presente nella tabella Alloggiati`);
            else if (L && !L.estero) {
                if (!provNas || provNas === 'EE') { provNas = L.prov; avvisi.push('Provincia di nascita presa dalla tabella comuni (' + L.prov + ')'); }
                else if (L.prov && L.prov !== provNas) { avvisi.push(`Provincia di nascita corretta da ${provNas} a ${L.prov} secondo la tabella comuni`); provNas = L.prov; }
            }
            if (!/^[A-Z]{2}$/.test(provNas)) errori.push('Manca la sigla della provincia di nascita');
        }

        // Cittadinanza
        let citt = String(o.cittadinanza_alloggiati || '').trim();
        if (citt) {
            if (!/^1\d{8}$/.test(citt)) errori.push('Codice cittadinanza non valido (serve il codice stato a 9 cifre)');
            else if (luogo(citt) === null) errori.push(`Codice cittadinanza ${citt} non presente nella tabella Alloggiati`);
        } else if (statoNas === ITALIA) { citt = ITALIA; avvisi.push('Cittadinanza non indicata: considerata ITALIANA (indicala in Anagrafica)'); }
        else errori.push('Nato all\'estero: indica la cittadinanza in Anagrafica');

        // Documento
        const doc = o.documento || {};
        const tipoDoc = TIPI_DOC[String(doc.tipo || '').trim()] || (/^(IDENT|IDELE|PASOR|PATEN)$/.test(String(doc.tipo || '').trim().toUpperCase()) ? String(doc.tipo).trim().toUpperCase() : '');
        if (!doc.tipo) errori.push('Manca il tipo di documento');
        else if (!tipoDoc) errori.push(`Tipo documento «${doc.tipo}» non previsto dalla tabella Alloggiati`);
        const numDoc = String(doc.numero || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!numDoc) errori.push('Manca il numero del documento');
        else if (numDoc.length > 20) errori.push('Numero documento più lungo di 20 caratteri');
        else if (numDoc !== String(doc.numero || '').toUpperCase().trim()) avvisi.push('Numero documento ripulito da spazi e simboli: ' + numDoc);
        const codRil = String(doc.codice_alloggiati_rilascio || '').trim();
        if (!/^\d{9}$/.test(codRil)) errori.push('Manca il codice (9 cifre) del luogo di rilascio del documento');
        else if (codRil === ITALIA) errori.push('Documento rilasciato in Italia: serve il COMUNE di rilascio');
        else { const L = luogo(codRil); if (L === null) errori.push(`Codice luogo di rilascio ${codRil} non presente nella tabella Alloggiati`); else if (L && !L.att && !L.estero) avvisi.push('Comune di rilascio del documento soppresso (' + L.name + '): verifica'); }
        if (doc.scadenza && dataValida(doc.scadenza) && doc.scadenza < oggi) avvisi.push('Documento SCADUTO il ' + gma(doc.scadenza));

        let riga = null;
        if (!errori.length) {
            riga = '16' + gma(arrivo) + String(gg).padStart(2, '0') + campo(cognome, 50) + campo(nome, 30) + S.v + gma(o.dob)
                + campo(comNas, 9) + campo(provNas, 2) + statoNas + citt + campo(tipoDoc, 5) + campo(numDoc, 20) + codRil;
            if (riga.length !== 168 || /[^\x20-\x7E]/.test(riga)) { errori.push('Errore interno nel tracciato (' + riga.length + ' caratteri)'); riga = null; }
        }
        return { errori, avvisi, riga, dati: { cognome, nome, sesso: S.v, arrivo, giorni: gg, comNas, provNas, statoNas, citt, tipoDoc, numDoc, codRil } };
    }

    /* Testo del file: righe separate da CR+LF, senza a capo finale */
    function file(righe) {
        if (righe.length > MAX_RIGHE) throw new Error('Il portale accetta al massimo ' + MAX_RIGHE + ' righe per file.');
        return righe.join('\r\n');
    }

    /* Controllo indipendente di un file già generato (stesse regole del portale sul formato) */
    function verificaFile(txt) {
        const problemi = [];
        if (/\r\n$/.test(txt) || /\n$/.test(txt)) problemi.push('A capo dopo l\'ultima riga');
        const righe = txt.split('\r\n');
        if (txt.replace(/\r\n/g, '').match(/[\r\n]/)) problemi.push('A capo non CR+LF');
        righe.forEach((r, i) => {
            const n = i + 1;
            if (r.length !== 168) problemi.push(`Riga ${n}: ${r.length} caratteri invece di 168`);
            if (r.slice(0, 2) !== '16') problemi.push(`Riga ${n}: tipo alloggiato «${r.slice(0, 2)}»`);
            if (!/^\d{2}\/\d{2}\/\d{4}$/.test(r.slice(2, 12))) problemi.push(`Riga ${n}: data arrivo`);
            const g = +r.slice(12, 14); if (!(g >= 1 && g <= 30)) problemi.push(`Riga ${n}: giorni`);
            if (!/^[12]$/.test(r[94])) problemi.push(`Riga ${n}: sesso`);
            if (!/^\d{2}\/\d{2}\/\d{4}$/.test(r.slice(95, 105))) problemi.push(`Riga ${n}: data nascita`);
            const com = r.slice(105, 114), prov = r.slice(114, 116), stato = r.slice(116, 125);
            if (stato === ITALIA ? !(/^\d{9}$/.test(com) && /^[A-Z]{2}$/.test(prov)) : !(com === ' '.repeat(9) && prov === '  ' && /^1\d{8}$/.test(stato))) problemi.push(`Riga ${n}: luogo di nascita`);
            if (!/^1\d{8}$/.test(r.slice(125, 134))) problemi.push(`Riga ${n}: cittadinanza`);
            if (!/^(IDENT|IDELE|PASOR|PATEN)$/.test(r.slice(134, 139))) problemi.push(`Riga ${n}: tipo documento`);
            if (!r.slice(139, 159).trim()) problemi.push(`Riga ${n}: numero documento`);
            if (!/^\d{9}$/.test(r.slice(159, 168))) problemi.push(`Riga ${n}: luogo rilascio`);
            if (/[^\x20-\x7E]/.test(r)) problemi.push(`Riga ${n}: caratteri non ammessi`);
        });
        return problemi;
    }

    window.AlloggiatiCore = { prepara, file, verificaFile, oggiIso, ieriIso, gma, ITALIA, TIPI_DOC, NOMI_DOC, MAX_RIGHE };
})();
