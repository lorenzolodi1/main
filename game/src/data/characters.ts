import { BLK, BLUE, PUR, RED, TEAL, WHI, YEL } from '../art/cast';
import type { Style } from '../art/anim';

export type Element = 'cinabro' | 'cobalto' | 'zolfo' | 'verderame' | 'porpora' | 'biacca' | 'nerofumo';
export type Role = 'bulino' | 'torchio' | 'glossa' | 'censura' | 'piombo' | 'restauro';
export const ELEMENTS: Record<Element, { name: string; col: string; fx: string; dot?: string; brk: string }> = {
  cinabro: { name: 'Cinabro', col: RED, fx: '#ff4a36', dot: 'Combustione', brk: 'Il bersaglio brucia per 2 turni.' },
  cobalto: { name: 'Cobalto', col: BLUE, fx: '#5a86ff', brk: 'Il bersaglio si congela e perde il turno.' },
  zolfo: { name: 'Zolfo', col: YEL, fx: '#ffd23c', dot: 'Scossa', brk: 'Il bersaglio subisce Scossa per 2 turni.' },
  verderame: { name: 'Verderame', col: TEAL, fx: '#3fe0b8', dot: 'Corrosione', brk: 'Il bersaglio si corrode per 2 turni.' },
  porpora: { name: 'Porpora', col: PUR, fx: '#c06bff', brk: 'Il turno del bersaglio viene ritardato molto.' },
  biacca: { name: 'Biacca', col: WHI, fx: '#fff3d6', brk: 'La difesa del bersaglio crolla.' },
  nerofumo: { name: 'Nerofumo', col: BLK, fx: '#7d6a9c', dot: 'Oblio', brk: 'Il bersaglio subisce Oblio per 2 turni.' },
};
export const ROLES: Record<Role, { name: string; desc: string }> = {
  bulino: { name: 'Bulino', desc: 'Danno su bersaglio singolo' }, torchio: { name: 'Torchio', desc: 'Danno ad area' }, glossa: { name: 'Glossa', desc: 'Potenzia la squadra' },
  censura: { name: 'Censura', desc: 'Indebolisce i nemici' }, piombo: { name: 'Piombo', desc: 'Protegge e provoca' }, restauro: { name: 'Restauro', desc: 'Cura' },
};

export type Eff =
  | { k: 'shield' | 'heal' | 'energy' | 'advance'; v: number; on: 'self' | 'ally' | 'team' }
  | { k: 'atk' | 'spd' | 'crit' | 'dmg' | 'def'; v: number; turns: number; on: 'self' | 'ally' | 'team' | 'foe' }
  | { k: 'vuln' | 'dot' | 'delay' | 'freeze'; v: number; turns: number; on: 'foe'; chance?: number }
  | { k: 'taunt'; v: number; turns: number; on: 'self' } | { k: 'sp'; v: number; on: 'team' } | { k: 'cleanse'; v: number; on: 'team' };
export type Target = 'foe' | 'blast' | 'foes' | 'ally' | 'team' | 'self';
export interface Move { name: string; desc: string; target: Target; mult: number; side?: number; hits?: number; tough: number; anim: Style; eff?: Eff[]; heal?: number }
export type PassiveK = 'grit' | 'analysis' | 'counter' | 'breakFollow' | 'lastPage' | 'execute' | 'dotHunter' | 'encore' | 'reprint' | 'spGen' | 'drain' | 'gravedigger' | 'opening' | 'verse' | 'suture';
export interface CharData {
  id: string; name: string; title: string; g: 'M' | 'F'; stars: 4 | 5; el: Element; role: Role; age: number;
  base: { hp: number; atk: number; def: number; spd: number; crit: number }; energy: number;
  basic: Move; skill: Move; ult: Move; passive: { k: PassiveK; v: number; name: string; desc: string };
  quote: string; bio: string; price: string; sources: string;
}
const B = (hp: number, atk: number, def: number, spd: number, crit = 0.05) => ({ hp, atk, def, spd, crit });

export const CHARS: CharData[] = [
  { id: 'rigo', name: 'Rigo', title: 'Il Mai Nato', g: 'M', stars: 5, el: 'cinabro', role: 'bulino', age: 17, base: B(168, 31, 20, 102, 0.1), energy: 100,
    basic: { name: 'Prima Stesura', desc: 'Colpisce un nemico: %m dell\'attacco.', target: 'foe', mult: 1, tough: 10, anim: 'slash' },
    skill: { name: 'Sottolineatura', desc: 'Fendente pesante: %m al bersaglio, %s ai nemici accanto.', target: 'blast', mult: 2.1, side: 0.8, tough: 20, anim: 'smash' },
    ult: { name: 'Il Mio Nome È', desc: 'Scrive il proprio nome nel nemico: %m, poi guadagna +25% attacco per 2 turni.', target: 'foe', mult: 4.2, hits: 3, tough: 30, anim: 'slash', eff: [{ k: 'atk', v: 0.25, turns: 2, on: 'self' }] },
    passive: { k: 'grit', v: 0.5, name: 'Testardo', desc: 'Meno PV ha, più fa male: fino a +50% danni.' },
    quote: 'Se nessuno si ricorda di me, vorrà dire che lo scriverò più grande.', bio: 'Cancellato il giorno in cui è nato. Nessun registro, nessun compleanno, nessuno che si volti quando lo chiamano. Eppure ogni mattina è ancora lì, e non sa perché.', price: 'Ogni Firma gli costa il ricordo di una persona che ha appena conosciuto.', sources: 'Naruto (fame di riconoscimento) × Attack on Titan (rabbia contro il recinto) × Fullmetal Alchemist (il prezzo inciso nel corpo)' },
  { id: 'alda', name: 'Alda', title: 'L\'Apprendista Ladra', g: 'F', stars: 5, el: 'cobalto', role: 'censura', age: 18, base: B(142, 27, 18, 106), energy: 110,
    basic: { name: 'Nota a Margine', desc: 'Stoccata di piuma: %m.', target: 'foe', mult: 1, tough: 10, anim: 'thrust' },
    skill: { name: 'Errata Corrige', desc: '%m e difesa del bersaglio −30% per 2 turni.', target: 'foe', mult: 1.5, tough: 20, anim: 'thrust', eff: [{ k: 'def', v: -0.3, turns: 2, on: 'foe' }] },
    ult: { name: 'Indice dei Nomi', desc: '%m a tutti. I nemici subiscono +20% danni per 2 turni e possono congelarsi (50%).', target: 'foes', mult: 1.9, tough: 20, anim: 'cast', eff: [{ k: 'vuln', v: 0.2, turns: 2, on: 'foe' }, { k: 'freeze', v: 1, turns: 1, on: 'foe', chance: 0.5 }] },
    passive: { k: 'analysis', v: 0.15, name: 'Rilettura', desc: 'La squadra infligge +15% danni ai nemici indeboliti.' },
    quote: 'Ho letto la pagina di domani. Il primo nome è il mio.', bio: 'La migliore allieva della Redazione, finché non ha aperto l\'Indice e ha capito cosa stava correggendo. L\'ha rubato la notte stessa.', price: 'Più conosce la verità, meno prova qualcosa. Tiene un diario di come dovrebbe sentirsi.', sources: 'Death Note (il libro dei nomi, capovolto) × Attack on Titan (la verità come tradimento) × Evangelion (il distacco come armatura)' },
  { id: 'bodo', name: 'Bodo', title: 'Lo Scudo di Piombo', g: 'M', stars: 5, el: 'verderame', role: 'piombo', age: 24, base: B(236, 22, 30, 95), energy: 120,
    basic: { name: 'Battuta', desc: 'Colpo di scudo: %m.', target: 'foe', mult: 0.9, tough: 10, anim: 'punch' },
    skill: { name: 'Gabbia Tipografica', desc: 'Scudo a tutta la squadra pari al 18% dei suoi PV massimi e provoca i nemici per 1 turno.', target: 'team', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'shield', v: 0.18, on: 'team' }, { k: 'taunt', v: 1, turns: 1, on: 'self' }] },
    ult: { name: 'Forma Piena', desc: '%m a tutti e cura la squadra del 16% dei suoi PV massimi.', target: 'foes', mult: 1.3, tough: 20, anim: 'smash', eff: [{ k: 'heal', v: 0.16, on: 'team' }] },
    passive: { k: 'counter', v: 0.9, name: 'Contropeso', desc: 'Quando viene colpito, può rispondere (60%) con il 90% dell\'attacco.' },
    quote: 'So di aver avuto un fratello. So quanto pesava in braccio. Il nome no.', bio: 'Tipografo, cuoco, falegname. Ha dato alla Rotativa il ricordo di suo fratello per avere la forza di proteggere gli altri. Non se n\'è mai pentito, e questo lo spaventa.', price: 'Ha già pagato tutto in una volta.', sources: 'Fullmetal Alchemist (scambio equivalente, fratelli) × One Piece (chi regge il colpo per tutti) × Jujutsu Kaisen (il voto che ti limita e ti rende forte)' },
  { id: 'caslon', name: 'Caslon', title: 'Il Proto Dimesso', g: 'M', stars: 5, el: 'nerofumo', role: 'bulino', age: 34, base: B(158, 34, 19, 104, 0.12), energy: 120,
    basic: { name: 'Riga Nera', desc: 'Affondo d\'ombrello: %m.', target: 'foe', mult: 1, tough: 10, anim: 'thrust' },
    skill: { name: 'Omissis', desc: '%m. Applica Oblio per 2 turni.', target: 'foe', mult: 2.2, tough: 20, anim: 'thrust', eff: [{ k: 'dot', v: 0.5, turns: 2, on: 'foe' }] },
    ult: { name: 'Pagina Strappata', desc: '%m e ritarda il bersaglio del 30%.', target: 'foe', mult: 4.6, hits: 2, tough: 30, anim: 'slash', eff: [{ k: 'delay', v: 0.3, turns: 1, on: 'foe' }] },
    passive: { k: 'breakFollow', v: 1.5, name: 'Lezione Privata', desc: 'Quando un nemico va in Rottura, Caslon lo colpisce subito per il 150%.' },
    quote: 'Regola uno: non affezionarti ai personaggi. Regola due: ho mentito.', bio: 'Era uno dei Sette Proti. Ha corretto diecimila nomi con la stessa calma con cui oggi beve caffè freddo. L\'occhio bendato è quello con cui li leggeva.', price: 'L\'occhio bendato vede ancora tutti quelli che ha cancellato.', sources: 'Jujutsu Kaisen (il maestro troppo forte) × Naruto (l\'occhio e la colpa) × Attack on Titan (il soldato che conta i morti)' },
  { id: 'sibilla', name: 'Sibilla', title: 'La Settima Bozza', g: 'F', stars: 5, el: 'porpora', role: 'glossa', age: 21, base: B(150, 26, 20, 108), energy: 130,
    basic: { name: 'Presagio', desc: '%m.', target: 'foe', mult: 0.9, tough: 10, anim: 'cast' },
    skill: { name: 'Anticipazione', desc: 'Un alleato agisce subito e infligge +30% danni per 2 turni.', target: 'ally', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'advance', v: 1, on: 'ally' }, { k: 'dmg', v: 0.3, turns: 2, on: 'ally' }] },
    ult: { name: 'Finale Alternativo', desc: 'Squadra: +30% attacco e +15% critico per 3 turni, recupera 1 Punto Firma.', target: 'team', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'atk', v: 0.3, turns: 3, on: 'team' }, { k: 'crit', v: 0.15, turns: 3, on: 'team' }, { k: 'sp', v: 1, on: 'team' }] },
    passive: { k: 'lastPage', v: 0.3, name: 'Non È Così Che Finisce', desc: 'Una volta per battaglia salva un alleato dal KO e lo riporta al 30% dei PV.' },
    quote: 'Questa scena l\'ho già vista sei volte. Tu muori sempre a pagina nove.', bio: 'Ricorda le sei versioni precedenti di Colophon, quelle che il Correttore ha buttato. In tutte ha fallito. Continua a sorridere perché nella settima c\'è un errore nuovo: Rigo.', price: 'Dimentica il presente man mano che ricorda le altre bozze.', sources: 'Madoka Magica (il ciclo per salvare qualcuno) × Steins;Gate (il peso di ricordare da soli) × Attack on Titan (chi conosce già la fine)' },
  { id: 'ottavia', name: 'Ottavia', title: 'La Mano che Taglia', g: 'F', stars: 5, el: 'biacca', role: 'torchio', age: 22, base: B(154, 33, 19, 101, 0.1), energy: 120,
    basic: { name: 'Rifilo', desc: '%m.', target: 'foe', mult: 1, tough: 10, anim: 'slash' },
    skill: { name: 'Taglio al Vivo', desc: '%m a tutti i nemici.', target: 'foes', mult: 1.25, tough: 10, anim: 'slash' },
    ult: { name: 'Sentenza Bianca', desc: '%m a tutti, difesa −25% per 2 turni.', target: 'foes', mult: 2.8, hits: 2, tough: 20, anim: 'smash', eff: [{ k: 'def', v: -0.25, turns: 2, on: 'foe' }] },
    passive: { k: 'execute', v: 0.35, name: 'Esecuzione', desc: '+35% danni ai nemici sotto metà PV.' },
    quote: 'Mi hanno insegnato a non leggere i nomi. Ho iniziato da uno solo.', bio: 'Carnefice della Redazione, cresciuta per non fare domande. Un giorno ha letto ad alta voce il nome che stava per tagliare. Era quello di sua madre.', price: 'Ogni notte trascrive a memoria i nomi che ha tagliato. Ne mancano sempre due.', sources: 'Attack on Titan (il soldato perfetto e la fedeltà) × Evangelion (figlia di un\'istituzione) × Naruto (l\'arma che scopre di essere una persona)' },
  { id: 'moro', name: 'Moro', title: 'Il Detective dell\'Assente', g: 'M', stars: 5, el: 'cinabro', role: 'torchio', age: 38, base: B(170, 30, 22, 98), energy: 110,
    basic: { name: 'Timbro', desc: '%m.', target: 'foe', mult: 1, tough: 10, anim: 'smash' },
    skill: { name: 'Capo d\'Accusa', desc: '%m, %s accanto. Applica Combustione per 3 turni.', target: 'blast', mult: 1.5, side: 0.6, tough: 20, anim: 'smash', eff: [{ k: 'dot', v: 0.55, turns: 3, on: 'foe' }] },
    ult: { name: 'REO', desc: '%m a tutti e Combustione forte per 2 turni.', target: 'foes', mult: 1.8, tough: 20, anim: 'smash', eff: [{ k: 'dot', v: 0.9, turns: 2, on: 'foe' }] },
    passive: { k: 'dotHunter', v: 0.3, name: 'Fiuto', desc: '+30% danni ai nemici che bruciano.' },
    quote: 'Una sedia vuota a tavola è un indizio. Ne ho contate quarantamila.', bio: 'Indaga su persone di cui nessuno denuncia la scomparsa, perché nessuno le ricorda. Il suo metodo: cercare i vuoti. Un cappotto in più, un letto troppo grande.', price: 'Ha archiviato il caso della propria moglie. Non sa di averne avuta una.', sources: 'Death Note (il duello d\'intelletto e la giustizia ossessiva) × Fullmetal Alchemist (l\'indagine sullo Stato) × One Piece (la giustizia che dubita)' },
  { id: 'zefiro', name: 'Zefiro', title: 'Il Postino dei Perduti', g: 'M', stars: 5, el: 'verderame', role: 'bulino', age: 20, base: B(146, 31, 17, 116, 0.12), energy: 100,
    basic: { name: 'Recapito', desc: '%m.', target: 'foe', mult: 1, tough: 10, anim: 'thrust' },
    skill: { name: 'Posta Celere', desc: '%m e +20% velocità per 2 turni.', target: 'foe', mult: 1.9, tough: 20, anim: 'thrust', eff: [{ k: 'spd', v: 0.2, turns: 2, on: 'self' }] },
    ult: { name: 'Vento di Quarta', desc: '%m, %s accanto.', target: 'blast', mult: 3.4, side: 1.5, hits: 3, tough: 30, anim: 'slash' },
    passive: { k: 'encore', v: 1, name: 'Ancora una Consegna', desc: 'Se sconfigge un nemico agisce di nuovo subito.' },
    quote: 'Oltre la Rilegatura c\'è il mare. Non l\'ho visto. Ma qualcuno mi ha scritto da lì.', bio: 'Consegna lettere a gente che non esiste più, e a volte riceve risposta. Raccoglie una ciurma per superare la Rilegatura, il muro curvo che chiude il cielo di Colophon.', price: 'Ogni volta che vola dimentica la strada di casa.', sources: 'One Piece (la libertà e il mare) × Attack on Titan (cosa c\'è oltre il muro) × Hunter×Hunter (l\'avventura come eredità di un padre)' },
  { id: 'echo', name: 'Echo', title: 'Ristampa 02', g: 'F', stars: 5, el: 'cobalto', role: 'censura', age: 19, base: B(148, 30, 19, 107), energy: 110,
    basic: { name: 'Carattere Mobile', desc: '%m.', target: 'foe', mult: 1, tough: 10, anim: 'cast' },
    skill: { name: 'Copia Conforme', desc: '%m, velocità del bersaglio −20% per 2 turni.', target: 'foe', mult: 1.8, tough: 20, anim: 'cast', eff: [{ k: 'spd', v: -0.2, turns: 2, on: 'foe' }] },
    ult: { name: 'Tiratura Illimitata', desc: '%m a tutti, congela (70%).', target: 'foes', mult: 2.1, hits: 4, tough: 20, anim: 'cast', eff: [{ k: 'freeze', v: 1, turns: 1, on: 'foe', chance: 0.7 }] },
    passive: { k: 'reprint', v: 0.8, name: 'Bis', desc: 'Dopo l\'abilità di un alleato può (40%) ripetere un colpo da 80%.' },
    quote: 'La prima Echo amava le pesche. Io sto ancora decidendo.', bio: 'Stampata per sostituire una ragazza cancellata per sbaglio. Ha tutti i suoi ricordi e nessuno dei suoi diritti. La famiglia la chiama col nome dell\'altra.', price: 'Se la matrice originale viene ritrovata, una delle due dovrà svanire.', sources: 'Evangelion (la copia che cerca un\'anima) × Fullmetal Alchemist (sono ancora io senza il mio corpo?) × Naruto (nata come contenitore)' },
  { id: 'tito', name: 'Tito', title: 'Il Meccanico della Rotativa', g: 'M', stars: 4, el: 'zolfo', role: 'glossa', age: 12, base: B(136, 24, 18, 105), energy: 100,
    basic: { name: 'Chiave Inglese', desc: '%m.', target: 'foe', mult: 1, tough: 10, anim: 'slash' },
    skill: { name: 'Olio e Preghiere', desc: 'Un alleato guadagna 20 energia e +20% attacco per 2 turni.', target: 'ally', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'energy', v: 20, on: 'ally' }, { k: 'atk', v: 0.2, turns: 2, on: 'ally' }] },
    ult: { name: 'Sovraccarico', desc: '%m a tutti e recupera 2 Punti Firma.', target: 'foes', mult: 1.4, tough: 20, anim: 'smash', eff: [{ k: 'sp', v: 2, on: 'team' }] },
    passive: { k: 'spGen', v: 3, name: 'Moto Perpetuo', desc: 'Ogni 3 attacchi base della squadra recupera 1 Punto Firma extra.' },
    quote: 'Non è rotta. È solo offesa. Ora ci parlo io.', bio: 'È l\'unico che capisce la Rotativa. Dice che lei gli risponde. Nessuno ha il coraggio di chiedergli cosa dice.', price: 'La Rotativa gli ha chiesto una cosa sola in cambio: non crescere.', sources: 'Hunter×Hunter (il prodigio che non misura il rischio) × Fullmetal Alchemist (l\'officina come famiglia) × Evangelion (il bambino e la macchina)' },
  { id: 'brusca', name: 'Brusca', title: 'Il Pugno della Mensa', g: 'F', stars: 4, el: 'cinabro', role: 'bulino', age: 23, base: B(172, 28, 21, 103, 0.08), energy: 100,
    basic: { name: 'Uno-Due', desc: '%m.', target: 'foe', mult: 1, hits: 2, tough: 10, anim: 'punch' },
    skill: { name: 'Rullo Compressore', desc: '%m.', target: 'foe', mult: 2, hits: 3, tough: 20, anim: 'punch' },
    ult: { name: 'Piatto del Giorno', desc: '%m e si cura del 20%.', target: 'foe', mult: 3.6, hits: 4, tough: 30, anim: 'punch', eff: [{ k: 'heal', v: 0.2, on: 'self' }] },
    passive: { k: 'drain', v: 0.12, name: 'Appetito', desc: 'Recupera il 12% dei danni che infligge.' },
    quote: 'Prima mangi. Poi mi racconti chi devo picchiare.', bio: 'Gestisce la mensa clandestina: nessuno si siede senza dire il proprio nome ad alta voce. È così che la gente resta. Tira pugni con i rulli inchiostratori.', price: 'Non sente più i sapori. Non l\'ha detto a nessuno.', sources: 'One Piece (nessuno resta affamato) × Naruto (la forza come cura) × Jujutsu Kaisen (il corpo contro la maledizione)' },
  { id: 'lazzaro', name: 'Lazzaro', title: 'Il Becchino Ottimista', g: 'M', stars: 4, el: 'nerofumo', role: 'piombo', age: 41, base: B(210, 23, 26, 94), energy: 110,
    basic: { name: 'Una Palata', desc: '%m.', target: 'foe', mult: 0.95, tough: 10, anim: 'smash' },
    skill: { name: 'Qui Giace', desc: '%m. Scudo su di sé pari al 25% dei PV massimi e provoca per 2 turni.', target: 'foe', mult: 1, tough: 10, anim: 'smash', eff: [{ k: 'shield', v: 0.25, on: 'self' }, { k: 'taunt', v: 1, turns: 2, on: 'self' }] },
    ult: { name: 'Riesumazione', desc: '%m a tutti, applica Oblio per 2 turni.', target: 'foes', mult: 1.5, tough: 20, anim: 'smash', eff: [{ k: 'dot', v: 0.6, turns: 2, on: 'foe' }] },
    passive: { k: 'gravedigger', v: 25, name: 'Clientela', desc: 'Quando cade un nemico guadagna 25 energia.' },
    quote: 'Ottocento lapidi senza nome, e tutte mi salutano. Lavoro d\'oro.', bio: 'Scava tombe per chi non lascia corpo. È già morto una volta: l\'hanno cancellato e lui, per ripicca, è tornato a lavorare il lunedì.', price: 'Può restare finché qualcuno ride alle sue battute.', sources: 'One Piece (l\'allegria di chi ha già perso tutto) × Death Note (la morte che si annoia) × Jujutsu Kaisen (i morti che non se ne vanno)' },
  { id: 'gemma', name: 'Gemma', title: 'Voce Pirata', g: 'F', stars: 4, el: 'zolfo', role: 'glossa', age: 20, base: B(144, 25, 18, 109), energy: 110,
    basic: { name: 'Feedback', desc: '%m.', target: 'foe', mult: 1, tough: 10, anim: 'cast' },
    skill: { name: 'In Onda', desc: 'Squadra: +18% attacco e +10% velocità per 2 turni.', target: 'team', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'atk', v: 0.18, turns: 2, on: 'team' }, { k: 'spd', v: 0.1, turns: 2, on: 'team' }] },
    ult: { name: 'Ritornello', desc: '%m a tutti. Tutta la squadra avanza del 25%.', target: 'foes', mult: 1.6, tough: 20, anim: 'cast', eff: [{ k: 'advance', v: 0.25, on: 'team' }] },
    passive: { k: 'opening', v: 20, name: 'Sigla', desc: 'All\'inizio della battaglia la squadra parte con 20 energia.' },
    quote: 'Buonanotte Colophon! Stasera leggiamo centododici nomi. Alzate il volume.', bio: 'Ogni notte, dopo l\'Ora Bianca, legge alla radio i nomi appena cancellati. Finché qualcuno li canticchia, non spariscono del tutto.', price: 'Più nomi porta nella voce, meno riconosce la propria.', sources: 'Attack on Titan (dire la verità a chi non vuole sentirla) × One Piece (la canzone che lega) × Madoka Magica (il desiderio che consuma)' },
  { id: 'orfeo', name: 'Orfeo', title: 'Il Verso Zoppo', g: 'M', stars: 4, el: 'porpora', role: 'bulino', age: 26, base: B(140, 30, 17, 107, 0.15), energy: 100,
    basic: { name: 'Endecasillabo', desc: '%m.', target: 'foe', mult: 1, tough: 10, anim: 'thrust' },
    skill: { name: 'Enjambement', desc: '%m. +15% critico per 3 turni.', target: 'foe', mult: 1.9, hits: 2, tough: 20, anim: 'thrust', eff: [{ k: 'crit', v: 0.15, turns: 3, on: 'self' }] },
    ult: { name: 'Chiusa', desc: '%m.', target: 'foe', mult: 4, hits: 5, tough: 30, anim: 'thrust' },
    passive: { k: 'verse', v: 0.25, name: 'Metrica', desc: 'I colpi critici infliggono +25% danni.' },
    quote: 'Morirei per lei. Se solo ricordassi chi fosse.', bio: 'Scrive poesie d\'amore a una donna cancellata. Duella con chiunque osi dire che non è mai esistita. Potrebbe avere torto.', price: 'Ogni verso perfetto gli toglie un dettaglio del suo volto.', sources: 'Jujutsu Kaisen (l\'amore è la maledizione più storta) × Death Note (la vanità dell\'intelligenza) × Naruto (l\'arte come guerra)' },
  { id: 'numa', name: 'Numa', title: 'Il Restauratore', g: 'M', stars: 4, el: 'biacca', role: 'restauro', age: 31, base: B(158, 25, 20, 99), energy: 110,
    basic: { name: 'Punto Metallico', desc: '%m.', target: 'foe', mult: 0.9, tough: 10, anim: 'thrust' },
    skill: { name: 'Sutura', desc: 'Cura un alleato del 30% dei PV massimi di Numa più il 60% del suo attacco.', target: 'ally', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'heal', v: 0.3, on: 'ally' }], heal: 0.6 },
    ult: { name: 'Legatura Nuova', desc: 'Cura tutta la squadra (28% dei suoi PV) e rimuove gli effetti negativi.', target: 'team', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'heal', v: 0.28, on: 'team' }, { k: 'cleanse', v: 1, on: 'team' }] },
    passive: { k: 'suture', v: 0.06, name: 'Filo Rosso', desc: 'A fine turno cura del 6% l\'alleato più ferito.' },
    quote: 'Le persone si strappano sempre lungo la stessa piega.', bio: 'Ricuce la gente che il Margine ha sbiadito, con lo stesso filo con cui si restaurano i libri. Ha lavorato per la Redazione: sa esattamente dove tagliano.', price: 'Per ogni persona che ricuce, una cicatrice identica compare su di lui.', sources: 'Fullmetal Alchemist (la medicina e la colpa di guerra) × Jujutsu Kaisen (la cura come tecnica rovesciata) × Evangelion (chi rimanda i bambini in battaglia)' },
];
export const CHAR: Record<string, CharData> = Object.fromEntries(CHARS.map(c => [c.id, c]));
export const pct = (v: number) => Math.round(v * 100) + '%';
export const moveDesc = (m: Move) => m.desc.replace(/^%m/, `Infligge il ${pct(m.mult)} dell'attacco`).replace('%m', pct(m.mult)).replace('%s', pct(m.side ?? 0));
