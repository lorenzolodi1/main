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
