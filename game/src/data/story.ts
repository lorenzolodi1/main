import type { Expr } from '../art/figure';
export type Line = readonly [who: string, expr: Expr, text: string]; // who '' = narratore
export interface Scene { id: string; title?: string; bg: 'white' | 'hub' | 'margin' | 'press' | 'red'; lines: readonly Line[] }
const S = (id: string, bg: Scene['bg'], lines: readonly Line[], title?: string): Scene => ({ id, bg, lines, title });

export const SCENES: Record<string, Scene> = Object.fromEntries([
  S('prologo', 'white', [
    ['', 'neutral', 'A Colophon, ogni notte, c\'è un\'ora che non sta su nessun orologio.'],
    ['', 'neutral', 'La chiamano Ora Bianca. Dura quanto basta per cancellare un nome.'],
    ['', 'neutral', 'Al mattino nessuno piange. Non si può piangere qualcuno che non c\'è mai stato.'],
    ['rigo', 'angry', 'Ehi! Signora! Ci siamo parlati IERI. Le ho portato su la spesa per sei piani!'],
    ['', 'neutral', 'La donna guarda attraverso di lui, come si guarda una finestra.'],
    ['rigo', 'sad', '...Come non detto.'],
    ['rigo', 'smirk', 'Millecentoventi giorni di fila. Sto diventando bravo a presentarmi.'],
    ['', 'neutral', 'Poi le strade diventano bianche. E dalle lettere cadute a terra qualcosa si rialza.'],
    ['rigo', 'shout', 'Ah, bene! Almeno VOI mi vedete!'],
  ], 'Ora Bianca'),
  S('alda_arriva', 'white', [
    ['alda', 'neutral', 'Spalle basse, impugnatura sbagliata. Però sei ancora in piedi.'],
    ['rigo', 'shout', 'Tu mi vedi?!'],
    ['alda', 'neutral', 'Ti leggo. È diverso.'],
    ['alda', 'neutral', 'Questo è l\'Indice. L\'elenco di chi verrà cancellato. L\'ho rubato alla Redazione quaranta minuti fa.'],
    ['alda', 'sad', 'Il primo nome di domani è il mio.'],
    ['rigo', 'neutral', '...E il mio c\'è?'],
    ['alda', 'neutral', 'Diciotto volte. Diciotto cancellature, una sopra l\'altra. Non è mai successo a nessuno.'],
    ['rigo', 'smirk', 'Visto? Sono famoso.'],
    ['alda', 'angry', 'Sei un errore di stampa. Il più interessante che abbia mai visto. Corri.'],
  ], 'La ladra dell\'Indice'),
  S('hub1', 'hub', [
    ['bodo', 'neutral', 'Piano con la porta. È più vecchia di me e meno paziente.'],
    ['alda', 'neutral', 'Bodo. Lui è Rigo. È stato cancellato diciotto volte.'],
    ['bodo', 'smile', 'Diciotto. E hai fame, immagino.'],
    ['rigo', 'hurt', 'Io... Tu sai come mi chiamo?'],
    ['bodo', 'smile', 'Me l\'ha appena detto lei. Funziona così, tra persone.'],
    ['rigo', 'sad', '...'],
    ['bodo', 'neutral', 'Questo è il Vicolo delle Bozze. Qui sotto finisce chi non doveva più esistere. Non è molto, ma ci chiamiamo per nome.'],
    ['alda', 'neutral', 'Parla con Caslon, davanti alla Rotativa. Sa cose che non dovrebbe sapere. E non farti offendere.'],
  ], 'Il Vicolo delle Bozze'),
  S('caslon1', 'press', [
    ['caslon', 'smirk', 'Quindi tu sei il refuso. Ti immaginavo più alto.'],
    ['rigo', 'angry', 'E tu sei quello che non dovrei stare a sentire.'],
    ['caslon', 'neutral', 'Impari in fretta. Questa è la Rotativa. Ha stampato la prima pagina di Colophon e nessuno è mai riuscito a spegnerla.'],
    ['caslon', 'neutral', 'Dalle del piombo e lei ti restituisce qualcuno. Una persona cancellata, per intero: voce, difetti, conti in sospeso.'],
    ['rigo', 'neutral', 'Chi?'],
    ['caslon', 'neutral', 'Non si sceglie. Si gira la ruota e si spera. Come nascere.'],
    ['bodo', 'sad', 'E ha un prezzo. Ogni potere, qui, si paga con un ricordo. Lo chiamiamo Firma.'],
    ['caslon', 'smirk', 'I primi dieci fogli li offro io. Dopo, il piombo te lo vai a prendere nel Margine.'],
  ], 'La Rotativa'),
  S('missione1', 'hub', [
    ['alda', 'neutral', 'Ho decifrato la prima pagina. C\'è un quartiere che non risulta su nessuna mappa: il Distretto Cancellato.'],
    ['alda', 'neutral', 'Lo governa Minio, il Primo Proto. Decora i nomi con l\'oro, poi li fa sparire.'],
    ['rigo', 'angry', 'Andiamo a chiedergli perché.'],
    ['alda', 'neutral', 'Prima ci alleniamo sui suoi scarti. Una spedizione, dentro e fuori. Se incontri una Glossa, prendila: sono appunti di chi è passato prima di noi.'],
    ['bodo', 'neutral', 'Io sto davanti. Voi restate interi.'],
  ], 'Il Distretto Cancellato'),
  S('ritorno1', 'hub', [
    ['rigo', 'smile', 'Lo avete visto? Al terzo colpo il Barrato mi ha guardato. Mi ha RICONOSCIUTO.'],
    ['alda', 'sad', 'Era una persona, Rigo.'],
    ['rigo', 'sad', '...Cosa?'],
    ['alda', 'neutral', 'I Refusi. Sono quello che resta dei nomi. La parte che nessuno ha voluto ricordare.'],
    ['bodo', 'neutral', 'Quando li sconfiggi non muoiono. Smettono di fare male. È il meglio che sappiamo fare, per ora.'],
    ['rigo', 'neutral', 'Allora la prossima volta gli chiedo come si chiamano.'],
    ['alda', 'neutral', '(Lo scrivo nel diario: "Qui dovrei sentirmi commossa.")'],
    ['alda', 'neutral', 'Minio si trova in fondo al Distretto. Quando siete pronti, andiamo a prenderlo.'],
  ], 'Quello che resta'),
  S('preboss', 'red', [
    ['minio', 'neutral', 'Benvenuti. Scusate l\'odore: è vernice fresca. Stavo dorando una bambina di sei anni.'],
    ['rigo', 'shout', 'Ridalle il nome!'],
    ['minio', 'neutral', 'Darle il nome significa darle la febbre, la guerra, il padre che non torna. Il Correttore ha letto la storia di questa città fino in fondo. Finisce male. Sempre.'],
    ['minio', 'neutral', 'Così toglie una riga alla volta. Finché non resterà una storia senza dolore.'],
    ['alda', 'angry', 'Resterà una pagina bianca.'],
    ['minio', 'neutral', 'Esatto. Non è bellissima?'],
    ['rigo', 'angry', 'Io ci ho vissuto, nella pagina bianca. È uno schifo.'],
  ], 'Il Primo Proto'),
  S('postboss', 'red', [
    ['minio', 'hurt', 'Diciotto volte... ti ho cancellato io stesso, con questa mano. E ogni mattina eri di nuovo lì.'],
    ['rigo', 'angry', 'Perché? Chi mi riscrive?'],
    ['minio', 'hurt', 'Conosco quella grafia. L\'ho copiata per trent\'anni. Non te lo immagini?'],
    ['minio', 'hurt', 'È quella del Correttore.'],
    ['alda', 'sad', '...L\'uomo che cancella tutti ogni notte riscrive te?'],
    ['', 'neutral', 'La corona di Minio si spegne. Dalle sue vesti cadono migliaia di fogli. Su ognuno c\'è un nome, scritto in oro, con infinita cura.'],
    ['rigo', 'neutral', 'Bodo. Prendi una cassa. Li portiamo a casa tutti.'],
    ['caslon', 'neutral', '(Quindi il vecchio ha un cuore. O un piano. Non so quale delle due mi spaventi di più.)'],
    ['', 'neutral', 'FINE DEL CAPITOLO I — I sei Proti rimasti hanno appena imparato il nome di Rigo.'],
  ], 'Damnatio memoriae'),
  S('cap2_teaser', 'margin', [
    ['sibilla', 'neutral', 'Pagina nove. Qui, le altre volte, eri già morto.'],
    ['rigo', 'neutral', 'Ci conosciamo?'],
    ['sibilla', 'sad', 'Sei volte. Tu, mai.'],
    ['sibilla', 'neutral', 'Il Secondo Proto non cancella i nomi. Li scambia. Domattina qualcuno, nel Vicolo, risponderà a un nome che non è il suo.'],
    ['alda', 'angry', 'Chi?'],
    ['sibilla', 'sad', 'Quello che vi fidate di più a lasciare davanti alla porta.'],
  ], 'Capitolo II — Anteprima'),

  // ---- storie individuali: escono con il calendario ("Supplementi")
  S('s_brusca', 'hub', [
    ['brusca', 'angry', 'Nome.'], ['rigo', 'neutral', 'Rigo. Me lo chiedi tutti i giorni.'], ['brusca', 'smile', 'E tutti i giorni me lo dici. Vedi che funziona? Mangia.'],
    ['rigo', 'hurt', 'Brusca, questa zuppa è... quanto sale ci hai messo?'], ['brusca', 'neutral', '...Il solito.'], ['rigo', 'neutral', '(Non sta assaggiando. Non assaggia mai.)'],
    ['rigo', 'smile', 'È buonissima. Dammene ancora.'], ['brusca', 'smirk', 'Bugiardo. Torna domani.'],
  ], 'Brusca — Quanto basta'),
  S('s_gemma', 'press', [
    ['gemma', 'smile', 'Tre, due, uno... Buonanotte Colophon! Stasera centododici nomi.'], ['tito', 'neutral', 'Gemma, l\'ago del trasmettitore non si muove. Non ci ascolta nessuno.'],
    ['gemma', 'smile', 'Adele Morin, sarta. Ivo Tasca, detto Tasca. Un bambino che firmava "Io".'], ['tito', 'sad', 'Gemma...'],
    ['gemma', 'sad', 'Lo so che non si muove, Tito. Non si muove da un anno.'], ['gemma', 'neutral', 'Ma se una sera si muove, e io non sono in onda?'], ['', 'neutral', 'Alle quattro e dodici, per un secondo, l\'ago trema.'],
  ], 'Gemma — L\'ago'),
  S('s_lazzaro', 'margin', [
    ['lazzaro', 'smirk', 'Sai qual è il bello delle tombe senza nome? Nessuno si lamenta degli errori di ortografia.'], ['numa', 'neutral', 'Non fa ridere.'], ['lazzaro', 'hurt', 'Ahi. No, davvero, ahi. Guarda qui.'],
    ['', 'neutral', 'La mano di Lazzaro è trasparente fino al polso.'], ['numa', 'shout', 'Da quanto va avanti?!'], ['lazzaro', 'smirk', 'Da stamattina. Tre battute, zero risate. È un pubblico difficile, i morti.'],
    ['numa', 'neutral', '...Un libro entra in un ospedale. "Dottore, ho mal di schiena." "Per forza, è il dorso."'], ['lazzaro', 'smile', 'È la cosa peggiore che abbia mai sentito. Ah! Guarda! Le dita!'],
  ], 'Lazzaro — Pubblico difficile'),
  S('s_tito', 'press', [
    ['tito', 'smile', 'Oggi ha detto "grazie".'], ['bodo', 'neutral', 'La Rotativa?'], ['tito', 'neutral', 'Le ho cambiato il cuscinetto. Nessuno glielo cambiava da sessant\'anni.'],
    ['bodo', 'neutral', 'Tito, i pantaloni ti vanno ancora bene. Te li ho fatti due anni fa.'], ['tito', 'neutral', '...Sono pantaloni fatti bene.'], ['bodo', 'sad', 'Tito.'], ['tito', 'sad', 'Se cresco, non mi parla più. Va bene così. Davvero. Mi passi la chiave da dodici?'],
  ], 'Tito — Chiave da dodici'),
  S('s_orfeo', 'margin', [
    ['orfeo', 'smirk', 'Aveva gli occhi come il mare in ottobre.'], ['moro', 'neutral', 'La settimana scorsa erano castani.'], ['orfeo', 'angry', 'In guardia, signore!'], ['moro', 'neutral', 'Metti via lo spillo. Ho aperto il fascicolo che mi hai chiesto.'],
    ['moro', 'neutral', 'Nel tuo appartamento ci sono due tazze. Una ha il segno del rossetto. L\'altra non l\'hai mai usata.'], ['orfeo', 'hurt', 'Quindi esisteva.'], ['moro', 'sad', 'Quindi qualcuno beveva da solo, a casa tua. Non era il tuo caffè.'], ['orfeo', 'sad', '...Me ne scriva un altro, detective. Uno con un finale migliore.'],
  ], 'Orfeo — Due tazze'),
  S('s_numa', 'hub', [
    ['numa', 'neutral', 'Fermo. Se tremi, la cucitura viene storta.'], ['rigo', 'hurt', 'Hai un taglio. Sul braccio. Uguale al mio.'], ['numa', 'neutral', 'Coincidenza.'], ['rigo', 'angry', 'Numa, ce ne avrai duecento!'],
    ['numa', 'neutral', 'Trecentoundici. Quando lavoravo alla Redazione disegnavo la linea tratteggiata. "Tagliare qui." Trecentoundici volte.'], ['numa', 'smile', 'Sono in pari. Da adesso in poi, lavoro per piacere.'],
  ], 'Numa — Tagliare qui'),
  S('s_moro', 'white', [
    ['moro', 'neutral', 'Caso quarantamila e uno. Appartamento del detective. Due cuscini. Uno solo è consumato.'], ['', 'neutral', 'Moro guarda il cuscino a lungo. Poi il cappotto da donna appeso all\'ingresso.'],
    ['moro', 'neutral', 'Il proprietario non sa spiegare la presenza del cappotto.'], ['moro', 'sad', 'Il proprietario ha chiesto di chiudere il caso.'], ['', 'neutral', 'Sul fascicolo c\'è già un timbro: ARCHIVIATO. La firma è la sua. La data è di sei anni fa.'], ['moro', 'angry', 'Caso riaperto.'],
  ], 'Moro — Quarantamila e uno'),
  S('s_zefiro', 'margin', [
    ['zefiro', 'smile', '"Caro Zefiro, qui l\'acqua è salata. Non ci crederai, ma non ha un bordo." Firmato: papà.'], ['echo', 'neutral', 'Analisi: la carta ha quattro giorni.'], ['zefiro', 'neutral', 'Lui è stato cancellato dodici anni fa.'],
    ['echo', 'neutral', 'Allora le possibilità sono due. O è vivo oltre la Rilegatura.'], ['zefiro', 'neutral', 'O?'], ['echo', 'sad', 'O qualcuno ha imparato la sua grafia per farti volare contro un muro.'], ['zefiro', 'smirk', 'C\'è solo un modo di saperlo. Hai mai visto il mare, Echo?'], ['echo', 'neutral', '...L\'altra sì.'],
  ], 'Zefiro — Senza bordo'),
  S('s_ottavia', 'red', [
    ['ottavia', 'neutral', 'Tilde Ferri. Sante Ferri. Una levatrice, ma il cognome mi sfugge.'], ['caslon', 'neutral', 'Li ripeti ogni notte.'], ['ottavia', 'angry', 'Ne ho tagliati millecento. Ne ricordo millenovantotto. Vattene, Caslon.'],
    ['caslon', 'neutral', 'Uno dei due che mancano lo so io.'], ['ottavia', 'shout', 'E quando pensavi di dirmelo?!'], ['caslon', 'sad', 'Quando avessi smesso di sperare che fosse di qualcun altro.'], ['ottavia', 'hurt', '...Dillo.'], ['caslon', 'sad', 'Ottavia. Ti hanno fatto tagliare il tuo. È per questo che non ricordi com\'eri prima.'],
  ], 'Ottavia — Millenovantotto'),
  S('s_caslon', 'press', [
    ['caslon', 'neutral', 'Vuoi sapere cosa vedo sotto la benda?'], ['rigo', 'neutral', 'Solo se vuoi dirlo.'], ['caslon', 'smirk', 'Una folla. Sono seduti qui, in questo momento. Uno ti sta facendo le corna.'], ['rigo', 'smirk', 'E tu cosa gli dici?'],
    ['caslon', 'neutral', 'Buongiorno. Ogni mattina. Ci metto quattro ore.'], ['rigo', 'neutral', '...Ti porto un altro caffè.'], ['caslon', 'smile', 'Freddo. Tanto quando finisco è freddo comunque.'],
  ], 'Caslon — Quattro ore'),
  S('s_sibilla', 'margin', [
    ['sibilla', 'smile', 'Oh. Hai cambiato la battuta.'], ['alda', 'neutral', 'Quale battuta?'], ['sibilla', 'neutral', 'Nelle altre sei bozze, a questo punto, mi chiedevi: "Come finisce?"'], ['alda', 'neutral', 'E adesso?'],
    ['sibilla', 'smile', 'Adesso mi hai portato una coperta.'], ['alda', 'neutral', 'Avevi freddo. Mi sembrava più urgente.'], ['sibilla', 'sad', '...Pagina nuova. Non so cosa dire. Non mi succede da sei fini del mondo.'],
  ], 'Sibilla — La battuta cambiata'),
  S('s_echo', 'white', [
    ['echo', 'neutral', 'Oggi "mamma" mi ha preparato la torta di pesche.'], ['brusca', 'neutral', 'E com\'era?'], ['echo', 'neutral', 'I miei ricordi dicono: "la preferita". La mia bocca dice: troppo dolce.'], ['brusca', 'smirk', 'E tu cosa dici?'],
    ['echo', 'sad', 'Ho detto: buonissima. Ha pianto di gioia. Ha detto il nome dell\'altra.'], ['brusca', 'neutral', 'Senti, da me il menù lo decide chi mangia. Cosa ti va?'], ['echo', 'neutral', '...Qualcosa di salato.'], ['echo', 'smile', 'Annotazione: prima preferenza originale. Data di oggi.'],
  ], 'Echo — Troppo dolce'),
  S('s_bodo', 'hub', [
    ['bodo', 'neutral', 'Ho trovato una scarpa. Misura trentuno. Era in fondo alla cassa del piombo.'], ['alda', 'neutral', 'Potrebbe essere di tuo fratello.'], ['bodo', 'neutral', 'Potrebbe. La guardo e non sento niente. Ho pagato bene.'],
    ['alda', 'neutral', 'Vuoi che la metta via?'], ['bodo', 'smile', 'No. Mettila vicino alla porta.'], ['bodo', 'neutral', 'Quando torna, avrà freddo ai piedi.'],
  ], 'Bodo — Misura trentuno'),
  S('s_alda', 'press', [
    ['alda', 'neutral', '"Martedì. Rigo ha fatto cadere l\'inchiostro sull\'Indice. Qui dovrei sentirmi furiosa."'], ['rigo', 'hurt', 'Scusa! Scusa, scusa, lo asciugo con la sciarpa...'], ['alda', 'neutral', 'La tua sciarpa è bianca.'], ['rigo', 'smile', 'Era bianca.'],
    ['alda', 'smile', '...'], ['rigo', 'shout', 'Hai RISO.'], ['alda', 'neutral', 'Non ho riso.'], ['alda', 'smile', '"Martedì. Correzione: non ho dovuto chiedermi cosa sentire."'],
  ], 'Alda — Correzione'),
  S('s_rigo', 'white', [
    ['rigo', 'neutral', 'Giorno millecentocinquanta. La signora del sesto piano. Spesa: patate, sapone, giornale.'], ['rigo', 'smile', 'Buongiorno! Sono Rigo, le porto su le borse.'], ['', 'neutral', 'La donna lo guarda. Attraverso, come sempre. Poi qualcosa, negli occhi, inciampa.'],
    ['', 'neutral', '"...Rigo. Che nome strano. Mi pare di averlo già sentito."'], ['rigo', 'hurt', '...'], ['rigo', 'smile', 'Ha una buona memoria, signora. Davvero buona.'],
  ], 'Rigo — Sesto piano'),
].map(s => [s.id, s]));

/** NPC pacifici del Vicolo: piccole chicche di lore, cambiano con i progressi. */
export interface Npc { id: string; name: string; fig: string; role?: 'shop' | 'atelier' | 'quests'; talk: string[] }
export const NPCS: Npc[] = [
  { id: 'nerina', name: 'Nerina, cartolaia', fig: 'npc_nerina', role: 'shop', talk: ['La carta buona viene dai libri che nessuno finisce. Ne abbiamo tantissima.', 'Accetto Carta, non promesse. Le promesse sbiadiscono.'] },
  { id: 'tullio', name: 'Tullio, sarto cieco', fig: 'npc_tullio', role: 'atelier', talk: ['Non vedo i colori. Li ascolto. Il rosso, per esempio, è maleducato.', 'Ogni costume che esce dall\'Atelier è una tiratura unica. Come te.'] },
  { id: 'pia', name: 'Pia, 9 anni', fig: 'npc_pia', talk: ['Io ho DUE nomi. Uno me lo tengo di riserva, così se mi cancellano il primo...', 'Il mio cane si chiamava... si chiamava... aspetta, avevo un cane?', 'Ho disegnato la Rilegatura. È il nero tutto intorno. Il foglio è finito prima.'] },
  { id: 'osvaldo', name: 'Osvaldo, ex guardiano', fig: 'npc_osvaldo', talk: ['Ho fatto la guardia alla Rilegatura per trent\'anni. Vuoi sapere cosa bussa, dall\'altra parte? Educatamente, tra l\'altro.', 'Il muro non è di pietra. È colla. E d\'estate si ammorbidisce.'] },
  { id: 'livia', name: 'Livia, archivista', fig: 'npc_livia', role: 'quests', talk: ['Ti segno io le cose da fare. Se le scrivo, restano.', 'La storia di Colophon ha un buco di cento anni esatti. Nessun incendio, nessuna guerra. Solo pagine più lisce delle altre.'] },
  { id: 'gatto', name: 'Un gatto?', fig: 'npc_gatto', talk: ['Miao. (Sul collare c\'è scritto "Gatto". Qualcuno ha aggiunto a penna: "forse".)', 'Il gatto fissa un punto vuoto accanto a te. Poi si sposta per fargli spazio.'] },
];

/** Diario della storia principale: ogni passo ha un obiettivo e un'azione. */
export interface Step { id: string; goal: string; at?: string; chapter: string }
export const STEPS: Step[] = [
  { id: 'start', goal: 'Sopravvivi all\'Ora Bianca', chapter: 'Prologo' },
  { id: 'meet_bodo', goal: 'Parla con Bodo', at: 'bodo', chapter: 'Cap. I' },
  { id: 'meet_caslon', goal: 'Parla con Caslon davanti alla Rotativa', at: 'caslon', chapter: 'Cap. I' },
  { id: 'first_pull', goal: 'Aziona la Rotativa', at: 'rotativa', chapter: 'Cap. I' },
  { id: 'brief', goal: 'Senti il piano di Alda', at: 'alda', chapter: 'Cap. I' },
  { id: 'run1', goal: 'Completa una spedizione nel Distretto', at: 'portale', chapter: 'Cap. I' },
  { id: 'debrief', goal: 'Torna da Alda', at: 'alda', chapter: 'Cap. I' },
  { id: 'boss', goal: 'Affronta Minio in fondo al Distretto', at: 'portale', chapter: 'Cap. I' },
  { id: 'free', goal: 'Il Capitolo II arriva con il calendario', chapter: 'Intermezzo' },
];

/** Calendario interno: parte dal primo avvio. Contenuti già nel gioco, sbloccati col tempo reale. */
export interface Release { day: number; kind: 'storia' | 'evento' | 'capitolo'; title: string; scene?: string; text?: string; ev?: 'doppio' | 'pigmento'; len?: number }
export const RELEASES: Release[] = [
  { day: 0, kind: 'storia', title: 'Supplemento: Brusca', scene: 's_brusca' }, { day: 1, kind: 'storia', title: 'Supplemento: Rigo', scene: 's_rigo' },
  { day: 2, kind: 'evento', title: 'Doppia tiratura', text: 'Piombini raddoppiati nelle spedizioni.', ev: 'doppio', len: 3 },
  { day: 3, kind: 'storia', title: 'Supplemento: Gemma', scene: 's_gemma' }, { day: 5, kind: 'storia', title: 'Supplemento: Moro', scene: 's_moro' },
  { day: 7, kind: 'evento', title: 'Settimana del Colore', text: 'Pigmento raddoppiato ovunque.', ev: 'pigmento', len: 4 }, { day: 7, kind: 'storia', title: 'Supplemento: Alda', scene: 's_alda' },
  { day: 9, kind: 'storia', title: 'Supplemento: Tito', scene: 's_tito' }, { day: 10, kind: 'storia', title: 'Supplemento: Ottavia', scene: 's_ottavia' }, { day: 12, kind: 'storia', title: 'Supplemento: Lazzaro', scene: 's_lazzaro' },
  { day: 14, kind: 'capitolo', title: 'Capitolo II — Anteprima', scene: 'cap2_teaser' }, { day: 15, kind: 'evento', title: 'Doppia tiratura', text: 'Piombini raddoppiati nelle spedizioni.', ev: 'doppio', len: 3 },
  { day: 17, kind: 'storia', title: 'Supplemento: Zefiro', scene: 's_zefiro' }, { day: 19, kind: 'storia', title: 'Supplemento: Bodo', scene: 's_bodo' }, { day: 20, kind: 'storia', title: 'Supplemento: Caslon', scene: 's_caslon' },
  { day: 22, kind: 'evento', title: 'Settimana del Colore', text: 'Pigmento raddoppiato ovunque.', ev: 'pigmento', len: 4 }, { day: 23, kind: 'storia', title: 'Supplemento: Orfeo', scene: 's_orfeo' }, { day: 25, kind: 'storia', title: 'Supplemento: Numa', scene: 's_numa' },
  { day: 27, kind: 'storia', title: 'Supplemento: Sibilla', scene: 's_sibilla' }, { day: 30, kind: 'storia', title: 'Supplemento: Echo', scene: 's_echo' },
];

/** Glosse: potenziamenti roguelike di una singola spedizione (modello: benedizioni di Universo Simulato). */
export type GlossK = 'atk' | 'hp' | 'crit' | 'spd' | 'brk' | 'ult' | 'heal' | 'shield' | 'dot' | 'sp' | 'first' | 'low';
export interface Gloss { id: string; name: string; k: GlossK; v: number; r: 1 | 2 | 3; text: string; author: string }
export const GLOSSES: Gloss[] = [
  { id: 'g1', name: 'Grassetto', k: 'atk', v: 0.15, r: 1, text: '+15% attacco alla squadra.', author: 'mano ferma' }, { id: 'g2', name: 'Grassetto Nero', k: 'atk', v: 0.3, r: 2, text: '+30% attacco alla squadra.', author: 'mano arrabbiata' },
  { id: 'g3', name: 'Carta Spessa', k: 'hp', v: 0.2, r: 1, text: '+20% PV massimi.', author: 'un rilegatore' }, { id: 'g4', name: 'Punto Esclamativo', k: 'crit', v: 0.12, r: 1, text: '+12% probabilità di critico.', author: 'una bambina' },
  { id: 'g5', name: 'Tre Punti Esclamativi', k: 'crit', v: 0.25, r: 3, text: '+25% probabilità di critico.', author: 'la stessa bambina' }, { id: 'g6', name: 'Corsivo', k: 'spd', v: 0.12, r: 2, text: '+12% velocità alla squadra.', author: 'qualcuno in fuga' },
  { id: 'g7', name: 'Strappo', k: 'brk', v: 0.4, r: 1, text: '+40% danni alla Tenacia dei nemici.', author: 'illeggibile' }, { id: 'g8', name: 'Orecchia', k: 'ult', v: 25, r: 2, text: 'Ogni battaglia inizia con +25 energia.', author: 'un lettore' },
  { id: 'g9', name: 'Segnalibro', k: 'heal', v: 0.15, r: 1, text: 'Dopo ogni battaglia recuperi il 15% dei PV.', author: 'una madre' }, { id: 'g10', name: 'Sovraccoperta', k: 'shield', v: 0.14, r: 2, text: 'Inizi ogni battaglia con uno scudo pari al 14% dei PV.', author: 'un amico' },
  { id: 'g11', name: 'Macchia Viva', k: 'dot', v: 0.5, r: 2, text: '+50% ai danni continui.', author: 'inchiostro rovesciato' }, { id: 'g12', name: 'Penna di Scorta', k: 'sp', v: 2, r: 1, text: 'Inizi ogni battaglia con +2 Punti Firma.', author: 'uno previdente' },
  { id: 'g13', name: 'Prima Riga', k: 'first', v: 0.4, r: 2, text: 'I nemici iniziano ogni battaglia con −40% Tenacia.', author: 'un incipit' }, { id: 'g14', name: 'Ultima Parola', k: 'low', v: 0.45, r: 3, text: 'Sotto metà PV, +45% danni.', author: 'chi non mollava' },
];
