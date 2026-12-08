# Gestionale Ponte D'Oro – App installabile (PWA)

Le due versioni (desktop e tablet) sono ora **app installabili** (PWA). Non servono store né
file .exe/.apk: l'app è lo stesso sito pubblicato su Cloudflare Pages, che il browser installa
con icona propria, finestra senza barra degli indirizzi e avvio dal desktop o dalla Home.

## 1. Pubblicazione (una volta sola)
1. Carica su Cloudflare Pages l'intera cartella `desktop pd` (progetto desktoppontedoro) e
   l'intera cartella `tablet pd` (progetto tabletresidenzapontedoro), **compresi** i nuovi file:
   `manifest.webmanifest`, `sw.js`, `pwa.js`, `_headers` e la cartella `icone/`.
2. Nessuna modifica a Firebase: l'app usa gli stessi dati e le stesse regole.

## 2. Installazione su PC Windows (Chrome o Edge)
1. Apri `https://desktoppontedoro.pages.dev` e accedi.
2. Compare in basso il tasto **"📲 Installa come app"**: toccalo e conferma.
   In alternativa: icona ⊕ nella barra degli indirizzi, oppure menu ⋮ → *Installa app*.
3. L'app compare nel menu Start e sul desktop come "Gestionale PD".

## 3. Installazione su tablet Android (Chrome)
1. Apri `https://tabletresidenzapontedoro.pages.dev` e accedi.
2. Tocca **"📲 Installa come app"** (oppure menu ⋮ → *Installa app* / *Aggiungi a schermata Home*).
3. L'icona "Tablet PD" compare nella Home; si apre a schermo intero.

## 4. iPad (Safari)
Safari non mostra il tasto: tocca *Condividi* → *Aggiungi a schermata Home*.

## 5. Aggiornamenti
Quando pubblichi una versione nuova su Cloudflare, nell'app compare il tasto
**"🔄 Nuova versione disponibile"**: toccandolo l'app si ricarica aggiornata. Se non compare,
chiudi e riapri l'app. Il controllo avviene a ogni avvio e ogni 30 minuti.

## 6. Cosa fa e cosa non fa la modalità offline
- Le **pagine** restano apribili per qualche minuto senza rete (cache del browser).
- I **dati** (ospiti, registri, firme) **non** vengono salvati sul dispositivo: senza rete non si
  può salvare, e l'app lo segnala. È voluto, per non lasciare dati sanitari in cache sul tablet.

## 7. Disinstallazione
Windows: Impostazioni → App → "Gestionale PD" → Disinstalla (o dal menu ⋮ dell'app).
Android: tieni premuta l'icona → Disinstalla.
