// I Refusi: creature fatte di lettere dimenticate. Ogni nemico è un glifo che si è rotto.
import { BONE, INK, Pt, brush, curve, dark, f, g, hatch, line, path, poly, shape, clip } from './draw';
import type { Bone, Part, Rig, Slot } from './figure';

const T = (ch: string, x: number, y: number, s: number, fill: string, font = 'Abril Fatface', o: { st?: number; rot?: number; shade?: boolean; flip?: boolean } = {}) => {
  const at = `x="${x}" y="${y}" font-family="${font}" font-size="${s}" text-anchor="middle" ${o.rot || o.flip ? `transform="${o.rot ? `rotate(${o.rot} ${x} ${y - s * .3})` : ''}${o.flip ? `translate(${2 * x} 0) scale(-1 1)` : ''}"` : ''}`;
  const e = ch.replace('&', '&amp;').replace('<', '&lt;');
  return `<text ${at} fill="${fill}" stroke="${INK}" stroke-width="${o.st ?? 10}" stroke-linejoin="round" paint-order="stroke">${e}</text>` + (o.shade === false ? '' : `<text ${at} dx="${-s * .035}" fill="${dark(fill, .5)}" opacity=".55">${e}</text><text ${at} dx="${s * .02}" dy="${-s * .012}" fill="${fill}">${e}</text>`);
};
/** Occhio dei Refusi: anello stampato male, fuori registro. */
export const eye = (x: number, y: number, r: number, iris = '#e5342b', look = -0.25, lid = 0): string => {
  const d = curve([[x - r * 1.35, y + r * .1, 1], [x - r * .5, y - r * .85], [x + r * .5, y - r * .85], [x + r * 1.35, y + r * .1, 1], [x + r * .5, y + r * .8], [x - r * .5, y + r * .8]]);
  const cx = x + look * r;
  return path(d, '#fdf6ee') + clip(d, `<circle cx="${f(cx)}" cy="${f(y)}" r="${f(r * .72)}" fill="${iris}"/><circle cx="${f(cx)}" cy="${f(y)}" r="${f(r * .34)}" fill="${INK}"/><circle cx="${f(cx + r * .22)}" cy="${f(y - r * .26)}" r="${f(r * .16)}" fill="#fff"/>` + (lid ? path(`M${x - r * 2} ${y - r * 2}h${r * 4}v${r * (1.1 + lid)}l${-r * 4} ${r * .5}Z`, INK) : '')) + line(d, INK, r * .24) + [-.9, -.4, .1, .6].map(k => path(brush([[x + k * r, y - r * .8], [x + k * r * 1.3, y - r * 1.4]], r * .2, r * .2, 0), INK)).join('');
};
const teeth = (x0: number, x1: number, y: number, h: number, n: number, up = false): string => { const pts: Pt[] = []; for (let i = 0; i <= n * 2; i++) pts.push([x0 + ((x1 - x0) * i) / (n * 2), y + (i % 2 ? (up ? -h : h) : 0)]); return shape(poly(pts), '#fdf6ee', { lw: 2.6 }); };
const leg = (L: number, w: number, c: string) => shape(curve([[-w / 2, -6], [w / 2, -6], [w * .3, L * .5], [w * .5, L - 6], [w * 1.2, L + 6], [-w * .9, L + 6], [-w * .4, L * .5]]), c, { sh: poly([[-w * 2, -20], [-1, -20], [-1, L + 20], [-w * 2, L + 20]]) });
const claw = (L: number, w: number, c: string) => shape(curve([[-w / 2, -8], [w / 2, -8], [w * .4, L * .6], [w * .7, L * .8], [w * 1.3, L * 1.15, 1], [w * .3, L * .98], [w * .1, L * 1.25, 1], [-w * .3, L * .98], [-w * 1.1, L * 1.1, 1], [-w * .6, L * .8], [-w * .4, L * .6]]), c, { sh: poly([[-w * 2, -20], [-1, -20], [-1, L * 1.4], [-w * 2, L * 1.4]]) });

type P = [id: string, svg: string, box: readonly [number, number, number, number]];
type B = [id: string, parent: string | undefined, x: number, y: number];
const rig = (height: number, parts: P[], bones: B[], slots: [string, string][]): Rig => ({
  parts: parts.map(([id, svg, box]): Part => ({ id, svg, box })), bones: [['root', undefined, 0, 0] as B, ...bones].map(([id, parent, x, y]): Bone => ({ id, parent, x, y })),
  slots: slots.map(([part, bone]): Slot => ({ part, bone })), height, foot: 0,
});

// Tutti guardano a SINISTRA (verso la squadra). Bone comuni: hips, torso, armN, armF, legN, legF, head
export const REFUSI: Record<string, () => Rig> = {
  // virgola: fiammella inchiostrata, il nemico base
  virgola: () => rig(330, [
    ['b', T(',', 0, 0, 900, '#3a2d4d', 'Abril Fatface', { st: 14 }) + '', [-150, -330, 300, 480]],
    ['f', eye(-14, -92, 30, '#e5342b', -.3, .1) + path(brush([[-62, -34], [-20, -20], [30, -40]], 9, 0, 0), INK) + teeth(-52, 18, -30, 14, 4), [-90, -160, 160, 170]],
    ['t', shape(curve([[0, 0], [40, -30], [96, -40, 1], [60, 0], [100, 30, 1], [40, 26]]), '#e5342b'), [-20, -60, 140, 110]],
  ], [['hips', 'root', 0, -190], ['torso', 'hips', 0, 60], ['tail', 'torso', 62, -110], ['head', 'torso', 0, 0]], [['t', 'tail'], ['b', 'torso'], ['f', 'head']]),

  // asterisco: ragno di richiami a piè di pagina
  asterisco: () => {
    const legs: [string, string][] = [], bones: B[] = [['hips', 'root', 0, -170], ['torso', 'hips', 0, 0], ['head', 'torso', 0, 0]];
    [[-60, 26, 1.25], [-34, 44, .7], [40, 44, -.6], [66, 22, -1.2], [-52, -10, 1.9], [60, -12, -1.9]].forEach(([x, y], i) => { bones.push(['l' + i, 'hips', x, y]); legs.push(['leg', 'l' + i]); });
    return rig(320, [
      ['leg', shape(curve([[-9, 0], [9, -4], [14, 60], [4, 108], [-14, 170, 1], [-10, 104], [-4, 60]]), '#1f1a2b', { sh: poly([[-30, -10], [0, -10], [0, 180], [-30, 180]]) }) + path(poly([[-14, 52], [16, 46], [14, 60], [-10, 66]]), '#f0b41c'), [-30, -20, 60, 200]],
      ['b', T('*', 0, 172, 520, '#f0b41c', 'Abril Fatface', { st: 16 }), [-150, -170, 300, 300]],
      ['f', `<circle r="62" fill="${INK}"/>` + eye(0, -2, 38, '#8a3fc4', -.3) + eye(-44, 34, 12, '#8a3fc4') + eye(42, 36, 10, '#8a3fc4'), [-80, -80, 160, 160]],
    ], bones, [...legs.slice(4), ...legs.slice(0, 4), ['b', 'torso'], ['f', 'head']]);
  },

  // parentesi: due ganasce che si chiudono sul nulla
  parentesi: () => rig(380, [
    ['l', T('(', 0, 120, 430, BONE, 'Abril Fatface', { st: 16 }), [-110, -250, 220, 460]],
    ['r', T(')', 0, 120, 430, BONE, 'Abril Fatface', { st: 16 }), [-110, -250, 220, 460]],
    ['m', shape(curve([[-70, -110], [0, -140], [70, -110], [84, 0], [60, 110], [0, 138], [-60, 110], [-84, 0]]), '#1f3f8f', { sh: curve([[-120, -150], [-20, -140], [-20, 140], [-120, 150]]), in: hatch(-90, -130, 180, 260, 10, -40, INK, 2, .45) }) + eye(-30, -44, 24, '#35c4ff') + eye(34, -48, 20, '#35c4ff') + path(curve([[-62, 14], [0, 4], [58, 12], [44, 74], [0, 92], [-48, 74]]), INK) + teeth(-58, 54, 13, 26, 5) + teeth(-44, 42, 78, 24, 4, true), [-120, -170, 240, 340]],
    ['leg', leg(70, 20, '#1f1a2b'), [-40, -20, 90, 110]],
  ], [['hips', 'root', 0, -190], ['torso', 'hips', 0, 0], ['head', 'torso', 0, 0], ['armN', 'torso', -112, 0], ['armF', 'torso', 120, 0], ['legN', 'hips', -34, 114], ['legF', 'hips', 36, 114]], [['leg', 'legF'], ['leg', 'legN'], ['r', 'armF'], ['m', 'head'], ['l', 'armN']]),

  // errore: la E maiuscola gotica che marcia al contrario
  capolettera: () => rig(560, [
    ['b', shape(poly([[-170, -200], [160, -214], [176, 176], [-156, 190]]), '#8c2a22', { lw: 8, sh: poly([[-190, -220], [-90, -220], [-70, 220], [-190, 220]]), in: hatch(-170, -200, 340, 390, 14, -45, '#e3b04b', 2.4, .5) }) + line(poly([[-150, -180], [142, -192], [156, 158], [-138, 170]]), '#e3b04b', 6) + [[-150, -180], [142, -192], [156, 158], [-138, 170]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#e3b04b" stroke="${INK}" stroke-width="5"/>`).join('') + T('R', 4, 136, 400, BONE, 'Grenze', { st: 14, flip: true }), [-200, -230, 400, 440]],
    ['f', eye(-46, -56, 34, '#e5342b', -.3, .12) + eye(44, -62, 24, '#e5342b', -.3), [-110, -120, 210, 130]],
    ['leg', leg(150, 46, '#2b1a20'), [-60, -20, 140, 190]],
    ['arm', claw(170, 40, '#2b1a20'), [-60, -20, 130, 250]],
  ], [['hips', 'root', 0, -160], ['torso', 'hips', 0, -170], ['head', 'torso', 0, 0], ['armN', 'torso', -156, -20], ['armF', 'torso', 158, -30], ['legN', 'hips', -76, 6], ['legF', 'hips', 82, 2]], [['arm', 'armF'], ['leg', 'legF'], ['leg', 'legN'], ['b', 'torso'], ['f', 'head'], ['arm', 'armN']]),

  // sbarrato: chi è stato cancellato con un tratto di penna
  barrato: () => rig(520, [
    ['b', shape(curve([[-60, -190], [0, -220], [64, -190], [92, -60], [70, 90], [110, 200, 1], [60, 170], [30, 214, 1], [0, 172], [-36, 216, 1], [-60, 168], [-104, 204, 1], [-80, 80], [-96, -60]]), '#d9d2c4', { sh: curve([[-140, -230], [-26, -220], [-30, 40], [-50, 230], [-140, 230]]), lw: 5, in: [-130, -96, -62, -28, 6, 40, 74, 108, 142].map((y, i) => line(`M-120 ${y}H${70 + (i * 37) % 50}`, '#8f8496', 5, 'stroke-dasharray="26 9 40 8 16 10"')).join('') }), [-130, -240, 260, 470]],
    ['h', shape(curve([[-50, -30], [-40, -96], [10, -116], [58, -86], [60, -20], [30, 22], [-24, 20]]), '#d9d2c4', { sh: curve([[-80, -120], [-14, -120], [-20, 40], [-80, 40]]), lw: 5 }) + eye(-14, -48, 17, INK, 0) + eye(32, -50, 14, INK, 0) + shape(poly([[-92, -72], [96, -98], [98, -72], [-90, -44]]), INK, { lw: 0 }) + path(brush([[-92, -52], [0, -70], [104, -88]], 16, 5, 3), '#e5342b') + line('M-14 -6l10 8l8 -8l10 7l8 -8', INK, 4), [-110, -130, 230, 170]],
    ['arm', claw(190, 30, '#d9d2c4'), [-50, -20, 110, 260]],
  ], [['hips', 'root', 0, -220], ['torso', 'hips', 0, 0], ['head', 'torso', -6, -206], ['armN', 'torso', -76, -140], ['armF', 'torso', 78, -140]], [['arm', 'armF'], ['b', 'torso'], ['h', 'head'], ['arm', 'armN']]),

  // elite: la & che non lascia andare nessuno
  legame: () => rig(600, [
    ['b', T('&', 0, 220, 640, '#8a3fc4', 'Abril Fatface', { st: 18 }), [-300, -330, 600, 600]],
    ['f', eye(-30, -118, 34, '#f0b41c', -.3) + eye(-46, 96, 44, '#f0b41c', -.3, .1) + teeth(-120, 10, 166, 22, 6), [-180, -190, 260, 400]],
    ['arm', line('M0 0C40 60 -40 120 10 190', INK, 26) + line('M0 0C40 60 -40 120 10 190', '#e5342b', 15) + g('translate(10 190)', claw(60, 26, '#e5342b')), [-60, -20, 130, 310]],
  ], [['hips', 'root', 0, -250], ['torso', 'hips', 0, 0], ['head', 'torso', 0, 0], ['armN', 'torso', -150, -40], ['armF', 'torso', 150, -60]], [['arm', 'armF'], ['b', 'torso'], ['f', 'head'], ['arm', 'armN']]),

  npc_gatto: () => rig(200, [
    ['b', shape(curve([[-70, 0, 1], [-84, -70], [-50, -120], [-54, -186, 1], [-20, -158], [22, -158], [54, -186, 1], [52, -112], [74, -60], [66, 0, 1]]), '#2a2433', { lw: 5, sh: curve([[-100, -200], [-30, -200], [-34, 10], [-100, 10]]) }) + eye(-20, -116, 14, '#f0b41c', 0) + eye(26, -116, 13, '#f0b41c', 0) + path(poly([[-3, -98], [9, -98], [3, -90]]), '#e87aa0') + line('M-52 -72Q2 -54 54 -72', '#e5342b', 9) + `<circle cx="2" cy="-58" r="9" fill="#e3b04b" stroke="${INK}" stroke-width="3"/>`, [-110, -210, 220, 230]],
    ['t', shape(curve([[0, 0], [30, -10], [60, -60], [50, -110], [70, -100], [82, -50], [50, 16], [6, 22]]), '#2a2433', { lw: 5 }), [-20, -130, 120, 170]],
  ], [['hips', 'root', 0, 0], ['torso', 'hips', 0, 0], ['tail', 'hips', 54, -20]], [['t', 'tail'], ['b', 'torso']]),

  // BOSS cap.1 — MINIO, il Primo Proto: cardinale-pressa, miniatura e macchina
  minio: () => rig(980, [
    ['halo', (() => { let s = ''; for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283, r = i % 2 ? 236 : 276; s += `${i ? 'L' : 'M'}${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`; } const letters = 'NOMINATIMDELENDIOMNES'.split('').map((c, i, a) => `<text transform="rotate(${(i / a.length) * 360}) translate(0 -178)" text-anchor="middle" font-family="Grenze" font-size="50" fill="${INK}">${c}</text>`).join(''); return shape(s + 'Z', '#e3b04b', { lw: 8 }) + `<circle r="220" fill="${BONE}" stroke="${INK}" stroke-width="7"/>` + letters + `<circle r="158" fill="#8c1f1a" stroke="${INK}" stroke-width="7"/>`; })(), [-290, -290, 580, 580]],
    ['robe', shape(curve([[-110, -330], [0, -372], [112, -332], [160, -150], [236, 140], [290, 330, 1], [180, 300], [110, 340, 1], [20, 302], [-80, 342, 1], [-160, 300], [-286, 336, 1], [-230, 130], [-156, -150]]), '#d6301f', { lw: 8, sh: [curve([[-340, -400], [-70, -370], [-70, -120], [-150, 360], [-340, 360]]), curve([[60, 0], [84, 0], [130, 340], [80, 340]])], in: hatch(-260, 0, 200, 330, 14, -72, INK, 2.6, .4) + path(curve([[-300, 268], [0, 240], [300, 268], [300, 300], [0, 272], [-300, 300]]), '#e3b04b') }) + shape(poly([[-44, -330], [48, -334], [74, 300], [-66, 304]]), BONE, { lw: 6, sh: poly([[-80, -340], [-20, -340], [-34, 310], [-90, 310]]), in: ['M', 'I', 'N', 'I', 'O'].map((c, i) => T(c, 6, -210 + i * 112, 104, '#8c1f1a', 'Grenze', { st: 0, shade: false })).join('') }), [-300, -390, 600, 740]],
    ['h', shape(curve([[-74, 4, 1], [-80, -90], [-40, -150], [10, -160], [62, -146], [86, -84], [74, 6, 1], [0, 24]]), '#8f97a3', { lw: 6, sh: curve([[-120, -180], [-24, -160], [-24, 40], [-120, 40]]) }) + path(curve([[-56, -76], [0, -88], [62, -78], [62, -56], [0, -62], [-56, -52]]), INK) + eye(-24, -68, 15, '#f0b41c', -.4) + eye(36, -70, 13, '#f0b41c', -.4) + line('M-50 -30H60M-46 -14H56', INK, 5) + shape(curve([[-100, -138, 1], [-86, -260], [0, -372, 1], [92, -262], [108, -140, 1], [0, -160]]), '#d6301f', { lw: 7, sh: curve([[-130, -380], [-10, -380], [-28, -130], [-130, -130]]), in: path(poly([[-10, -380], [16, -380], [22, -140], [-16, -140]]), '#e3b04b') }) + T('¶', 4, -196, 120, BONE, 'Grenze', { st: 7, shade: false }), [-130, -390, 260, 430]],
    ['arm', shape(curve([[-44, -20], [40, -30], [66, 90], [90, 210, 1], [0, 232], [-86, 214, 1], [-56, 90]]), '#d6301f', { lw: 7, sh: poly([[-120, -40], [-8, -40], [-16, 260], [-120, 260]]) }) + path(poly([[-86, 196], [90, 190], [90, 212], [-86, 218]]), '#e3b04b') + g('translate(0 222)', shape(poly([[-20, 0], [20, 0], [20, 60], [-20, 60]]), '#6f7480', { lw: 5 }) + shape(poly([[-92, 56], [92, 56], [92, 124], [-92, 124]]), '#4b4f5b', { lw: 7, sh: poly([[-100, 50], [-20, 50], [-20, 130], [-100, 130]]) }) + `<g transform="scale(-1 1)">${T('DELE', 0, 112, 56, '#e3b04b', 'Anton', { st: 0, shade: false })}</g>` + shape(poly([[-98, 122], [98, 122], [98, 140], [-98, 140]]), '#e5342b', { lw: 5 })), [-120, -50, 240, 430]],
  ], [['hips', 'root', 0, -350], ['torso', 'hips', 0, 0], ['halo', 'torso', 10, -420], ['head', 'torso', 4, -350], ['armN', 'torso', -150, -260], ['armF', 'torso', 156, -262]], [['halo', 'halo'], ['arm', 'armF'], ['robe', 'torso'], ['h', 'head'], ['arm', 'armN']]),
};

