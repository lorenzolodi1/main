# Tecnica e pubblicazione

## Perché è fatto così

Il gioco è una pagina web con i suoi pacchetti dentro un'app Android vera, installabile e pubblicabile sul Play Store.

- **A favore:** la stessa build gira su Android e su iPhone nel browser; le modifiche arrivano senza reinstallare; pesa circa 16 MB.
- **Contro:** su telefoni molto economici un motore nativo (Godot, Unity) avrebbe più margine. Se servisse, regole di battaglia, dati, storia e disegni sono separati dalla grafica e si possono portare.

## Mappa del codice (`game/src`)

| Cartella | Contenuto |
|---|---|
| `data/` | Personaggi, nemici, storia, economia: qui si aggiungono contenuti |
| `battle/sim.ts` | Regole del combattimento, senza grafica e con test |
| `battle/view.ts` | Regia, telecamere, interfaccia di battaglia |
| `world/` | Vicolo, stanze, movimento e percorso automatico |
| `chara/` | Personaggi 3D: posture, animazioni, inchiostro, luci |
| `battle/ult.ts`, `battle/film.ts` | I 15 film delle mosse finali e il proiettore che li esegue |
| `ui/pressroom.ts` | La Rotativa in 3D: leva, corsa, strappo della pagina |
| `ui/intro.ts` | I nove quadri animati dell'apertura |
| `ui/evidence.ts` | Gli indizi nascosti |
| `art/` | Costumi e motivi generati |
| `gfx/` | Ombreggiatura a retino, contorni, effetti |
| `core/` | Salvataggio, calendario, gacha, missioni, audio, pacchetti |
| `ui/` | Tutte le schermate |

## Come si rigenerano i pacchetti (`game/packs`)

| Pacchetto | Sorgente | Comando |
|---|---|---|
| `chara/*.bin` | `game/art3d/` | la pagina `art3d/pack.html` con il server di sviluppo acceso |
| `music/*.ogg` | `game/tools/audio/score.py` (le partiture sono codice) | `python3 score.py CARTELLA` poi `pack.py` |
| `sfx.bin` | `game/tools/audio/sfx.py` | `python3 sfx.py CARTELLA/s` poi `pack.py` |
| `voice.bin` | `game/tools/audio/voices.py`, battute in `src/data/dossier.ts` | `python3 voices.py MODELLO CARTELLA/v` poi `pack.py` |

`npm run build` copia i pacchetti accanto alla pagina (`dist/packs`) e nell'app (`app/assets/packs`). Nell'app la pagina li chiede al guscio, che li consegna a fette.

## Licenze di ciò che non è scritto qui

| Cosa | Licenza |
|---|---|
| Corpo di base dei personaggi, © pixiv Inc. | VRM Public License 1.0 |
| Campioni d'orchestra MuseScore_General | MIT |
| Voci sintetiche Supertonic 3 | codice MIT, modello OpenRAIL-M |
| Caratteri tipografici | OFL e Apache |

Prima di pubblicare sullo store conviene rileggerle con un occhio legale, soprattutto OpenRAIL-M.

## Fondi infiniti per i test

In questa edizione ogni valuta è infinita e le ultimate sono sempre cariche. Si spegne tutto da Options → "Endless funds and ultimates" (le ultimate dalla battaglia successiva); il saldo vero resta intatto. **Prima di pubblicare** va messo `TEST_FUNDS = false` in `game/src/data/economy.ts`: toglie anche l'interruttore.

## Versione browser: si parte dal Vicolo

Nel browser il gioco salta titolo, prologo e dialoghi guidati: si apre nel Vicolo con Rigo, Alda e Bodo in squadra, pressa e Margine già aperti e la prima discesa da fare (`skipOpening` in `game/src/core/save.ts`). I progressi più avanzati restano. Per rivedere titolo e prologo: Options → cancella i dati. Nell'app per telefono non cambia nulla. Si spegne insieme a `TEST_FUNDS`.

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

- Provato in un browser che imita vari formati di telefono. Fluidità, volume e resa delle voci vanno giudicati sul telefono vero.
- Il salvataggio vive sul telefono: disinstallando si perde, salvo il backup di Android o la copia da Opzioni.
- Musica composta in codice e suonata da campioni d'orchestra; voci giapponesi sintetiche. Attori e musicisti veri alzerebbero ancora il livello.

## Riferimenti

- Progetto Expo: `@lorenzoridos-team/errata`, canale `preview`
- Pagina della prima build: https://expo.dev/accounts/lorenzoridos-team/projects/errata/builds/cefdf302-ebcb-4a39-8d43-f8242b6d6d1c

## Passaggi pesanti: una cosa alla volta

Gli scatti nascevano quasi sempre da più lavori nello stesso istante. Le regole:

- **Caricamento vero tra Vicolo e Margine** (`loading` in `src/ui/dom.ts`): foglio opaco, il vecchio mondo viene liberato prima di costruire il nuovo (`stage.drop`), gli shader si preparano sotto (`stage.ready`), e il foglio si alza solo quando i fotogrammi sono tornati regolari (`stage.settle`).
- **Pagine piene**: il mondo smette di essere disegnato appena la pagina si apre (`solid` in `src/ui/nav.ts`); il personaggio 3D del menu entra dopo la pagina, non insieme.
- **Volti nelle griglie**: già fotografati in `packs/faces.bin`. Dopo aver cambiato un modello: dev server acceso, poi `node tools/faces3d.cjs`. Dal vivo si fotografano solo i costumi.
- **Fine di una Ultimate**: sotto il lampo si chiude il video, torna la battaglia, si aspetta che sia regolare; solo allora il lampo si alza e partono i colpi.
- **Shader**: il primo corpo di ogni vista lascia i suoi materiali, così three non li ricompila a ogni cambio di scena.
- **Rumore d'inchiostro**: stampato una volta in una texture (`printPlate`), non ricalcolato per ogni pixel.
- Niente `filter` CSS sopra un canvas animato: ombra e buio si disegnano dentro il canvas (`cast`, `dark` in `portrait.ts`).
