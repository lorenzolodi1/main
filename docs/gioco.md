# Regole e arte

## Il giro di gioco

Vicolo (persone, botteghe, storia) → spedizione nel Margine (stanze, porte a scelta, Glosse) → ricompense → Rotativa o livelli → Vicolo.

## Combattimento

Lo schema segue Honkai: Star Rail, con tre personaggi invece di quattro.

| Regola | Valore |
|---|---|
| Ordine dei turni | Dipende dalla velocità e si legge in alto a sinistra |
| Azioni | Base (+1 punto) · Tecnica (−1 punto) · Firma (energia piena, anche fuori turno) |
| Punti Firma | 5 al massimo, condivisi dalla squadra |
| Rottura | Ogni Refuso ha 3 debolezze. Colpirle svuota la barra bianca, ritarda il turno e aggiunge un effetto |
| Inchiostri (elementi) | 7: Cinabro, Cobalto, Zolfo, Verderame, Porpora, Biacca, Nerofumo |
| Ruoli | 6: Bulino, Torchio, Glossa, Censura, Piombo, Restauro |

Ogni turno propone due pulsanti e, quando è pronta, la carta del personaggio. La Firma si lancia firmando con il dito.

## Rotativa e Atelier

| | Rotativa (personaggi) | Atelier (costumi) |
|---|---|---|
| Costo | 160 Piombini | 60 Pigmenti |
| Probabilità massima | 5★ 0,6%, che sale dal 74° foglio | Leggendario 2% |
| Garanzia | 5★ entro 90, 4★ entro 10; perso il 50/50, il successivo è quello in evidenza | Leggendario entro 50 |
| Media misurata nei test | 5★ 1,6% · 4★ 12,5% | — |

I costumi nascono da un seme numerico: combinano motivo, colori, usura, aura e colore dell'inchiostro. Come nelle skin di Counter-Strike due pezzi uguali sono quasi impossibili, e nel salvataggio pesano pochi byte.

**L'economia è provvisoria.** Tutti i numeri stanno in `game/src/data/economy.ts`. Non c'è nessun acquisto con denaro reale.

## Calendario

Il giorno 0 è il primo avvio. Da lì arrivano personaggio in evidenza (ogni 10 giorni), Supplementi, eventi a bonus e anteprime: è tutto già nel gioco e funziona senza rete. Spostare indietro l'orologio non regala giorni. Spostarlo avanti funziona: senza server non si può impedire.

## Direzione artistica

L'idea che tiene insieme Persona 5 e Metaphor: **il mondo è stampato**. Da qui vengono tutte le scelte.

- **Da Persona 5:** rosso, nero e osso, lettere ritagliate da caratteri diversi, tagli obliqui, retino, menu mai allineati alla griglia.
- **Da Metaphor:** astrolabi, scritte circolari, inchiostro che cola, tono da manoscritto.
- **Solo di ERRATA:** segni da correttore di bozze, caratteri di piombo, giornale come diario, firma a mano.

| Regola | Perché |
|---|---|
| Ogni luogo ha un colore dominante più nero e osso | Si riconosce da una miniatura |
| Le lettere ritagliate solo per titoli e nomi, mai per testo da leggere | Leggibilità |
| Ogni movimento parte veloce e frena di colpo | È il ritmo di Persona 5 |
| Contorno osso attorno ai personaggi | Li stacca da qualunque sfondo, come adesivi |
| Modalità calma nelle opzioni | Riduce lampi e scosse |

I personaggi sono figure 3D disegnate a inchiostro: ombre piatte, retino, contorno variabile. Animazioni a pose chiave, con scatto e frenata.

**Il contrasto voluto:** la grafica è quella di una rivista gridata, il mondo è dark fantasy. Niente battute, niente comicità. Il lettering grida, le persone parlano piano.

## Regole dei livelli

- Ogni pianta è disegnata a mano (sei più quella del boss), poi specchiata e vestita con temi diversi.
- L'uscita non è mai vicina all'ingresso e i nemici stanno sul percorso, non in fondo.
- Regola fissa: **ciò che sta in piedi blocca, ciò che è a terra è solo decorazione.**

## La Rotativa

La leva si trascina in giù in qualunque punto dello schermo e conserva la corsa già fatta. La macchina parte e il colore della carta tradisce la rarità: blu, viola, oro. Con un 5★ parte viola, si inceppa, resta al buio per due battiti e riparte dorata. Poi la pagina con il nome cancellato si strappa da dentro.
