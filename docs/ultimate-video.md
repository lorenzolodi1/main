# Ultimate filmate

Le Ultimate sono video pre-renderizzati con sopra la tipografia del gioco. Prima il giocatore firma, poi parte il film, poi la battaglia mostra il colpo.

## Come se ne fa una

1. **Riferimenti**: artwork del personaggio, scheda a tre viste, arma da sola, manichino (`art2d/bersaglio.jpg`), ritaglio ravvicinato dei dettagli del volto che non si devono perdere.
2. **Bozza** su Higgsfield con Kling 4.5 Preview: 8 secondi, 9:16, 480p, `draft`, `precision`, fino a 10 immagini di riferimento. 8 crediti.
3. **Finale** a 1080p dalla stessa bozza (`draft_job_id`): stessa animazione, 22,5 crediti per 8 secondi.
   Una sola bozza va in 1080p, ed è sempre la più recente, salvo indicazione diversa. Se una correzione costringe a usarne due nel montaggio, si dice prima di spendere e si propone l'alternativa.
   I fotogrammi chiave (inquadratura di uno scatto, statura del manichino) si preparano prima con GPT Image 2.6 o Nano Banana 3 su ArgoLink e si passano a Kling come riferimenti: lì Kling 4.5 non accetta riferimenti, quindi i video restano su Higgsfield.
4. **Impact frame**: `python3 game/tools/impact.py film.mp4 out.mp4 "74:hit:.69,.42 115:blast:.515,.79" [altezza del suolo]` li disegna sui fotogrammi del colpo.
5. **Montaggio**: `sh game/tools/cut.sh film.mp4 <id> "<fotogrammi da tenere>"` (con `@0.8` un pezzo rallenta, con `@1.3` accelera) scrive `game/packs/cut/<id>.webm`.
6. **Suono**: `python3 game/tools/audio/cutmix.py game/packs/cut/<id>.webm "mute:1.285-2.215 hit:2.83:3.9 blast:4.375:6.54"` azzera l'audio dove la battuta deve restare sola (`alone` in `cuts.ts` azzera anche musica ed effetti del gioco) e mette i bass drop su colpo ed esplosione. Sull'esplosione comanda il suono dell'esplosione del film, portato avanti: il basso è solo un tappeto sotto. La musica di gioco è spenta dal tocco sulla carta al ritorno in battaglia. Ogni voce si cambia da sola con `tools/audio/swap.py`.
7. **Pagina della firma**: `python3 game/tools/grunge.py game/packs/cut/<id>.webm` ricava dal primo fotogramma la fotocopia sporca in bianco e nero su cui si firma (`<id>.copy.webp`) e l'originale a colori che aspetta sotto (`<id>.first.webp`). Va rifatta ogni volta che cambia il film. Per questo il primo fotogramma deve reggere da solo: personaggio al centro, spazio in alto per nome e citazione, niente di importante nel terzo in basso.
   Il foglio parte dalla carta toccata e atterra a tutto schermo in 0,3 secondi, sul colpo del suono `ult`.
   Alla firma la fotocopia si strappa nella direzione del dito (`paper` in `cut.ts`) e il film parte sotto la coda dello strappo. Bordo, ombra e foglio si disegnano prima della firma: durante lo strappo solo copie d'immagine, a tre quarti di risoluzione, con il 3D fermo. Non aggiungere lavoro per fotogramma qui.
8. **Scritte**: nome, onomatopee, battuta (anche spezzata, con il pezzo di voce che la dice), vibrazioni e scosse in `game/src/battle/cuts.ts`, al secondo.

## Regole di stile

- Mondo astratto: pagina bianca, inchiostro nero, un solo colore forte, quello dell'elemento del personaggio.
- Il bersaglio è sempre il manichino: un corpo cavo di fasce di carta attorno a un interno d'inchiostro nero. Simmetrico, senza volto, senza simboli sul petto. Il nemico vero non si vede.
- Il manichino è un segnaposto: il film non può interagire con il suo disegno. Le fasce non si srotolano, non si aprono, non reagiscono da carta. Viene colpito ed esplode.
- Il manichino è alto una testa più dell'eroe, uguale in ogni inquadratura.
- L'arma è rigida e di lunghezza costante: è il personaggio che si lancia.
- Impact frame sul colpo e sull'esplosione.
- Pezzi di carta con i segni del cappotto, caratteri di piombo e inchiostro devono esserci: sono il mondo di gioco.
- Sfondo chiaro dietro chi è scuro, massa d'inchiostro dietro il manichino bianco.
- Su un telefono alto si vede solo la fascia centrale (dal 9% al 91% della larghezza): eroe e manichino devono starci dentro.
- Nessun testo dentro il video: lo mette il gioco.
- Audio del video: solo effetti, niente musica né voci.
- L'ultima inquadratura resta ferma almeno un secondo e mezzo, con spazio libero in alto per il nome.

## Rigo, My Name Is

Durata 6,5 secondi. Sorgenti: bozza `82caee2b-7975-4376-adb7-1adbbce6cc0a` dalla carica alla punta che esce dalla schiena, bozza `d9f0eff9-3bef-43b2-809d-9188778509e1` per l'esplosione con Rigo di schiena (fotogrammi 174-216). Tra le due, dieci fotogrammi fermi della seconda con il manichino riportato alla statura giusta.
Carica ("I'm taking my name—"), occhio ("back."), scatto fulmineo dall'alto in diagonale, un solo affondo, la punta esce dalla schiena, esplosione.
Finali a 1080p: `150a7068-6303-4d50-ae5a-21f3cfb0c527` e `2f43764b-064b-4527-9404-20cd7d98b9a9`. Lo scatto parte allargato (90%) perché si vedano sia Rigo sia il manichino.
Voce piatta, quasi apatica: `rigo_ult` è fatta a parte, in due pezzi, e `voices.py` non la deve rigenerare.

## Alda, The Index of Names

Durata 6,5 secondi, come Rigo. Bozza in attesa di approvazione: `c06d7c77-2fb2-4e4f-b5b3-c43c674403df` dalla lettura al volo dentro la lacrima, `091c8e38-861b-457a-aec1-de6cd253fd1f` per il finale. La giunta è lo schermo tutto blu.
Montaggio: `python3 game/tools/cut_alda.py <prima parte> <finale> <uscita.mp4>`, con gli stessi indici per la bozza e per il 1080p.
Regole sue: mai uno stacco sul viso, la camera ci vola dentro. Lacrime come un liquido che cola, mai gocce tonde. Dopo la lacrima si è dall'altra parte: nemici e Alda di schiena. Tante esplosioni in crescendo, poi una enorme.
Battute: "I have read every one of your names." / "I have looked for the grief. There is none." / "Now disappear." (sul blu).

Se il dispositivo non può mostrare il video, o in modalità calma, resta il comportamento di prima.

## Dopo il video: lo squarcio

Vale per tutte le Ultimate d'attacco, con o senza video (`verdict`, `wound`, `stand` in `src/battle/view.ts`).

- Chi lancia l'Ultimate non torna in scena a colpire: il danno l'ha già fatto il video. Nessun alleato si vede finché i danni non sono finiti.
- Una riga rossa per ogni bersaglio (`src/gfx/tear.ts`, immagine `packs/art/tear.webp`: sopra lo squarcio, sotto il rosso che scorre dentro). Il danno arriva quando si apre, in un solo numero con il totale. La metà alta del corpo scivola lungo il taglio (`cutN`, `cutS` in `src/chara/ink.ts`).
- Le Ultimate di supporto non hanno la riga: gli effetti compaiono sugli alleati, senza ripetere il gesto.
- La risposta di un compagno (per esempio Caslon quando un nemico va in Break) resta un attacco normale, dopo lo squarcio.

### Quello che esplode intorno (`shatter`, `bleed`, `Blackout`)

1. Mentre la riga si disegna, il mondo dietro al nemico si spegne (`Blackout.dim`).
2. All'apertura il tempo quasi si ferma per 140 ms: due fotogrammi d'impatto, nemico bianco su nero, poi nero su rosso, con le linee di forza.
3. Scossa: spinta lungo il taglio, torsione e zoom della camera (`kick`), più uno scossone all'interfaccia.
4. Tagli sottili accanto a quello principale, inchiostro, lettere e carta verso lo schermo, due onde a terra. Finché resta aperto cola rosso.
5. Il buio se ne va a puntini, come un retino di stampa.

Con più bersagli ogni nemico ha meno particelle. Con "effetti ridotti" restano solo riga, squarcio e numero, senza lampi né scosse. Il buio è un solo piano senza immagini, e gli alleati non sono disegnati: il fotogramma pesa meno di uno normale di battaglia.
