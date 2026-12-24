export const RED = '#d8232a', BLUE = '#2f55d4', YEL = '#e0a51c', TEAL = '#1f8f7c', PUR = '#7a35b8', WHI = '#efe6d2', BLK = '#2a2433';
export type Style = 'slash' | 'thrust' | 'smash' | 'cast' | 'punch';

export type Element = 'cinabro' | 'cobalto' | 'zolfo' | 'verderame' | 'porpora' | 'biacca' | 'nerofumo';
export type Role = 'bulino' | 'torchio' | 'glossa' | 'censura' | 'piombo' | 'restauro';
export const ELEMENTS: Record<Element, { name: string; col: string; fx: string; dot?: string; brk: string }> = {
  cinabro: { name: 'Cinnabar', col: RED, fx: '#ff4a36', dot: 'Burn', brk: 'The target burns for 2 turns.' },
  cobalto: { name: 'Cobalt', col: BLUE, fx: '#5a86ff', brk: 'The target freezes and loses its turn.' },
  zolfo: { name: 'Sulphur', col: YEL, fx: '#ffd23c', dot: 'Shock', brk: 'The target is shocked for 2 turns.' },
  verderame: { name: 'Verdigris', col: TEAL, fx: '#3fe0b8', dot: 'Corrosion', brk: 'The target corrodes for 2 turns.' },
  porpora: { name: 'Tyrian', col: PUR, fx: '#c06bff', brk: 'The target\'s next turn is delayed heavily.' },
  biacca: { name: 'Ceruse', col: WHI, fx: '#fff3d6', brk: 'The target\'s defence collapses.' },
  nerofumo: { name: 'Lampblack', col: BLK, fx: '#7d6a9c', dot: 'Oblivion', brk: 'The target suffers Oblivion for 2 turns.' },
};
export const ROLES: Record<Role, { name: string; desc: string }> = {
  bulino: { name: 'Burin', desc: 'Single-target damage' }, torchio: { name: 'Platen', desc: 'Area damage' }, glossa: { name: 'Gloss', desc: 'Strengthens the team' },
  censura: { name: 'Censor', desc: 'Weakens enemies' }, piombo: { name: 'Lead', desc: 'Protects and taunts' }, restauro: { name: 'Mender', desc: 'Heals' },
};

export type Eff =
  | { k: 'shield' | 'heal' | 'energy' | 'advance'; v: number; on: 'self' | 'ally' | 'team' }
  | { k: 'atk' | 'spd' | 'crit' | 'dmg' | 'def'; v: number; turns: number; on: 'self' | 'ally' | 'team' | 'foe' }
  | { k: 'vuln' | 'dot' | 'delay' | 'freeze'; v: number; turns: number; on: 'foe'; chance?: number }
  | { k: 'taunt'; v: number; turns: number; on: 'self' } | { k: 'sp'; v: number; on: 'team' } | { k: 'cleanse'; v: number; on: 'team' };
export type Target = 'foe' | 'blast' | 'foes' | 'ally' | 'team' | 'self';
export interface Move { name: string; target: Target; mult: number; side?: number; hits?: number; tough: number; anim: Style; eff?: Eff[]; heal?: number }
export type PassiveK = 'grit' | 'analysis' | 'counter' | 'breakFollow' | 'lastPage' | 'execute' | 'dotHunter' | 'encore' | 'reprint' | 'spGen' | 'drain' | 'gravedigger' | 'opening' | 'verse' | 'suture';
export interface CharData {
  id: string; name: string; title: string; g: 'M' | 'F'; stars: 4 | 5; el: Element; role: Role; age: number;
  base: { hp: number; atk: number; def: number; spd: number; crit: number }; energy: number;
  basic: Move; skill: Move; ult: Move; passive: { k: PassiveK; v: number; name: string; desc: string };
  quote: string; bio: string; price: string; sources: string;
}
const B = (hp: number, atk: number, def: number, spd: number, crit = 0.05) => ({ hp, atk, def, spd, crit });

export const CHARS: CharData[] = [
  { id: 'rigo', name: 'Rigo', title: 'The Stillborn Name', g: 'M', stars: 5, el: 'cinabro', role: 'bulino', age: 19, base: B(168, 31, 20, 102, 0.1), energy: 100,
    basic: { name: 'First Draft', target: 'foe', mult: 1, tough: 10, anim: 'slash' },
    skill: { name: 'Underscore', target: 'blast', mult: 2.1, side: 0.8, tough: 20, anim: 'smash' },
    ult: { name: 'My Name Is', target: 'foe', mult: 4.2, hits: 3, tough: 30, anim: 'slash', eff: [{ k: 'atk', v: 0.25, turns: 2, on: 'self' }] },
    passive: { k: 'grit', v: 0.5, name: 'Refusal', desc: 'The lower his HP, the harder he hits: up to +50% damage.' },
    quote: 'You have killed me seven thousand times. Say it properly.',
    bio: 'Struck out four minutes after he was born, and every night since. No record, no birthday, no one who turns around. He keeps count of the mornings on the inside of his coat.',
    price: 'Every Signature takes someone he has just met.', sources: 'Naruto (a child nobody will look at) × Attack on Titan (rage against the enclosure) × Fullmetal Alchemist (the price written into the body)' },
  { id: 'alda', name: 'Alda', title: 'Thief of the Index', g: 'F', stars: 5, el: 'cobalto', role: 'censura', age: 19, base: B(142, 27, 18, 106), energy: 110,
    basic: { name: 'Marginalia', target: 'foe', mult: 1, tough: 10, anim: 'thrust' },
    skill: { name: 'Errata Corrige', target: 'foe', mult: 1.5, tough: 20, anim: 'thrust', eff: [{ k: 'def', v: -0.3, turns: 2, on: 'foe' }] },
    ult: { name: 'The Index of Names', target: 'foes', mult: 1.9, tough: 20, anim: 'cast', eff: [{ k: 'vuln', v: 0.2, turns: 2, on: 'foe' }, { k: 'freeze', v: 1, turns: 1, on: 'foe', chance: 0.5 }] },
    passive: { k: 'analysis', v: 0.15, name: 'Second Reading', desc: 'The team deals +15% damage to weakened enemies.' },
    quote: 'Here I ought to feel something. I have made a note of it.',
    bio: 'The Office\'s finest apprentice. Her final examination was a single name, struck in four seconds. That night, at home, there were two toothbrushes.',
    price: 'The more she learns, the less she feels. She keeps a diary of what the correct emotion would be.', sources: 'Death Note (the book of names, turned against its owner) × Attack on Titan (truth as treason) × Evangelion (distance worn as armour)' },
  { id: 'bodo', name: 'Bodo', title: 'The Leaden Wall', g: 'M', stars: 5, el: 'verderame', role: 'piombo', age: 24, base: B(236, 22, 30, 95), energy: 120,
    basic: { name: 'Strike', target: 'foe', mult: 0.9, tough: 10, anim: 'punch' },
    skill: { name: 'Type Cage', target: 'team', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'shield', v: 0.18, on: 'team' }, { k: 'taunt', v: 1, turns: 1, on: 'self' }] },
    ult: { name: 'Full Forme', target: 'foes', mult: 1.3, tough: 20, anim: 'smash', eff: [{ k: 'heal', v: 0.16, on: 'team' }] },
    passive: { k: 'counter', v: 0.9, name: 'Counterweight', desc: 'When hit, 60% chance to answer for 90% of his attack.' },
    quote: 'I know what my brother weighed. I do not know his face.',
    bio: 'A type founder. He begged the Press for the strength to carry his brother out. It gave him the strength, and took the brother as payment. His arm has been lead ever since.',
    price: 'He has already paid, all at once.', sources: 'Fullmetal Alchemist (equivalent exchange, brothers) × One Piece (the one who takes the blow for all) × Jujutsu Kaisen (the vow that binds and strengthens)' },
  { id: 'caslon', name: 'Caslon', title: 'The Reader in Mourning', g: 'M', stars: 5, el: 'nerofumo', role: 'bulino', age: 34, base: B(158, 34, 19, 104, 0.12), energy: 120,
    basic: { name: 'Black Rule', target: 'foe', mult: 1, tough: 10, anim: 'thrust' },
    skill: { name: 'Omissis', target: 'foe', mult: 2.2, tough: 20, anim: 'thrust', eff: [{ k: 'dot', v: 0.5, turns: 2, on: 'foe' }] },
    ult: { name: 'Torn Page', target: 'foe', mult: 4.6, hits: 2, tough: 30, anim: 'slash', eff: [{ k: 'delay', v: 0.3, turns: 1, on: 'foe' }] },
    passive: { k: 'breakFollow', v: 1.5, name: 'Private Lesson', desc: 'When an enemy breaks, Caslon strikes it at once for 150% of his attack.' },
    quote: 'I apologised to each of them. Ten thousand times. It did not help either of us.',
    bio: 'The Sixth of the Seven Readers. He struck ten thousand people without raising his voice, until the day he read a page number twice. He put out the eye that read them.',
    price: 'Behind the patch, he still sees all of them.', sources: 'Jujutsu Kaisen (the teacher who is too strong) × Naruto (the eye and the guilt) × Attack on Titan (the soldier who counts the dead)' },
  { id: 'sibilla', name: 'Sibilla', title: 'The Seventh Draft', g: 'F', stars: 5, el: 'porpora', role: 'glossa', age: 21, base: B(150, 26, 20, 108), energy: 130,
    basic: { name: 'Omen', target: 'foe', mult: 0.9, tough: 10, anim: 'cast' },
    skill: { name: 'Foreknowledge', target: 'ally', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'advance', v: 1, on: 'ally' }, { k: 'dmg', v: 0.3, turns: 2, on: 'ally' }] },
    ult: { name: 'Another Ending', target: 'team', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'atk', v: 0.3, turns: 3, on: 'team' }, { k: 'crit', v: 0.15, turns: 3, on: 'team' }, { k: 'sp', v: 1, on: 'team' }] },
    passive: { k: 'lastPage', v: 0.3, name: 'Not Like This', desc: 'Once per battle, saves an ally from death and returns them at 30% HP.' },
    quote: 'I have buried you six times. Your hands are always so small.',
    bio: 'She remembers the six cities that came before this one, and how each was thrown away. In all of them she held the same boy while he died. In two of them she was the one holding the knife.',
    price: 'She loses the present as the other drafts return.', sources: 'Madoka Magica (the loop to save one person) × Steins;Gate (remembering alone) × Attack on Titan (knowing the end already)' },
  { id: 'ottavia', name: 'Ottavia', title: 'The Hand That Cuts', g: 'F', stars: 5, el: 'biacca', role: 'torchio', age: 22, base: B(154, 33, 19, 101, 0.1), energy: 120,
    basic: { name: 'Trim', target: 'foe', mult: 1, tough: 10, anim: 'slash' },
    skill: { name: 'To the Quick', target: 'foes', mult: 1.25, tough: 10, anim: 'slash' },
    ult: { name: 'White Sentence', target: 'foes', mult: 2.8, hits: 2, tough: 20, anim: 'smash', eff: [{ k: 'def', v: -0.25, turns: 2, on: 'foe' }] },
    passive: { k: 'execute', v: 0.35, name: 'Execution', desc: '+35% damage to enemies below half HP.' },
    quote: 'They taught me not to read the names. I began with one.',
    bio: 'Raised by the Office from the age of five to hold the shears. One night she read aloud the name she was cutting. It was her mother\'s. She had already closed the blades.',
    price: 'Every night she recites the ones she cut. Two are always missing.', sources: 'Attack on Titan (the perfect soldier) × Evangelion (daughter of an institution) × Naruto (the weapon that finds it is a person)' },
  { id: 'moro', name: 'Moro', title: 'Detective of the Absent', g: 'M', stars: 5, el: 'cinabro', role: 'torchio', age: 38, base: B(170, 30, 22, 98), energy: 110,
    basic: { name: 'Stamp', target: 'foe', mult: 1, tough: 10, anim: 'smash' },
    skill: { name: 'Indictment', target: 'blast', mult: 1.5, side: 0.6, tough: 20, anim: 'smash', eff: [{ k: 'dot', v: 0.55, turns: 3, on: 'foe' }] },
    ult: { name: 'Guilty', target: 'foes', mult: 1.8, tough: 20, anim: 'smash', eff: [{ k: 'dot', v: 0.9, turns: 2, on: 'foe' }] },
    passive: { k: 'dotHunter', v: 0.3, name: 'Scent', desc: '+30% damage to burning enemies.' },
    quote: 'An empty chair is evidence. I have counted forty thousand.',
    bio: 'He investigates disappearances no one reports. His method is to look for what is left over: a coat too many, a bed too wide. He has closed forty thousand cases and solved none.',
    price: 'He closed the case of his own wife. He does not know he had one.', sources: 'Death Note (justice as obsession) × Fullmetal Alchemist (investigating the state) × One Piece (justice that doubts)' },
  { id: 'zefiro', name: 'Zefiro', title: 'Postman to the Dead', g: 'M', stars: 5, el: 'verderame', role: 'bulino', age: 20, base: B(146, 31, 17, 116, 0.12), energy: 100,
    basic: { name: 'Delivery', target: 'foe', mult: 1, tough: 10, anim: 'thrust' },
    skill: { name: 'Express', target: 'foe', mult: 1.9, tough: 20, anim: 'thrust', eff: [{ k: 'spd', v: 0.2, turns: 2, on: 'self' }] },
    ult: { name: 'Fourth Wind', target: 'blast', mult: 3.4, side: 1.5, hits: 3, tough: 30, anim: 'slash' },
    passive: { k: 'encore', v: 1, name: 'One More Letter', desc: 'When he defeats an enemy he acts again at once.' },
    quote: 'They answer, you know. That is the part that frightens me.',
    bio: 'He carries letters to people who no longer exist, and some mornings there is a reply. He means to cross the Binding, the curved wall that closes the sky, because his father writes to him from the other side.',
    price: 'Each flight takes the way home from him.', sources: 'One Piece (freedom and the sea) × Attack on Titan (what is beyond the wall) × Hunter×Hunter (a father\'s absence as inheritance)' },
  { id: 'echo', name: 'Echo', title: 'Reprint No. 2', g: 'F', stars: 5, el: 'cobalto', role: 'censura', age: 19, base: B(148, 30, 19, 107), energy: 110,
    basic: { name: 'Movable Type', target: 'foe', mult: 1, tough: 10, anim: 'cast' },
    skill: { name: 'True Copy', target: 'foe', mult: 1.8, tough: 20, anim: 'cast', eff: [{ k: 'spd', v: -0.2, turns: 2, on: 'foe' }] },
    ult: { name: 'Unlimited Edition', target: 'foes', mult: 2.1, hits: 4, tough: 20, anim: 'cast', eff: [{ k: 'freeze', v: 1, turns: 1, on: 'foe', chance: 0.7 }] },
    passive: { k: 'reprint', v: 0.8, name: 'Reprint', desc: 'After an ally\'s skill, 40% chance to repeat it as an 80% strike.' },
    quote: 'Please use her name. It is easier for everyone.',
    bio: 'Printed to replace a girl who was struck by clerical error. She has all of her memories and none of her rights. Once a year the family dresses her as the original and lays her on the bed.',
    price: 'If the original plate is ever found, one of them must be destroyed.', sources: 'Evangelion (the copy looking for a soul) × Fullmetal Alchemist (am I still myself) × Naruto (born as a vessel)' },
  { id: 'tito', name: 'Tito', title: 'The Press\'s Favourite', g: 'M', stars: 4, el: 'zolfo', role: 'glossa', age: 17, base: B(136, 24, 18, 105), energy: 100,
    basic: { name: 'Wrench', target: 'foe', mult: 1, tough: 10, anim: 'slash' },
    skill: { name: 'Oil and Prayer', target: 'ally', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'energy', v: 20, on: 'ally' }, { k: 'atk', v: 0.2, turns: 2, on: 'ally' }] },
    ult: { name: 'Overpressure', target: 'foes', mult: 1.4, tough: 20, anim: 'smash', eff: [{ k: 'sp', v: 2, on: 'team' }] },
    passive: { k: 'spGen', v: 3, name: 'Perpetual Motion', desc: 'Every 3 basic attacks by the team restores 1 extra Signature Point.' },
    quote: 'She only screams when nobody is counting.',
    bio: 'He looks seventeen. He has looked seventeen for thirty years. He tends the Press, and matches his breathing to hers, because of what happens when he does not.',
    price: 'The Press asked for one thing: do not leave the room.', sources: 'Hunter×Hunter (the prodigy who cannot see the risk) × Fullmetal Alchemist (the workshop as family) × Evangelion (the pilot and the machine)' },
  { id: 'brusca', name: 'Brusca', title: 'The Fist That Feeds', g: 'F', stars: 4, el: 'cinabro', role: 'bulino', age: 23, base: B(172, 28, 21, 103, 0.08), energy: 100,
    basic: { name: 'One, Two', target: 'foe', mult: 1, hits: 2, tough: 10, anim: 'punch' },
    skill: { name: 'Flatten', target: 'foe', mult: 2, hits: 3, tough: 20, anim: 'punch' },
    ult: { name: 'Last Supper', target: 'foe', mult: 3.6, hits: 4, tough: 30, anim: 'punch', eff: [{ k: 'heal', v: 0.2, on: 'self' }] },
    passive: { k: 'drain', v: 0.12, name: 'Appetite', desc: 'Recovers 12% of the damage she deals.' },
    quote: 'Say your name. Then eat. In that order.',
    bio: 'A pit fighter who woke one night with broken hands and somebody\'s blood to the elbow, in a city where nobody was missing. She has fed strangers ever since. She makes them say their names first.',
    price: 'She has tasted nothing since that night.', sources: 'One Piece (no one goes hungry) × Naruto (strength as care) × Jujutsu Kaisen (the body against the curse)' },
  { id: 'lazzaro', name: 'Lazzaro', title: 'The Man Who Buried Himself', g: 'M', stars: 4, el: 'nerofumo', role: 'piombo', age: 41, base: B(210, 23, 26, 94), energy: 110,
    basic: { name: 'One Shovel', target: 'foe', mult: 0.95, tough: 10, anim: 'smash' },
    skill: { name: 'Here Lies', target: 'foe', mult: 1, tough: 10, anim: 'smash', eff: [{ k: 'shield', v: 0.25, on: 'self' }, { k: 'taunt', v: 1, turns: 2, on: 'self' }] },
    ult: { name: 'Exhumation', target: 'foes', mult: 1.5, tough: 20, anim: 'smash', eff: [{ k: 'dot', v: 0.6, turns: 2, on: 'foe' }] },
    passive: { k: 'gravedigger', v: 25, name: 'Clientele', desc: 'Gains 25 energy whenever an enemy falls.' },
    quote: 'I keep a place for everyone. I keep mine open.',
    bio: 'He digs for those who leave no body. The Office struck him once. He walked back on the Monday, dug his own grave, found the measurements were right, and went on with his work.',
    price: 'He can stay as long as someone is left to bury.', sources: 'One Piece (one who has lost everyone) × Death Note (death grown weary) × Jujutsu Kaisen (the dead who will not leave)' },
  { id: 'gemma', name: 'Gemma', title: 'The Night Register', g: 'F', stars: 4, el: 'zolfo', role: 'glossa', age: 20, base: B(144, 25, 18, 109), energy: 110,
    basic: { name: 'Feedback', target: 'foe', mult: 1, tough: 10, anim: 'cast' },
    skill: { name: 'On Air', target: 'team', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'atk', v: 0.18, turns: 2, on: 'team' }, { k: 'spd', v: 0.1, turns: 2, on: 'team' }] },
    ult: { name: 'Refrain', target: 'foes', mult: 1.6, tough: 20, anim: 'cast', eff: [{ k: 'advance', v: 0.25, on: 'team' }] },
    passive: { k: 'opening', v: 20, name: 'Call Sign', desc: 'The team begins battle with 20 energy.' },
    quote: 'One hundred and twelve tonight. I will read slowly.',
    bio: 'Every night after the White Hour she reads the new names on a dead frequency, so that they are heard once. A burn scar goes all the way round her throat. She does not know who put the voice back.',
    price: 'The more names her voice carries, the less of it is hers.', sources: 'Attack on Titan (truth no one wants) × One Piece (the song that binds) × Madoka Magica (the wish that consumes)' },
  { id: 'orfeo', name: 'Orfeo', title: 'The Widower\'s Verse', g: 'M', stars: 4, el: 'porpora', role: 'bulino', age: 26, base: B(140, 30, 17, 107, 0.15), energy: 100,
    basic: { name: 'Hendecasyllable', target: 'foe', mult: 1, tough: 10, anim: 'thrust' },
    skill: { name: 'Enjambment', target: 'foe', mult: 1.9, hits: 2, tough: 20, anim: 'thrust', eff: [{ k: 'crit', v: 0.15, turns: 3, on: 'self' }] },
    ult: { name: 'Last Line', target: 'foe', mult: 4, hits: 5, tough: 30, anim: 'thrust' },
    passive: { k: 'verse', v: 0.25, name: 'Metre', desc: 'Critical hits deal +25% damage.' },
    quote: 'She was taken from me. Everyone is very kind about it.',
    bio: 'He writes to a woman the Readers erased, and duels anyone who says she never lived. The Readers have no record of her. The detective has begun to ask about the bath.',
    price: 'Each perfect line costs him a detail of her face.', sources: 'Jujutsu Kaisen (love is the most twisted curse) × Death Note (the vanity of the intelligent) × Naruto (art as war)' },
  { id: 'numa', name: 'Numa', title: 'The Surgeon of Blank Skin', g: 'M', stars: 4, el: 'biacca', role: 'restauro', age: 31, base: B(158, 25, 20, 99), energy: 110,
    basic: { name: 'Staple', target: 'foe', mult: 0.9, tough: 10, anim: 'thrust' },
    skill: { name: 'Suture', target: 'ally', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'heal', v: 0.3, on: 'ally' }], heal: 0.6 },
    ult: { name: 'New Binding', target: 'team', mult: 0, tough: 0, anim: 'cast', eff: [{ k: 'heal', v: 0.28, on: 'team' }, { k: 'cleanse', v: 1, on: 'team' }] },
    passive: { k: 'suture', v: 0.06, name: 'Red Thread', desc: 'At the end of his turn, heals the most wounded ally for 6%.' },
    quote: 'It has to go somewhere. Give it to me.',
    bio: 'He drew the dotted lines for the Office: cut here. Now he sews the struck back together, and every wound he closes opens on him. He is keeping one patch of skin clear, and will not say for whom.',
    price: 'Each wound he heals appears on his own body.', sources: 'Fullmetal Alchemist (medicine and war guilt) × Jujutsu Kaisen (healing as a reversed curse) × Evangelion (sending the wounded back out)' },
];
export const CHAR: Record<string, CharData> = Object.fromEntries(CHARS.map(c => [c.id, c]));
export const pct = (v: number) => Math.round(v * 100) + '%';
const TGT: Record<Target, string> = { foe: 'one enemy', blast: 'one enemy', foes: 'all enemies', ally: 'one ally', team: 'the team', self: 'self' };
const who = (o: string) => o === 'self' ? 'Self' : o === 'team' ? 'Team' : o === 'ally' ? 'Ally' : 'Target';
/** Readable description built from the numbers, so text and rules can never disagree. */
export function moveDesc(m: Move, dot = 'damage over time'): string {
  const o: string[] = []; if (m.mult) o.push(`Deals ${pct(m.mult)} attack to ${TGT[m.target]}${m.side ? `, ${pct(m.side)} to those beside it` : ''}.`);
  for (const e of m.eff ?? []) { const t = 'turns' in e ? ` for ${e.turns} turn${e.turns > 1 ? 's' : ''}` : '', s = (v: number) => (v > 0 ? '+' : '−') + pct(Math.abs(v)), N: Record<string, string> = { atk: 'attack', spd: 'speed', crit: 'critical rate', dmg: 'damage', def: 'defence' };
    o.push(e.k === 'shield' ? `${who(e.on)}: shield worth ${pct(e.v)} of max HP.` : e.k === 'heal' ? `Heals ${e.on === 'self' ? 'self' : TGT[e.on]} for ${pct(e.v)} of max HP${m.heal ? ` plus ${pct(m.heal)} attack` : ''}.` : e.k === 'energy' ? `${who(e.on)}: +${e.v} energy.` : e.k === 'advance' ? (e.v >= 1 ? 'The ally acts immediately.' : `${who(e.on)} advances ${pct(e.v)}.`) : e.k === 'vuln' ? `Target takes +${pct(e.v)} damage${t}.` : e.k === 'dot' ? `Applies ${dot}${t}.` : e.k === 'delay' ? `Delays the target by ${pct(e.v)}.` : e.k === 'freeze' ? `${e.chance && e.chance < 1 ? pct(e.chance) + ' chance to freeze' : 'Freezes'}${t}.` : e.k === 'taunt' ? `Taunts${t}.` : e.k === 'sp' ? `Restores ${e.v} Signature Point${e.v > 1 ? 's' : ''}.` : e.k === 'cleanse' ? 'Removes debuffs.' : `${who(e.on)}: ${s(e.v)} ${N[e.k]}${t}.`); }
  return o.join(' ');
}
