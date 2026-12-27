# Personaggi con Midjourney

Un personaggio alla volta. Prima l'artwork, creato da zero in Midjourney. Poi viste per il 3D e arma, ricavate dall'artwork con un modello di editing (Nano Banana 3).
Le influenze sono tradotte in elementi visivi: nei prompt non compaiono titoli di altre opere, perché il gioco verrà venduto.

| Influenza | Che cosa prendiamo |
|---|---|
| Persona 5 | Nero, osso e un solo rosso, sagoma netta da studente sbandato, tagli diagonali |
| Elden Ring | Un oggetto antico e consumato in mano a chi non è nessuno, oro ossidato solo sull'arma |
| Bloodborne | Città gotica annegata, orlo del cappotto sfilacciato |
| Bleach | Ciocca bianca, pantaloni neri larghi, lama troppo grande per chi la porta, tanto vuoto |
| Blade Runner | Impermeabile lucido da poco prezzo, pioggia, bagliore di neon |

## 1. Rigo, The Stillborn Name

Chi è: 19 anni, cancellato quattro minuti dopo la nascita e poi ogni notte. Nessuno si ricorda di lui. Porta il carbone alla signora Ferri, che ogni giorno gli chiede se si conoscono. È morto settemila volte: sa resistere, non sa vincere.

Come si deve vedere: un ragazzo povero e stanco, vestito con roba di altri, con un'arma che non è fatta per lui. Bello da guardare per la sagoma e per lo sguardo, non perché sembra forte. Niente armatura, niente uniforme, niente sartoria.

Il momento dell'artwork: qualcuno lo vede per la prima volta ("You can see me").

Segni fissi: impermeabile nero troppo grande, manica sinistra rattoppata in tela chiara, sciarpa rossa di lana, riga rossa sul petto, tacche bianche nella fodera (le mattine che conta).

### 1. Artwork (Midjourney, da zero)

```
Vertical character illustration for a dark fantasy game, full body from head to boots inside the frame, three-quarter front view at eye level. A thin, underfed 19-year-old boy with a soft young face, pale, dark circles under wide red-brown eyes, coal dust on his cheek and fingers, messy unwashed black hair with one bone-white lock falling over his forehead. He wears a cheap black vinyl raincoat found somewhere, far too big for him, shoulders slipping, cuffs swallowing his hands, frayed hem, the left sleeve replaced with rough pale canvas sewn on by hand. An old knitted red scarf wrapped close around his neck, a plain bone-colored shirt, loose black trousers, worn-out boots with mismatched laces. One thin red line, faintly glowing, runs straight across his chest like a name crossed out by a pen. With one hand he holds his coat open: the lining is covered in thousands of small white tally marks. With the other hand he awkwardly holds up a huge old black blade shaped like an engraver's chisel, taller than him and too heavy for him, its tip resting on the ground, tarnished gold collar, grip wrapped in dirty cloth. Shoulders hunched, weight on one leg, he has just turned around and looks straight at the viewer, startled and guarded, as if someone could see him for the first time in his life. Lonely, stubborn, fragile. Behind him, pale and simplified, a drowned gothic city of impossible spires in the rain under a pale eclipse, distant red neon haze. He looks small against it. His face sits in the upper third, just right of center. Bold anime key art, sharp ink lines, heavy black shapes, diagonal composition, large empty areas, palette of black, bone white and crimson, arms and legs clearly readable against the background. Quiet dark space in the upper left --ar 9:16 --s 200 --no text, logo, frame, armor, blood
```

### 2. Fronte per il 3D (Nano Banana 3, allegato: artwork)

```
Redraw this exact character as a clean front view for a 3D modeler. Keep the same face, hair, outfit, proportions and colors. Full body, head to boots, standing straight and facing the camera at eye level, no perspective distortion. Relaxed A-pose: arms straight, 45 degrees away from the body, open empty hands, legs slightly apart. Remove the sword, the rain and the scenery. Keep him thin, young and slightly tired, not heroic or muscular. The oversized raincoat hangs open and still, and the cuffs are pushed up so both hands are visible. The scarf stays close to the neck. The pale canvas sleeve stays on the character's own left arm, which is on the right side of the image. Flat colors with clean ink outlines, even neutral light, no cast shadows, no glow spilling on the clothes. Plain light grey background. Vertical 2:3 image.
```

### 3. Lato e retro (stessa chat, allegati: artwork e fronte approvato)

```
Create a character turnaround sheet of this exact character: front view, left side view, back view, side by side in one image. The front view must match the attached front view. Same height, same A-pose, same outfit in all three, with head, waist and boots aligned on the same horizontal lines. The pale canvas sleeve is always on the character's own left arm: right side of the image in the front view, facing the camera in the left side view, left side of the image in the back view. On the back, the same thin red line runs straight across the raincoat at chest height. Flat colors, clean ink outlines, even neutral light, no shadows, no weapon, no text. Plain light grey background. Horizontal 3:2 image.
```

### 4. Arma (allegato: artwork)

```
Extract only the sword from this image and redraw it complete, for a 3D modeler: front view and side view next to each other, vertical, same length. Keep the same design, proportions and colors. Complete any part hidden by the hand or the coat. No character, no hands, no text, no shadows. Flat colors, clean ink outlines, even neutral light. Plain light grey background. Horizontal 3:2 image.
```

### Stato

Artwork scelto: `game/art2d/rigo.jpg`, già pulito e in 4K, nella pagina Character. Prompt di pulizia usato (Nano Banana 3, allegato: artwork):

```
Remove the flag patch on the sleeve and every piece of writing on the coat: replace them with the same plain black vinyl. Remove the red line that floats outside the body. Keep everything else exactly identical: face, hair, pose, colors, line work and framing.
```

## Stile comune a tutti

- Style Reference: l'artwork di Rigo (menu Styles sotto la barra, Uploads). Non allegarlo come "Edit with prompt": copierebbe la persona.
- Peso dello stile: si parte da 100. Se compaiono sciarpa, cappotto o rosso di Rigo, scendere a `--sw 60`. Se il tratto è diverso, salire a `--sw 200`.
- Sfondo bianco liscio per tutti: serve per lo scontorno.
- Un solo colore acceso per personaggio, quello del suo elemento. Tutto il resto nero carbone e osso.
- Posa: un gesto solo, a metà movimento, ma braccia, gambe e arma intere e staccate dal corpo. Rigo resta il più fermo.

## 2. Alda, Thief of the Index

Artwork scelto: `game/art2d/alda.jpg`, già nella pagina Character. Creato su Higgsfield con GPT Image 2.6 (Sunburst, `gpt_image_2_6`), qualità high, 4K, 9:16: 3,25 crediti a immagine. Nano Banana 3 va bene per ritoccare, non per creare: capisce il design ma lo stile esce povero. La qualità max costa 12 crediti e non si nota la differenza.

Metodo per i prossimi, **una sola immagine per passaggio**:

1. Allegati: l'artwork di Alda come esempio di ricchezza e tratto, un ritaglio di stoffa di Rigo come esempio di pennellata (solo stoffa, così non copia la posa).
2. Descrizione del vestito a strati: una fodera con un disegno a mano fitto, un capo rifatto con un altro materiale e cuciture grosse, una cintura con 3-4 oggetti personali, un accessorio lunghissimo nel colore del personaggio, grandi zone nere vuote intorno.
3. Posa sempre diversa dai personaggi già fatti, con un'azione precisa. Dire quale lato guarda, dove sta l'arma e che non è un appoggio.
4. Frasi fisse: `clean, readable and elegant, not ragged`, `no brown wash, no overall grime, no torn clothes`, `mostly pure solid black with few, thin, irregular dry-brush strokes of dark grey`, `Whole figure from hair to boots and the whole weapon inside the frame with a margin on every side. Flat pure white background, no shadow on the ground, no readable text, no logo.`
5. Evitare spalle scoperte, gonne o calze strappate: il filtro blocca l'immagine.

Pose già usate: Rigo in piedi appoggiato all'arma, girato a sinistra. Alda dritta, gambe incrociate, registro stretto al petto, penna alzata in verticale. Bodo cammina verso di noi, frontale, telaio sulla schiena. **Niente pose da combattimento**: l'affondo di Alda è stato scartato. A metà tra riposo e movimento.


Chi è: 19 anni, la migliore apprendista dell'Ufficio. Copia la mano del Correttore da undici anni. All'esame finale ha cancellato un nome in quattro secondi: era sua sorella. Da quaranta minuti ha rubato l'Indice. Più impara e meno sente, e tiene un diario di quello che dovrebbe provare.

Come si deve vedere: l'opposto di Rigo. Impeccabile, dritta, da ufficio, con pochi punti in cui sta cedendo.

Segni fissi: cappotto da impiegata color carbone con fodera cobalto, mano sinistra col guanto bianco, mano destra nuda con le dita macchiate di blu, nastro da bambina al polso sinistro, l'Indice sotto il braccio, stocco a forma di pennino, una riga d'inchiostro sulla guancia come una lacrima di cui non si è accorta.

```
Full-body anime character illustration, head to boots inside the frame, eye-level camera, plain white background. A slender 19-year-old woman, the most gifted clerk of a government office that erases people, minutes after stealing its most secret book. Pale ash-silver hair cut at the jaw with a ruler-straight fringe, one side tucked behind her ear, small mole under one eye, grey-blue eyes that are calm, tired and far too attentive, a face that shows almost nothing. A single streak of blue ink runs down her cheek like a tear she has not noticed. She wears a charcoal civil servant's coat, knee length, narrow waist, broad 1940s office shoulders, high collar buttoned to the throat, one button torn off, cobalt blue lining, slightly wet from the rain. Bone-colored blouse cuffs, long dark pleated skirt, black stockings, polished laced boots. Her left hand wears a clean white cotton glove, her right hand is bare, its fingers permanently stained cobalt blue. A frayed child's hair ribbon is tied around her left wrist. Under her left arm she grips a thick old ledger cut loose from its binding, paper strips sticking out, a short broken chain hanging from its spine. Her right hand holds a long thin rapier shaped like a dip pen, split steel nib for a point, black lacquered grip, tarnished silver guard, pointing down and away from her body, the whole weapon visible. She is caught in mid-step, walking past in three-quarter front view, weight on the front foot, coat hem and loose pages lifting behind her, head turned to look straight at the viewer as if checking a name on a list. Arms and legs clearly separated from the body. Precise, cold, quietly coming apart. Fine ink line work, dry brush hatching, muted charcoal and bone tones, cobalt blue as the only bright color --ar 9:16 --s 200 --sw 100 --no text, logo, scenery, shadow, scarf
```

## Regole di Midjourney (documentazione ufficiale, dicembre 2026)

Valgono solo per l'artwork. I prompt di editing sono istruzioni normali: lì "no weapon" si può scrivere.

- Versione predefinita: V9, prompt fino a 4.096 caratteri. In V8.X il limite è 1.024.
- Le esclusioni vanno solo in `--no`. Scrivere "no weapon" nella descrizione può far comparire l'arma. Ogni parola di `--no` è letta da sola: evitare parole come "clothing".
- `--raw` e `--s` basso: più fedele al testo. `--s` va da 0 a 1000, predefinito 100.
- Stesso personaggio: Edit Model, fino a 4 immagini. `--oref` non funziona in V8.X e V9.
- Stesso stile su un altro personaggio: Style Reference (`--sref`), che non copia persone né oggetti.
- Variante più anime: `--niji 8`, da provare con lo stesso testo.
- Uso commerciale: le immagini sono di chi le crea. Sopra 1.000.000 $ di fatturato annuo serve un piano Pro o Mega.

Fonti: [Version](https://docs.midjourney.com/hc/en-us/articles/32199405667853-Version), [Edit Model](https://docs.midjourney.com/hc/en-us/articles/48495453462797-Edit-Model), [No](https://docs.midjourney.com/hc/en-us/articles/32173351982093-No), [Prompt Basics](https://docs.midjourney.com/hc/en-us/articles/32023408776205-Prompt-Basics), [uso commerciale](https://docs.midjourney.com/hc/en-us/articles/27870375276557-Using-Images-Videos-Commercially).

## 3. Bodo, The Leaden Wall

Chi è: 24 anni, fonditore di caratteri. Ha chiesto alla pressa la forza per portare fuori il fratello: ha avuto la forza, e la pressa si è presa il fratello.

Il momento dell'artwork: porta ancora in braccio qualcuno che non c'è più.

Segni fissi: gigante gentile, viso giovane senza barba, bruciatura su guancia e collo, treccina sul lato sinistro chiusa da un filo verderame, braccio sinistro di piombo fatto di caratteri da stampa con vene verderame, cappotto nero senza maniche con fodera di tela chiara sfilacciata, grembiule di cuoio, attrezzi da fonditore, telaio di piombo sulla schiena (è il suo scudo), cappottino vuoto e scarpa sinistra. Colore: verderame.

Artwork definitivo (rifinito a mano, 3040×5376): `game/art2d/bodo.jpg`, già nella pagina Character.

## Scheda 3D dall'artwork (vale per tutti)

Nano Banana, 4K, orizzontale 3:2, allegato: solo l'artwork. Alla riga DETAILS va la riga del personaggio.

```
Create a character turnaround sheet of this exact character for a 3D modeler: three full-body views side by side in one image, in this order: front view, left side view, back view. Keep the same face, hair, age, body proportions, outfit and colors as the attached image. Same height in all three views, with head, waist and boots aligned on the same horizontal lines. Eye-level camera, no perspective distortion. The character stands straight in a relaxed A-pose: arms straight, 45 degrees away from the body, open empty hands, fingers slightly apart, legs slightly apart. Remove the weapon and everything the character is holding. Clothes hang still, with no wind, and stay clear of the arms and legs; hair stays close to the head. In the left side view the character faces the left edge of the image. Do not mirror the outfit: whatever is on the character's own left is on the right side of the front view, toward the camera in the left side view, and on the left side of the back view. Do not add new details; complete the hidden back simply, with the same materials. Flat colors, clean ink outlines, even neutral light, no shadows, no highlights, no text. Plain light grey background, wide empty space between the views. Horizontal 3:2 image.
DETAILS:
```

- Rigo: `The pale canvas sleeve sewn with red stitches is on his own left arm; his right sleeve is black. The red knitted scarf stays close to the neck, its long ends hanging down the front. The white lock of hair is on his own right side.`
- Alda: `Her own right arm has the loose linen sleeve with blue stitches; her own left arm has the black sleeve and the white glove with a pale ribbon at the wrist. The black streak in her hair is on her own right side, the blue ink tear under her own left eye. The cape and the blue ribbons hang straight down her back. Remove the ledger and the floating pages.`
- Bodo: `His own left arm is the huge one made of lead type with green veins; his own right arm is human, with a rolled linen sleeve and a bandaged forearm. The thin braid with a green tie is on his own left side, the burn scar on his own left cheek and neck. Remove the lead frame, chains and shoulder strap from his back, the small green coat and the hanging shoe. The two green cords hang straight down on his own left side.`

Poi ritagliare le tre viste in tre file. Arma: prompt 4 di Rigo, scrivendo al posto di `the sword` l'oggetto: `the pen rapier` per Alda, `the lead printing frame` per Bodo.

Modello: Meshy, Multi-Image to 3D (fino a 4 viste), posa ad A, 30.000 triangoli, texture senza PBR, poi rigging, esportazione GLB. Consegna: `docs/consegna.md`.
