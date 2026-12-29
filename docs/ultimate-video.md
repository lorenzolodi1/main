# Ultimate filmate

Le Ultimate sono video pre-renderizzati con sopra la tipografia del gioco. Prima il giocatore firma, poi parte il film, poi la battaglia mostra il colpo.

## Come se ne fa una

1. **Riferimenti**: artwork del personaggio, scheda a tre viste, arma da sola, manichino (`art2d/bersaglio.jpg`), ritaglio ravvicinato dei dettagli del volto che non si devono perdere.
2. **Bozza** su Higgsfield con Kling 4.5 Preview: 8 secondi, 9:16, 480p, `draft`, `precision`, fino a 10 immagini di riferimento. 8 crediti.
3. **Finale** a 1080p dalla stessa bozza (`draft_job_id`): stessa animazione, 22,5 crediti.
4. **Montaggio**: `sh game/tools/cut.sh film.mp4 <id> "<fotogrammi da tenere>"` scrive `game/packs/cut/<id>.webm`.
5. **Scritte**: nome, onomatopee, vibrazioni e scosse in `game/src/battle/cuts.ts`, al secondo.

## Regole di stile

- Mondo astratto: pagina bianca, inchiostro nero, un solo colore forte, quello dell'elemento del personaggio.
- Il bersaglio è sempre il manichino: un corpo cavo di fasce di carta attorno a un interno d'inchiostro nero. Simmetrico, senza volto, senza simboli sul petto. Il nemico vero non si vede.
- Pezzi di carta con i segni del cappotto, caratteri di piombo e inchiostro devono esserci: sono il mondo di gioco.
- Sfondo chiaro dietro chi è scuro, massa d'inchiostro dietro il manichino bianco.
- Nessun testo dentro il video: lo mette il gioco.
- Audio del video: solo effetti, niente musica né voci.
- L'ultima inquadratura resta ferma almeno un secondo e mezzo, con spazio libero in alto per il nome.

## Rigo, My Name Is

Sorgente: bozza `d9f0eff9-3bef-43b2-809d-9188778509e1`, fotogrammi `10-84 87-130 134-217`.
Carica lunga, primo piano dell'occhio con il trucco colato, scatto, un solo affondo, la punta esce dalla schiena, le fasce si srotolano, esplosione.

Se il dispositivo non può mostrare il video, o in modalità calma, resta il comportamento di prima.
