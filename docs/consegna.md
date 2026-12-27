# Consegna degli asset

Chi fa cosa: tu decidi l'aspetto e consegni modelli e immagini. Animazioni, camera, luci, inchiostro, tessuti che si muovono, ottimizzazione e livelli li faccio io.

## Personaggio

Una cartella per personaggio, nome in minuscolo: `rigo/`.

| File | Obbligatorio | Cosa contiene |
|---|---|---|
| `scheda.png` | sì | Fronte, lato e retro nella stessa immagine, stessa altezza, sfondo grigio chiaro |
| `modello.glb` (o `.vrm`) | sì | Modello con texture e scheletro umanoide automatico |
| `arma.glb` | se ha un'arma | Solo l'arma, senza scheletro |
| `volti.png` | sì | 8 volti frontali, stessa inquadratura: neutro, occhi chiusi, sorriso, rabbia, urlo, dolore, tristezza, occhi sbarrati |
| `video/` | no | Clip di riferimento per le mosse, vedi sotto |
| `note.txt` | no | Altezza in cm, carattere, licenza degli strumenti usati |

### Come disegnare la scheda

- Posa ad A: braccia a circa 45 gradi, mani aperte, gambe leggermente separate, sguardo in avanti.
- Niente arma in mano, niente braccia o capelli che toccano il busto.
- Colori piatti: niente ombre, riflessi o luce colorata. La luce la mette il gioco e quella dipinta si vedrebbe due volte.
- Forme grandi e leggibili. Sul telefono il personaggio è alto circa 3 cm: contano sagoma, testa e un colore dominante. Cinturini, incisioni e pizzi fini si perdono.
- Mantelli, gonne e sciarpe staccati dalle gambe il più possibile.

Testo di partenza per il generatore di immagini:

> character turnaround sheet, front view, side view, back view, same character, same height, A-pose, arms 45 degrees away from body, open empty hands, flat colors, no shading, no cast shadows, clean bold shapes, dark fantasy, plain light grey background, full body, no weapon, no text

### Come esportare il modello

- Formato GLB con texture incorporate, oppure VRM.
- Scheletro automatico umanoide di Tripo, Meshy o Mixamo. I nomi delle ossa vengono riconosciuti da soli.
- Posa ad A o a T. Orientamento e scala non contano: li correggo io.
- 20.000-40.000 triangoli. Se sono di più li riduco, ma il risultato migliore si ha partendo vicino a questi numeri.
- Una texture colore da 2048 px. Normal map, metallo e rugosità non servono.
- Se lo strumento separa le parti (capelli, viso, corpo, mantello), consegna il file con le parti separate.

Non serve: ritoccare i pesi, animare, preparare versioni leggere, ossa per capelli o mantello.

### Mosse

Tutti i modelli ricevono subito le animazioni del gioco. Per dare a un personaggio movenze sue bastano clip video, anche generate dalla scheda:

- una per mossa: `attesa.mp4`, `base.mp4`, `abilita.mp4`, `finale.mp4`
- 3-5 secondi, figura intera, camera ferma, un solo personaggio, vista di tre quarti

Dalle clip ricavo le pose chiave. In alternativa va bene un FBX da motion capture.

## Ambienti

Una cartella per luogo: `galley-alley/`, `struck-district/`.

| File | Cosa contiene |
|---|---|
| `veduta.png` | Il luogo in verticale 9:16, visto dall'alto a tre quarti come nel gioco |
| `palette.png` | 6-8 colori |
| `pezzi/*.glb` | 8-12 oggetti separati, senza scheletro: 2 facciate, 1 arco, 1 lampione, 1 scala, 1 elemento enorme e riconoscibile, 3-5 oggetti piccoli |
| `superfici/*.png` | 3 texture ripetibili da 1024 px: pavimento, muro, tetto. Colori piatti, senza ombre |

Limiti: 5.000 triangoli per i pezzi grandi, 1.500 per i piccoli. La base di ogni pezzo sta a terra.

## Licenze

Il gioco verrà venduto: servono piani a pagamento con uso commerciale. Conserva la ricevuta o il nome del piano in `note.txt`.

## Stato dell'importatore

`node art3d/deliver.mjs FILE.glb USCITA.bin ALTEZZA TRIANGOLI`, con il server di sviluppo acceso.

- Provato: VRM di prova con capelli elastici, lo stesso modello con nomi Mixamo, posa ad A, girato di 180 gradi e in scala 100. Cammina, combatte e compare nei ritratti.
- Da fare sul primo personaggio consegnato: volti intercambiabili, arma da file separato, tinture dell'Atelier sui modelli con texture.
- Da fare sul primo luogo consegnato: importatore dei pezzi senza scheletro.
- Non ancora provato: file usciti davvero da Tripo o Meshy.

## Stile della UI

Tavole da ridisegnare e prompt pronti: [`stile/prompt.md`](stile/prompt.md).

## Prompt per i personaggi

Midjourney, un personaggio alla volta: [`midjourney.md`](midjourney.md).

## Artwork della pagina Character

1. Immagine verticale, figura intera, sfondo bianco liscio: `game/art2d/<id>.jpg`.
2. `cd game && python3 -I art2d/cut.py art2d/<id>.jpg packs/art` scontorna, toglie l'ombra a terra e prepara il contorno a puntini. La figura non viene mai deformata.
3. I bianchi chiusi dentro la figura (ciocche, lame, lucidi) restano sempre. I buchi veri, dove si vede lo sfondo, vanno indicati in `art2d/<id>.json` con `holes`; `python3 -I art2d/cut.py art2d/<id>.jpg <cartella> --holes` elenca i candidati. `drop` toglie un'area a mano. Coordinate da 0 a 1.
4. Aggiungere il personaggio ad `ART` in `game/src/ui/stand.ts` con la posizione del viso.

Chi non ha ancora l'artwork mostra il modello 3D, con gli stessi gesti. La scheda Garments usa sempre il modello, così si vedono i colori dei costumi.
