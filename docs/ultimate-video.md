# Ultimate filmate

Le Ultimate sono video pre-renderizzati con sopra la tipografia del gioco. Prima il giocatore firma, poi parte il film, poi la battaglia mostra il colpo.

## Come se ne fa una

1. **Riferimenti**: artwork del personaggio, scheda a tre viste, arma da sola, manichino (`art2d/bersaglio.jpg`).
2. **Bozza** su Higgsfield con Kling 4.5 Preview: 8 secondi, 9:16, 480p, `draft`, `precision`, fino a 10 immagini di riferimento. 8 crediti.
3. **Finale** a 1080p dalla stessa bozza (`draft_job_id`): stessa animazione, 22,5 crediti.
4. **Montaggio**: `sh game/tools/cut.sh film.mp4 <id> "<fotogrammi da tenere>"` scrive `game/packs/cut/<id>.webm`.
5. **Scritte**: nome, onomatopee, vibrazioni e scosse in `game/src/battle/cuts.ts`, al secondo.

## Regole di stile

- Mondo astratto: pagina bianca, inchiostro nero, un solo colore forte, quello dell'elemento del personaggio.
- Il bersaglio è sempre il manichino: una sagoma bianca liscia, senza volto, con un mirino di stampa sul petto. Il nemico vero non si vede.
- Sfondo chiaro dietro chi è scuro, massa d'inchiostro dietro il manichino bianco.
- Nessun testo dentro il video: lo mette il gioco.
- Audio del video: solo effetti, niente musica né voci.
- L'ultima inquadratura resta ferma almeno un secondo e mezzo, con spazio libero in alto per il nome.

## Rigo, My Name Is

Sorgente: bozza `3768b2c3-be4c-4c4d-ac26-47032d339e21`, fotogrammi `0-27 36-133 139-151 157-217`.

Se il dispositivo non può mostrare il video, o in modalità calma, resta il comportamento di prima.
