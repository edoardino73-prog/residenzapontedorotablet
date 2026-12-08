# Accesso personale e sicurezza dei dati – guida di attivazione

Dal 29/10/2026 ogni operatore entra con **email e password personali** (Firebase Authentication). Il PIN non esiste più.
Le regole del database possono poi chiudere l'accesso a chiunque non abbia un account abilitato.

**Importante: l'ordine dei passi conta.** Le regole (passo 9) vanno pubblicate SOLO quando tutti gli operatori hanno già un accesso funzionante. Fino ad allora il gestionale continua a funzionare con le regole attuali.

## Cosa serve (una volta sola)
1. **Firebase console › Authentication › Metodo di accesso**: abilita **Email/password**. Lascia abilitato anche **Anonimo**: serve al questionario pubblico e al portale dei familiari (dopo il passo 9 un accesso anonimo non potrà più leggere nulla del gestionale).
2. **Authentication › Impostazioni › Domini autorizzati**: verifica che ci sia l'indirizzo da cui usi il gestionale (e quello del portale/questionario).
3. **Authentication › Modelli › Reimpostazione password**: imposta la lingua su *Italiano* (è l'email che riceve l'operatore per scegliere la password).

## Attivazione
4. Carica sul sito i nuovi file (desktop e tablet), compresi `auth_gate.js`, `tema_stagionale.js`, `portale_core.js`.
5. **Authentication › Utenti › Aggiungi utente**: crea il tuo account (email + password) – è l'account del Titolare.
6. Apri il gestionale e accedi con quell'email. Alla **prima configurazione** compare l'elenco dei profili: scegli il tuo ("Titolare Struttura"). L'account viene collegato e riceve il permesso di gestione.
7. **Sistema › Team**: per ogni operatore premi **🔑 Crea accesso**, scrivi la sua email personale e scegli "l'operatore sceglie la password da solo" (consigliato): riceve un'email con il link. In alternativa imposti una password temporanea.
8. Fai provare l'accesso a ogni operatore (desktop e tablet). Poi, in Team, premi **🧹 Rimuovi i vecchi PIN**.
9. **Solo ora** pubblica le regole copiando i file della cartella `sicurezza/`:
   - Realtime Database › Regole ← `database.rules.json`
   - Firestore Database › Regole ← `firestore.rules`
   - Storage › Regole ← `storage.rules`
   Prima di pubblicare usa il **Simulatore di regole** (pulsante nella pagina Regole) con le prove qui sotto.

## Prove consigliate nel Simulatore (Realtime Database)
| Prova | Esito atteso |
|---|---|
| Lettura `/gestionale_db/ospiti` senza autenticazione | **Negata** |
| Lettura `/gestionale_db/ospiti` come utente anonimo | **Negata** |
| Scrittura `/gestionale_db/surveys/123` come anonimo con i campi id, data, cibo, igiene, personale, attivita, struttura | Consentita |
| Lettura `/portale/CODICEFINTO` come anonimo | Consentita (se il nodo non esiste: vuoto) |
| Lettura `/portale` (elenco) come anonimo | **Negata** |
| Come utente con `utenti/<uid>/attivo = true`: lettura `/gestionale_db/ospiti` | Consentita |
| Stesso utente: scrittura su un `audit_logs/<id>` già esistente | **Negata** (il registro non si modifica) |
| Stesso utente: scrittura su `audit_logs/<nuovo id>` con `uid` uguale al proprio | Consentita |
| Stesso utente: scrittura su `audit_logs/<nuovo id>` con `uid` di un altro | **Negata** |

## Cosa cambia nell'uso quotidiano
- **Accesso**: email + password; con "Password dimenticata?" arriva l'email di reimpostazione. Dal gestionale si può chiedere la propria nuova password con **🔑 Cambia password**.
- **Blocco per inattività**: dopo 5 minuti senza uso la sessione si chiude davvero (non è solo un blocco dello schermo) e servono di nuovo email e password. Vale anche se la pagina viene chiusa e riaperta.
- **Uscire** chiude la sessione su tutte le pagine del gestionale aperte nello stesso browser.
- **Firma B.I.N.A./P.A.I. di più figure sulla stessa postazione**: **🔄 Firma come altro operatore** chiede email e password del collega, senza chiudere la sessione di chi ha aperto la pagina. Ricaricando la pagina si torna al profilo di chi è collegato.
- **Audit**: ogni riga riceve in automatico l'identificativo dell'account (`uid`, `account`) e, dopo le nuove regole, non può più essere modificata né cancellata; chi scrive non può firmare con l'uid di un altro.
- **Sospendere un operatore**: in Team imposta "Sospeso" (o elimina il profilo): l'accesso ai dati si chiude subito. Per chiudere anche Firestore (HACCP) e Storage, in Firebase › Authentication disabilita l'utente.
- **Solo Amministrazione, Proprietà e Direzione** vedono la sezione Team e possono creare accessi.

## Se ti blocchi fuori
Firebase console › Realtime Database › crea il nodo `gestionale_db/utenti/<UID>` (l'UID è in Authentication › Utenti) con: `attivo: true`, `gestione: true`, `operatore_id: <id del profilo>`, `email`. Poi riprova ad accedere.

## Limiti da conoscere
- I dati dei registri clinici sono leggibili da **tutti gli operatori abilitati**, come prima: le regole distinguono "personale abilitato" da "tutti gli altri", non i singoli profili professionali (salvo la gestione di Team/accessi). La pagina Rette resta limitata ai profili di gestione solo a livello di pagina.
- Il blocco di Firestore e Storage riconosce chiunque abbia un account con password: per un'esclusione immediata di una persona va disabilitato l'utente in Authentication.
- Le regole non sono state provate sull'emulatore Firebase da chi ha preparato i file: usa il Simulatore (tabella sopra) prima di pubblicarle.
