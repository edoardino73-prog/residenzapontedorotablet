/* Accesso personale degli operatori (email e password, Firebase Authentication).
   File condiviso da tutte le pagine del gestionale (desktop e tablet): va tenuto nella stessa cartella di index.html.

   Modello:
   - ogni operatore ha un account Firebase (email + password) collegato al proprio profilo;
   - il collegamento è nel nodo gestionale_db/utenti/<uid> = { operatore_id, email, attivo, gestione };
   - le regole del database (database.rules.json) consentono l'accesso solo agli uid con utenti/<uid>/attivo = true;
   - ogni riga di audit riceve in automatico l'uid dell'account che l'ha scritta (e le regole impediscono modifiche/cancellazioni).
   Le pagine pubbliche (questionario, portale familiari) NON usano questo file. */
(function () {
    'use strict';
    const NODO = 'gestionale_db';
    const KEY_OP = 'ponte_doro_logged_op';
    const KEY_ATT = 'ponte_doro_ultima_attivita';
    const KEY_EMAIL = 'ponte_doro_ultima_email';
    const LIMITE_MS = 5 * 60 * 1000; // blocco per inattività, come prima (5 minuti)
    const GESTIONE_RE = /amministra|propriet|titolare|direzione/i;
    const KEY_PROFILI = 'ponte_doro_profili_dispositivo';
    /* ---------- PIN ----------
       Il PIN (4-6 cifre) NON è salvato da nessuna parte: diventa la password dell'account Firebase dell'operatore
       (trasformata insieme all'email). La verifica la fa il server di Firebase, che blocca i tentativi ripetuti. */
    const PIN_RE = /^\d{4,6}$/;
    const passwordDaPin = (email, pin) => 'PdO-' + String(pin) + '-' + String(email || '').trim().toLowerCase();
    const segretoDa = (email, s) => PIN_RE.test(String(s || '')) ? passwordDaPin(email, s) : String(s || '');
    /* Profili che hanno già fatto l'accesso su questo dispositivo (solo nome, ruolo, email: nessun dato sanitario, nessun PIN) */
    function profiliDispositivo() { try { return JSON.parse(ls.get(KEY_PROFILI) || '[]').filter(x => x && x.email); } catch (e) { return []; } }
    function ricordaProfilo(op, user, conPin) {
        if (!user || !user.email) return;
        const l = profiliDispositivo().filter(x => x.email !== user.email.toLowerCase());
        const prec = profiliDispositivo().find(x => x.email === user.email.toLowerCase()) || {};
        l.unshift({ email: user.email.toLowerCase(), nome: `${op.nome || ''} ${op.cognome || ''}`.trim(), incarico: op.incarico || '', pin: conPin === undefined ? !!prec.pin : !!conPin, ultimo: Date.now() });
        ls.set(KEY_PROFILI, JSON.stringify(l.slice(0, 30)));
    }
    /* ---------- Accesso SENZA RETE (11/12/2026) ----------
       Dopo un accesso riuscito con la rete, su questo dispositivo resta un'impronta del PIN/password (PBKDF2 con sale,
       200.000 passaggi: il PIN non è recuperabile) e il profilo dell'operatore. Senza rete l'operatore può rientrare
       con lo stesso PIN per 30 giorni; le registrazioni vanno in coda (offline_core.js) e partono al ritorno della rete,
       quando l'accesso a Firebase viene rifatto da solo con il PIN tenuto SOLO in memoria (mai salvato). */
    const KEY_CRED = 'ponte_doro_accesso_offline';
    const KEY_BLOCCO = 'ponte_doro_blocco_offline';
    const KEY_SESS_OFF = 'ponte_doro_sessione_offline';
    const KEY_ERR_OFF = 'ponte_doro_errori_offline';
    const VALIDITA_OFF = 30 * 24 * 3600 * 1000;
    let segretoMemoria = null;
    const osservatori = [];
    const credOffline = () => { try { return JSON.parse(ls.get(KEY_CRED) || '{}') || {}; } catch (e) { return {}; } };
    function aggiornaCred(email, fn) { email = String(email || '').toLowerCase(); if (!email) return; const t = credOffline(); t[email] = fn(t[email] || {}); ls.set(KEY_CRED, JSON.stringify(t)); }
    const b64 = (a) => btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(a))));
    async function impronta(email, segreto, saleB64) {
        const enc = new TextEncoder();
        const sale = saleB64 ? Uint8Array.from(atob(saleB64), c => c.charCodeAt(0)) : crypto.getRandomValues(new Uint8Array(16));
        const k = await crypto.subtle.importKey('raw', enc.encode(String(email).toLowerCase() + '\u0000' + String(segreto)), 'PBKDF2', false, ['deriveBits']);
        const bit = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sale, iterations: 200000 }, k, 256);
        return { s: b64(sale), h: b64(bit) };
    }
    /* Stato della rete per le decisioni sull'accesso: senza rete il browser, oppure Firebase non si collega entro ~4 s */
    async function senzaReteOra() {
        if (navigator.onLine === false) return true;
        if (window.PDOffline && PDOffline.attendiRete) return !(await PDOffline.attendiRete(4500));
        return false;
    }
    async function accessoOffline(email, segreto) {
        email = String(email || '').toLowerCase();
        const c = credOffline()[email];
        if (!c || !c.h || !c.op || !c.t || (Date.now() - c.t) > VALIDITA_OFF)
            throw { code: 'pd/offline', message: "Manca la rete. Senza rete può entrare solo chi ha già fatto l'accesso con la rete su questo dispositivo negli ultimi 30 giorni." };
        let err = {}; try { err = JSON.parse(ls.get(KEY_ERR_OFF) || '{}'); } catch (e) { }
        if (err.n >= 5 && Date.now() - err.t < 5 * 60 * 1000) throw { code: 'pd/offline', message: 'Troppi tentativi senza rete: attendi 5 minuti.' };
        const x = await impronta(email, segreto, c.s);
        if (x.h !== c.h) { ls.set(KEY_ERR_OFF, JSON.stringify({ n: (err.n || 0) + 1, t: Date.now() })); throw { code: 'auth/wrong-password' }; }
        ls.del(KEY_ERR_OFF);
        const op = c.op, u = c.ut || {};
        if (String(op.attivo) === 'false' || u.attivo === false || u.attivo === 'false') throw { code: 'pd/offline', message: 'Profilo disattivato dalla Direzione.' };
        const oggiS = new Date().toISOString().slice(0, 10);
        if (op.data_scadenza_incarico && op.data_scadenza_incarico < oggiS) throw { code: 'pd/offline', message: 'Incarico o contratto scaduto.' };
        if (typeof ESCLUSO_DESKTOP === 'function' && ESCLUSO_DESKTOP(op, u)) throw { code: 'pd/offline', message: 'Il gestionale da PC è riservato a Direzione, amministrazione, coordinatori, infermieri e medici. Usa il tablet di reparto.' };
        segretoMemoria = { email, segreto };
        ls.del(KEY_BLOCCO); ls.set(KEY_SESS_OFF, email);
        scadutaIniziale = false; segnaAttivita(true);
        esitoCorrente = esitoOffline(email);
        prontoRes();
        osservatori.forEach(cb => { try { cb(esitoCorrente); } catch (e) { console.error(e); } });
        return { conPin: true, offline: true };
    }
    function esitoOffline(email) {
        const c = credOffline()[String(email || '').toLowerCase()];
        if (!c || !c.op) return null;
        let fu = null; try { fu = auth().currentUser; } catch (e) { }
        const user = (fu && fu.email && fu.email.toLowerCase() === String(email).toLowerCase()) ? fu : { uid: c.uid || '', email, isAnonymous: false, __senzaRete: true };
        const sicuro = Object.assign({}, c.op); delete sicuro.pin; sicuro.auth_uid = c.uid || '';
        ls.set(KEY_OP, JSON.stringify(sicuro));
        return { stato: 'ok', user, utente: c.ut || {}, operatore: c.op, sessione: sicuro, offline: true };
    }
    /* Al ritorno della rete: riaccesso automatico a Firebase con l'operatore entrato senza rete, poi invio della coda */
    function alRitornoRete(conn) {
        if (!conn) return;
        const m = segretoMemoria; if (!m) return;
        let cu = null; try { cu = auth().currentUser; } catch (e) { }
        const fatto = () => { segretoMemoria = null; ls.del(KEY_SESS_OFF); if (window.PDOffline) setTimeout(() => PDOffline.svuotaCoda(), 1500); };
        if (cu && cu.email && cu.email.toLowerCase() === m.email) return fatto();
        auth().signInWithEmailAndPassword(m.email, segretoDa(m.email, m.segreto))
            .catch(() => auth().signInWithEmailAndPassword(m.email, String(m.segreto)))
            .then(fatto).catch(e => console.warn('Riaccesso dopo la rete:', e && e.code));
    }
    function dimenticaProfilo(email) { ls.set(KEY_PROFILI, JSON.stringify(profiliDispositivo().filter(x => x.email !== String(email || '').toLowerCase()))); }
    let ultimoAccessoConPin = null;

    const ls = {
        get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
        del(k) { try { localStorage.removeItem(k); } catch (e) {} }
    };
    const auth = () => firebase.auth();
    const rdb = () => firebase.database();

    /* ---------- Attività e blocco per inattività ---------- */
    let ultimoSalvataggio = 0;
    function segnaAttivita(forza) {
        const n = Date.now();
        if (forza || n - ultimoSalvataggio > 5000) { ultimoSalvataggio = n; ls.set(KEY_ATT, String(n)); }
    }
    // Se l'ultima attività risale a più di 5 minuti fa (pagina chiusa e riaperta), la sessione è da considerare bloccata
    const T0 = Number(ls.get(KEY_ATT));
    let scadutaIniziale = !!T0 && (Date.now() - T0) > LIMITE_MS;
    function sessioneScaduta() {
        // Scaduta all'apertura vale solo finché nessuno ha fatto un nuovo accesso: se nel frattempo (in questa o in un'altra
        // scheda/pagina) l'attività è stata aggiornata, la pagina aperta da tempo NON deve chiudere la nuova sessione di tutti.
        if (scadutaIniziale) { if (Number(ls.get(KEY_ATT)) === T0) return true; scadutaIniziale = false; }
        const t = Number(ls.get(KEY_ATT));
        return !!t && (Date.now() - t) > LIMITE_MS;
    }
    ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'].forEach(e => document.addEventListener(e, () => segnaAttivita(false), true));

    /* ---------- Uid dentro ogni riga di audit ---------- */
    // Le righe scritte in audit_logs ricevono l'uid e l'email dell'account che le scrive: le regole del database
    // verificano che l'uid sia davvero quello di chi scrive, quindi nessuno può firmare a nome di un altro.
    function proteggiAudit() {
        try {
            const d = rdb();
            if (d.__auditUid) return;
            const refOriginale = d.ref;
            d.ref = function (percorso) {
                const r = refOriginale.apply(this, arguments);
                if (typeof percorso === 'string' && /gestionale_db\/audit_logs\/[^/]+$/.test(percorso)) {
                    const setOriginale = r.set;
                    r.set = function (valore, cb) {
                        const u = auth().currentUser;
                        if (u && valore && typeof valore === 'object') valore = Object.assign({}, valore, { uid: u.uid, account: u.email || null });
                        return setOriginale.call(r, valore, cb);
                    };
                }
                return r;
            };
            d.__auditUid = true;
        } catch (e) { console.error('Audit uid:', e); }
    }

    /* ---------- Messaggi di errore in italiano ---------- */
    function messaggioErrore(e) {
        const c = (e && e.code) || '';
        if (/wrong-password|user-not-found|invalid-credential|invalid-login/.test(c)) return 'PIN o password non corretti.';
        if (/invalid-email/.test(c)) return 'Indirizzo email non valido.';
        if (/too-many-requests/.test(c)) return 'Troppi tentativi: attendi qualche minuto e riprova.';
        if (/user-disabled/.test(c)) return 'Questo account è stato disattivato dalla Direzione.';
        if (/network/.test(c)) return 'Connessione assente: controlla la rete e riprova.';
        if (/email-already-in-use/.test(c)) return 'Esiste già un account con questa email.';
        if (/weak-password/.test(c)) return 'Password troppo debole (minimo 8 caratteri).';
        if (/operation-not-allowed/.test(c)) return "L'accesso con email e password non è attivo: abilitalo in Firebase > Authentication > Metodo di accesso.";
        if (/permission[_-]denied|PERMISSION_DENIED/i.test(c + ' ' + ((e && e.message) || ''))) return 'Permesso negato dalle regole del database.';
        return (e && e.message) || 'Errore imprevisto.';
    }

    /* ---------- Risoluzione dell'account in profilo operatore ---------- */
    async function risolvi(user) {
        let u = null;
        try {
            const s = await rdb().ref(`${NODO}/utenti/${user.uid}`).once('value');
            u = s.val();
        } catch (e) { return { stato: 'nonabilitato', user, motivo: "Il database ha rifiutato la lettura (regole): il collegamento di questo account non esiste, oppure nel nodo utenti/<UID> il campo «attivo» non è il valore booleano true, oppure l'UID non coincide." }; }
        if (!u) {
            // Prima configurazione: nessun account è ancora collegato a un profilo
            try {
                const tutti = (await rdb().ref(`${NODO}/utenti`).once('value')).val();
                if (!tutti || Object.keys(tutti).length === 0) return { stato: 'collega', user };
            } catch (e) {}
            return { stato: 'nonabilitato', user, motivo: "Questo account non è collegato a nessun profilo operatore (manca il nodo utenti/<UID>)." };
        }
        if (u.attivo === false || u.attivo === 'false') return { stato: 'sospeso', user, utente: u, motivo: 'Accesso sospeso dalla Direzione.' };
        let op = null;
        try { op = (await rdb().ref(`${NODO}/operatori/${u.operatore_id}`).once('value')).val(); } catch (e) {}
        if (!op) return { stato: 'nonabilitato', user, utente: u, motivo: 'Il profilo operatore collegato a questo account non esiste più.' };
        if (String(op.attivo) === 'false') return { stato: 'sospeso', user, utente: u, operatore: op, motivo: 'Profilo operatore disattivato dalla Direzione.' };
        const oggi = new Date(); const oggiS = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}-${String(oggi.getDate()).padStart(2, '0')}`;
        if (op.data_scadenza_incarico && op.data_scadenza_incarico < oggiS) return { stato: 'sospeso', user, utente: u, operatore: op, motivo: "Incarico o contratto scaduto: il profilo non è più autorizzato ad accedere ai dati." };
        return { stato: 'ok', user, utente: u, operatore: op };
    }

    function salvaSessione(op, user) {
        const sicuro = Object.assign({}, op);
        delete sicuro.pin;
        sicuro.auth_uid = user.uid;
        ls.set(KEY_OP, JSON.stringify(sicuro));
        ricordaProfilo(op, user, ultimoAccessoConPin === null ? undefined : ultimoAccessoConPin);
        if (user && user.email && !user.__senzaRete) aggiornaCred(user.email, c => Object.assign(c, { op: sicuro, uid: user.uid, ut: (esitoInCorso && esitoInCorso.utente) || c.ut || null }));
        return sicuro;
    }

    let esitoCorrente = null;
    let prontoRes; const prontoP = new Promise(res => { prontoRes = res; });
    const pronto = () => prontoP; // si risolve alla prima sessione valida

    /* osserva(cb): chiama cb({stato, ...}) a ogni cambio di sessione.
       stati: nessuno | ok | collega | nonabilitato | sospeso | errore */
    let esitoInCorso = null;
    function osserva(cb) {
        proteggiAudit();
        osservatori.push(cb);
        if (window.PDOffline && PDOffline.alCambio && !osserva.__rete) { osserva.__rete = true; PDOffline.alCambio(alRitornoRete); }
        auth().onAuthStateChanged(async user => {
            if (user && user.isAnonymous) { try { await auth().signOut(); } catch (e) {} } // una sessione anonima non vale per il gestionale: la tolgo
            const offline = (ls.get(KEY_SESS_OFF) || ls.get(KEY_BLOCCO)) ? await senzaReteOra() : false;
            // Sessione aperta SENZA RETE (anche in un'altra pagina): vale finché non scade per inattività
            const so = ls.get(KEY_SESS_OFF);
            if (so && offline) {
                if (sessioneScaduta()) { ls.del(KEY_OP); ls.del(KEY_SESS_OFF); esitoCorrente = { stato: 'nessuno', motivo: 'Sessione bloccata per inattività.' }; return cb(esitoCorrente); }
                const r = esitoOffline(so);
                if (r) { esitoCorrente = r; prontoRes(); return cb(r); }
            }
            if (so && !offline) { ls.del(KEY_SESS_OFF); if (!user || !user.email || user.email.toLowerCase() !== so) { ls.del(KEY_OP); esitoCorrente = { stato: 'nessuno', motivo: 'È tornata la rete: rifai l\'accesso per inviare le registrazioni fatte senza rete.' }; return cb(esitoCorrente); } }
            if (!user || user.isAnonymous) { esitoCorrente = { stato: 'nessuno' }; return cb(esitoCorrente); }
            // Bloccata senza rete: l'account resta collegato (serve per inviare la coda), ma serve di nuovo il PIN
            if (ls.get(KEY_BLOCCO)) {
                if (offline) { ls.del(KEY_OP); esitoCorrente = { stato: 'nessuno', motivo: 'Sessione bloccata: inserisci il PIN.' }; return cb(esitoCorrente); }
                ls.del(KEY_BLOCCO); try { await auth().signOut(); } catch (e) {} ls.del(KEY_OP);
                esitoCorrente = { stato: 'nessuno', motivo: 'Sessione bloccata per inattività.' };
                return cb(esitoCorrente);
            }
            if (sessioneScaduta()) {
                if (await senzaReteOra()) ls.set(KEY_BLOCCO, '1');      // senza rete NON si esce da Firebase: si blocca soltanto
                else { try { await auth().signOut(); } catch (e) {} }
                ls.del(KEY_OP);
                esitoCorrente = { stato: 'nessuno', motivo: 'Sessione bloccata per inattività.' };
                return cb(esitoCorrente);
            }
            try {
                const r = await risolvi(user);
                esitoInCorso = r;
                if (r.stato === 'ok') { r.sessione = salvaSessione(r.operatore, user); segnaAttivita(true); prontoRes(); }
                esitoCorrente = r;
                cb(r);
            } catch (e) { esitoCorrente = { stato: 'errore', errore: messaggioErrore(e) }; cb(esitoCorrente); }
        });
    }

    /* proteggi(): per le pagine secondarie. Se non c'è una sessione valida torna alla pagina di accesso. */
    function proteggi() {
        setInterval(() => { if (esitoCorrente && esitoCorrente.stato === 'ok' && sessioneScaduta()) esci(); }, 15000);
        osserva(r => {
            if (r.stato === 'ok') return;
            if (r.stato === 'errore') { console.error('Accesso:', r.errore); return; }
            // dentro il visore della Home (tablet) si ricarica la Home, che mostra l'accesso
            if (window.self !== window.top) { try { window.top.location.reload(); } catch (e) { location.replace('index.html'); } return; }
            try { if (window.self !== window.top && window.parent.goHome) { window.parent.goHome(); return; } } catch (e) {}
            location.replace('index.html');
        });
    }

    /* accedi(email, segreto): il segreto può essere il PIN (4-6 cifre) oppure la password */
    async function accedi(email, password) {
        email = String(email || '').trim();
        if (!email || !password) throw { code: 'auth/invalid-email', message: 'Inserisci email e PIN (o password).' };
        ls.set(KEY_EMAIL, email);
        ls.del(KEY_ATT); scadutaIniziale = false;
        const conPin = PIN_RE.test(String(password));
        ultimoAccessoConPin = conPin;
        // senza rete «certa» (il dispositivo lo dice) si entra subito col PIN salvato; altrimenti si prova il server
        // e si passa all'accesso senza rete solo se il server non risponde (connessione lenta ≠ assenza di rete)
        if (navigator.onLine === false) return accessoOffline(email, password);
        const ricorda = () => impronta(email, password).then(x => aggiornaCred(email, c => Object.assign(c, x, { t: Date.now() }))).catch(() => { });
        try { await auth().signInWithEmailAndPassword(email, segretoDa(email, password)); }
        catch (e) {
            if (/network/.test((e && e.code) || '')) return accessoOffline(email, password);
            // PIN non ancora impostato ma vecchia password fatta di sole cifre: si prova anche così
            if (conPin && /wrong-password|invalid-credential|invalid-login/.test((e && e.code) || '')) {
                ultimoAccessoConPin = false;
                await auth().signInWithEmailAndPassword(email, String(password));
                ls.del(KEY_BLOCCO); ls.del(KEY_SESS_OFF); ricorda();
                return { conPin: false };
            }
            throw e;
        }
        ls.del(KEY_BLOCCO); ls.del(KEY_SESS_OFF); ricorda();
        return { conPin };
    }
    /* impostaPin(pin): da questo momento l'operatore entra con il PIN (la vecchia password non vale più) */
    async function impostaPin(pin) {
        const u = auth().currentUser;
        if (!u || !u.email) throw { message: 'Nessun operatore collegato.' };
        if (!PIN_RE.test(String(pin || ''))) throw { message: 'Il PIN deve avere da 4 a 6 cifre.' };
        if (/^(\d)\1+$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin)) throw { message: 'PIN troppo facile (cifre tutte uguali o in sequenza): scegline un altro.' };
        try { await u.updatePassword(passwordDaPin(u.email, pin)); }
        catch (e) { if (/requires-recent-login/.test(e.code || '')) throw { message: "Per sicurezza esci e rientra, poi imposta subito il PIN." }; throw e; }
        const l = profiliDispositivo(); const x = l.find(p => p.email === u.email.toLowerCase()); if (x) { x.pin = true; ls.set(KEY_PROFILI, JSON.stringify(l)); }
    }

    async function esci() {
        ls.del(KEY_OP); ls.del(KEY_ATT); ls.del(KEY_SESS_OFF); segretoMemoria = null;
        if (await senzaReteOra()) ls.set(KEY_BLOCCO, '1');   // senza rete: blocco soltanto (l'account serve per inviare la coda)
        else { try { await auth().signOut(); } catch (e) {} }
        location.reload();
    }

    async function reimposta(email) {
        email = String(email || '').trim();
        if (!email) throw { code: 'auth/invalid-email' };
        await auth().sendPasswordResetEmail(email);
    }

    /* ---------- Gestione degli accessi (solo profili di gestione) ---------- */
    const eGestione = (incarico) => GESTIONE_RE.test(String(incarico || ''));
    /* Amministrazione = accesso a tutto. Vale l'incarico (Amministrazione/Amministratore, Proprietà, Titolare, Direzione)
       oppure il flag «gestione» dell'account nel database. Senza argomento usa l'operatore collegato. */
    function eAdmin(op) {
        if (!op) { try { op = JSON.parse(ls.get('ponte_doro_logged_op') || 'null'); } catch (e) { op = null; } }
        if (op && eGestione(op.incarico || op.qualifica)) return true;
        const u = esitoCorrente && esitoCorrente.utente;
        return Boolean(u && (u.gestione === true || u.gestione === 'true'));
    }

    function passwordCasuale() {
        const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!?#$%';
        const b = new Uint32Array(20);
        (window.crypto || window.msCrypto).getRandomValues(b);
        return Array.from(b, x => alfabeto[x % alfabeto.length]).join('');
    }

    /* Crea l'account di un operatore senza far uscire chi sta operando (usa una seconda istanza dell'app).
       Se non si indica una password, ne viene generata una casuale e l'operatore riceve l'email per scegliere la sua. */
    async function creaAccesso(op, email, password) {
        const me = esitoCorrente && esitoCorrente.utente;
        if (!me || me.gestione !== true) throw { message: 'Solo Amministrazione, Proprietà e Direzione possono creare accessi.' };
        email = String(email || '').trim().toLowerCase();
        if (!email || email.indexOf('@') < 1) throw { code: 'auth/invalid-email' };
        if (password && PIN_RE.test(String(password))) password = passwordDaPin(email, password);
        else if (password && password.length < 8) throw { code: 'auth/weak-password' };
        const sec = firebase.initializeApp(firebase.app().options, 'creazione' + Date.now());
        let uid;
        try {
            const cred = await sec.auth().createUserWithEmailAndPassword(email, password || passwordCasuale());
            uid = cred.user.uid;
            await sec.auth().signOut();
        } finally { try { await sec.delete(); } catch (e) {} }
        await rdb().ref(`${NODO}/utenti/${uid}`).set({
            operatore_id: op.id, email, attivo: true, gestione: eGestione(op.incarico),
            creato_il: new Date().toISOString(), creato_da: auth().currentUser.uid
        });
        await rdb().ref(`${NODO}/operatori/${op.id}`).update({ email, auth_uid: uid, pin: null });
        let mail = false;
        if (!password) { try { await auth().sendPasswordResetEmail(email); mail = true; } catch (e) {} }
        return { uid, mail };
    }

    /* Allinea lo stato dell'account (attivo / gestione) a quello del profilo operatore. */
    async function allineaAccesso(op) {
        if (!op || !op.auth_uid) return;
        const attivo = String(op.attivo) !== 'false' && !(op.data_scadenza_incarico && op.data_scadenza_incarico < new Date().toISOString().slice(0, 10));
        await rdb().ref(`${NODO}/utenti/${op.auth_uid}`).update({ attivo, gestione: eGestione(op.incarico) });
    }

    /* Prima configurazione: collega l'account appena creato nella console a un profilo esistente (solo se non ci sono altri collegamenti). */
    async function elencoOperatori() {
        const s = (await rdb().ref(`${NODO}/operatori`).once('value')).val() || {};
        return Object.values(s).filter(o => o && o.id !== undefined).map(o => ({ id: o.id, nome: `${o.nome || ''} ${o.cognome || ''}`.trim(), incarico: o.incarico || '' }));
    }
    async function collega(operatoreId) {
        const user = auth().currentUser;
        const tutti = (await rdb().ref(`${NODO}/utenti`).once('value')).val();
        if (tutti && Object.keys(tutti).length) throw { message: 'Esiste già un accesso collegato: chiedi alla Direzione di abilitare il tuo account.' };
        await rdb().ref(`${NODO}/utenti/${user.uid}`).set({
            operatore_id: operatoreId, email: user.email, attivo: true, gestione: true,
            creato_il: new Date().toISOString(), creato_da: user.uid, prima_configurazione: true
        });
        await rdb().ref(`${NODO}/operatori/${operatoreId}`).update({ email: user.email, auth_uid: user.uid, pin: null });
    }

    /* Verifica email e password di un collega SENZA cambiare la sessione in corso (serve per le firme in sequenza
       sulla stessa postazione: infermiere, OSS, medico). Restituisce il profilo operatore del collega. */
    async function verificaCredenziali(email, password) {
        email = String(email || '').trim();
        if (!email || !password) throw { code: 'auth/invalid-email', message: 'Inserisci email e password.' };
        const sec = firebase.initializeApp(firebase.app().options, 'verifica' + Date.now());
        let uid;
        try {
            const cred = await sec.auth().signInWithEmailAndPassword(email, segretoDa(email, password));
            uid = cred.user.uid;
            await sec.auth().signOut();
        } finally { try { await sec.delete(); } catch (e) {} }
        const u = (await rdb().ref(`${NODO}/utenti/${uid}`).once('value')).val();
        if (!u || u.attivo === false || u.attivo === 'false') throw { message: 'Questo account non è abilitato al gestionale.' };
        const op = (await rdb().ref(`${NODO}/operatori/${u.operatore_id}`).once('value')).val();
        if (!op || String(op.attivo) === 'false') throw { message: 'Profilo operatore non attivo.' };
        const oggi = new Date().toISOString().slice(0, 10);
        if (op.data_scadenza_incarico && op.data_scadenza_incarico < oggi) throw { message: 'Incarico scaduto.' };
        const sicuro = Object.assign({}, op); delete sicuro.pin; sicuro.auth_uid = uid;
        return sicuro;
    }

    window.AuthCore = {
        verificaCredenziali, impostaPin, profiliDispositivo, dimenticaProfilo, PIN_RE,
        osserva, proteggi, pronto, accedi, esci, reimposta, creaAccesso, allineaAccesso, elencoOperatori, collega,
        messaggioErrore, eGestione, eAdmin, sessioneScaduta, segnaAttivita,
        ultimaEmail: () => ls.get(KEY_EMAIL) || '',
        corrente: () => esitoCorrente,
        LIMITE_MS
    };
})();
