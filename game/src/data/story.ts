import type { Expr } from '../art/types';
export type Line = readonly [who: string, expr: Expr, text: string]; // who '' = narrator
export interface Scene { id: string; title?: string; bg: 'white' | 'hub' | 'margin' | 'press' | 'red'; lines: readonly Line[] }
const S = (id: string, bg: Scene['bg'], lines: readonly Line[], title?: string): Scene => ({ id, bg, lines, title });

/** Opening film: one caption per shot (see ui/intro.ts). */
export const INTRO: readonly string[] = [
  'There is a minute in Colophon that no clock will show you.',
  'At 3:07 the lamps burn white, and the Readers come up the stairs.',
  'They carry a book. They find your name. They draw one line.',
  'In the morning your mother lays one plate fewer, and cannot say why she is crying.',
  'Nobody is murdered in Colophon. There is never a body. There was never anyone.',
  'Nineteen years ago they drew that line through a child four minutes old.',
  'They have drawn it every night since.',
  'Every morning, he is still here.',
  'Someone in this city keeps writing his name.',
];

export const SCENES: Record<string, Scene> = Object.fromEntries([
  S('prologo', 'white', [
    ['', 'neutral', '3:07. The rain stops in the air. Sixth floor, Mill Lane.'],
    ['', 'neutral', 'A woman opens her door to a boy with blood on his sleeves. She has opened it every night of his life.'],
    ['rigo', 'neutral', 'Mrs. Ferri. It is me. You have to leave the building.'],
    ['', 'neutral', 'She looks at him the way one looks at weather.'],
    ['', 'neutral', '"I am sorry. I do not have a son."'],
    ['rigo', 'sad', 'I know. You told me yesterday.'],
    ['', 'neutral', 'Behind him the stairwell fills with white. Something is climbing it on its hands.'],
    ['rigo', 'angry', 'Lock the door. Do not listen to what it calls itself.'],
  ], 'The White Hour'),
  S('alda_arriva', 'white', [
    ['alda', 'neutral', 'Do not touch it again. It was a schoolteacher. It will try to tell you.'],
    ['rigo', 'hurt', 'You can see me.'],
    ['alda', 'neutral', 'I can read you. It is worse.'],
    ['alda', 'neutral', 'This is the Index. Every name the Office will strike, in order, by hand. I cut it out of a dead man\'s coat forty minutes ago.'],
    ['rigo', 'neutral', 'Am I in it?'],
    ['alda', 'neutral', 'Page nine. The same name, written seven times. Struck out seven times.'],
    ['alda', 'sad', 'The lines are the Corrector\'s. I have copied his hand for eleven years, I would know it blind.'],
    ['alda', 'neutral', 'The name is in the same hand.'],
    ['rigo', 'angry', '...He writes me back?'],
    ['alda', 'neutral', 'Every night. And every night he kills you for it. Move. They count the stairs.'],
  ], 'Page Nine'),
  S('hub1', 'hub', [
    ['bodo', 'neutral', 'Mind the third step. We never found out what is under it.'],
    ['alda', 'neutral', 'Bodo. This is Rigo. Struck at birth.'],
    ['bodo', 'sad', 'Then you have not eaten at a table in nineteen years. Sit down.'],
    ['rigo', 'hurt', 'You will not remember me in the morning.'],
    ['bodo', 'neutral', 'Down here we do. It is the only thing this place is good for.'],
    ['bodo', 'neutral', 'Galley Alley. Everyone in it has been crossed out. We keep each other by saying the names aloud, at three, all of us, until it is over.'],
    ['bodo', 'sad', 'Some nights the count comes up short. Then we know there was one more of us, and that is all we ever know.'],
    ['alda', 'neutral', 'Caslon is by the Press. He was a Reader. He struck ten thousand people, and he will be polite about it. Listen anyway.'],
  ], 'Galley Alley'),
  S('caslon1', 'press', [
    ['caslon', 'neutral', 'So. Page nine has a face.'],
    ['rigo', 'angry', 'Did you ever strike me?'],
    ['caslon', 'neutral', 'Two hundred and six times. You slept through most of them. I was grateful for that.'],
    ['rigo', 'angry', '...'],
    ['caslon', 'neutral', 'Hate me later, there will be time. This is the Press. It printed the first page of the city, and no one has ever managed to stop it.'],
    ['caslon', 'neutral', 'Feed it lead and it gives back one of the struck. Whole. With the last thing they saw still in their eyes.'],
    ['rigo', 'neutral', 'Anyone?'],
    ['caslon', 'sad', 'That is what troubles me. The Office has struck a hundred thousand. In all these years the Press has only ever returned the same fifteen.'],
    ['bodo', 'sad', 'And it is paid. Power here costs memory. We call it a Signature. You sign with something you will never get back.'],
    ['caslon', 'neutral', 'I have lead for ten sheets. Pull the lever. Then ask yourself who is breathing.'],
  ], 'Fifteen'),
  S('missione1', 'hub', [
    ['alda', 'neutral', 'I have the first page. There is a district on no map. Eleven streets, struck in a single night.'],
    ['alda', 'neutral', 'Minio holds it. The First Reader. He gilds a name before he cuts it out. The gold is real. So is the skin he lays it on.'],
    ['rigo', 'angry', 'Then he has seen the Corrector.'],
    ['alda', 'neutral', 'He has kissed his hand. Go in once, shallow, and come back. Learn what the Margin does to people.'],
    ['alda', 'neutral', 'You will find Glosses on the walls. Notes, left by those who went before. Use them. They are not using them any more.'],
    ['bodo', 'neutral', 'I walk in front. That is not a request.'],
  ], 'The Struck District'),
  S('ritorno1', 'hub', [
    ['rigo', 'hurt', 'The last one. The one with the bar across its face. It put its hands up.'],
    ['alda', 'neutral', 'Yes.'],
    ['rigo', 'angry', 'It put its hands UP, Alda.'],
    ['alda', 'sad', 'They are what is left when a name is taken. The habits stay. Kneeling. Reaching. Covering a child.'],
    ['rigo', 'hurt', 'How many have I killed?'],
    ['bodo', 'sad', 'None. It was done to them long ago. You are only the first person in years to look at them while it ends.'],
    ['alda', 'neutral', 'I wrote down the street it was guarding. There is a door there with your handwriting on it.'],
    ['alda', 'neutral', 'Minio is behind that door.'],
  ], 'Hands'),
  S('minio_pre', 'red', [
    ['minio', 'neutral', 'Page nine. Come into the light. Let me see what he cannot stop doing.'],
    ['rigo', 'angry', 'Why does he write my name?'],
    ['minio', 'neutral', 'Child. Why does a man press a burn?'],
    ['minio', 'neutral', 'I make them beautiful first. Gold leaf, on the eyelids. No one has ever thanked me, but no one has ever died ugly.'],
    ['alda', 'angry', 'You gilded my sister.'],
    ['minio', 'neutral', 'You cut her, little apprentice. I only made it bearable to look at. That is the whole of my office.'],
    ['minio', 'neutral', 'Kneel. I will do the lids myself.'],
  ], 'The First Reader'),
  S('minio_post', 'red', [
    ['minio', 'neutral', 'Ah. So that is what is under the gold.'],
    ['rigo', 'neutral', 'Tell me who he is.'],
    ['minio', 'neutral', 'He is the only one of us who was awake.'],
    ['minio', 'neutral', 'Do you smell it, page nine? Smoke. There has never been a fire in Colophon. Ask anyone. Ask why they flinch.'],
    ['', 'neutral', 'He closes his own eyes with two fingers. Under the leaf, the lids are burned through.'],
    ['alda', 'sad', 'Rigo. On the back of his door. It is a child\'s height chart. It stops at the first line.'],
    ['', 'neutral', 'Beside the line, in a careful hand: RIGO. FOUR MINUTES.'],
  ], 'Gold Leaf'),
  S('cap2_teaser', 'margin', [
    ['sibilla', 'neutral', 'Page nine. In the other six you were already dead by now.'],
    ['rigo', 'neutral', 'Do I know you?'],
    ['sibilla', 'sad', 'No. I have buried you six times. Twice it was my hand. You asked me to.'],
    ['sibilla', 'neutral', 'The Second Reader does not strike names. He exchanges them. Tomorrow someone in the Alley will wake as someone else, and will be happier.'],
    ['alda', 'angry', 'Who?'],
    ['sibilla', 'sad', 'The one who walks in front.'],
  ], 'Chapter II: A Preview'),

  // ---- Supplements: one per character, released by the calendar
  S('s_brusca', 'hub', [
    ['brusca', 'neutral', 'Name.'], ['rigo', 'neutral', 'Rigo.'], ['brusca', 'neutral', 'Louder. Now eat.'],
    ['rigo', 'neutral', 'There is no salt in this. There is no anything in this.'], ['brusca', 'neutral', '...I cannot taste it. Not for years.'],
    ['brusca', 'neutral', 'I used to fight for money. One night I woke with my hands broken and blood to the elbow, and nobody missing. Nobody in the whole city missing.'],
    ['brusca', 'sad', 'So I know I killed someone. I know I loved them, because I have never been able to swallow since. That is all they left me.'],
    ['brusca', 'neutral', 'Name. Say it again. I want to be sure who I am feeding.'],
  ], 'Brusca: Blood to the Elbow'),
  S('s_gemma', 'press', [
    ['gemma', 'neutral', 'Three, two, one. This is the night register. One hundred and twelve names.'], ['tito', 'neutral', 'The needle is not moving. Nobody is receiving.'],
    ['gemma', 'neutral', 'Adele Morin, seamstress. Ivo Tasca. A child, unnamed, four minutes old.'], ['tito', 'neutral', 'You read that one every night.'],
    ['gemma', 'sad', 'It is not on the list. I open my mouth and it is already in there.'], ['', 'neutral', 'She unwinds the scarf to cool the scar. It goes all the way round.'],
    ['gemma', 'neutral', 'The first time I said it, I was screaming it. Down a telephone, I think. Somebody was asking me for the address.'], ['', 'neutral', 'At 3:07, for one second, the needle moves.'],
  ], 'Gemma: The Night Register'),
  S('s_lazzaro', 'margin', [
    ['lazzaro', 'neutral', 'This row is mine. I dug it myself, the week after they struck me. I had nowhere to be.'], ['numa', 'neutral', 'You lie in it.'], ['lazzaro', 'neutral', 'On Mondays. It keeps the shape.'],
    ['numa', 'neutral', 'There are fourteen others beside it. Same hand, same depth. Who are they for?'], ['lazzaro', 'neutral', 'I do not know. I woke up and my palms were open to the bone, and there they were.'],
    ['', 'neutral', 'The last grave is very short. It could not hold a dog.'], ['lazzaro', 'sad', 'I lined that one with my coat. I must have had a reason.'],
  ], 'Lazzaro: Fifteen Graves'),
  S('s_tito', 'press', [
    ['tito', 'neutral', 'Put your ear here. Lower. Hear it?'], ['bodo', 'neutral', 'Breathing.'], ['tito', 'neutral', 'In for four. Hold. Out for six. A machine does not need to hold.'],
    ['bodo', 'neutral', 'Tito. I made you those trousers thirty years ago.'], ['tito', 'neutral', 'I know how long it has been. I count for her. If I stop counting she gets frightened and the rhythm goes.'],
    ['bodo', 'sad', 'You could have grown up.'], ['tito', 'neutral', 'She asked me not to leave the room. Nobody else was in the room.'],
  ], 'Tito: In for Four'),
  S('s_orfeo', 'margin', [
    ['orfeo', 'sad', 'Her eyes were the sea in October.'], ['moro', 'neutral', 'Last week they were brown. I opened the file you asked for.'], ['orfeo', 'neutral', 'And she existed.'],
    ['moro', 'neutral', 'Two cups in your rooms. One has lipstick on it. There is a third thing, behind the bath. A pair of gloves. They fit you.'],
    ['orfeo', 'hurt', '...The Readers took her.'], ['moro', 'neutral', 'The Readers leave nothing. That is how I know it was not them.'], ['orfeo', 'sad', 'Write that they took her, detective. I have forty poems that say they took her.'],
  ], 'Orfeo: A Pair of Gloves'),
  S('s_numa', 'hub', [
    ['numa', 'neutral', 'Hold still. If you shake, it scars.'], ['rigo', 'hurt', 'There is a cut on your arm. It just opened. It is the same as mine.'], ['numa', 'neutral', 'Yes. That is where it goes.'],
    ['numa', 'neutral', 'I drew the dotted lines for the Office. "Cut here." Three hundred and eleven people. Now I put one back, and I take the wound. Three hundred and eleven.'],
    ['rigo', 'neutral', 'And after that?'], ['numa', 'sad', 'There is one on the table I could not save. Burns. Small. I have never found the file. I keep a space for it.'], ['', 'neutral', 'He lays his palm over his heart. The skin there is untouched.'],
  ], 'Numa: Cut Here'),
  S('s_moro', 'white', [
    ['moro', 'neutral', 'Case forty thousand and one. The detective\'s own apartment. Two pillows. One is worn.'], ['', 'neutral', 'He looks for a long time at a woman\'s coat hanging in the hall.'],
    ['moro', 'neutral', 'The occupant is unable to account for the coat.'], ['moro', 'sad', 'The occupant slept in it last night. He is unable to account for that either.'], ['', 'neutral', 'At the bottom of the drawer is a file with no number. CASE ZERO. Residential fire. Fifteen dead. Cause: one cigarette.'],
    ['moro', 'angry', 'There has never been a fire in Colophon.'], ['', 'neutral', 'The stamp says CLOSED. The signature is his own.'],
  ], 'Moro: Case Zero'),
  S('s_zefiro', 'margin', [
    ['zefiro', 'neutral', '"Dear Zefiro. The water here is salt, and it has no edge." Signed, Father.'], ['echo', 'neutral', 'The paper is four days old.'], ['zefiro', 'neutral', 'He was struck twelve years ago.'],
    ['echo', 'neutral', 'The letter Z has a break in the crossbar. So does yours.'], ['zefiro', 'neutral', '...Say that again.'], ['echo', 'sad', 'You are writing them. In your sleep, I believe. You have ink on your pillow.'],
    ['zefiro', 'sad', 'Then who keeps putting stamps on them, Echo? They all go to the same address. Seven, Mill Lane. I have walked that street a thousand times. It ends at six.'],
  ], 'Zefiro: Seven, Mill Lane'),
  S('s_ottavia', 'red', [
    ['ottavia', 'neutral', 'Tilde Ferri. Sante Ferri. A midwife. The surname goes.'], ['caslon', 'neutral', 'You recite them every night.'], ['ottavia', 'neutral', 'I cut eleven hundred. I remember one thousand and ninety-eight.'],
    ['caslon', 'neutral', 'I know one of the two.'], ['ottavia', 'angry', 'How long have you known.'], ['caslon', 'sad', 'Since I handed you the page. They gave you your mother, Ottavia. You did it cleanly. They were very proud.'],
    ['ottavia', 'neutral', '...'], ['ottavia', 'neutral', 'And the other?'], ['caslon', 'sad', 'Yours. You did not even ask whose it was.'],
  ], 'Ottavia: One Thousand and Ninety-Eight'),
  S('s_caslon', 'press', [
    ['caslon', 'neutral', 'You want to know what is behind the patch.'], ['rigo', 'neutral', 'Only if you want to say it.'], ['caslon', 'neutral', 'Everyone. They are standing behind you now. They do not speak. They are waiting for me to finish something.'],
    ['rigo', 'neutral', 'You never light that cigarette.'], ['caslon', 'neutral', 'No.'], ['caslon', 'sad', 'I have carried it for as long as I have been alive. Whenever I strike a match my hands stop. I have shot a man without my hands stopping.'],
    ['caslon', 'neutral', 'When I do light it, Rigo, I would like you to be somewhere else.'],
  ], 'Caslon: The Unlit Cigarette'),
  S('s_sibilla', 'margin', [
    ['sibilla', 'neutral', 'You have changed your line.'], ['alda', 'neutral', 'What line?'], ['sibilla', 'neutral', 'In the other six, here, you ask me how it ends.'], ['alda', 'neutral', 'And I have not.'],
    ['sibilla', 'sad', 'You brought a blanket.'], ['alda', 'neutral', 'You were standing in the snow with your arms like that.'], ['sibilla', 'neutral', 'Like what?'],
    ['', 'neutral', 'She looks down. Her arms are folded around nothing, at the height of her chest, and she is rocking it.'], ['sibilla', 'sad', '...I have always stood like this.'],
  ], 'Sibilla: Arms'),
  S('s_echo', 'white', [
    ['echo', 'neutral', 'Today is the anniversary. They dressed me in the white one.'], ['brusca', 'neutral', 'The one she died in.'], ['echo', 'neutral', 'A copy. The original did not survive. I lie on the bed from midnight until seven past three, and Mother holds the hand.'],
    ['brusca', 'angry', 'And you let them.'], ['echo', 'neutral', 'She calls me by her name the whole time. It is the only night she touches me.'], ['echo', 'sad', 'This year I held my breath when she did. I wanted to see how it is done well.'],
  ], 'Echo: Anniversary'),
  S('s_bodo', 'hub', [
    ['bodo', 'neutral', 'I found a shoe in the lead. A left one. It is the length of my finger.'], ['alda', 'neutral', 'Your brother\'s?'], ['bodo', 'neutral', 'My brother was nine. I know that much, I paid for the rest with him.'],
    ['bodo', 'neutral', 'I asked the Press for the strength to carry him out. It gave me the strength. Then it took who I was carrying.'], ['alda', 'neutral', 'Out of where?'], ['bodo', 'hurt', '...I do not know. My arms remember it being hot.'],
    ['bodo', 'sad', 'Leave the shoe by the door. Whoever it is, their feet will be cold.'],
  ], 'Bodo: The Left Shoe'),
  S('s_alda', 'press', [
    ['alda', 'neutral', '"Tuesday. Rigo asked about my sister. Here I ought to feel grief."'], ['rigo', 'neutral', 'You write down what you should feel?'], ['alda', 'neutral', 'My final examination was a single name. I struck it in four seconds. Top of my year.'],
    ['alda', 'neutral', 'That night I went home, and there were two toothbrushes.'], ['rigo', 'hurt', 'Alda.'], ['alda', 'neutral', 'I looked for the part of me that should have screamed. It had been struck with her. So I keep a diary. I am quite accurate.'],
    ['', 'neutral', 'There is a stain on the page. She studies it for some time before she understands that it is hers.'],
  ], 'Alda: Two Toothbrushes'),
  S('s_rigo', 'white', [
    ['rigo', 'neutral', 'Mrs. Ferri. Sixth floor. I brought your coal.'], ['', 'neutral', '"How kind. I am sorry, have we met?"'], ['rigo', 'neutral', 'No, ma\'am.'],
    ['', 'neutral', 'She has laid the table for two. She does it every night. She has never understood why, and it makes her cry, and she does it.'],
    ['', 'neutral', '"It is foolish. Sit, if you like. It will only go cold."'], ['rigo', 'hurt', '...Thank you.'], ['', 'neutral', 'For seventeen minutes, until the lamps go white, he is somebody\'s son.'],
  ], 'Rigo: A Table for Two'),
].map(s => [s.id, s]));

/** People of Galley Alley. */
export interface Npc { id: string; name: string; fig: string; role?: 'shop' | 'atelier' | 'quests'; talk: string[] }
export const NPCS: Npc[] = [
  { id: 'nerina', name: 'Nerina, stationer', fig: 'npc_nerina', role: 'shop', talk: ['The best paper comes from books nobody lived to finish. I have a great deal of it.', 'I take Paper. Promises come off on the hands.'] },
  { id: 'tullio', name: 'Tullio, the blind tailor', fig: 'npc_tullio', role: 'atelier', talk: ['I sew by the sound of the cloth. Burned cloth sounds like someone about to speak.', 'I have never cut the same coat twice. I would remember. It is the one thing I remember.'] },
  { id: 'pia', name: 'Pia, widow', fig: 'npc_pia', talk: ['I wear black. I have worn it for six years. If you find out for whom, do not tell me on a Sunday.', 'There is a second toothbrush, a second key, a dent in the mattress. I have stopped washing the pillow.', 'I counted the stairs of my old building. Six floors. My legs always climb seven.'] },
  { id: 'osvaldo', name: 'Osvaldo, former warden', fig: 'npc_osvaldo', talk: ['Thirty years I guarded the Binding. That is the wall, up there, where the sky should be. Do you know what knocks on it from outside? Someone patient.', 'The wall is not stone. Put your palm on it. It is warm, and it gives a little. Like an eyelid.'] },
  { id: 'livia', name: 'Livia, archivist', fig: 'npc_livia', role: 'quests', talk: ['Tell me what you have done and I will write it down. Written things last a little longer.', 'Every clock brought to me has stopped at seven minutes past three. I no longer repair them. I think they are correct.'] },
  { id: 'gatto', name: 'The cat', fig: 'npc_gatto', talk: ['The cat watches an empty place beside you. After a while it moves over, to make room.', 'Its fur is singed on one side. It has never let anyone wash off the smell.'] },
];

/** Hidden evidence. Never required, never pointed at. Together they say what the city is. */
export interface Evidence { id: string; at: string; title: string; text: string }
export const EVIDENCE: Evidence[] = [
  { id: 'e_clock', at: 'hub', title: 'Stopped clock', text: 'Seven minutes past three. The glass is cracked from the inside, by heat.' },
  { id: 'e_shoe', at: 'hub', title: 'A left shoe', text: 'Red leather, never walked in. Someone has polished it recently.' },
  { id: 'e_wall', at: 'hub', title: 'Names on the wall', text: 'Fifteen names, scratched with a nail. You know all of them. The nail marks are older than any of you.' },
  { id: 'e_lamp', at: 'hub', title: 'Street lamp 7', text: 'It is never lit. Someone has written underneath, very small: I was so tired.' },
  { id: 'e_ash', at: 'run', title: 'Ashtray', text: 'One cigarette, smoked to the filter. In a city where nobody can bear to strike a match.' },
  { id: 'e_crib', at: 'run', title: 'Cradle', text: 'The bars are charred. The blanket is folded, clean, and still warm.' },
  { id: 'e_chart', at: 'run', title: 'Ward chart', text: 'PATIENT 7. Burns to both hands. Does not speak. Asks for paper every night at three. Give it to him, it keeps him quiet.' },
  { id: 'e_stairs', at: 'run', title: 'Stairwell plate', text: 'FLOOR 7. The plate has been painted over in white, many times, by someone in a hurry.' },
  { id: 'e_phone', at: 'run', title: 'Telephone', text: 'Off the hook. A voice, very calm: "Stay on the line. How many people are in the building?"' },
  { id: 'e_draft', at: 'run', title: 'Typed page', text: '"DRAFT 4. In this one there is no fire. In this one they simply were not home." The rest is crossed out so hard the paper is torn.' },
  { id: 'e_bottle', at: 'run', title: 'Empty bottle', text: 'Cheap, clear, finished. On the label, in a careful hand, a date and the word LAST. There are eleven of them, all with the same date.' },
  { id: 'e_gown', at: 'run', title: 'Hospital wristband', text: 'The name has been cut away. Occupation: proofreader.' },
  { id: 'e_drawing', at: 'run', title: 'Child\'s drawing', text: 'A house with seven windows. Someone is waving from each of them. The sky is coloured orange, right to the edges.' },
  { id: 'e_news', at: 'run', title: 'Newspaper, wrong city', text: 'FIFTEEN DEAD ON MILL LANE. The photograph shows the residents on the steps, a summer before. You are looking at Caslon. At Gemma. At Bodo, with a boy on his shoulders.' },
  { id: 'e_ring', at: 'run', title: 'Wedding ring', text: 'Melted open. Inside: S. to the man who fixes everyone\'s mistakes.' },
  { id: 'e_letter', at: 'run', title: 'Returned letter', text: 'To: Rigo. "I tried to write you a city where you grow up. You keep finding out." No signature. It has been posted six times.' },
];

/** Shown once, when all sixteen have been found. */
export const LAST_PAGE: readonly string[] = [
  'Seven, Mill Lane. Seven floors. Fifteen people asleep.',
  'At three in the morning a man who corrected other people\'s mistakes for a living came home with a bottle, sat down beside his son\'s cradle, and lit the last one.',
  'At seven minutes past three he woke up in the street. His hands were burned because he had gone back in. He had gone back in for the wrong door.',
  'Ward C gives him paper every night. He has written them a city with no fire in it, six times. Six times somebody inside it smelled smoke.',
  'This is the seventh draft. In this one the baby grew up.',
  'He is not trying to hurt you. He is trying to finish the sentence before you do.',
];

/** Main path: each step has one goal. */
export interface Step { id: string; goal: string; at?: string; chapter: string }
export const STEPS: Step[] = [
  { id: 'start', goal: 'Survive the White Hour', chapter: 'Prologue' },
  { id: 'meet_bodo', goal: 'Speak to Bodo', at: 'bodo', chapter: 'Chapter I' },
  { id: 'meet_caslon', goal: 'Find Caslon by the Press', at: 'caslon', chapter: 'Chapter I' },
  { id: 'first_pull', goal: 'Pull the lever of the Press', at: 'rotativa', chapter: 'Chapter I' },
  { id: 'brief', goal: 'Hear what Alda has read', at: 'alda', chapter: 'Chapter I' },
  { id: 'run1', goal: 'Descend into the Struck District', at: 'portale', chapter: 'Chapter I' },
  { id: 'debrief', goal: 'Return to Alda', at: 'alda', chapter: 'Chapter I' },
  { id: 'boss', goal: 'Face Minio, the First Reader', at: 'portale', chapter: 'Chapter I' },
  { id: 'free', goal: 'Chapter II will come. Keep descending.', chapter: 'Interlude' },
];

/** Internal calendar: starts on first launch. */
export interface Release { day: number; kind: 'storia' | 'evento' | 'capitolo'; title: string; scene?: string; text?: string; ev?: 'doppio' | 'pigmento'; len?: number }
const sup = (day: number, id: string, name: string): Release => ({ day, kind: 'storia', title: 'Supplement: ' + name, scene: 's_' + id });
const dbl = (day: number): Release => ({ day, kind: 'evento', title: 'Double Edition', text: 'Sorts doubled in every descent.', ev: 'doppio', len: 3 });
const pig = (day: number): Release => ({ day, kind: 'evento', title: 'Week of Colour', text: 'Pigment doubled everywhere.', ev: 'pigmento', len: 4 });
export const RELEASES: Release[] = [
  sup(0, 'brusca', 'Brusca'), sup(1, 'rigo', 'Rigo'), dbl(2), sup(3, 'gemma', 'Gemma'), sup(5, 'moro', 'Moro'), pig(7), sup(7, 'alda', 'Alda'), sup(9, 'tito', 'Tito'), sup(10, 'ottavia', 'Ottavia'), sup(12, 'lazzaro', 'Lazzaro'),
  { day: 14, kind: 'capitolo', title: 'Chapter II: A Preview', scene: 'cap2_teaser' }, dbl(15), sup(17, 'zefiro', 'Zefiro'), sup(19, 'bodo', 'Bodo'), sup(20, 'caslon', 'Caslon'), pig(22), sup(23, 'orfeo', 'Orfeo'), sup(25, 'numa', 'Numa'), sup(27, 'sibilla', 'Sibilla'), sup(30, 'echo', 'Echo'),
];

/** Glosses: roguelike boons for a single descent. */
export type GlossK = 'atk' | 'hp' | 'crit' | 'spd' | 'brk' | 'ult' | 'heal' | 'shield' | 'dot' | 'sp' | 'first' | 'low';
export interface Gloss { id: string; name: string; k: GlossK; v: number; r: 1 | 2 | 3; text: string; author: string }
export const GLOSSES: Gloss[] = [
  { id: 'g1', name: 'Bold', k: 'atk', v: 0.15, r: 1, text: 'Team attack +15%.', author: 'a steady hand' }, { id: 'g2', name: 'Black Letter', k: 'atk', v: 0.3, r: 2, text: 'Team attack +30%.', author: 'the same hand, later' },
  { id: 'g3', name: 'Vellum', k: 'hp', v: 0.2, r: 1, text: 'Max HP +20%.', author: 'someone who asked whose skin' }, { id: 'g4', name: 'Pinprick', k: 'crit', v: 0.12, r: 1, text: 'Critical rate +12%.', author: 'a seamstress' },
  { id: 'g5', name: 'Open Vein', k: 'crit', v: 0.25, r: 3, text: 'Critical rate +25%.', author: 'the seamstress, last note' }, { id: 'g6', name: 'Italic', k: 'spd', v: 0.12, r: 2, text: 'Team speed +12%.', author: 'written while running' },
  { id: 'g7', name: 'Tear', k: 'brk', v: 0.4, r: 1, text: 'Toughness damage +40%.', author: 'illegible' }, { id: 'g8', name: 'Dog-Ear', k: 'ult', v: 25, r: 2, text: 'Start every battle with +25 energy.', author: 'a reader who meant to return' },
  { id: 'g9', name: 'Bookmark', k: 'heal', v: 0.15, r: 1, text: 'Recover 15% HP after every battle.', author: 'a mother' }, { id: 'g10', name: 'Shroud', k: 'shield', v: 0.14, r: 2, text: 'Start every battle with a shield worth 14% of max HP.', author: 'whoever wrapped him' },
  { id: 'g11', name: 'Bleed', k: 'dot', v: 0.5, r: 2, text: 'Damage over time +50%.', author: 'not ink' }, { id: 'g12', name: 'Spare Nib', k: 'sp', v: 2, r: 1, text: 'Start every battle with +2 Signature Points.', author: 'a careful man, struck anyway' },
  { id: 'g13', name: 'First Line', k: 'first', v: 0.4, r: 2, text: 'Enemies start with 40% less Toughness.', author: '"Forgive me, I began it"' }, { id: 'g14', name: 'Last Word', k: 'low', v: 0.45, r: 3, text: 'Below half HP, damage +45%.', author: 'found in a closed fist' },
];
