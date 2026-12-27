# Personaggi con Midjourney

Un personaggio alla volta. Tre immagini ciascuno: scheda per il 3D, arma, artwork per la pagina Character.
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

### Scheda per il 3D

```
Character turnaround sheet for a 3D modeler, three full-body views of the same young man side by side: front view, left side view, back view. Same height, same outfit, head to boots fully visible, relaxed A-pose, arms held 45 degrees away from the body, open empty hands, legs apart. Lean 19-year-old man, pale, tired sharp eyes with red irises, thin horizontal scar across the nose, jagged black hair with one long bone-white lock. Long black Victorian hunter's coat in glossy rain-slick fabric, high collar, short asymmetrical capelet, coat tails split into wide blade-shaped panels. One thin glowing red neon line crosses chest, sleeves and back in a single straight stroke, like a crossed-out name. Tarnished gold medieval armor covering his entire left arm, plain black sleeve on his right arm. Wide pleated black trousers, heavy boots, broken bone half-mask hanging at the hip. Anime game concept art, clean ink outlines, flat colors, large simple shapes, even neutral lighting, plain light grey background --ar 3:2 --raw --s 50 --no weapon, text, shadow, props
```

### Arma

```
Concept art of a single fantasy weapon, front view and side view next to each other: an oversized black greatsword shaped like an engraver's chisel, long straight blade cut diagonally at the tip, tarnished gold guard with worn medieval engraving, grip wrapped in bone-white cloth, a folding mechanical hinge near the guard, one thin glowing red line running along the whole blade. The weapon floats alone on a plain light grey background. Clean ink outlines, flat colors, large simple shapes, even neutral lighting --ar 3:2 --raw --s 50 --no hands, people, text, shadow
```

### Artwork per la pagina Character

Scheda e arma scelte allegate come "Edit with prompt". Testo sotto i 1.024 caratteri, il limite dei modelli V8.X.

```
This same young man, same face, hair and outfit, in a dramatic vertical character illustration for a dark fantasy game. Low angle, full body, his face in the upper third just right of center. He stands in the rain dragging this black chisel-shaped greatsword, coat panels tearing sideways like strokes of black ink, head tilted, staring at the viewer with cold defiance. Behind him a drowned gothic city of impossible spires under a pale gold eclipse, wet streets, distant red neon haze. The red line on his chest is the brightest thing in the picture. Bold anime key art, razor-sharp ink lines, heavy black shapes, strong diagonals, large empty areas, palette of black, bone white, crimson and tarnished gold. Quiet dark space in the upper left, simple shapes in the lower third --ar 9:16 --s 250 --no text, logo, frame
```

### Correzioni

Con il fronte allegato come "Edit with prompt":

```
let's see this character from behind, same A-pose, same outfit, same plain light grey background --ar 2:3 --raw
```

## Regole (documentazione ufficiale, dicembre 2026)

- Versione predefinita: V9, prompt fino a 4.096 caratteri. In V8.X il limite è 1.024.
- Le esclusioni vanno solo in `--no`. Scrivere "no weapon" nella descrizione può far comparire l'arma. Ogni parola di `--no` è letta da sola: evitare parole come "clothing".
- `--raw` e `--s` basso: più fedele al testo. `--s` va da 0 a 1000, predefinito 100.
- Stesso personaggio: Edit Model, fino a 4 immagini. `--oref` non funziona in V8.X e V9.
- Stesso stile su un altro personaggio: Style Reference (`--sref`), che non copia persone né oggetti.
- Variante più anime: `--niji 8`, da provare con lo stesso testo.
- Uso commerciale: le immagini sono di chi le crea. Sopra 1.000.000 $ di fatturato annuo serve un piano Pro o Mega.

Fonti: [Version](https://docs.midjourney.com/hc/en-us/articles/32199405667853-Version), [Edit Model](https://docs.midjourney.com/hc/en-us/articles/48495453462797-Edit-Model), [No](https://docs.midjourney.com/hc/en-us/articles/32173351982093-No), [Prompt Basics](https://docs.midjourney.com/hc/en-us/articles/32023408776205-Prompt-Basics), [uso commerciale](https://docs.midjourney.com/hc/en-us/articles/27870375276557-Using-Images-Videos-Commercially).
