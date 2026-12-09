/* Regole di accesso del TABLET per profilo (un solo posto da cambiare).
   - TILE: le icone della Home che il profilo vede (le altre sono nascoste).
   - PAGINE: le pagine a sé (file .html) che il profilo può aprire; aprendone un'altra (anche da un link o scrivendo l'indirizzo)
     compare un avviso e si torna alla Home.
   Chi non rientra in nessun profilo (infermieri, coordinatori, Direzione…) vede tutto. */
(function (W) {
    'use strict';
    const HACCP = ['tile-temp', 'tile-prep', 'tile-merci', 'tile-tracc', 'tile-aree', 'tile-pulizie', 'tile-pest', 'tile-sicurezza'];
    const PROFILI = {
        oss: {
            nome: 'OSS',
            /* elenco concordato con la struttura (19/11/2026); alcune sezioni con limitazioni: vedi LIMITI */
            /* 09/12/2026: aggiunto tutto l'HACCP; posti letto e trasporti modificabili */
            TILE: ['tile-ospiti', 'tile-posti', 'tile-cadute', 'tile-consegne', 'tile-consarg', 'tile-terapia', 'tile-uscite', 'tile-guardaroba', 'tile-animazione',
                'tile-parametri', 'tile-glicemia', 'tile-trasporti'].concat(HACCP),
            PAGINE: ['index.html', 'turni.html', 'elenco_ospiti.html', 'posti_letto.html', 'glicemia.html'],
            LIMITI: ['card_senza_dimissioni']
        },
        cucina: { nome: 'Cucina', TILE: HACCP.concat(['tile-privacy']), PAGINE: ['index.html', 'turni.html', 'privacy_segnalazione.html'] },
        animatore: { nome: 'Animazione', TILE: ['tile-animazione', 'tile-uscite', 'tile-ospiti', 'tile-cadute', 'tile-privacy'], PAGINE: ['index.html', 'elenco_ospiti.html', 'turni.html', 'privacy_segnalazione.html'] }
    };
    /* icona sempre visibile a tutti (non è nell'elenco controllato): I miei turni */
    const TUTTE_LE_TILE = ['tile-privacy', 'tile-ospiti', 'tile-alloggiati', 'tile-anagrafica', 'tile-fascicoli', 'tile-condizioni', 'tile-posti', 'tile-bina', 'tile-conformita', 'tile-scadenzario', 'tile-cadute',
        'tile-consegne', 'tile-consarg', 'tile-terapia', 'tile-uscite', 'tile-guardaroba', 'tile-animazione', 'tile-parametri', 'tile-glicemia', 'tile-trasporti',
        /* aggiunte dopo: senza stare in questo elenco comparivano a tutti, ma aprendole usciva «non disponibile» */
        'tile-vaccinazioni', 'tile-presidi'].concat(HACCP);

    function incaricoCorrente() {
        try { const o = JSON.parse(W.localStorage.getItem('ponte_doro_logged_op') || 'null'); return o ? String(o.incarico || o.qualifica || '') : ''; } catch (e) { return ''; }
    }
    function profilo(incarico) {
        const inc = String(incarico === undefined ? incaricoCorrente() : incarico).toLowerCase();
        if (!inc) return null;
        /* Amministrazione: accesso a tutto */
        if (incarico === undefined && W.AuthCore && W.AuthCore.eAdmin && W.AuthCore.eAdmin()) return null;
        if (/amministra|propriet|titolare|direzione/.test(inc)) return null;
        /* l'operatore collegato con un account di gestione vede tutto, qualunque sia la qualifica scritta */
        if (W.AuthCore && W.AuthCore.eAdmin && String(incarico === undefined ? '' : incarico) === incaricoCorrente() && W.AuthCore.eAdmin()) return null;
        /* coordinatori, infermieri e medici non sono profili limitati (anche se nella qualifica c'è «OSS», es. «Coordinatore OSS») */
        if (/coordinat|infermier|medic/.test(inc)) return null;
        if (inc.includes('cucina') || inc.includes('cuoc')) return 'cucina';
        if (/animat|educat/.test(inc)) return 'animatore'; /* anche «Animatrice», «Educatrice» */
        if (/\boss\b|socio.?sanitari/.test(inc)) return 'oss';
        return null;
    }
    const regole = inc => { const p = profilo(inc); return p ? PROFILI[p] : null; };
    function vedeTile(id, inc) { const r = regole(inc); return !r || !TUTTE_LE_TILE.includes(id) || r.TILE.includes(id); }
    function puoModulo(target, inc) { return vedeTile('tile-' + target, inc); }
    /* limitazioni dentro le sezioni permesse (es. 'letti_sola_lettura') */
    function limite(nome, inc) { const r = regole(inc); return !!(r && r.LIMITI && r.LIMITI.includes(nome)); }
    /* Cloudflare apre le pagine senza «.html» (es. /elenco_ospiti): il nome va normalizzato, altrimenti le pagine permesse risultavano bloccate */
    function nomeFile(file) { let f = decodeURIComponent(String(file || '').split(/[?#]/)[0].split('/').pop() || ''); if (!f) return 'index.html'; if (!/\.[a-z0-9]+$/i.test(f)) f += '.html'; return f.toLowerCase(); }
    function puoPagina(file, inc) { const r = regole(inc); return !r || r.PAGINE.includes(nomeFile(file)); }

    /* Nelle pagine a sé: se il profilo non può aprirla, avviso e ritorno alla Home */
    function controllaPagina() {
        const file = nomeFile(W.location.pathname);
        if (file === 'index.html' || puoPagina(file)) return;
        const r = regole();
        W.document.documentElement.style.visibility = 'hidden';
        const torna = () => {
            try { if (W.self !== W.top && W.parent.goHome) { W.parent.goHome(); if (W.parent.mostraAvvisoRuolo) W.parent.mostraAvvisoRuolo(r.nome); return; } } catch (e) { }
            W.location.replace('index.html');
        };
        torna();
    }
    W.RuoliTablet = { limite, PROFILI, TUTTE_LE_TILE, profilo, vedeTile, puoModulo, puoPagina, incaricoCorrente, controllaPagina };
    controllaPagina();
})(window);
