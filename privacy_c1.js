/* ============================================================================
   MANUALE PRIVACY – Residenza Servita "Ponte D'Oro"
   File 1/3: corpo del Manuale (sezioni M1–M19).
   I segnaposto {{nome}} sono sostituiti con i valori della pagina
   "Privacy – Manuale e Registri" (Configurazione).
   ============================================================================ */
window.PrivacyDoc = window.PrivacyDoc || { manuale: [], allegati: [] };
(function () {
  const M = window.PrivacyDoc.manuale;

  M.push({ id: 'm1', titolo: '1. Scopo, ambito e uso del Manuale', html: `
<p>Il presente Manuale descrive come <b>{{titolare_nome}}</b> (di seguito «Titolare»), che gestisce la <b>{{struttura}}</b>, tratta i dati personali di ospiti, familiari, personale e fornitori, e <b>come lo dimostra</b> (principio di responsabilizzazione, art. 5.2 e art. 24 Reg. UE 2016/679, di seguito «GDPR»).</p>
<p>Il Manuale è pensato per essere <b>consultato e mostrato</b> in caso di controllo del Garante per la protezione dei dati personali (anche tramite il Nucleo speciale privacy e tecnologie della Guardia di Finanza), dell'ASL, della Regione o di altre autorità. Ogni capitolo indica: la regola, la persona responsabile e <b>dove si trova la prova</b> nel gestionale o negli allegati.</p>
<h4>Ambito di applicazione</h4>
<ul>
 <li><b>Trattamenti:</b> tutti i trattamenti effettuati con il gestionale (desktop e tablet), con il portale familiari, con i registri cartacei e con i documenti firmati, relativi a ospiti, familiari/tutori/referenti, personale dipendente, personale in appalto, liberi professionisti, fornitori e visitatori.</li>
 <li><b>Destinatari del Manuale:</b> Titolare, Direzione, referente privacy, tutto il personale (compreso quello di {{reload_nome}} in appalto), amministratori di sistema e fornitori che accedono ai dati.</li>
 <li><b>Struttura:</b> {{posti}} posti; popolazione assistita composta da persone anziane, in parte non autosufficienti (soggetti vulnerabili ai sensi delle linee guida WP248 sulla DPIA).</li>
</ul>
<h4>Come è organizzato</h4>
<p>Capitoli 1–19 (regole e procedure) + Allegati A–S (modelli, registri e verbali). I registri dinamici (violazioni, richieste degli interessati, formazione, fornitori, verifiche) si tengono nella pagina <i>Privacy – Manuale e Registri</i> del gestionale e fanno parte integrante del Manuale.</p>
<div class="avviso"><b>Avvertenza.</b> Il Manuale è uno strumento organizzativo redatto sulla base dello stato di fatto del gestionale e dei documenti presenti al {{data_redazione}}. Le parti contrassegnate «da validare» (conservazione, DPO, trasferimenti extra-UE, qualificazione dei ruoli, importi e termini) vanno <b>confermate da un consulente privacy/avvocato</b> prima della firma, perché dipendono da contratti e circostanze che il gestionale non può conoscere.</div>` });

  M.push({ id: 'm2', titolo: '2. Quadro normativo di riferimento', html: `
<ul>
 <li><b>Regolamento (UE) 2016/679 (GDPR)</b>: in particolare artt. 5, 6, 9, 12–22, 24, 25, 28, 29, 30, 32, 33, 34, 35, 37–39.</li>
 <li><b>D.Lgs. 196/2003</b> (Codice privacy) come modificato dal <b>D.Lgs. 101/2018</b>: in particolare art. 2-ter, 2-sexies, 2-septies (misure di garanzia per i dati relativi alla salute), 2-quaterdecies (persone autorizzate), 2-terdecies (diritti riguardanti le persone decedute), art. 166 e ss. (sanzioni e procedimenti), art. 157 (richieste di informazioni e ispezioni).</li>
 <li><b>Provvedimento del Garante 7 marzo 2019</b> – «Chiarimenti sull'applicazione della disciplina per il trattamento dei dati relativi alla salute in ambito sanitario» (docweb 9091942): per le finalità di cura non serve il consenso; chiarimenti sulla figura del DPO, sull'informativa e sul registro dei trattamenti.</li>
 <li><b>Provvedimento del Garante n. 467 dell'11 ottobre 2018</b> – elenco dei trattamenti soggetti a valutazione d'impatto (DPIA).</li>
 <li><b>Linee guida WP248 rev.01</b> (DPIA), <b>WP243 rev.01</b> (DPO), <b>WP250 rev.01</b> e <b>EDPB 9/2022</b> (notifica delle violazioni di dati), <b>EDPB 05/2020</b> (consenso), <b>EDPB 3/2019</b> (videosorveglianza, se presente).</li>
 <li><b>Provvedimento del Garante 27 novembre 2008</b> e s.m.i. – amministratori di sistema (designazione individuale ed elenco, registrazione degli accessi).</li>
 <li><b>Legge 22 dicembre 2017, n. 219</b> – consenso informato e DAT (rapporto con il consenso al trattamento sanitario).</li>
 <li><b>R.D. 773/1931 (TULPS) art. 109</b> – comunicazione alle Questura delle persone alloggiate (Alloggiati Web): obbligo di legge, base giuridica art. 6.1.c.</li>
 <li><b>Statuto dei lavoratori (L. 300/1970) art. 4</b> e <b>D.Lgs. 151/2015</b> – strumenti da cui derivi controllo a distanza (log, videosorveglianza); <b>Linee guida del Garante su posta elettronica e internet</b> (1 marzo 2007).</li>
</ul>
<div class="avviso">Gli estremi dei provvedimenti sono riportati per agevolare la ricerca; la normativa e le linee guida vanno riverificate a ogni revisione annuale (cap. 18).</div>` });

  M.push({ id: 'm3', titolo: '3. Soggetti, ruoli e responsabilità', html: `
<table class="t"><thead><tr><th>Ruolo</th><th>Chi</th><th>Compiti principali</th></tr></thead><tbody>
<tr><td><b>Titolare del trattamento</b> (art. 4.7, 24)</td><td>{{titolare_nome}}, C.F./P.IVA {{titolare_cf}}, sede legale {{titolare_sede}}. Legale rappresentante: {{legale_rappresentante}}. PEC {{titolare_pec}}.</td><td>Decide finalità e mezzi; adotta il Manuale e le misure; nomina responsabili e autorizzati; risponde alle autorità; approva le revisioni.</td></tr>
<tr><td><b>Referente interno privacy</b></td><td>{{referente_nome}} ({{referente_ruolo}}) – {{referente_contatti}}</td><td>Punto di contatto interno e per gli interessati; tiene i registri; coordina formazione, richieste e violazioni; prepara la documentazione per le ispezioni. <i>Non è «responsabile del trattamento» ai sensi dell'art. 28</i>: è una persona autorizzata con delega organizzativa (v. Allegato G).</td></tr>
<tr><td><b>Responsabile della protezione dei dati (DPO)</b> (art. 37–39)</td><td>{{dpo_riga}}</td><td>Informa e sorveglia la conformità; parere sulla DPIA; punto di contatto con il Garante. Valutazione di obbligatorietà: Allegato K.</td></tr>
<tr><td><b>Responsabile del trattamento esterno</b> (art. 28)</td><td>{{reload_nome}} (personale in appalto presso la Residenza) – Allegato F. Altri: fornitori elencati nel registro fornitori (cap. 14).</td><td>Trattano dati solo su istruzione documentata del Titolare, con contratto o altro atto giuridico art. 28.3.</td></tr>
<tr><td><b>Persone autorizzate</b> (art. 29; art. 2-quaterdecies Codice)</td><td>Tutti gli operatori con profilo attivo nel gestionale: interni, {{reload_nome}}, liberi professionisti.</td><td>Trattano dati secondo istruzioni scritte (Allegato G) e il Disciplinare (Allegato M); ricevono formazione (Allegato N).</td></tr>
<tr><td><b>Amministratori di sistema</b></td><td>{{adm_sistema}}</td><td>Gestiscono console Firebase, hosting Cloudflare, account e regole di accesso. Designazione individuale scritta (Allegato Q).</td></tr>
<tr><td><b>Autorità</b></td><td>Garante per la protezione dei dati personali (Piazza Venezia 11, Roma – protocollo@gpdp.it – protocollo@pec.gpdp.it)</td><td>Notifica violazioni, consultazione preventiva, ispezioni.</td></tr>
</tbody></table>
<h4>Categorie di interessati</h4>
<p>(1) Ospiti; (2) familiari, tutori, curatori, amministratori di sostegno e referenti; (3) personale dipendente; (4) personale di {{reload_nome}} e di altre imprese in appalto; (5) liberi professionisti e consulenti; (6) fornitori e visitatori; (7) rispondenti ai questionari di qualità (anonimi).</p>` });

  M.push({ id: 'm4', titolo: '4. L\'appalto esterno con {{reload_nome}}', html: `
<h4>4.1 Dati societari raccolti da fonti pubbliche</h4>
<table class="t"><thead><tr><th>Dato</th><th>Risultato della ricerca in rete</th><th>Stato</th></tr></thead><tbody>
<tr><td>Denominazione</td><td>Reload S.p.A.</td><td>Da confermare con visura</td></tr>
<tr><td>Sede</td><td>Roma. L'elenco ESA Business Applications indica via di Affogalasino 105, 00148 Roma; un portale di dati aziendali riporta invece via delle Sette Chiese 144, 00145 Roma. Le due indicazioni non coincidono.</td><td><b>Discrepanza – verificare</b></td></tr>
<tr><td>Codice fiscale / P.IVA</td><td>Non confermati da fonte ufficiale. Un aggregatore riporta 01834300640, ma il dato non è etichettato come P.IVA ed è incerto.</td><td><b>Non verificato</b></td></tr>
<tr><td>Organo amministrativo</td><td>Fabrizio Musumeci. Le fonti consultate (profilo «Eccellenze Italiane» e curriculum pubblicato nell'aprile 2026) lo indicano come <b>Amministratore Unico dal 2024</b>, <b>non</b> come amministratore delegato.</td><td><b>Qualifica da confermare</b></td></tr>
<tr><td>Attività</td><td>Società capogruppo («holding multisettoriale») con interessi in telecomunicazioni, turismo, ristorazione, logistica, sanità, intrattenimento; gruppo dichiarato di circa 4.600 addetti. Tra gli incarichi pubblici dell'amministratore compare la gestione di residenze per la terza età attraverso altra società del gruppo.</td><td>Dato dichiarato, non verificato</td></tr>
</tbody></table>
<div class="avviso"><b>Regola operativa:</b> nell'atto di nomina (Allegato F) e nelle comunicazioni ufficiali vanno usati <u>solo</u> i dati risultanti dalla <b>visura camerale aggiornata</b> (Registro delle Imprese) e dal contratto di appalto. I valori inseriti nella pagina di configurazione sono provvisori finché la casella «Dati Reload verificati con visura» non viene spuntata con data.</div>
<h4>4.2 Che cosa fa Reload per la Residenza</h4>
<p>Nel gestionale il personale di {{reload_nome}} è censito con inquadramento «Reload S.p.A. (Esterno Appalto)» e riceve un profilo personale (email e PIN personale verificato da Firebase) con atto di nomina «Art. 28/29 GDPR». Oggetto dell'appalto, come risultante dal contratto: {{reload_oggetto}}.</p>
<h4>4.3 Qualificazione giuridica (da validare)</h4>
<ul>
 <li><b>Responsabile del trattamento (art. 28):</b> è la qualificazione assunta dal Manuale. Il personale fornito opera dentro i sistemi e le procedure del Titolare, sulle sue istruzioni e per le sue finalità (assistenza agli ospiti della Residenza). Reload tratta i dati degli ospiti «per conto» di {{titolare_nome}} e assicura che i propri dipendenti siano vincolati alla riservatezza.</li>
 <li><b>Titolare autonomo</b> per i dati dei propri lavoratori (buste paga, turni, sorveglianza sanitaria, formazione obbligatoria): su questi dati Reload risponde in proprio, e {{titolare_nome}} riceve solo quelli necessari (nome, qualifica, presenze, titoli, idoneità).</li>
 <li><b>Contitolarità (art. 26):</b> da valutare soltanto se il contratto prevedesse che Reload determina insieme al Titolare finalità e mezzi (ad es. organizza autonomamente la cartella assistenziale o usa propri sistemi). In tal caso serve un accordo di contitolarità con punto di contatto per gli interessati.</li>
</ul>
<div class="avviso">La qualificazione corretta dipende dal contenuto del contratto d'appalto (che il gestionale non contiene). Se l'appalto è «a organizzazione autonoma» dell'appaltatore (rischio d'impresa, direzione dei lavoratori in capo a Reload) la riqualificazione in titolarità autonoma o contitolarità per i trattamenti assistenziali è un'ipotesi da escludere esplicitamente per iscritto. Sottoporre il contratto al consulente.</div>
<h4>4.4 Obblighi principali (dettaglio nell'Allegato F)</h4>
<ol>
 <li>Trattare i dati solo su istruzioni documentate del Titolare (Allegato G e Disciplinare, Allegato M).</li>
 <li>Nominare per iscritto autorizzati i propri lavoratori, formarli (Allegato N) e comunicare al Titolare variazioni di personale <b>prima</b> dell'attivazione/disattivazione dei profili.</li>
 <li>Riservatezza e segreto professionale anche dopo la cessazione del rapporto.</li>
 <li>Misure di sicurezza equivalenti a quelle del cap. 7; uso esclusivo delle credenziali personali; divieto di copiare dati su dispositivi o canali personali (WhatsApp, email private, foto con smartphone).</li>
 <li>Nessun ricorso a sub-responsabili senza autorizzazione scritta del Titolare.</li>
 <li>Notifica al Titolare di ogni violazione <b>senza ritardo e comunque entro 24 ore</b> dalla conoscenza (cap. 11).</li>
 <li>Assistenza al Titolare per diritti degli interessati, DPIA e ispezioni; messa a disposizione delle informazioni per dimostrare la conformità e consentire audit (art. 28.3.h).</li>
 <li>Alla cessazione dell'appalto: disattivazione immediata dei profili, restituzione/cancellazione dei dati eventualmente in possesso, dichiarazione scritta.</li>
 <li>Tenuta del proprio registro dei trattamenti svolti come responsabile (art. 30.2 – Allegato A-bis).</li>
</ol>
<h4>4.5 Controlli del Titolare sull'appaltatore</h4>
<ul><li>Elenco nominativo aggiornato del personale Reload con atto di nomina sottoscritto (pagina <i>Registro Privacy &amp; Audit</i> e pannello «Stato di conformità»).</li>
<li>Verifica annuale (Allegato S): formazione svolta, nomine, assenza di incidenti non notificati, rispetto delle istruzioni, esame del registro audit.</li>
<li>Richiesta annuale a Reload di: aggiornamento visura, DURC, evidenza della formazione privacy dei lavoratori assegnati.</li></ul>` });

  M.push({ id: 'm5', titolo: '5. Principi e basi giuridiche dei trattamenti', html: `
<p>Ogni trattamento rispetta liceità, correttezza e trasparenza; limitazione delle finalità; minimizzazione; esattezza; limitazione della conservazione; integrità e riservatezza (art. 5). Le basi giuridiche adottate sono:</p>
<table class="t"><thead><tr><th>Trattamento</th><th>Base giuridica (art. 6)</th><th>Dati particolari (art. 9)</th></tr></thead><tbody>
<tr><td>Contratto di ospitalità, anagrafica, rette, fatturazione</td><td>6.1.b esecuzione del contratto; 6.1.c obblighi fiscali e contabili</td><td>—</td></tr>
<tr><td>Cartella socio-assistenziale e sanitaria (diario, B.I.N.A./P.A.I., parametri, terapie, infortuni, diete/allergie)</td><td>6.1.b contratto; 6.1.c obblighi di legge e della normativa regionale sulle strutture</td><td>9.2.h finalità di cura e assistenza da parte di personale tenuto al segreto (art. 2-septies Codice); <b>non serve il consenso</b> (Garante, 7/3/2019)</td></tr>
<tr><td>Comunicazione alla Questura (Alloggiati Web)</td><td>6.1.c art. 109 TULPS</td><td>—</td></tr>
<tr><td>Comunicazioni ai familiari/referenti sullo stato dell'ospite</td><td>6.1.b e, per i dati sanitari, delega dell'ospite o del rappresentante legale (consenso/indicazione dei soggetti da informare)</td><td>9.2.a: delega scritta dell'ospite o del suo rappresentante legale che indica chi può ricevere quali informazioni (Allegato E, sez. 3)</td></tr>
<tr><td>Portale familiari (accesso con codice, messaggi, galleria)</td><td>6.1.a consenso facoltativo del familiare e, per le foto, dell'ospite/rappresentante</td><td>Immagini di persone in condizioni di fragilità: consenso specifico e revocabile</td></tr>
<tr><td>Fotografie/video a fini promozionali</td><td>6.1.a consenso <b>specifico, separato, revocabile</b></td><td>Se dall'immagine emerge la salute: consenso esplicito 9.2.a</td></tr>
<tr><td>Gestione del personale e dei profili (account, audit log, turni, nomine)</td><td>6.1.b contratto di lavoro/appalto; 6.1.c obblighi (sicurezza sul lavoro, art. 32 GDPR); 6.1.f sicurezza dei sistemi</td><td>9.2.b per eventuali dati di idoneità sanitaria</td></tr>
<tr><td>Questionari di qualità e reclami</td><td>6.1.f miglioramento del servizio; i questionari sono anonimi</td><td>—</td></tr>
<tr><td>Difesa in giudizio, assicurazioni, sinistri</td><td>6.1.f; 9.2.f</td><td>9.2.f</td></tr>
</tbody></table>
<div class="avviso"><b>Correzione rispetto ai moduli attuali.</b> L'attuale sezione 7 delle Condizioni di ingresso fa «autorizzare» il trattamento dei dati sanitari come se fosse un consenso. Per le finalità di cura il consenso non è la base giuridica e chiederlo può essere fuorviante (art. 7 GDPR: un consenso non libero non è valido). Il nuovo schema di informativa (Allegato B) distingue: <b>informativa obbligatoria</b> (senza firma di consenso) e <b>consensi facoltativi separati</b> (Allegato E). Si raccomanda di sostituire il testo della sezione 7 con l'Allegato B.</div>` });

  M.push({ id: 'm6', titolo: '6. Registro dei trattamenti e mappa dei dati', html: `
<p>Il Titolare tiene il <b>registro delle attività di trattamento</b> (art. 30.1). L'esenzione dell'art. 30.5 (meno di 250 dipendenti) <u>non si applica</u>, perché il trattamento non è occasionale e riguarda categorie particolari di dati. Il registro è l'<b>Allegato A</b> e ricalca i moduli reali del gestionale:</p>
<table class="t"><thead><tr><th>Area del gestionale</th><th>Dati (sintesi)</th><th>Rischio</th></tr></thead><tbody>
<tr><td>Ospiti, anagrafica, condizioni d'ingresso, posti letto</td><td>Identificativi, C.F., residenza, contatti, referenti, documenti d'identità, firme</td><td>Medio</td></tr>
<tr><td>Cartella socio-sanitaria: diario, B.I.N.A./P.A.I., parametri vitali, terapia e somministrazioni, infortuni, autosufficienza, diete e allergie</td><td>Salute, disabilità, patologie, farmaci</td><td><b>Alto</b></td></tr>
<tr><td>Registri OSS: consegne, docce, evacuazioni, guardaroba, uscite, animazione, trasporti/CUP</td><td>Cura della persona, abitudini, spostamenti</td><td>Medio-alto</td></tr>
<tr><td>Alloggiati Web</td><td>Dati e documento dell'ospite inviati alla Questura</td><td>Medio</td></tr>
<tr><td>Rette, incassi, fatture elettroniche</td><td>Dati fiscali del pagatore, importi, IBAN</td><td>Medio</td></tr>
<tr><td>Personale e accessi: operatori, utenti, nomine, turni, audit log</td><td>Identificativi, inquadramento, P.IVA, email, log delle operazioni</td><td>Medio</td></tr>
<tr><td>Portale familiari e galleria</td><td>Codici d'accesso, messaggi, fotografie</td><td>Medio-alto</td></tr>
<tr><td>Questionari, reclami, documenti di struttura, HACCP</td><td>Prevalentemente non personali o anonimi</td><td>Basso</td></tr>
<tr><td>Archivio storico (dimessi) e archivio eliminati</td><td>Copia dei dati dopo la dimissione/eliminazione</td><td>Medio-alto</td></tr>
<tr><td>Supporti cartacei (cartelle, contratti firmati, registri, schede)</td><td>Come sopra</td><td>Alto</td></tr>
</tbody></table>
<p>Il registro è revisionato almeno una volta l'anno e ogni volta che si introduce un nuovo trattamento o un nuovo modulo del gestionale (cap. 18).</p>` });

  M.push({ id: 'm7', titolo: '7. Misure di sicurezza (art. 32)', html: `
<p>Le misure sono state scelte in proporzione al rischio (dati di salute di soggetti fragili) e allo stato dell'arte. Per ciascuna è indicata l'evidenza.</p>
<h4>7.1 Misure tecniche già operative nel gestionale</h4>
<table class="t"><thead><tr><th>Misura</th><th>Descrizione</th><th>Evidenza</th></tr></thead><tbody>
<tr><td>Autenticazione personale</td><td>Ogni operatore accede con email e password personali (Firebase Authentication); niente PIN condivisi; account creati dalla Direzione.</td><td>Sistema › Team; <i>GUIDA_ACCESSO_E_SICUREZZA</i></td></tr>
<tr><td>Blocco per inattività</td><td>Dopo 5 minuti la sessione si chiude e servono di nuovo le credenziali, anche riaprendo la pagina.</td><td>Prova diretta; <code>auth_gate.js</code></td></tr>
<tr><td>Regole di accesso al database</td><td>Il database è <b>chiuso</b> a chi non ha un account abilitato; lettura/scrittura solo per utenti con profilo attivo; i nodi sensibili e di struttura (utenti, eliminazioni) solo ai profili di gestione.</td><td><code>sicurezza/database.rules.json</code> pubblicato in Firebase</td></tr>
<tr><td>Registro audit immutabile</td><td>Ogni inserimento/modifica/cancellazione è registrato con data, operatore, modulo e identificativo dell'account; i record non possono essere modificati né cancellati; chi scrive non può firmare con l'identità di altri.</td><td>Registro Privacy &amp; Audit; regole <code>audit_logs</code></td></tr>
<tr><td>Archivio degli eliminati</td><td>Le cancellazioni non sono distruttive per i dati clinici: la copia resta in un archivio ad accrescimento (append-only) a disposizione della Direzione.</td><td><code>archivio_eliminati</code></td></tr>
<tr><td>Sospensione e revoca</td><td>Il profilo si sospende da Team con effetto immediato sull'accesso ai dati; disabilitazione dell'utente in Authentication per chiudere anche Firestore/Storage.</td><td>Sistema › Team</td></tr>
<tr><td>Cifratura in transito</td><td>Tutte le comunicazioni avvengono in HTTPS/TLS (Firebase, Cloudflare Pages).</td><td>Certificato del sito</td></tr>
<tr><td>Privacy Shield</td><td>Pulsante di oscuramento dei dati sensibili a video quando si lavora in presenza di terzi.</td><td>Gestionale desktop, barra superiore</td></tr>
<tr><td>Portale familiari separato</td><td>I familiari non accedono al gestionale: usano un sito distinto con accesso tramite codice personale a dati pubblicati selettivamente (nodo <code>portale</code>); gli accessi anonimi non leggono nulla del gestionale.</td><td>Regole <code>portale*</code></td></tr>
<tr><td>Posizione dei dati</td><td>Realtime Database in regione <b>europe-west1 (Belgio)</b>. Storage e Firestore (HACCP): regione da verificare nella console (cap. 14).</td><td>Console Firebase › Impostazioni progetto</td></tr>
</tbody></table>
<h4>7.2 Misure organizzative</h4>
<ul>
 <li>Nomina scritta di ogni operatore come persona autorizzata, con istruzioni (Allegato G; archivio firmato nel gestionale).</li>
 <li>Formazione all'ingresso e almeno annuale (Allegato N); registro presenze.</li>
 <li>Disciplinare per l'uso di strumenti, tablet, telefoni, WhatsApp, fotografie (Allegato M).</li>
 <li>Profilazione per ruolo (cap. 8) e revisione periodica degli account attivi (almeno ogni 6 mesi e a ogni cessazione di rapporto/appalto).</li>
 <li>Gestione di violazioni, richieste degli interessati, fornitori e DPIA con registri datati (cap. 10–14).</li>
 <li>Riesame annuale con verbale (Allegato S).</li>
</ul>
<h4>7.3 Misure fisiche</h4>
<ul>
 <li>Cartelle cartacee, contratti firmati e registri in armadi chiusi a chiave; chiavi affidate al referente e al coordinatore; nessuna cartella lasciata sui carrelli o nei corridoi.</li>
 <li>Schermi dei postazioni non visibili agli ospiti e ai visitatori; tablet in custodia e mai incustoditi; scrivania pulita a fine turno.</li>
 <li>Distruzione dei fogli di lavoro con tritadocumenti.</li>
</ul>
<h4>7.4 Continuità e ripristino</h4>
<ul>
 <li>Esportazione periodica (almeno mensile) dei dati dal database e conservazione cifrata fuori dal dispositivo usato per la gestione. {{backup_frase}}</li>
 <li>Prova di ripristino annuale, registrata nel verbale di riesame.</li>
</ul>
<div class="avviso"><b>Limiti noti</b> (da trattare nel piano di miglioramento – cap. 8 e Allegato O): (a) le regole del database distinguono «personale abilitato» da «altri», non i singoli profili professionali; la limitazione per ruolo è oggi applicata dall'interfaccia; (b) l'autenticazione a più fattori non è attivata; (c) Storage e Firestore seguono la regola «qualsiasi account con password»; (d) il backup automatico del database non è documentato.</div>` });

  M.push({ id: 'm8', titolo: '8. Profili, autorizzazioni e principio del minimo privilegio', html: `
<p>Ogni persona accede solo ai dati necessari al proprio compito (art. 5.1.c e 25 GDPR). Matrice di riferimento:</p>
<table class="t small"><thead><tr><th>Area</th><th>Amm.ne / Proprietà</th><th>Direzione sanit.</th><th>Coord. sanitario / Medico</th><th>Infermiere</th><th>OSS</th><th>Animatore</th><th>Cucina</th></tr></thead><tbody>
<tr><td>Anagrafica e contratti</td><td>Scrittura</td><td>Scrittura</td><td>Lettura</td><td>Lettura</td><td>Lettura (parziale)</td><td>Lettura (parziale)</td><td>—</td></tr>
<tr><td>Cartella clinica e P.A.I.</td><td>Lettura</td><td>Scrittura</td><td>Scrittura</td><td>Scrittura</td><td>Lettura</td><td>—</td><td>—</td></tr>
<tr><td>Terapia e somministrazione</td><td>—</td><td>Scrittura</td><td>Scrittura</td><td>Scrittura</td><td>Lettura</td><td>—</td><td>—</td></tr>
<tr><td>Registri OSS (docce, evacuazioni, consegne)</td><td>Lettura</td><td>Lettura</td><td>Lettura</td><td>Scrittura</td><td>Scrittura</td><td>—</td><td>—</td></tr>
<tr><td>Diete e allergie</td><td>Lettura</td><td>Lettura</td><td>Scrittura</td><td>Scrittura</td><td>Lettura</td><td>—</td><td>Lettura</td></tr>
<tr><td>Rette, fatture</td><td>Scrittura</td><td>Scrittura</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
<tr><td>Team, accessi, audit, regole</td><td>Scrittura</td><td>Scrittura</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
<tr><td>Questionari e HACCP</td><td>Scrittura</td><td>Lettura</td><td>Lettura</td><td>Lettura</td><td>—</td><td>—</td><td>Scrittura (HACCP)</td></tr>
</tbody></table>
<p class="nota">Legenda: la matrice è il <b>livello di riferimento</b> a cui il Titolare vuole arrivare. Nello stato attuale il gestionale applica a livello tecnico: (1) accesso ai dati solo per utenti con account attivo; (2) sezione Team, creazione accessi, eliminazioni e pagina Rette riservate ai profili di gestione; (3) il resto è visibile a tutto il personale abilitato.</p>
<h4>Piano di miglioramento (da deliberare)</h4>
<ol>
 <li>Estendere le regole del database con un campo «area» per profilo, così da bloccare in scrittura/lettura i nodi clinici ai profili non sanitari (e viceversa i dati economici ai profili sanitari).</li>
 <li>Attivare l'autenticazione a due fattori per i profili di gestione.</li>
 <li>Consentire a OSS e animatori una vista ridotta della scheda ospite (nome, camera, allergie, indicazioni di assistenza) senza diagnosi.</li>
</ol>
<h4>Gestione degli account</h4>
<ul>
 <li><b>Ingresso:</b> profilo creato dalla Direzione solo dopo nomina firmata e formazione iniziale.</li>
 <li><b>Variazione di mansione:</b> aggiornamento del profilo entro il giorno in cui cambia l'incarico.</li>
 <li><b>Uscita / fine appalto:</b> sospensione del profilo <b>il giorno stesso</b>; verifica in Authentication.</li>
 <li><b>Revisione semestrale:</b> controllo dell'elenco account attivi e delle scadenze incarichi (campo «Scadenza incarico»).</li>
</ul>` });

  M.push({ id: 'm9', titolo: '9. Informative, consensi e modulistica', html: `
<p>Gli interessati ricevono l'informativa (artt. 13–14) <b>prima</b> o al momento della raccolta dei dati:</p>
<table class="t"><thead><tr><th>Interessato</th><th>Documento</th><th>Quando</th><th>Evidenza</th></tr></thead><tbody>
<tr><td>Ospite / rappresentante legale</td><td>Allegato B – Informativa ospiti</td><td>Alla sottoscrizione del contratto; consegna annotata</td><td>Anagrafica › «Informativa consegnata il…»</td></tr>
<tr><td>Familiari, tutori, referenti, utenti del portale</td><td>Allegato C</td><td>Alla registrazione come referente; link nel portale</td><td>Anagrafica › referenti; accesso portale</td></tr>
<tr><td>Personale interno e in appalto</td><td>Allegato D</td><td>Alla nomina</td><td>Registro nomine</td></tr>
<tr><td>Ospiti/familiari (consensi facoltativi)</td><td>Allegato E – foto/video, portale, comunicazioni</td><td>Alla sottoscrizione; revocabile in ogni momento</td><td>Anagrafica › consensi con data e firma</td></tr>
</tbody></table>
<ul>
 <li>Se l'ospite non è in grado di comprendere, l'informativa è data al rappresentante legale/amministratore di sostegno/tutore e, in ogni caso, in modo comprensibile all'ospite stesso (art. 12: linguaggio semplice).</li>
 <li>I consensi facoltativi sono sempre <b>separati dal contratto</b>: il rifiuto non incide sull'ospitalità.</li>
 <li>La revoca è registrata in anagrafica con data e produce effetto immediato (rimozione dal portale, divieto di nuove foto).</li>
 <li>Per la <b>delega ai familiari</b> sulle informazioni sanitarie va indicato per iscritto chi può ricevere quali informazioni (Allegato E, sezione 3).</li>
</ul>` });

  M.push({ id: 'm10', titolo: '10. Diritti degli interessati (artt. 15–22)', html: `
<p>Gli interessati possono chiedere accesso, rettifica, cancellazione, limitazione, portabilità e opposizione. Procedura (modello e registro: Allegato I):</p>
<ol>
 <li><b>Ricezione</b>: qualunque dipendente che riceva una richiesta (a voce, email, PEC, lettera) la inoltra <b>nello stesso giorno</b> al referente privacy, che la registra nel registro richieste (data di ricezione = giorno 0).</li>
 <li><b>Verifica dell'identità</b> (art. 12.6): documento d'identità o delega; per un familiare serve titolo (rappresentanza legale o delega dell'ospite). Per i defunti vale l'art. 2-terdecies Codice.</li>
 <li><b>Istruttoria</b> con il Titolare: ambiti di esclusione (ad es. obblighi di conservazione, tutela dei diritti di terzi, art. 15.4; limiti per i dati sanitari relativi a terzi).</li>
 <li><b>Risposta</b> entro <b>1 mese</b> dal ricevimento (prorogabile di 2 mesi in casi complessi, con comunicazione motivata entro il primo mese): gratuita, in forma intelligibile e, se richiesto, elettronica.</li>
 <li><b>Chiusura e registrazione</b>: esito, data, documenti consegnati, motivazione di eventuali rifiuti e informazione sul diritto di reclamo al Garante.</li>
</ol>
<p>Il gestionale consente di estrarre l'anagrafica, la cartella e i registri di un ospite in stampa/PDF e di rettificare i dati con tracciamento nell'audit. La <b>cancellazione</b> dei dati clinici non si applica durante il periodo di conservazione obbligatoria (cap. 13): il rifiuto va motivato per iscritto.</p>` });

  M.push({ id: 'm11', titolo: '11. Violazioni dei dati personali (data breach)', html: `
<p>Una <b>violazione</b> è un evento che comporta distruzione, perdita, modifica, divulgazione non autorizzata o accesso illecito ai dati (art. 4.12). Esempi nella Residenza: tablet smarrito con sessione aperta; foto di un ospite inviata a un gruppo WhatsApp; cartella cartacea lasciata incustodita; email al destinatario sbagliato; credenziali condivise; accesso di un ex operatore; errore di pubblicazione sul portale.</p>
<h4>Procedura (Allegato H)</h4>
<table class="t"><thead><tr><th>Quando</th><th>Che cosa</th><th>Chi</th></tr></thead><tbody>
<tr><td>Subito</td><td>Segnalare al referente privacy / Direzione (anche solo il sospetto) con il pulsante «Segnala incidente privacy» o per telefono; contenere il danno (bloccare account, ritirare il dispositivo, cambiare password).</td><td>Chiunque</td></tr>
<tr><td>Entro 24 ore</td><td>Reload e altri responsabili esterni informano il Titolare (art. 33.2).</td><td>Responsabili esterni</td></tr>
<tr><td>Entro 48 ore</td><td>Valutazione del rischio per i diritti e le libertà (matrice dell'Allegato H) e registrazione.</td><td>Referente + Titolare (+ DPO)</td></tr>
<tr><td>Entro 72 ore dalla conoscenza</td><td>Notifica al Garante tramite il servizio online del sito del Garante, se la violazione presenta un rischio. Se oltre le 72 ore, indicare i motivi del ritardo.</td><td>Titolare</td></tr>
<tr><td>Senza ingiustificato ritardo</td><td>Comunicazione agli interessati se il rischio è elevato (art. 34), con linguaggio semplice e misure consigliate.</td><td>Titolare</td></tr>
<tr><td>Sempre</td><td>Registrazione nel <b>registro delle violazioni</b> (art. 33.5) – anche quelle non notificate – con fatti, effetti, rimedi e motivazione della scelta.</td><td>Referente</td></tr>
</tbody></table>
<p>Per i dati sanitari di soggetti fragili <b>si assume che il rischio non sia mai trascurabile</b> in caso di divulgazione a terzi: la notifica è la regola, la non notifica va motivata.</p>
<p>Il gestionale conta le violazioni aperte, avvisa quando mancano meno di 24 ore alla scadenza delle 72 ore e conserva il registro con data e ora di conoscenza.</p>` });

  M.push({ id: 'm12', titolo: '12. Valutazione d\'impatto (DPIA) e DPO', html: `
<h4>12.1 DPIA</h4>
<p>Il trattamento della Residenza combina: dati sulla salute (art. 9), interessati vulnerabili (anziani non autosufficienti), registrazioni sistematiche di attività assistenziali e uso di tecnologie in cloud. Secondo le linee guida WP248 la presenza di due o più criteri rende la DPIA «in genere necessaria»; il Provvedimento 467/2018 include i trattamenti di dati sanitari di soggetti vulnerabili con tecnologie innovative. Il Titolare ha quindi <b>adottato in via prudenziale</b> la DPIA (Allegato J), che va aggiornata a ogni modifica sostanziale e comunque ogni anno.</p>
<h4>12.2 DPO</h4>
<p>La necessità di designare un DPO è valutata nell'Allegato K, tenendo conto che il Garante (provvedimento 7 marzo 2019) ha indicato la designazione come obbligatoria per ospedali privati, case di cura e <b>RSA</b>, e non per i singoli professionisti sanitari. La Residenza servita non è una RSA in senso proprio, ma tratta dati sanitari di persone fragili in modo continuativo.</p>
<div class="avviso"><b>Differenza da segnalare.</b> L'informativa attuale (sez. 7 delle Condizioni di ingresso) afferma che la società «non è tenuta alla nomina di un RPD in quanto non agisce su larga scala». La tesi è difendibile per una struttura di {{posti}} posti, ma <b>va documentata</b> (Allegato K). Per un controllo ispettivo è molto più solido <b>designare un DPO esterno</b> (anche in forma condivisa): è il suggerimento del Manuale. Decisione del Titolare: {{dpo_decisione}}</div>` });

  M.push({ id: 'm13', titolo: '13. Conservazione e cancellazione', html: `
<p>I dati sono conservati per il tempo necessario alle finalità e agli obblighi di legge. La tabella completa è l'<b>Allegato L</b>. Principi:</p>
<ul>
 <li>Alla dimissione/decesso l'ospite passa nell'<b>Archivio storico</b>, con accesso limitato alla Direzione.</li>
 <li>Allo scadere del termine, i dati sono cancellati o resi anonimi in modo documentato (verbale di scarto – Allegato L, sezione 3), sia nel gestionale sia su carta e copie di sicurezza.</li>
 <li>La sospensione della cancellazione per contenzioso o richieste dell'autorità è annotata nel registro.</li>
</ul>
<div class="avviso"><b>Da validare.</b> L'attuale informativa prevede la cancellazione «scaduti i termini prescrizionali (5 anni)». Per la responsabilità contrattuale e i documenti contabili il termine è ordinariamente <b>10 anni</b> (artt. 2946 e 2220 c.c.); la cartella assistenziale segue le indicazioni regionali e le valutazioni di rischio giudiziario del Titolare. Il Manuale propone 10 anni dalla dimissione per cartella e contratto; il termine finale va confermato dal consulente e riportato in modo coerente nelle informative.</div>` });

  M.push({ id: 'm14', titolo: '14. Fornitori, trasferimenti extra-UE e sistemi in cloud', html: `
<p>Ogni fornitore che accede a dati personali è inserito nel <b>registro fornitori</b> (pagina Privacy › Fornitori) con: ruolo, servizio, tipo di dati, sede/Paese, contratto/DPA, data, sub-responsabili, esito della valutazione.</p>
<table class="t"><thead><tr><th>Fornitore</th><th>Servizio</th><th>Ruolo</th><th>Note</th></tr></thead><tbody>
<tr><td>Reload S.p.A.</td><td>Personale in appalto</td><td>Responsabile (art. 28)</td><td>Cap. 4 e Allegato F</td></tr>
<tr><td>Google (Firebase: Authentication, Realtime Database, Storage, Firestore)</td><td>Archiviazione e autenticazione</td><td>Responsabile (art. 28)</td><td>Si applica il «Cloud Data Processing Addendum» accettato con i termini di servizio; il Realtime Database è in <b>europe-west1</b>. Storage e Firestore: verificare la località in console. Possibili accessi da Paesi terzi per supporto → clausole contrattuali standard / Data Privacy Framework.</td></tr>
<tr><td>Cloudflare (Pages)</td><td>Hosting delle pagine web</td><td>Responsabile (art. 28)</td><td>Distribuisce i file dell'applicazione; non memorizza i dati degli ospiti. DPA e SCC nel contratto online.</td></tr>
<tr><td>Commercialista / consulente del lavoro</td><td>Contabilità, paghe</td><td>Responsabile o titolare autonomo</td><td>Da definire per iscritto</td></tr>
<tr><td>Servizio di fatturazione elettronica (SdI/intermediario)</td><td>Invio fatture</td><td>Responsabile</td><td>Verificare contratto</td></tr>
<tr><td>Medico competente / RSPP / consulente HACCP</td><td>Sicurezza sul lavoro e alimentare</td><td>Titolari autonomi o responsabili</td><td>Verificare incarico</td></tr>
<tr><td>Polizia di Stato (Alloggiati Web)</td><td>Comunicazione obbligatoria</td><td>Destinatario / titolare autonomo</td><td>Obbligo di legge</td></tr>
<tr><td>ASL, MMG, UVM, ospedali, trasporti sanitari</td><td>Cura e raccordo clinico</td><td>Titolari autonomi</td><td>Comunicazione dei soli dati necessari</td></tr>
</tbody></table>
<div class="avviso"><b>Trasferimenti extra-UE (da validare).</b> Verificare in console Firebase la località di Storage e Firestore; se è «us» o multi-regione, i dati (firme, documenti, HACCP) risiedono fuori dall'UE. In tal caso valutare lo spostamento, o documentare le garanzie (decisione di adeguatezza UE-USA «Data Privacy Framework» del 10/7/2023 per fornitori aderenti; clausole contrattuali standard e valutazione d'impatto del trasferimento). La validità del DPF è soggetta a contenzioso: seguire gli aggiornamenti.</div>` });

  M.push({ id: 'm15', titolo: '15. Formazione, regole di comportamento e uso degli strumenti', html: `
<ul>
 <li><b>Formazione iniziale</b> prima dell'attivazione dell'account e <b>aggiornamento annuale</b> (almeno 2 ore): principi, segreto professionale, cartella, comunicazioni ai familiari, sicurezza informatica, violazioni, uso del gestionale e dei tablet. Verbale firmato (Allegato N) e registrazione nel registro formazione.</li>
 <li><b>Regole fondamentali</b> (sintesi del Disciplinare – Allegato M): password personale non condivisa; blocco dello schermo quando ci si allontana; nessuna comunicazione di dati sanitari via WhatsApp o social; niente foto di ospiti con telefoni personali; non lasciare tablet o cartelle incustoditi; comunicare ai soli aventi diritto; segnalare subito ogni incidente.</li>
 <li><b>Controlli sul lavoro:</b> i log del gestionale servono alla sicurezza e alla tracciabilità clinica; non sono usati per il controllo dell'attività dei lavoratori se non nei casi consentiti dall'art. 4 Statuto dei lavoratori e con informativa (Allegato D).</li>
</ul>` });

  M.push({ id: 'm16', titolo: '16. Controlli, audit interni e miglioramento', html: `
<table class="t"><thead><tr><th>Controllo</th><th>Periodicità</th><th>Responsabile</th><th>Evidenza</th></tr></thead><tbody>
<tr><td>Elenco account attivi / scadenze incarichi / nomine firmate</td><td>Semestrale</td><td>Referente + Direzione</td><td>Registro verifiche</td></tr>
<tr><td>Campione di audit log (accessi anomali, cancellazioni)</td><td>Trimestrale</td><td>Referente</td><td>Registro verifiche</td></tr>
<tr><td>Verifica informativa consegnata e consensi (anagrafica)</td><td>A ogni ingresso; riepilogo trimestrale</td><td>Amministrazione</td><td>Pannello «Stato di conformità»</td></tr>
<tr><td>Registro violazioni e richieste degli interessati</td><td>Mensile</td><td>Referente</td><td>Pagina Privacy</td></tr>
<tr><td>Prova di ripristino dei dati</td><td>Annuale</td><td>Amministratore di sistema</td><td>Verbale (Allegato S)</td></tr>
<tr><td>Audit su Reload (Allegato S)</td><td>Annuale</td><td>Titolare</td><td>Verbale</td></tr>
<tr><td>Riesame del Manuale e della DPIA</td><td>Annuale e a ogni cambiamento</td><td>Titolare + DPO</td><td>Verbale e nuova versione</td></tr>
</tbody></table>
<p>Il pannello «Stato di conformità» della pagina Privacy calcola in automatico gli indicatori e le scadenze e li riporta come avvisi nella dashboard del gestionale.</p>` });

  M.push({ id: 'm17', titolo: '17. Come gestire un\'ispezione o una richiesta del Garante', html: `
<ol>
 <li><b>Accoglienza:</b> il personale riceve gli ispettori con cortesia, chiede il documento/mandato e avvisa subito il Titolare/referente privacy. Non si ostacolano né si ritardano le verifiche (art. 157 Codice; mancata collaborazione sanzionabile ai sensi dell'art. 83.5.e GDPR).</li>
 <li><b>Referente di riferimento:</b> {{referente_nome}} affianca gli ispettori; viene redatto un verbale controfirmato; chiedere copia dei verbali e di quanto acquisito.</li>
 <li><b>Documenti pronti</b> (Fascicolo ispettivo, Allegato P): Manuale firmato; registro trattamenti; informative e consensi di un campione di ospiti; nomine di tutti gli operatori (compresi quelli di Reload); atto art. 28 con Reload; registro violazioni; registro richieste; formazione; DPIA; valutazione DPO; misure di sicurezza; contratti con i fornitori; verbali di riesame.</li>
 <li><b>Accesso al gestionale:</b> la dimostrazione si fa in sola lettura, con un account di gestione; durante la prova attivare il Privacy Shield su dati non pertinenti.</li>
 <li><b>Domande tipiche</b>: chi accede ai dati sanitari? come sono tracciati gli accessi? dove sono i dati? cosa succede se un operatore lascia? come si segnala una violazione? come si gestiscono i consensi per le foto? Le risposte con i riferimenti sono nell'Allegato P.</li>
 <li><b>Dopo la visita:</b> registrare l'ispezione (pagina Privacy › Verifiche) e predisporre un piano di azione per eventuali rilievi.</li>
</ol>` });

  M.push({ id: 'm18', titolo: '18. Gestione, revisione e approvazione del Manuale', html: `
<ul>
 <li><b>Proprietario del documento:</b> Titolare ({{titolare_nome}}); <b>redazione e aggiornamento:</b> referente privacy con il supporto del DPO/consulente.</li>
 <li><b>Versione corrente:</b> {{versione}} del {{data_redazione}}. Storico delle versioni e approvazioni nella pagina Privacy › Versioni.</li>
 <li><b>Revisione ordinaria:</b> una volta l'anno (entro {{revisione_prossima}}).</li>
 <li><b>Revisione straordinaria</b> quando: cambia la normativa o un provvedimento del Garante; si introduce un nuovo modulo o fornitore; cambia l'appalto con Reload o il suo organo amministrativo; avviene una violazione significativa; esito di un'ispezione.</li>
 <li>Ogni nuova versione viene approvata e firmata dal Titolare, distribuita a tutto il personale, e se ne conserva la prova di consegna.</li>
</ul>` });

  M.push({ id: 'm19', titolo: '19. Elenco degli allegati e mappa delle prove', html: `
<table class="t small"><thead><tr><th>All.</th><th>Titolo</th><th>Dove si trova la prova nel gestionale</th></tr></thead><tbody>
<tr><td>A</td><td>Registro dei trattamenti (art. 30.1)</td><td>Questo Manuale › Allegato A</td></tr>
<tr><td>A-bis</td><td>Registro del Responsabile (art. 30.2) – schema per Reload</td><td>Da richiedere a Reload</td></tr>
<tr><td>B</td><td>Informativa ospiti</td><td>Anagrafica › «Informativa consegnata»</td></tr>
<tr><td>C</td><td>Informativa familiari / referenti / portale</td><td>Portale familiari; anagrafica referenti</td></tr>
<tr><td>D</td><td>Informativa personale e operatori in appalto</td><td>Registro nomine</td></tr>
<tr><td>E</td><td>Consensi facoltativi e deleghe</td><td>Anagrafica › consensi</td></tr>
<tr><td>F</td><td>Atto di nomina Responsabile – Reload S.p.A.</td><td>Privacy › Fornitori; copia firmata</td></tr>
<tr><td>G</td><td>Nomina e istruzioni alle persone autorizzate + referente</td><td>Registro Privacy &amp; Audit › Atti di nomina</td></tr>
<tr><td>H</td><td>Procedura e registro violazioni</td><td>Privacy › Violazioni</td></tr>
<tr><td>I</td><td>Procedura e registro richieste degli interessati</td><td>Privacy › Richieste</td></tr>
<tr><td>J</td><td>Valutazione d'impatto (DPIA)</td><td>Questo Manuale; Privacy › Verifiche</td></tr>
<tr><td>K</td><td>Valutazione necessità DPO</td><td>Questo Manuale</td></tr>
<tr><td>L</td><td>Piano di conservazione e scarto</td><td>Questo Manuale; Archivio storico</td></tr>
<tr><td>M</td><td>Disciplinare per l'uso degli strumenti</td><td>Consegnato all'operatore; firma nel registro nomine</td></tr>
<tr><td>N</td><td>Piano e verbale di formazione</td><td>Privacy › Formazione</td></tr>
<tr><td>O</td><td>Checklist misure di sicurezza (art. 32)</td><td>Pannello Stato di conformità</td></tr>
<tr><td>P</td><td>Fascicolo ispettivo (checklist documenti e risposte tipiche)</td><td>Questo Manuale</td></tr>
<tr><td>Q</td><td>Designazione degli amministratori di sistema</td><td>Registro nomine; Privacy › Verifiche</td></tr>
<tr><td>R</td><td>Registro dei dispositivi e dei supporti</td><td>Privacy › Verifiche</td></tr>
<tr><td>S</td><td>Verbale di riesame e di audit (anche su Reload)</td><td>Privacy › Verifiche</td></tr>
</tbody></table>` });
})();
