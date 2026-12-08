# Lettura della CIE (chip) – Residenza Ponte D'Oro
Stessa logica di NVS / Villa Silvana: un lettore produce i dati nel formato `nvs-cie/1`, il gestionale mostra un'anteprima con i controlli e, dopo «Applica», compila la scheda ospite. Poi si preme «Salva» come sempre.

## Al computer con il lettore NFC USB (consigliato)
1. Avvia **NVS Lettore CIE PC** (lo stesso di Villa Silvana; Java incluso) con il lettore collegato e lascialo aperto.
2. Gestionale → Anagrafica Ospiti → **📇 Importa da CIE (chip)**.
3. Nel riquadro viola «Leggi la carta con il lettore USB di questo computer» scrivi il **CAN** (6 cifre sul fronte della carta), premi **Leggi la carta** e appoggia la CIE ferma al centro del lettore.
4. Controlla l'anteprima (avvisi: documento scaduto, nati all'estero, residenza, comune di rilascio…) e premi **✅ Applica all'anagrafica**. I campi compilati sono evidenziati in verde.

**Prima volta**
- Il programma chiede «Il sito … vuole usare il lettore»: scegli **Consenti sempre** (solo per l'indirizzo del gestionale Ponte D'Oro).
- Chrome/Edge possono chiedere il permesso per i «dispositivi della rete locale»: **Consenti**.
- Se il programma non è aperto, nella finestra compare **🖥️ Avvia lettore PC** (funziona dopo che il programma è stato aperto a mano almeno una volta).

## Sul tablet Android
App **NVS Lettore CIE** (`NVS-Lettore-CIE.apk`): CAN, carta sul retro, **Copia**; nel gestionale **📇 Importa da CIE (chip)** → **📋 Leggi dagli appunti**.

## Cosa si compila
Cognome, nome, codice fiscale, sesso, data di nascita, comune (o Stato estero) di nascita con provincia e codice Alloggiati, indirizzo e comune di residenza,
tipo CIE, numero e scadenza, comune di rilascio (proposto = comune di residenza, perché il chip riporta solo «Ministero dell'Interno»), foto se in JPEG.
Data di rilascio e cittadinanza non hanno un campo nella scheda: compaiono come avviso.

## Privacy
Il programma ascolta solo su questo computer (127.0.0.1:8765) e risponde solo ai siti autorizzati. Il CAN non viene salvato; dopo l'importazione gli appunti vengono svuotati.

## Fotografia
Se il programma legge la fotografia dalla carta, nell'anteprima compare «Usa anche la fotografia della carta» (già spuntata). Con «Inserisci» la foto finisce nel campo «Foto Tessera», con l'anteprima sotto (si può togliere con «togli»), e viene salvata con «Salva» come una foto scelta a mano. Se la carta non concede la foto o il programma non riesce a convertirla, l'anteprima lo dice e la foto si carica a mano.
