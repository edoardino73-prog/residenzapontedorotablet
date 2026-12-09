# Modifiche alla versione tablet - Residenza Servita Ponte D'Oro

Cartella tablet: index.html, anagrafica_ospiti.html, alloggiati_web.html, elenco_ospiti.html, fascicolo_bina_pai.html.
Le pagine non elencate qui (conformita_rr16.html, qualita_survey.html, ecc.) sono le stesse del desktop: il tile «Conformità» del tablet apre conformita_rr16.html, quindi copiala anche nella cartella del tablet.

## index.html (app di reparto)
- **HACCP**: prima salvava solo nome e data e in un posto che la dashboard HACCP non legge. Ora scrive su Firestore, nelle stesse raccolte della dashboard: temperature (con obbligo di azione correttiva fuori limite), preparazione/cottura (obbligo di nota sotto 75 °C), merci (fornitore, prodotto, esito), tracciabilità (foto etichetta obbligatoria), sanificazione aree, pulizie, pest control, scadenze sicurezza (con categoria). Gli elenchi frigoriferi/aree/pulizie vengono letti da Firestore (prima da un percorso sbagliato).
- **Firme**: il tratto di firma veniva scartato; ora viene salvato su Storage e collegato al record (firma_url).
- **Uscite**: allineati i nomi dei campi al desktop (data_uscita, ora_uscita, rientro con data/ora). Prima le uscite del tablet non comparivano nel desktop e viceversa.
- **Identificativi**: i record usano id numerici come sul desktop (con gli id alfanumerici i pulsanti Elimina e Firma lettura del desktop andavano in errore).
- **Animazione**: le caselle dei partecipanti non avevano la classe cercata al salvataggio, quindi non si poteva mai salvare; corretto, con durata e note come nel desktop.
- **Parametri vitali**: la tabella non si ordinava (confrontava un record con se stesso); aggiunti controlli di plausibilità (pressione max > min, saturazione, temperatura, frequenza).
- **Accesso**: tolto l'accesso di riserva con PIN 9988 quando il database non risponde; blocco di 60 secondi dopo 5 PIN errati; l'operatore è condiviso con le pagine collegate (Anagrafica, B.I.N.A., Conformità) come sul desktop.
- **Cruscotto**: i badge HACCP «Da fare» usano i dati reali di oggi; nuovo tile «Conformità» con badge per non autosufficienza vicina al termine e pronta accoglienza oltre la durata; date calcolate in ora locale (non UTC).
- Testi inseriti dagli operatori ora vengono resi sicuri (niente HTML eseguito); configurazione Firebase allineata al desktop; audit con id numerico.

## anagrafica_ospiti.html, alloggiati_web.html, elenco_ospiti.html, fascicolo_bina_pai.html
- Stesse correzioni del desktop (salvataggio che non cancella dieta/allergie, tipo di posto, capienza 12+2, under 65, certificato MMG, audit, codici Alloggiati a 9 cifre, accenti nel tracciato, nati all'estero, Gemini anonimo, «Scheda di valutazione B.I.N.A.»).
- Nell'anagrafica del tablet i campi che la schermata non mostra (email di familiare e MMG, consenso comunicazioni) restano ora conservati; l'elenco mostra solo gli ospiti presenti.

## Aggiornato anche nel desktop
- haccp_sicurezza_dash.html: la «Cella frigorifera» non è più valutata con limite -18 °C (solo congelatori/freezer/surgelati).

## Consegne OSS per argomento (nuovo)
- Nuova icona "Consegne OSS" (visibile anche al profilo OSS): scelta dell'argomento (docce settimanali, igiene, capelli, evacuazioni, rilevazione parametri, alimentazione, idratazione), selezione di uno o più ospiti presenti, dettaglio, nota, data e ora modificabili.
- "Seleziona tutti" disponibile per alimentazione e idratazione.
- Ogni salvataggio crea una riga per ogni ospite in `gestionale_db/consegne_argomento/<id numerico>`, più una voce di audit; le righe alimentano i registri della pagina desktop `registri_oss.html`.
- Per le docce, se per un ospite ne risulta già una nello stesso giorno, viene chiesta conferma.
- Nota: l'icona "Consegne" generica (passaggio di turno) resta, come prima, non visibile al profilo OSS.

## Terapia da tablet (nuovo)
- Icona "Terapia" (visibile anche al profilo OSS): scelta della fascia (colazione, pranzo, cena, notte), per ogni ospite le dosi prescritte con "✓ Dato" / "✗ No" (motivo obbligatorio: rifiutata, assente, sospesa dal medico, altro), "Tutti dati" per ospite. Un tocco registra la dose con il tuo nome; toccando di nuovo si corregge.
- Fascia "Al bisogno": ospite, farmaco, motivo, ora; se la dose supera i limiti indicati dal medico (massimo in 24 ore, intervallo minimo) chiede conferma e la segnala come "oltre i limiti".
- Le dosi vanno in `gestionale_db/somministrazioni` e compaiono nella scheda terapia del desktop.

## Scadenzario sul tablet (nuovo)
- Icona "Scadenzario" che apre `scadenzario.html`. Nella cartella del tablet servono anche `scadenze_core.js` e `conformita_rr16.html` (quest'ultima era collegata dall'icona Conformità ma mancava).

## Accesso personale (nuovo)
- Il login del tablet è con **email e password** personali (niente più elenco profili e PIN). Dopo 5 minuti di inattività la sessione si chiude e servono di nuovo email e password.
- Nella cartella del tablet servono anche `auth_gate.js` (nuovo) e le pagine collegate già presenti. Istruzioni di attivazione e regole del database: `GUIDA_ACCESSO_E_SICUREZZA.md` (cartella desktop).
- L'Atto di nomina privacy parla ora di credenziali personali (email e password).

## Condizioni di ingresso (nuovo)
- Nuovo riquadro "Condizioni di ingresso" nella schermata iniziale e pagina `condizioni_ingresso.html`: compilazione, firma autografa con il dito o con la penna in ogni riquadro, blocco del documento firmato, oppure caricamento del documento firmato su carta (foto o PDF) apribile e stampabile. Dettagli in NOTE_MODIFICHE_DESKTOP.md.

## Compleanni e foto dei lavoretti (nuovo)
- Avviso compleanni da 4 giorni prima: riquadro in alto nella schermata iniziale, riquadro in Animazione e contatore 🎂 sul riquadro Animazione.
- Animazione: nuovo riquadro "📷 Foto dei lavoretti e delle giornate": si scatta o si sceglie la foto, si indicano titolo, ospiti (o tutte le famiglie) e consenso; le famiglie interessate la vedono nel portale. Dettagli in NOTE_MODIFICHE_DESKTOP.md. Nuovi file: `compleanni_core.js`, `galleria_core.js`, `portale_core.js` (da tenere accanto a index.html).

---

## Posti letto, camere e prenotazioni (nuova pagina `posti_letto.html`)

Voce nuova nel menu: **🛏️ Posti letto e camere** (desktop: barra laterale; tablet: tessera in dashboard).

**Cosa fa**
- **Camere e letti**: pianta con ogni camera e i suoi letti, colorati per stato (occupato / libero / prenotato / fuori servizio). Click su un letto: assegna un ospite presente, sposta in un altro letto, libera (dimissione, decesso, trasferimento…), prenota, metti fuori servizio. Ricerca per ospite o camera, filtri, stampa della pianta.
- **Riepilogo** in alto: posti autorizzati (12 ordinari + 2 pronta accoglienza, da `configurazione_capienza`), letti occupati/prenotati/liberi, ospiti senza letto.
- **Avvisi**: ospiti presenti senza letto; letti ancora occupati da ospiti dimessi; prenotazioni in scadenza (5 gg) o scadute; ingressi previsti nei prossimi 3 giorni; letti configurati oltre la capienza autorizzata; tipo di posto diverso tra anagrafica e letto.
- **Prenotazioni**: nominativo, riferimento, telefono, ingresso previsto, tipo di posto, letto riservato, caparra e data di versamento (scadenza automatica a +30 giorni, modificabile). «Arrivato» collega la prenotazione alla scheda ospite creata in anagrafica, assegna il letto e propone di compilare le condizioni di ingresso.
- **Storico** di assegnazioni, spostamenti, liberazioni, prenotazioni.
- **Configura camere** (solo Amministrazione, Proprietà, Direzione, Coordinatore): creazione singola o rapida di più camere, modifica nomi/letti, tipo di posto per letto, eliminazione (solo se libere).

**Dati**: tutto in `gestionale_db/posti_letto` (camere, occupazioni, prenotazioni, storico). L'anagrafica ospiti NON viene modificata. Ogni operazione scrive nel registro audit (modulo POSTI_LETTO).

**Da fare una sola volta**
1. Pubblicare le regole aggiornate (`sicurezza/database.rules.json`, nodo `posti_letto`).
2. Aprire la pagina, scheda «Configura camere», inserire le camere e i letti.
3. Assegnare gli ospiti presenti ai rispettivi letti (compaiono nell'avviso arancione).


---

## Importazione in Anagrafica (riquadro «📥 Recupera i dati da una scheda già in uso»)
- Carica una cartella clinica esistente (Word .docx/.doc, PDF, testo): i dati riconosciuti (anagrafica, residenza, familiare, medico, data di ricovero) vengono proposti nel modulo e controllati prima di salvare. Restano da compilare a mano codici Alloggiati e documento.
- PDF scansionati: serve internet (riconoscimento del testo); la scrittura a mano non viene letta bene.
- File nuovo: `import_cartella.js`.

## Dashboard: mattonelle più compatte e alert apribili
- Mattonelle ridimensionate (icona, etichetta, spaziature e badge più piccoli): su tablet in verticale ne stanno 7 per riga, in orizzontale 9, e la dashboard si vede quasi per intero senza scorrere.
- Il riquadro «Compleanni in arrivo» e il riquadro «Ospiti fuori struttura» sono cliccabili (aprono Animazione e Uscite). I badge rossi sulle mattonelle aprono la mattonella stessa.

## Anagrafica: salvataggio anche se incompleta + dati Alloggiati Web
- Per salvare una scheda bastano Cognome e Nome. Se mancano dati richiesti da Alloggiati Web (CF, data e luogo di nascita, codici a 9 cifre, documento, data ingresso) compare un elenco di ciò che manca e si può scegliere di salvare comunque.
- Le schede incomplete sono segnalate con il badge «⚠️ Anagrafica incompleta», con un avviso sopra l'elenco ospiti e con un alert in dashboard (cliccabile: apre la scheda da completare). Sul tablet c'è anche il badge sulla mattonella Anagrafica.
- Digitando il Codice Fiscale, data di nascita e sesso si compilano da soli (solo se i campi sono vuoti, evidenziati in verde: da controllare).
- Le pagine Alloggiati Web continuano a escludere le schede senza i dati obbligatori.
- I codici a 9 cifre di comuni/stati si compilano scegliendo il comune dall'elenco (vedi sezione successiva).

## Anagrafica: ricerca di comuni e stati con compilazione automatica
- Nuovo file `comuni_alloggiati.js` (da pubblicare insieme alle pagine): tabella dei comuni italiani (anche soppressi, per le nascite storiche) e degli stati esteri con i codici a 9 cifre di Alloggiati Web.
- Scrivendo le prime lettere del comune (nascita, residenza, rilascio documento) compare l'elenco; scegliendo una voce si compilano comune, provincia e codice (verde = compilato in automatico). Se si scrive il nome per intero senza scegliere, la scheda lo completa da sola quando il nome è univoco.
- Per i nati o i documenti esteri si sceglie lo stato (provincia «EE»); per la residenza solo comuni italiani.
- Dopo la lettura di una cartella clinica (importazione) i codici si completano da soli quando il comune è riconosciuto.
- La tabella è una copia: se il portale Alloggiati Web aggiorna i comuni (fusioni, nuovi comuni), vanno aggiornati anche i dati del file.

## Pagine aperte dentro l'app + adattamento al tablet da 10,1"
- Le mattonelle che aprivano una nuova scheda del browser (Card Ospiti, Alloggiati Web, Anagrafica, Condizioni d'ingresso, Posti letto, BINA & PAI, Scadenzario, Conformità) ora si aprono **dentro la Home**, a pagina intera sotto la barra in alto. Nessuna nuova scheda.
- Apertura in sequenza: se da una pagina se ne apre un'altra (es. da Card Ospiti → Anagrafica o PAI, da Posti letto → Anagrafica, da Card Ospiti → Lettera di uscita) la nuova si sovrappone alla precedente. **← Indietro** torna alla pagina di prima (che resta com'era, con i dati già inseriti); **🏠 Home** torna alla schermata iniziale. Nella barra compare il titolo della pagina aperta.
- Il timer di inattività (5 minuti) e lo scudo privacy valgono anche per le pagine aperte dentro la Home. Se la sessione scade, si torna alla schermata di accesso.
- I pulsanti «Torna al Reparto» / «Dashboard» e la barra con il nome utente, dentro la Home, sono nascosti (c'è già la barra in alto): più spazio per i contenuti.
- Aggiunta al tablet la pagina `lettera_dimissioni.html` (il pulsante «Lettera Uscita» in Card Ospiti rimandava a una pagina che nel tablet non esisteva).
- Adattamento a un tablet da 10,1" (da 600 a 1280 px, in verticale e in orizzontale, anche 960×600): pulsanti, campi e link con area di tocco di almeno 44 px, campi a 16 px (niente zoom alla digitazione), testi mai sotto 12 px, tabelle che scorrono di lato (Scadenzario), barra in alto compatta in verticale e con poca altezza, mattonelle della Home a 9–12 colonne in orizzontale.
- **File nuovi da pubblicare insieme alle pagine:** `tablet_embed.js`, `tablet_adatta.css`, `lettera_dimissioni.html`. `auth_gate.js` e tutte le pagine del tablet sono aggiornati.

## Consegne OSS: avvisi e stampa dei registri
- **Avvisi (dashboard desktop e tablet).** Dalle Consegne OSS per argomento si calcolano, con gli stessi parametri del registro (Parametri dei registri OSS): *docce in ritardo* (ospiti presenti con meno docce della settimana di quelle previste, dal giorno di ritardo impostato; le «Rifiutata» non contano) ed *evacuazioni da segnalare* (giorni consecutivi completi, fino a ieri, senza evacuazioni, per gli ospiti che hanno già registrazioni). Desktop: riquadro «Registri OSS: docce ed evacuazioni» in dashboard, cliccabile (apre il registro giusto). Tablet: badge «n da fare» sulla mattonella Consegne OSS e riquadro in cima alla pagina con il pulsante «Registra ora», che sceglie l'argomento e preseleziona gli ospiti da segnare.
- **Stampa registri (solo desktop, Registri OSS → 🖨️ Stampa registri…).** Si scelgono uno o più registri (docce, evacuazioni, igiene, capelli, rilevazione parametri, alimentazione, idratazione) e il periodo (settimana visualizzata, mese intero oppure intervallo fino a 62 giorni). Ogni registro esce su una pagina A4 in orizzontale con intestazione della struttura, periodo, griglia ospiti × giorni (descrittiva per una settimana, a sigle con legenda per periodi più lunghi), totali (docce fatte/minimo, evacuazioni e massimo di giorni senza, bicchieri), elenco dettagliato facoltativo delle registrazioni, data e utente di stampa e riga per la firma del responsabile. Ogni stampa è annotata nel registro accessi. Il pulsante «Stampa questa vista» stampa invece la schermata così com'è.
- File nuovo da pubblicare (desktop e tablet): `oss_alert_core.js`. `registri_oss.html` si apre anche direttamente su una scheda (`registri_oss.html#evac`).

## Programma settimanale delle docce
- **Desktop → Registri OSS → scheda «📅 Programma docce».** Per ogni ospite presente si spuntano i giorni della settimana (lun-dom) e si può aggiungere una nota (es. preferenza di orario). «Distribuisci automaticamente» ripartisce le docce minime a settimana (parametro dei registri) a rotazione sui giorni lun-sab, per avere un carico simile ogni giorno; il programma si può poi correggere a mano. Si salva con «Salva programma». Sotto la tabella c'è il riepilogo di chi fa la doccia ogni giorno. «Stampa programma» produce il foglio A4 (anche dalla finestra «Stampa registri…», voce «Programma settimanale docce»).
- **Registro docce.** Nelle celle dei giorni programmati compaiono «📅 prevista», «📅 oggi» o «Mancata» (giorno passato senza doccia registrata). Per gli ospiti con programma l'obiettivo sono i loro giorni; per gli altri vale ancora la regola generale.
- **Avvisi.** Con il programma, una doccia è «in ritardo» quando i giorni programmati già trascorsi sono più delle docce fatte nella settimana (le «Rifiutata» non contano). Il riquadro Registri OSS della dashboard mostra anche «📅 Docce di oggi da fare».
- **Tablet (Consegne OSS).** In cima compare «📅 Docce in programma oggi» con il pulsante «Registra ora» (sceglie «Docce» e preseleziona gli ospiti), e scegliendo l'argomento Docce gli ospiti programmati oggi hanno il 📅.
- **Da fare per la pubblicazione:** ripubblicare le regole del database (`desktop/sicurezza/database.rules.json`, nuovo nodo `programma_docce`), altrimenti il salvataggio del programma viene rifiutato. Aggiornato anche `oss_alert_core.js` (desktop e tablet).


## Privacy – segnalazione incidenti e regole d'oro

Nuova mattonella **🛡️ Privacy** (visibile a tutti i profili, cucina compresa): pagina `privacy_segnalazione.html` per segnalare subito una violazione dei dati (foto inviate per errore, tablet o cartella smarriti, accesso anomalo). La segnalazione entra nel registro violazioni della Direzione (conto alla rovescia di 72 ore) e nell'audit; la pagina mostra le ultime segnalazioni dell'operatore e le 8 regole d'oro della privacy.
Anagrafica: nuovi campi *Informativa consegnata il / a* e consensi facoltativi *Portale* e *Foto/video promozionali*.
**Richiede la pubblicazione delle nuove regole del database** (nodo `privacy`, file `sicurezza/database.rules.json` del pacchetto desktop).

## Guardaroba tablet: capi con giacenza, ausili, riconsegna
- Stessa logica del desktop (`guardaroba_core.js`): tasti +/− per 15 voci di capi, altri capi a testo, giacenza visibile, riconsegna finale, sezione ausili/protesi/oggetti.
- La firma dell'operatore resta quella già usata dal tablet (`firma_url`).

## Temperature HACCP: limiti sotto ogni apparecchio e valore proposto
- Sotto ogni frigo/congelatore compare il limite (frigo 0 ÷ +4 °C, congelatore ≤ -18 °C; riconosciuto dal nome: "cong", "freezer", "surgel").
- Il campo è precompilato con l'ultima lettura registrata per quell'apparecchio (Firestore, ultimi 10 registri), con nota "controlla e correggi". Nessun valore inventato.
- Colore verde/rosso in tempo reale; fuori limite richiede l'azione correttiva (ora anche sotto 0 °C in frigo).
- Nota: la query Firestore usa where+orderBy e potrebbe richiedere un indice composto (tipo_registro, data_dichiarata); se manca, il campo resta vuoto e la console lo segnala.

## Interfaccia "a misura di dito" per tablet 10" (tutte le pagine, HACCP compreso)
- `tablet_adatta.css` v2: campi 52 px / testo 18 px, pulsanti ≥52 px (principali 60), caselle di spunta 30 px con tutta la riga toccabile, tasti +/− 60 px, icone Home 150 px con etichette 16 px, righe tabella alte, più spazio tra gli elementi.
- `index.html` ora carica `tablet_adatta.css` (prima la Home e i registri HACCP ne erano esclusi).
- Verificato con misurazione automatica a 1280×800 e 800×1280: nessun bersaglio sotto 48 px nelle pagine e nei 18 moduli della Home (restano a 30 px solo le caselle di spunta, con la riga intera toccabile).

## App installabile (PWA)
- Aggiunti `manifest.webmanifest`, `sw.js` (rete prima, cache di riserva; dati Firebase mai in cache), `pwa.js` (tasto Installa, avviso nuova versione), `_headers`, cartella `icone/`. Tutte le pagine collegano manifest e pwa.js. Vedi GUIDA_INSTALLAZIONE_APP.md.

## Tasto Indietro e sessione condivisa
- Freccia/tasto Indietro: chiude la pagina o il modulo aperto (history.pushState) invece di uscire dall'app.
- Timer di inattività allineato al contatore condiviso di auth_gate: l'attività nelle pagine aperte dentro la Home non fa più scadere la sessione.

## Ritorno del PIN di accesso
- Come nel desktop: tessere dei profili + tastierino PIN (`pin_ui.js`), tasto "🔑 PIN" in alto per cambiarlo. Il PIN è verificato da Firebase e non è salvato nel database.

## Importa da CIE (chip NFC)
- `cie_import.js` + pulsante "🪪 Importa da CIE (chip)" in Anagrafica: legge il JSON "nvs-cie/1" prodotto dall'app Android NVS Lettore CIE e compila anche i campi Alloggiati (codici luogo).
- Desktop senza NFC: "📥 Ricevi dal tablet" con codice di 6 cifre; il tablet invia con "📤 Invia al computer" (nodo `cie_inbox`, cancellato subito dopo l'import). Nuova regola in database.rules.json: RIPUBBLICARE.
- App in `strumenti/NVS-Lettore-CIE.apk`; guida in GUIDA_LETTURA_CIE.md.

## Correzione accesso con PIN (18/11)
- Il tasto Invio del PIN arrivava anche alla tessera del profilo e riapriva il tastierino: ora il tastierino trattiene i tasti.
- Il service worker non si attiva più da solo (niente ricarica automatica della pagina subito dopo l'accesso): la nuova versione si applica dal pulsante "Nuova versione" o alla riapertura.

## Lettura CIE integrata nella scheda ospite
- Riquadro "🪪 Lettura documento" dentro Anagrafica (come la sezione TS di Villa Silvana): Leggi CIE (NFC) / Incolla lettura / Ricevi dal tablet + campo per pistola del codice a barre o CF.
- Sul tablet Android: dopo "Leggi CIE" la pagina resta in attesa; tornando dall'app NVS Lettore CIE legge da sola gli appunti e compila (poi li svuota).

## Lettura CIE dal computer con lettore NFC USB
- "💳 Leggi CIE (NFC)" sul computer: istruzioni per il programma NVS Lettore CIE PC e importazione automatica dagli appunti al ritorno sulla finestra (stesso formato nvs-cie/1).

## Importazione CIE: logica di NVS / Villa Silvana (versione 153)
- `cie_import.js` riscritto sul modello di `nvs_cie_import.js`: pulsante «📇 Importa da CIE (chip)», collegamento diretto con il programma NVS Lettore CIE PC (127.0.0.1:8765, /api/stato, /api/leggi-cie, avvio con nvscie://), anteprima con avvisi e «Applica»; appunti/file come alternativa. Campi mappati su anagrafica_ospiti.html e codici luogo Alloggiati.
- Tolti il riquadro precedente e il passaggio tablet→computer (nodo cie_inbox rimosso dalle regole).

## Terapia: Amministrazione, colori per sesso, sospensione e modifica dei farmaci
- Prescrivere, modificare e sospendere: medici, infermieri, coordinatore, direzione e ora anche Amministrazione (e ogni profilo di gestione). Gli altri profili vedono la scheda in sola lettura.
- Ospiti distinti per sesso: ♂ celeste / ♀ rosa nel selettore e nella fascia con il nome.
- ✏️ Modifica di un farmaco (stesso farmaco, dosi già registrate collegate): versione precedente in storico_modifiche; i giorni passati si controllano con gli orari di allora; audit con le differenze.
- ⏸️ Sospendi (motivo obbligatorio, dal / fino al facoltativo, disposto da) e ▶️ Riprendi; storico_sospensioni. Durante la sospensione: niente dose da dare sul tablet (anche al bisogno), niente avviso "dose non registrata", prospetto con "Sospeso", lettera di dimissione con "(SOSPESO dal …)".

## Elenco ospiti: uomini celeste, donne rosa
- Elenco Ospiti & Presidi (desktop e tablet): schede intere colorate (celeste / rosa); tabella dell'Anagrafica: righe colorate con ♂/♀. Ospiti dimessi/deceduti restano grigi.

## Terapia: tolto il controllo delle dosi non somministrate
- Nella residenza servita la somministrazione non è prevista: tolta la sezione «Dosi non somministrate o non registrate (ultimi 7 giorni)», tolti gli avvisi «Non registrata» nel prospetto e l'avviso «dosi senza registrazione dal tablet» nel cruscotto/scadenzario (scadenze_core.js, desktop e tablet).

## Colore degli ospiti in tutti i menu
- Nuovo `colore_ospiti.js` (desktop e tablet), incluso in tutte le pagine: ogni menu a tendina con gli ospiti colora le voci (uomini celeste, donne rosa) e il menu stesso quando è scelto un ospite (bordo sinistro blu/rosa); anche i pulsanti ospite del tablet (.ca-guest). Non cambia testi né valori. Verificato su 14 pagine con menu ospiti (desktop 9, tablet 5), nessun menu non-ospite colorato per errore.

## I miei turni
- Nuova icona «📅 I miei turni» (visibile a tutti i profili) → `turni.html`: turno di oggi e dei prossimi giorni, chi è in servizio, calendario del mese con i conteggi, richieste di ferie / permessi / scambi (le decide la Direzione o un responsabile dal computer). Mostra solo i mesi pubblicati.
- File nuovi: turni.html, turni_core.js, turni_rtdb.js.

## Fascicoli registrati: pagina a sé
- Nuova icona «📂 Fascicoli registrati» (stessa visibilità dell'Anagrafica) → `fascicoli_registrati.html`, con ricerca; ✏️ Modifica apre la scheda nell'Anagrafica. Nell'Anagrafica resta un riquadro con il conteggio e il collegamento all'elenco.
- turni_rtdb.js aggiornato (tariffe nel nodo riservato, usato solo dal computer).

## Lettura CIE: anche la fotografia
- cie_import.js: la foto letta dal chip (JPEG, o JPEG2000 già convertita dal programma «NVS Lettore CIE PC» / dall'app) va nel campo «Foto Tessera» con anteprima e «togli»; al Salva si carica come una foto scelta a mano (leggiFile usa anche la riserva _fileCie per i browser che non permettono di riempire il campo file).
- Se la foto non è leggibile o convertibile, l'anteprima della CIE spiega il motivo.
- Anteprima anche per la foto scelta a mano; la foto in sospeso si azzera passando a un altro ospite o con Annulla.

## Anagrafica: tolto «📥 Recupera i dati da una scheda già in uso»
- Rimosso il riquadro di importazione da Word/PDF/testo, le sue funzioni (importaDaFile, applicaImportAlModulo) e il file import_cartella.js. Restano la lettura della CIE e la compilazione a mano.

## Regole di accesso per profilo (OSS)
- Nuovo file `ruoli_tablet.js`, incluso in tutte le pagine: un solo posto con le icone e le pagine permesse a ogni profilo.
- OSS: Consegne, Consegne OSS (diario per argomento), Uscite e rientri, Guardaroba, Animazione, CUP Trasporti, Infortuni (registro cadute), Parametri, HACCP (Temperature, Prep. e Cottura, Merci, Tracciabilità, Sanificazione, Pulizie, Pest Control, Sicurezza); più I miei turni e Privacy (segnalazioni). Terapia, Card Ospiti, Anagrafica, Fascicoli, BINA & PAI, Alloggiati, Posti letto, Condizioni, Scadenzario, Conformità non sono visibili.
- Il blocco vale anche aprendo un modulo o una pagina da un link o scrivendo l'indirizzo: avviso «⛔ Questa sezione non è disponibile per il profilo OSS» e ritorno alla Home.
- Cucina e Animazione: stesse regole di prima, spostate nel file comune. Infermieri, coordinatori e Direzione vedono tutto.

## Glicemia: pagina a parte (glicemia.html)
- Tolta la glicemia (HGT) dai Parametri vitali del tablet (campo, pulsante del grafico, colonna della tabella); al suo posto un rimando alla nuova pagina.
- Nuova pagina «💧 Glicemia» (tablet: icona dopo Parametri, visibile anche agli OSS; computer: menu sotto Parametri Vitali): più misurazioni al giorno con data, ora, momento (digiuno, pre/post pranzo, pre/post cena, notte, altro — proposto dall'ora), valore e note; avviso sotto 70 e sopra 250.
- Vista mensile o quindicinale (1–15 / 16–fine mese): grafico con soglie 70/180/250 e punti colorati, riepilogo (media, minimo, massimo, n. fuori soglia), tabella giorno × momento con l'ora di ogni valore e la media del giorno.
- 🖨️ Stampa A4 orizzontale: intestazione con ospite e periodo, grafico e riepilogo nella prima pagina, tabella nella seconda con spazio per la firma.
- Correzioni: «Annulla» con motivo (chi l'ha registrata o la Direzione); resta visibile barrata. Tutto nel registro audit (modulo GLICEMIA).
- Le glicemie registrate in passato nei Parametri vitali compaiono qui in sola lettura.
- Dati: gestionale_db/glicemie (regola aggiunta in sicurezza/database.rules.json). Grafico con Chart.js in copia locale (lib/).

## Profilo OSS: elenco definitivo (19/11/2026) e sezioni in sola consultazione
- OSS vede: Card Ospiti, Posti letto e camere, I miei turni, Infortuni, Consegne, Consegne OSS, Terapia, Uscite, Guardaroba, Animazione, Parametri, Glicemia, CUP Trasporti, Sanificazione, Pulizie. Tolti: Privacy e HACCP (Temperature, Prep. e Cottura, Merci, Tracciabilità, Pest Control, Sicurezza). Privacy resta per gli altri profili.
- Card Ospiti: per l'OSS solo «In Reparto» (niente Anagrafica, PAI, Dimetti/Decesso, Lettera, Attestazione, Riprendi in carico); le funzioni di dimissione sono bloccate anche se richiamate direttamente.
- Posti letto: sola consultazione per l'OSS (solo la pianta; toccando un letto si vede chi lo occupa; nessuna scrittura possibile: aggiorna() rifiuta).
- Terapia (tablet): SOLA CONSULTAZIONE per tutti — scheda per ospite con farmaci attivi, posologia, orari, limiti degli «al bisogno», farmaci sospesi (barrati, con date e motivo); filtro per fascia e per ospite. Nessuna registrazione di somministrazione. Inserimento, modifiche e sospensioni restano sul computer (medico, infermiere, coordinatore, Direzione).
- CUP Trasporti: nuovo elenco «In programma (oggi e prossimi 7 giorni)» per tutti; avviso in Home con i trasporti di oggi e domani; per l'OSS il modulo di inserimento è nascosto e bloccato.
- Regole in ruoli_tablet.js (TILE, PAGINE, LIMITI).

## Revisione delle stampe (19/11/2026)
- tablet_adatta.css vale solo a schermo: in stampa i fogli tornano A4 (prima pulsanti e celle «a misura di dito» allungavano le stampe, es. BINA su due pagine).
- Lettera di dimissione rifatta come sul computer; BINA con tabella degli item; attestazione di decesso affidabile su Safari; elenco fascicoli stampabile.

## Animazione dal tablet → P.A.I. automatico (19/11/2026)
- Tablet, «Animazione»: inserimento guidato in 3 passi. 1) tocca l'attività (catalogo di 12 attività comuni + le più usate degli ultimi 90 giorni ⭐ + «Altra attività») e il tipo; 2) data e durata a pulsanti; 3) tocca gli ospiti presenti (colori uomo/donna; chi è fuori struttura non si può scegliere; «Tutti i presenti») e per ciascuno 😀 attivo / 🙂 partecipa / 😐 solo presente. Sotto: le ultime 5 attività.
- Il record salva anche partecipanti_id e partecipazione per ospite (oltre ai nomi, per compatibilità con le pagine esistenti).
- animazione_core.js (computer e tablet): catalogo, riconoscimento dell'ospite anche nei record vecchi (per nome), sintesi per il P.A.I.
- P.A.I. (computer e tablet): scegliendo ospite e data compare il riquadro «🎨 Dall'animazione» (periodo: dal P.A.I. precedente, al massimo 90 giorni). L'area socio-relazionale si compila da sola con un blocco automatico (partecipazione su attività proposte, frequenza settimanale, ambiti, attività preferite, tipo di partecipazione, obiettivo suggerito), che resta aggiornato; il testo scritto a mano fuori dal blocco non viene toccato. Al salvataggio il P.A.I. conserva l'istantanea «animazione»; la stampa mostra il testo e una tabella riassuntiva. «Genera bozza» locale usa questi dati.
- Stampa P.A.I. più compatta (una pagina con le firme).

## Card ospiti più piccole (21/11/2026)
- Elenco ospiti: card circa il 40% più piccole (4 per riga), pulsanti sempre comodi da toccare.

## 21/11/2026 — Firme d'équipe B.I.N.A. / P.A.I.: PIN, blocco, revoca solo Amministrazione
- Stesse modifiche del desktop: `firme_core.js` + `pin_ui.js` in `fascicolo_bina_pai.html`; firma solo con PIN personale, firma e contenuto bloccati dopo la firma, revoca (motivo + PIN) solo per Amministrazione/Direzione/Titolare con traccia in `firme_revocate` e nel registro attività; carattere Times New Roman al posto del corsivo.

## 21/11/2026 — Anagrafica: documenti con menu a tendina per tipo
- Stessa modifica del desktop (`documenti_ospite.js`, sezione 4 di `anagrafica_ospiti.html`, miniature in `fascicoli_registrati.html`).

## 21/11/2026 — Amministrazione: accesso a tutto + gestione terapia dal tablet
- `auth_gate.js`: `AuthCore.eAdmin()` (come sul desktop). `ruoli_tablet.js`: l'Amministrazione non ricade mai in un profilo limitato.
- Nuova pagina `terapia_farmacologica.html` (la stessa del desktop: prescrivi, modifica, sospendi, importa dalla scheda Word, stampa schema) con `terapia_import_scheda.js` e `lib/jszip-3.10.1.min.js`. Nella sezione Terapia della Home il pulsante «✏️ Gestisci la terapia» compare a Medico, Infermiere, Coordinatore e Amministrazione; l'OSS continua a vederla in sola consultazione e non può aprire la pagina.
- Controlli di ruolo allineati: card ospiti (dimissioni), posti letto (configurazione).

## 21/11/2026 — Velocità
- Nuovo `db_nodi.js` (`DbNodi.on` / `DbNodi.una`): le pagine non scaricano più l'intero `gestionale_db` ma solo le sezioni che usano (un ascolto per sezione). Il ridisegno è raggruppato (al massimo una volta ogni 150 ms) e scatta solo quando cambia una sezione che la pagina usa. Il registro attività (audit_logs), che cresce sempre, ora lo scaricano solo il Registro privacy & audit e, limitato agli ultimi 500, il cruscotto desktop. Export CSV e backup del cruscotto leggono comunque tutto al momento del clic.
- Pagine convertite: desktop index, archivio storico, conformità, BINA/PAI, lettera dimissioni, parametri vitali, registro privacy/audit, rette, scadenzario, terapia; tablet index, conformità, BINA/PAI, lettera dimissioni, scadenzario, terapia. `svuota_database.html` legge ancora tutto (gli serve).
- Tolto il carattere «Caveat» non più usato (era un `@import` che bloccava la prima visualizzazione del cruscotto desktop).
- `sw.js`: le librerie con la versione nel nome (Firebase 8.10.1, lib/…) si prendono subito dalla cache; pagine e script del gestionale restano «rete prima», quindi gli aggiornamenti arrivano subito. Versione cache 202611210900.

## 21/11/2026 — Alloggiati Web: file per la Questura rivisto sul manuale ufficiale
- Nuovo `alloggiati_core.js` (costruzione riga + controlli + verifica finale del file), usato da `alloggiati_web.html`.
- Correzioni al tracciato: tipo documento con i codici della tabella ufficiale (CIE → IDELE, prima IDENT; Passaporto → PASOR, prima PASSP che non esiste; Carta d'identità → IDENT; Patente → PATEN). Nessun a capo dopo l'ultima riga (righe separate da CR+LF). Cittadinanza dal nuovo campo dell'anagrafica: prima per i nati all'estero veniva messa uguale allo stato di nascita e per tutti gli altri «Italia».
- Controlli prima del file: data di arrivo solo oggi o ieri (il portale rifiuta le altre), giorni 1-30, cognome e nome separati, sesso, data di nascita, codici comune/stato presenti nella tabella Alloggiati, provincia di nascita coerente con il comune (corretta automaticamente), nato in Italia → serve il comune, nato all'estero → comune e provincia vuoti e cittadinanza obbligatoria, numero documento ripulito (solo lettere e cifre, max 20), luogo di rilascio, documento scaduto (avviso), max 1000 righe. Verifica finale indipendente del file (posizioni, lunghezza 168, caratteri).
- Pagina: «👁️ Anteprima» con il file e il righello delle posizioni; modifiche alle singole righe conservate quando i dati si aggiornano; «Nuovi ingressi» mostra solo gli entrati oggi o ieri; colonna «Ultimo file» (`ospiti/<id>/alloggiati_ultimo_file`, in rosso se sono passati i giorni dichiarati); registro attività «ESPORTAZIONE – ALLOGGIATI WEB».
- Anagrafica: nuovo campo «Cittadinanza» con ricerca tra gli stati (predefinito Italia), salvato in `cittadinanza` + `cittadinanza_alloggiati`; la lettura CIE lo compila. `comuni_alloggiati.js`: opzione `soloEstero`.

## 21/11/2026 — Vaccinazioni antinfluenzali (dalla pagina di Villa Silvana)
- Nuova pagina `vaccinazioni.html` (desktop: menu «💉 Vaccinazioni» sotto Glicemia; tablet: riquadro «💉 Vaccinazioni», non visibile all'OSS).
- Stagione (da settembre conta la nuova), copertura ospiti e operatori (vaccinati, rifiuti, controindicazioni, da vaccinare).
- Dati della seduta scritti una volta (data, vaccino, lotto, scadenza lotto, sede, somministratore, note; restano sul dispositivo) e «💉 Vaccinato» singolo o su più selezionati; Rifiuta / Controindicato (motivo obbligatorio) / Già vaccinato altrove (data e dove).
- Controlli: data non futura e dentro la stagione, lotto non scaduto alla data, già vaccinato nella stagione, consenso dell'ospite (NO blocca, non indicato chiede conferma). Consenso alle vaccinazioni modificabile dalla colonna Consenso (`ospiti/<id>/consenso_vaccinazioni`).
- Registro della stagione con annullamento motivato (la registrazione resta, barrata). Registrano medico, infermiere, coordinatore e Amministrazione; gli altri consultano. Tutto nel registro attività (modulo VACCINAZIONI).
- Stampe: «Registro delle vaccinazioni antinfluenzali» (una riga per ospite presente durante la campagna: data, medico curante, chi l'ha eseguita, note; righe vuote per la firma) e «tutte le registrazioni» con le coperture.
- Dati: `gestionale_db/vaccinazioni/<id>`. Regole database aggiornate (nodo `vaccinazioni`): **da ripubblicare**.

## 21/11/2026 (pomeriggio) — Velocità, secondo passaggio
- Pagine pronte al ritorno: chiudendo una pagina del visore (Home, Indietro) l'iframe resta in memoria nascosto; riaprendola compare all'istante, già collegata e aggiornata. Massimo 6 pagine, le meno usate si chiudono; se cambia l'operatore collegato si ricaricano da capo (`CACHE_PAGINE`, `parcheggiaPagina`, `riprendiPagina`, `svuotaCachePagine()`). «Ricarica» del visore resta disponibile.
- `innerHTML +=` nei cicli (ricostruiva la tabella a ogni riga) sostituito con `insertAdjacentHTML('beforeend', …)` in 15 pagine (18 punti nel solo cruscotto desktop).
- `index.html`: `preconnect` verso database, autenticazione e librerie Firebase.
- Tablet: Chart.js dalla copia locale `lib/chart-4.4.1` (prima dal CDN senza versione, bloccante); SortableJS a versione fissa 1.15.2 caricato in parallelo (non blocca più l'apertura), il riordino delle icone si attiva appena arriva.
- `sw.js`: versione cache 202611211500.

## 21/11/2026 — Timbrature dei dipendenti (timbratrice su telefono con badge NFC)
- `timbratrice.html` (sito desktop): pagina a tutto schermo per il telefono all'ingresso (Samsung S7 con Chrome). Accesso anonimo del dispositivo + autorizzazione dall'Amministrazione (codice a 6 caratteri). Badge NFC letti con Web NFC (NTAG213/215), scelta ENTRATA/USCITA con quella consigliata evidenziata, conferma grande con suono/vibrazione, blocco delle doppie timbrature (3 min), PIN personale per chi ha dimenticato il badge (verificato su Firebase Auth), registrazione dei badge dal telefono (⚙️, con PIN dell'Amministrazione). Ora del server; coda locale se manca la rete; schermo sempre acceso (Wake Lock).
- `timbrature.html` (desktop, solo Amministrazione; menu «⏱️ Timbrature» sotto Turni): Registro (filtri, timbratura manuale con motivo, annullamento con motivo, segnalazione «inviata dopo»), Riepilogo del mese (ore per dipendente, anomalie, dettaglio giornaliero, stampa cartellini, CSV per il consulente), Dipendenti e badge, Dispositivi (autorizza/revoca).
- `timbrature_core.js` (desktop e tablet): coppie entrata/uscita (la notte appartiene al giorno dell'entrata), ore, proposte.
- Turni (desktop), scheda «Presenze»: ora legge le timbrature reali (collegamento per operatore). Tablet «I miei turni»: riquadro «🕘 Le mie timbrature».
- Dati alla radice: `timbrature`, `timbrature_anagrafica`, `timbrature_dispositivi`. Regole del database aggiornate: **da ripubblicare**. Serve l'accesso anonimo attivo in Firebase Authentication (già usato dal portale familiari).

## 21/11/2026 — Timbratrice come app in modalità chiosco
- `timbratrice.webmanifest` (app separata dal gestionale: id/scope `timbratrice.html`, schermo intero, verticale) + icone `icone/timbratrice-*.png`. Dal telefono, Chrome propone «📲 Installa la timbratrice come app».
- `timbratrice.html`: service worker registrato (si riapre anche senza rete), tasto Indietro neutralizzato, schermo intero al primo tocco se aperta nel browser, niente menu a pressione lunga, ricarica automatica alle 3:30 quando è ferma e non ha timbrature in coda, nuova versione del service worker attivata subito.
- `sw.js` (desktop e tablet): senza rete le pagine si cercano in cache anche ignorando i parametri dell'indirizzo; la timbratrice ripiega su sé stessa e non sulla Home. Versione cache 202611211640.

## 21/11/2026 — Correzione: rientro continuo alla scelta del profilo
- Causa: `timbratrice.html` usava l'app Firebase predefinita per l'accesso anonimo; la sessione è condivisa da tutte le pagine dello stesso sito, quindi con la timbratrice aperta in un'altra scheda (o sullo stesso dispositivo) l'accesso anonimo sostituiva l'accesso con PIN e il gestionale tornava ai profili.
- `timbratrice.html` ora usa un'app Firebase con nome proprio ('timbratrice'), con sessione separata (come portale familiari e questionario). Il telefono della timbratrice va riautorizzato una volta (nuovo codice).
- `auth_gate.js`: se nella sessione del gestionale trova un accesso anonimo lo chiude subito, invece di restare bloccato.
- Regole del database controllate: rispetto a ieri ci sono solo aggiunte (vaccinazioni, timbrature), nessuna regola d'accesso cambiata.

## 22/11/2026 — Piano presidi con alert in dashboard
- Nuova pagina `presidi.html` (desktop: menu «🩲 Piano presidi» sotto Glicemia; tablet: riquadro «🩲 Piano presidi», non per l'OSS) + `presidi_core.js`.
- Per ospite: tipo (pannoloni, mutandine, sagomati, traverse, stick glicemia, lancette, aghi penna, cateteri, sacche, stomia, medicazioni, altro), modello/taglia, quantità al giorno/settimana/mese, fornito da (ASL/Famiglia/Struttura), n. autorizzazione, validità, preavviso (giorni), giacenza contata. Scorta stimata = giacenza − consumo previsto dai giorni trascorsi. Azioni: 📦 scorta (contati o arrivati), ✏️ modifica, 🔁 rinnova (il vecchio piano si chiude), ✖ chiudi con motivo. Riquadri cliccabili: attivi, scaduti, in scadenza, scorta bassa.
- Stampe: piano per ospite (con firme) e fabbisogno dei prossimi 30 giorni per presidio (pezzi, scorta stimata, da ordinare).
- Dashboard desktop: nuovo alert «🩲 Presidi: piani in scadenza e scorte» (scaduti in rosso, in scadenza entro il preavviso e scorta ≤ 7 giorni in arancio), clic → pagina presidi sull'ospite.
- Dati: `gestionale_db/presidi/<id>`; regole del database aggiornate: **da ripubblicare**.

## 22/11/2026 — Timbrature: allineamento
- `timbrature_core.js` allineato al desktop (funzione `mancanti()` per l'allarme della timbratura mancante; nessun cambiamento visibile sul tablet).

## 27/11/2026 — Inserimento rapido: temperature impianti e parametri vitali
- **Temperature impianti**: un riquadro grande per apparecchio con icona (🧊 frigo, 🚪 cella, ❄️ congelatore, 💊 frigo farmaci, 🥶 abbattitore, 🍰 vetrina), limite e ultima lettura come riferimento; tastierino numerico a fianco (± per i congelatori, virgola, Avanti). Verde ✅ nel limite, rosso ⚠️ fuori limite; il campo «Azione correttiva» compare solo se c'è un valore fuori limite. Contatore «N di M rilevate».
- **Non si precompila più** il valore con l'ultima lettura (prima veniva proposto nel campo): nel registro HACCP finisce solo la lettura fatta davvero; l'ultima resta visibile in piccolo.
- Frigo farmaci: limite +2 ÷ +8 °C (prima veniva trattato come frigo alimenti 0 ÷ +4).
- **Parametri vitali**: ospiti come pulsanti (✅ verde chi è già misurato oggi, contatore), cinque riquadri con le icone di prima (🩸 PA max/min, ❤️ FC, 💨 SpO2, 🌡️ TC), norma e ultimo valore dell'ospite; colori 🟢 norma / 🟡 attenzione / 🔴 fuori norma; tastierino numerico. «Firma e passa al prossimo ospite» salva e seleziona il primo ospite non ancora misurato. Controlli di plausibilità, firma, grafico e storico invariati.
- Soglie colore (proposta, modificabili): PA max 100–140 (attenzione 90–160), PA min 60–90 (50–100), FC 60–100 (50–110), SpO2 ≥95 (90–94), TC 35,8–37,5 (35–38).


## 27/11/2026 — Glicemia: inserimento rapido (stessa logica)
- Ospiti come pulsanti (✅ e 💧N = misurazioni di oggi, contatore), momento con icone (🌅 digiuno, 🍝 pre pranzo, 🍽️ post pranzo, 🌇 pre cena, 🍲 post cena, 🌙 notte, ➕ altro), riquadro grande del valore con tastierino numerico e ultima misurazione dell ospite come riferimento.
- Colori con le stesse fasce della pagina: 🟢 70–180, 🟡 181–250, 🔴 sotto 70 o sopra 250.
- Logica invariata: la nuova interfaccia scrive negli stessi campi (ospite, momento, valore); salvataggio, controlli, avvisi, doppioni, grafico, tabella e stampa sono quelli di prima.

## 05/12/2026 — Profili: niente più «sezione non disponibile» sulle icone visibili
- `ruoli_tablet.js`: Vaccinazioni e Piano presidi aggiunte all'elenco delle icone controllate. Prima comparivano a tutti (OSS, cucina, animazione) ma aprendole usciva «⛔ Questa sezione non è disponibile per il profilo OSS»; ora a quei profili non compaiono più. Infermieri, coordinatori, medici e Amministrazione le vedono e le aprono.
- Chi ha un account di gestione (Amministrazione, Direzione, Proprietà) vede sempre tutto, qualunque qualifica sia scritta nella scheda operatore.
- Coordinatori, infermieri e medici non vengono più trattati come OSS anche se nella qualifica c'è la parola «OSS» (es. «Coordinatore OSS»).

## 05/12/2026 — App Operatore (telefono personale)
- Nuova pagina `operatore.html` (indirizzo: https://tabletresidenzapontedoro.pages.dev/operatore.html): installa l'app «PD Operatore» sul telefono (Android: tasto Installa; iPhone: Safari → Condividi → Aggiungi alla schermata Home). Aperta da computer mostra un QR da inquadrare. Contiene le istruzioni di accesso e le regole per l'uso sul telefono personale.
- Nuovo `operatore.webmanifest`: app separata dal tablet (nome «Ponte D'Oro Operatore», verticale), apre `index.html?app=operatore`.
- L'app è il tablet di reparto: stesso accesso personale (email + PIN), stesse schede e stessi limiti per profilo (`ruoli_tablet.js`), stesso blocco dopo 5 minuti, firma con il nome dell'operatore.
- `index.html`: su schermi stretti la barra in alto va su due righe (titolo sopra; PIN, Shield, nome, timer ed Esci sotto, sempre visibili); il tasto Shield mostra solo «👁️ OFF/ON»; nell'app operatore il titolo è «Ponte D'Oro».
- `lib/qrcodejs-1.0.0.min.js` aggiunto al tablet (serve al QR della pagina).

## 05/12/2026 — OSS: Card ospiti, Glicemia, I miei turni e Posti letto di nuovo apribili
- Causa: Cloudflare apre le pagine senza «.html» (es. /elenco_ospiti); il controllo dei profili in `ruoli_tablet.js` confrontava «elenco_ospiti» con «elenco_ospiti.html» e bloccava le pagine permesse, con l'avviso «non disponibile per il profilo OSS».
- Correzione: il nome della pagina viene normalizzato (aggiunge .html se manca, ignora ?parametri e maiuscole). Pagine permesse all'OSS: Home, Card ospiti, Glicemia, I miei turni, Posti letto (sola consultazione). Le altre restano bloccate.
- Dashboard: all'OSS restano solo icone che si aprono (Vaccinazioni e Piano presidi tolte, vedi sopra).


## 05/12/2026 — Foto dei documenti nei controlli di sicurezza e nel Pest Control
- Nuovo file `foto_documenti.js` (uguale su tablet e desktop): «📸 Scatta foto» e «🖼️ Galleria o PDF», più allegati per controllo (fino a 8), anteprime con ✕ per toglierle; le foto vengono ridotte (lato lungo 1800 px) prima del caricamento. File salvati in Storage `uploads/sicurezza/` e `uploads/pest_control/`, elenco nel campo `foto` [{nome, url, tipo}] del registro.
- Tablet, Sicurezza 81/08: pulsanti di controllo rapido (ascensore, impianto elettrico, messa a terra, estintori, idranti e naspi, porte REI e uscite, luci di emergenza, rilevazione fumi, caldaia, climatizzazione, elettromedicali, prova di evacuazione) che compilano nome e categoria; nuovi campi «Data del controllo» e «Prossima scadenza»; se manca la foto chiede conferma prima di salvare; ora anche la firma resta nel registro.
- Tablet, Pest Control: foto del rapporto o della postazione.
- Desktop, dashboard HACCP e sicurezza: stessi allegati nei moduli di inserimento; nelle tabelle compaiono la data del controllo e le miniature cliccabili delle foto/PDF. Corretto lo storageBucket della pagina (era il vecchio appspot.com).

## 05/12/2026 (sera) – auth_gate.js
- Una pagina aperta da più di 5 minuti non chiude più la sessione appena l'operatore rientra (stessa correzione del desktop).

## 08/12/2026 – Velocità
- sw.js, VERSIONE 202612080300: pagine e script si aprono subito dalla memoria del tablet (prima aspettavano la rete a ogni apertura e cambio schermata). I dati arrivano sempre dal server.
- A ogni nuova pubblicazione cambiare VERSIONE in sw.js, altrimenti i tablet continuano a usare i file vecchi; compare il pulsante «Nuova versione».

## 08–09/12/2026
- OSS: aggiunto tutto l'HACCP; posti letto e trasporti modificabili. Profilo animazione riconosce anche Animatrice/Educatrice.
- HACCP: Temperature, Sanificazione e Pulizie bloccate dopo la prima registrazione del giorno; sblocco per modifica (con storico) o annullamento (con motivo).
- Glicemia: unità di insulina somministrata.
- App del telefono: OSS (I miei turni, Card ospiti, Consegne OSS, Uscite, Parametri, Glicemia, Consegne), Animazione (Animazione, I miei turni, Card ospiti), Cucina (HACCP completo e I miei turni).
- /.well-known/assetlinks.json per l'APK Android.
