# Tecnica e pubblicazione

## Perché è fatto così

Il gioco è un unico file web dentro un'app Android vera, installabile e pubblicabile sul Play Store.

- **A favore:** la stessa build gira su Android e su iPhone nel browser; le modifiche arrivano in pochi secondi senza reinstallare; pesa pochissimo.
- **Contro:** su telefoni molto economici un motore nativo (Godot, Unity) avrebbe più margine. Se servisse, regole di battaglia, dati, storia e disegni sono separati dalla grafica e si possono portare.

## Mappa del codice (`game/src`)

| Cartella | Contenuto |
|---|---|
| `data/` | Personaggi, nemici, storia, economia: qui si aggiungono contenuti |
| `battle/sim.ts` | Regole del combattimento, senza grafica e con test |
| `battle/view.ts` | Regia, telecamere, interfaccia di battaglia |
| `world/` | Vicolo, stanze, movimento e percorso automatico |
| `art/` | Disegno vettoriale di personaggi, nemici, costumi |
| `gfx/` | Ombreggiatura a retino, contorni, effetti |
| `core/` | Salvataggio, calendario, gacha, missioni, audio sintetizzato |
| `ui/` | Tutte le schermate |

## Aggiornare

| Cosa cambia | Comando in `app/` | Sul telefono |
|---|---|---|
| Gioco, storia, grafica, numeri | `npm run ota -- "messaggio"` | Si aggiorna da solo all'avvio |
| Icona, permessi, moduli nativi | `npm run apk` | Un solo tocco sul link nuovo |

Se cambia la parte nativa, aumentare `runtimeVersion` in `app/app.json`: impedisce agli aggiornamenti di arrivare ad app incompatibili.

## Prima del Play Store

1. Scegliere il titolo: esiste già un gioco gratuito «Erratum» su Steam.
2. Confermare l'identificativo `it.colophon.errata`: dopo la prima pubblicazione non si cambia più.
3. Creare l'account sviluppatore Google e lanciare `npx eas-cli build -p android --profile production`. Per gli account personali Google può chiedere un periodo di test chiuso.
4. Informativa sulla privacy e questionario sull'età. Il gioco non raccoglie dati.
5. Se un giorno ci saranno acquisti: le probabilità sono già mostrate prima di ogni tiro, come chiede Google; vanno verificate anche le regole dei singoli Paesi sulle casse a sorpresa.
6. Conservare una copia della chiave di firma, ora custodita da Expo (`npx eas-cli credentials`).

## Limiti noti

- Provato in un browser che imita vari formati di telefono. L'APK è compilato ma non è ancora stato avviato su un dispositivo fisico.
- Il salvataggio vive sul telefono: disinstallando si perde, salvo il backup di Android o la copia da Opzioni.
- La musica è sintetizzata dal codice: è una base da sostituire con brani veri.

## Riferimenti

- Progetto Expo: `@lorenzoridos-team/errata`, canale `preview`
- Pagina della prima build: https://expo.dev/accounts/lorenzoridos-team/projects/errata/builds/cefdf302-ebcb-4a39-8d43-f8242b6d6d1c
