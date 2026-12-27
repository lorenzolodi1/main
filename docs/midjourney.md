# Personaggi con Midjourney

Un personaggio alla volta. Prima l'artwork, creato da zero in Midjourney. Poi viste per il 3D e arma, ricavate dall'artwork con un modello di editing (Nano Banana 3).
Le influenze sono tradotte in elementi visivi: nei prompt non compaiono titoli di altre opere, perché il gioco verrà venduto.

| Influenza | Che cosa prendiamo |
|---|---|
| Persona 5 | Sagoma affilata, sartoria teatrale, nero con un solo rosso, tagli diagonali |
| Elden Ring | Un pezzo d'armatura antica, oro ossidato, stoffa consumata |
| Bloodborne | Cappotto lungo da cacciatore vittoriano, mantellina, colletto alto |
| Bleach | Pantaloni ampi e neri, tanto vuoto, lama enorme, un frammento di maschera d'osso |
| Blade Runner | Tessuto lucido da pioggia, una linea di neon, notte bagnata |

## 1. Rigo, The Stillborn Name

Idea: una persona cancellata. Una linea rossa di neon gli attraversa petto, braccia e schiena come una riga su un nome.

### 1. Artwork (Midjourney, da zero)

```
Vertical character illustration for a dark fantasy game, full body from head to boots inside the frame, three-quarter front view, low angle. A lean 19-year-old man, pale, tired sharp eyes with red irises, thin horizontal scar across the nose, jagged black hair with one long bone-white lock. He wears a long black Victorian hunter's coat in glossy rain-slick fabric, high collar, short asymmetrical capelet, coat tails split into wide blade-shaped panels. One thin glowing red neon line crosses his chest and sleeves in a single straight stroke, like a crossed-out name. Tarnished gold medieval armor covers his entire left arm, plain black sleeve on his right arm. Wide pleated black trousers, heavy boots, broken bone half-mask hanging at the hip. His right hand drags an oversized black greatsword shaped like an engraver's chisel, blade cut diagonally at the tip, tarnished gold guard, grip wrapped in bone-white cloth, the whole blade visible. Head tilted, staring at the viewer with cold defiance, coat panels tearing sideways like strokes of black ink, both arms and both legs clearly readable against the background. Behind him, pale and simplified, a drowned gothic city of impossible spires under a pale gold eclipse, rain, distant red neon haze. His face sits in the upper third, just right of center. Bold anime key art, razor-sharp ink lines, heavy black shapes, strong diagonals, large empty areas, palette of black, bone white, crimson and tarnished gold. Quiet dark space in the upper left --ar 9:16 --s 250 --no text, logo, frame
```

### 2. Fronte per il 3D (Nano Banana 3, allegato: artwork)

```
Redraw this exact character as a clean front view for a 3D modeler. Keep the same face, hair, outfit, proportions and colors. Full body, head to boots, standing straight and facing the camera at eye level, no perspective distortion. Relaxed A-pose: arms straight, 45 degrees away from the body, open empty hands, legs slightly apart. Remove the sword, the rain and the scenery. The coat hangs still and does not touch the arms. The gold armor stays on the character's own left arm, which is on the right side of the image. Flat colors with clean ink outlines, even neutral light, no cast shadows, no glow spilling on the clothes. Plain light grey background. Vertical 2:3 image.
```

### 3. Lato e retro (stessa chat, allegati: artwork e fronte approvato)

```
Create a character turnaround sheet of this exact character: front view, left side view, back view, side by side in one image. The front view must match the attached front view. Same height, same A-pose, same outfit in all three, with head, belt and boots aligned on the same horizontal lines. The gold armor is always on the character's own left arm: right side of the image in the front view, facing the camera in the left side view, left side of the image in the back view. On the back, the red line continues straight across the coat at the same height as on the chest. Flat colors, clean ink outlines, even neutral light, no shadows, no weapon, no text. Plain light grey background. Horizontal 3:2 image.
```

### 4. Arma (allegato: artwork)

```
Extract only the sword from this image and redraw it complete, for a 3D modeler: front view and side view next to each other, vertical, same length. Keep the same design, proportions and colors. Complete any part hidden by the hand or the coat. No character, no hands, no text, no shadows. Flat colors, clean ink outlines, even neutral light. Plain light grey background. Horizontal 3:2 image.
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
