# Il mondo

**In una frase.** A Colophon ogni notte c'è un'ora in più, l'Ora Bianca, e chi viene corretto in quell'ora non è mai esistito. Rigo è stato cancellato il giorno in cui è nato, ma ogni mattina è ancora lì.

## Le parole del mondo

| Termine | Significato |
|---|---|
| Colophon | La città. È la settima bozza di un libro che qualcuno continua a riscrivere |
| Ora Bianca | L'ora che nessun orologio segna. Il colore se ne va e i nomi si staccano |
| Correttore | Chi riscrive la città per togliere gli errori. Crede di farlo per bene |
| Sette Proti | I suoi capireparto. Minio, il Primo, è il boss del Capitolo I |
| Refusi | Quello che resta delle persone cancellate male: i nemici |
| Margine | Lo spazio bianco attorno alla città, dove si scende in spedizione |
| Rotativa | La macchina che ristampa le persone: il gacha ha una ragione narrativa |
| Firma | Scrivere il proprio nome addosso a qualcuno: la mossa finale |

## I temi

1. **Il nome.** Esisti perché qualcuno ti chiama.
2. **Il prezzo.** Ogni potere toglie un ricordo, un gusto, un volto. Ogni personaggio ha il suo.
3. **L'errore.** Il Correttore vuole una città senza sbagli. I protagonisti sono gli sbagli.

## Come sono state mescolate le fonti

Hai scritto «10 anime» ma ne hai nominati cinque più «altri due»: ho usato sette fonti principali e qualche tocco di altre tre.

| Elemento | Fonti mescolate |
|---|---|
| L'Indice dei nomi | Death Note (il quaderno), rovesciato: chi lo ruba lo usa per ricordare × Fullmetal Alchemist (lo scambio equivalente) |
| La Rilegatura, il muro curvo del cielo | Attack on Titan (il recinto e la verità oltre) × One Piece (il mare come promessa) |
| L'Ora Bianca | Evangelion (l'apocalisse quotidiana e burocratica) × Jujutsu Kaisen (la maledizione come residuo umano) |
| La Firma | Jujutsu Kaisen (il voto che rende forti) × Naruto (gridare chi si è) |
| Le sei bozze precedenti | Steins;Gate × Madoka Magica (il ciclo ricordato da una persona sola) |
| Il Correttore | Death Note (la giustizia che degenera) × Fullmetal Alchemist (chi vuole diventare perfetto) |

Nessun nome, luogo, disegno o battuta viene da quelle opere: si mescolano archetipi e domande morali. Le fonti di ciascun personaggio sono in [personaggi.md](personaggi.md).

## Quello che il giocatore vede

- **Apertura.** Nove quadri animati, prima di qualunque dialogo: il minuto che nessun orologio segna, gli uomini in guanti bianchi, il neonato di quattro minuti.
- **Prologo e Capitolo I, giocabili.** Rigo incontra Alda durante l'Ora Bianca. Bodo e Caslon li accolgono nel vicolo. Prima discesa, poi Minio, il Primo Lettore.
- **15 Supplementi**, uno per personaggio, nei primi 30 giorni di calendario.
- **Capitolo II, solo anteprima.** Il Secondo Lettore non cancella i nomi: li scambia.

## Quello che il giocatore può scoprire (spoiler)

La storia principale funziona senza nulla di tutto questo.

**La verità.** Al numero 7 di Mill Lane, alle 3:07, un incendio ha ucciso quindici persone. L'ha causato una sigaretta. L'uomo che si è addormentato fumandola faceva il correttore di bozze: è sopravvissuto, è rientrato, ha aperto la porta sbagliata. Il più piccolo dei quindici era suo figlio. Oggi è il Paziente 7 e ogni notte riscrive la città perché quella notte non accada. Colophon è la settima stesura. I quindici personaggi sono i quindici morti, e tornano perché lui non riesce a scriverli via.

| Dove si nasconde | Cosa dice |
|---|---|
| 16 oggetti a terra, 4 nel vicolo e 12 nelle discese | Orologio, scarpina, bottiglie, cartella clinica, giornale di un'altra città |
| Testimonianze ai livelli 4 e 8 di ogni personaggio | Ciò che ricordano senza capirlo |
| Motivi ricorrenti | Fumo, il sette, una scarpa sinistra, orologi fermi, ustioni, nessuno sopporta un fiammifero |
| Trovati tutti e 16 | L'ultima pagina |

## Come si scrivono i dialoghi

Testi in `game/src/data/story.ts` (scene) e `game/src/data/talk.ts` (incontri nel vicolo e soste alla lampada).

- Ogni battuta risponde a quella prima. Chi gioca sa sempre chi parla, di cosa e perché.
- Una parola di questo mondo (Reader, Index, Press, Misprint, Signature) la spiega qualcuno la prima volta che si sente.
- Nel vicolo ogni personaggio ha conversazioni con Rigo (`chat`, una volta sola, in ordine) e frasi complete da sole (`say`). Se guida qualcun altro si usano solo le seconde.
- Alla lampada parlano due personaggi della squadra (`REST`), se ci sono entrambi.
- Voci: Alda precisa e senza contrazioni, Bodo caldo e pratico, Caslon cortese e amaro, Rigo diretto.
