# Cambio di stile della UI

Le tavole contengono solo interfaccia: niente mondo, personaggi o nemici. Le cornici dei ritratti sono vuote apposta.

Tavole di partenza: `1-schermate.png` (battaglia, evocazione, menu, dialogo) e `2-componenti.png` (i pezzi separati), 3840×2160.

## Ordine di lavoro

1. Carica `1-schermate.png` e prova stili finché uno ti convince. È la prova che conta: si vede come i pezzi lavorano insieme.
2. Carica `2-componenti.png` insieme al risultato del punto 1 come riferimento di stile.
3. Consegna: le due immagini finali, la descrizione dello stile usata e, se ci sono, texture o ornamenti su sfondo piatto.

## Prompt 1: schermate

```
Restyle this image. It shows only the user interface of a mobile game: four portrait screens side by side (battle, summon, main menu, dialogue). The game world and the characters have been removed on purpose.

NEW STYLE:
[DESCRIBE THE STYLE HERE: era or art movement, materials and textures, line quality, shape language, colour palette with 4-6 colours, lettering character, lighting]

Apply the new style to every interface element and to the graphic backgrounds of the menus, so the four screens clearly belong to one game.

KEEP EXACTLY:
- the four-screen layout, with every panel, button, portrait frame, bar and icon in the same position and at the same size
- the meaning of each element: buttons still read as buttons, health bars as bars, icons keep their symbol
- which element is most prominent: the active portrait frame (the raised one) and the main action button must stay the brightest
- every empty portrait frame empty: a flat colour or subtle texture only
- the plain flat grey area of the first screen (#8A8A8A): it is where the game world shows through
- all wording exactly as written, in the same places, large and legible
- strong contrast between text and its background

CHANGE FREELY:
colours, frame and button shapes within their current footprint, borders, textures, ornaments, lettering style, shading technique.

MOOD: dark fantasy, elegant, tense. No humour.

DO NOT add people, faces, creatures, silhouettes, scenery or objects. DO NOT add new buttons, panels, logos, watermarks, device frames or extra text. Do not crop. Flat straight-on view, crisp edges, no perspective, no blur.
```

## Prompt 2: componenti

```
Image 1 is a sheet of separate interface components on a plain grey background. Image 2 is the approved style.

Redraw every component of image 1 in exactly the style of image 2: same palette, materials, line quality, corner shapes, ornaments and lettering.

KEEP EXACTLY: the position, size and proportions of every component, all wording, every icon's symbol, the number of components, and the plain flat grey background (#8A8A8A) with empty space between components.

Be consistent: all buttons belong to one family, all panels to another, all icons share the same line weight and the same frame. Portrait frames are empty on purpose: keep them empty. The active portrait frame (the raised one of the three) must stand out clearly from the other two.

DO NOT add people, faces, creatures or scenery. DO NOT merge, overlap, add or remove components. No shadows cast on the grey background, no perspective, no texture on the grey, no watermark. Crisp edges.
```

## Esempio di descrizione dello stile

```
late-medieval woodcut printed on aged black paper; rough carved line of uneven thickness; angular, chiselled shapes; bone white, blood red, tarnished gold and deep indigo; blackletter mixed with worn wood type; hard side lighting, no soft gradients
```

## Che cosa succede dopo

Le immagini sono un riferimento, non pezzi da ritagliare. Ricostruisco forme, colori, caratteri e texture nel codice: restano nitidi su ogni telefono, animabili, e il testo rimane testo vero. Le lettere sbagliate dal generatore non sono un problema.
