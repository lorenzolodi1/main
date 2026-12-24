// Costumi procedurali infiniti. Modello: le skin di CS (seme del motivo + "float" di usura = edizione).
import { hsl, light, line, mix, dark, INK } from './draw';
import { buildFigure, type FigureDef, type Rig } from './figure';
import { pick, rng, type Rng } from '../core/rng';
import type { Skin } from '../core/save';
export const RAR = [{ name: 'Comune', col: '#8f97a3' }, { name: 'Rara', col: '#2f8fe8' }, { name: 'Epica', col: '#a94be0' }, { name: 'Miniata', col: '#f0a51c' }] as const;
const PAT = ['Tinta unita', 'Righe', 'Puntinato', 'Tratteggio', 'Tartan', 'Scacchi', 'Bozza', 'Fulmini', 'Stelle', 'Occhi', 'Foglia d\'oro', 'Glitch'] as const;
const N1 = ['Notturno', 'Ribelle', 'Vesperale', 'Corsaro', 'Liturgico', 'Elettrico', 'Autunnale', 'Velenoso', 'Reale', 'Spettrale', 'Circense', 'Marziale', 'Botanico', 'Solare', 'Abissale', 'Teatrale'], N2 = ['di Quarta', 'in Folio', 'Fuori Registro', 'da Duello', 'del Lunedì', 'Senza Data', 'a Rovescio', 'in Corsivo', 'Clandestino', 'da Prima Pagina', 'Mal Rilegato', 'con Dedica'];
export const AURAS = ['Lettere', 'Scintille', 'Pagine', 'Gocce', 'Anelli', 'Schegge'] as const;
export interface Look { name: string; main: string; second: string; accent: string; pants: string; boots: string; hair?: string; pat: number; patName: string; rot: number; size: number; ed: number; edName: string }
const edName = (e: number) => e < 0.07 ? 'Prima tiratura' : e < 0.25 ? 'Fresca di stampa' : e < 0.6 ? 'Edizione corrente' : e < 0.85 ? 'Vissuta' : 'Consumata';
export function look(s: Pick<Skin, 'seed' | 'rarity' | 'ed'>): Look {
  const r = rng(s.seed), h = r() * 360, sch = pick(r, [180, 150, 210, 30, 120, 90]), sat = 0.45 + r() * 0.4, dk = r() < 0.35, L = dk ? 0.2 + r() * 0.1 : 0.42 + r() * 0.18;
  const fade = (c: string) => mix(c, '#b5a99c', Math.max(0, s.ed - 0.35) * 0.55);
  const pat = s.rarity === 0 ? int0(r, 0, 1) : s.rarity === 1 ? int0(r, 1, 5) : s.rarity === 2 ? int0(r, 4, 9) : int0(r, 8, 11);
  return { name: `${pick(r, N1)} ${pick(r, N2)}`, main: fade(hsl(h, sat, L)), second: fade(hsl((h + sch) % 360, sat * 0.7, dk ? 0.42 : 0.16 + r() * 0.1)), accent: s.rarity === 3 ? '#f2c14a' : hsl((h + sch + 40) % 360, 0.8, 0.62), pants: hsl((h + 20) % 360, 0.22, r() < 0.75 ? 0.14 : 0.8), boots: hsl((h + sch) % 360, 0.35, 0.18 + r() * 0.12), hair: s.rarity >= 2 && r() < 0.6 ? hsl(r() * 360, 0.35 + r() * 0.4, 0.25 + r() * 0.5) : undefined, pat, patName: PAT[pat], rot: Math.floor(r() * 4) * 45 - 45 + r() * 20, size: 26 + r() * 22, ed: s.ed, edName: edName(s.ed) };
}
const int0 = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
export function patternDef(id: string, k: Look): string {
  const z = k.size, a = k.accent, b = light(k.main, 0.28), d = dark(k.main, 0.5), w = `patternUnits="userSpaceOnUse" patternTransform="rotate(${k.rot.toFixed(0)})"`, bg = (W: number, H = W) => `<rect width="${W}" height="${H}" fill="${k.main}"/>`, P = (W: number, H: number, s: string) => `<pattern id="${id}" width="${W}" height="${H}" ${w}>${bg(W, H)}${s}</pattern>`, R = (x: number, y: number, W: number, H: number, c: string, o = 1) => `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${c}" opacity="${o}"/>`;
  switch (k.pat) {
    case 1: return P(z, z, R(0, 0, z * 0.36, z, a)); case 2: return P(z, z, `<circle cx="${z / 2}" cy="${z / 2}" r="${z * 0.27}" fill="${a}"/>`);
    case 3: return P(z * 0.5, z * 0.5, line(`M0 0L${z / 2} ${z / 2}`, d, 3)); case 4: return P(z * 1.6, z * 1.6, R(0, 0, z * 0.6, z * 1.6, b, 0.7) + R(0, 0, z * 1.6, z * 0.6, b, 0.7) + R(z, 0, 4, z * 1.6, a) + R(0, z, z * 1.6, 4, a));
    case 5: return P(z, z, R(0, 0, z / 2, z / 2, a) + R(z / 2, z / 2, z / 2, z / 2, a)); case 6: return P(z * 2.4, z * 1.4, [0.15, 0.45, 0.75, 1.05].map((y, i) => R(4, z * y, z * (1.4 + ((i * 7) % 5) * 0.18), 5, b)).join('') + line(`M4 ${z * 0.5}L${z * 2} ${z * 0.42}`, a, 4));
    case 7: return P(z * 1.5, z * 1.5, `<path d="M${z * 0.8} 0L${z * 0.25} ${z * 0.8}L${z * 0.65} ${z * 0.75}L${z * 0.45} ${z * 1.45}L${z * 1.15} ${z * 0.55}L${z * 0.75} ${z * 0.6}Z" fill="${a}"/>`);
    case 8: { let s = ''; for (let i = 0; i < 10; i++) { const t = (i / 10) * 6.283, q = i % 2 ? 0.17 : 0.42; s += `${i ? 'L' : 'M'}${(z * 0.6 + Math.cos(t) * z * q).toFixed(1)} ${(z * 0.6 + Math.sin(t) * z * q).toFixed(1)}`; } return P(z * 1.2, z * 1.2, `<path d="${s}Z" fill="${a}"/>`); }
    case 9: return P(z * 1.7, z * 1.2, `<ellipse cx="${z * 0.8}" cy="${z * 0.6}" rx="${z * 0.6}" ry="${z * 0.32}" fill="#fff6e4" stroke="${INK}" stroke-width="3"/><circle cx="${z * 0.8}" cy="${z * 0.6}" r="${z * 0.22}" fill="${a}"/><circle cx="${z * 0.8}" cy="${z * 0.6}" r="${z * 0.09}" fill="${INK}"/>`);
    case 10: return P(z * 2, z * 2, line(`M0 ${z}Q${z * 0.5} ${z * 0.2} ${z} ${z}T${z * 2} ${z}M${z} 0Q${z * 1.6} ${z * 0.6} ${z} ${z}Q${z * 0.4} ${z * 1.5} ${z} ${z * 2}`, '#f2c14a', 5) + `<circle cx="${z}" cy="${z}" r="7" fill="#f2c14a"/>`);
    case 11: return P(z * 2, z, R(0, 0, z * 1.1, z * 0.2, a) + R(z * 0.6, z * 0.34, z * 1.4, z * 0.12, '#35e0ff') + R(z * 0.1, z * 0.62, z * 0.7, z * 0.2, '#ff3d7f'));
    default: return `<pattern id="${id}" width="10" height="10" ${w}>${bg(10)}</pattern>`;
  }
}
/** Applica il costume: nuova tavolozza + motivo sulla stoffa principale. */
export function dress(def: FigureDef, s: Pick<Skin, 'seed' | 'rarity' | 'ed'>): Rig {
  const k = look(s), rig = buildFigure({ ...def, pal: { ...def.pal, main: k.main, second: k.second, accent: k.accent, pants: def.legs === 'bare' ? def.pal.pants : k.pants, boots: k.boots, hair: k.hair ?? def.pal.hair } });
  if (k.pat === 0) return rig; const id = 'pt' + s.seed.toString(36);
  rig.parts = rig.parts.map((p, i) => p.svg.includes(`fill="${k.main}"`) && !p.id.startsWith('face') ? { ...p, svg: `<defs>${patternDef(id + i, k)}</defs>` + p.svg.replaceAll(`fill="${k.main}"`, `fill="url(#${id + i})"`) } : p);
  return rig;
}
export const inkColor = (seed: number) => { const r = rng(seed); return hsl(r() * 360, 0.85, 0.58); };
export const auraKind = (seed: number) => AURAS[Math.floor(rng(seed)() * AURAS.length)];
export function skinName(s: Skin): string { return s.slot === 'costume' ? look(s).name : s.slot === 'aura' ? `Aura: ${auraKind(s.seed)}` : `Inchiostro n. ${s.seed % 9973}`; }
