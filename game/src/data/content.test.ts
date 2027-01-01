import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARS } from './characters';
import { DOSSIER } from './dossier';
import { EVIDENCE, INTRO, NPCS, RELEASES, SCENES, STEPS } from './story';
import { FIRST, REST, TALK } from './talk';

const src = resolve(import.meta.dirname, '..'), code = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts')).map(f => readFileSync(join(src, f), 'utf8')).join('\n');
describe('content', () => {
  it('every scene the code asks for exists', () => { for (const m of code.matchAll(/\b(?:scene|full)\('([a-z_0-9]+)'\)/g)) expect(Object.keys(SCENES)).toContain(m[1]); for (const r of RELEASES) if (r.scene) expect(Object.keys(SCENES)).toContain(r.scene); });
  it('everyone who speaks exists', () => { const who = new Set([...CHARS.map(c => c.id), ...NPCS.map(n => n.id), ...NPCS.map(n => n.fig), 'minio', '']); for (const s of Object.values(SCENES)) for (const l of s.lines) expect(who, `${s.id}: ${l[0]}`).toContain(l[0]); for (const l of [...Object.values(TALK).flatMap(t => t.chat.flat()), ...REST.flat()]) expect(who, l[2]).toContain(l[0]); });
  it('everyone you can meet has something to say', () => { for (const id of [...CHARS.map(c => c.id).filter(x => x !== 'rigo'), ...NPCS.map(n => n.id)]) { expect(TALK[id]?.say.length, id).toBeGreaterThan(1); expect(TALK[id].chat.length, id).toBeGreaterThan(0); for (const c of TALK[id].chat) expect(new Set(c.map(l => l[0])), id).toEqual(new Set([id, 'rigo'])); } });
  it('no line is too long for the box', () => { for (const t of [...Object.values(SCENES).flatMap(s => s.lines.map(l => l[2])), ...Object.values(TALK).flatMap(t => [...t.say, ...t.chat.flat().map(l => l[2])]), ...REST.flat().map(l => l[2])]) expect(t.length, t).toBeLessThanOrEqual(230); });
  it('every character has testimony, a body and four recorded lines', () => { const d = readFileSync(resolve(src, '../packs/voice.bin')), h = JSON.parse(d.subarray(4, 4 + d.readUInt32LE(0)).toString()); for (const c of CHARS) { expect(DOSSIER[c.id]?.t2 && DOSSIER[c.id].t3, c.id).toBeTruthy(); for (const q of ['basic', 'skill', 'hurt', 'ult']) expect(h, c.id).toHaveProperty(`${c.id}_${q}`); expect(readdirSync(resolve(src, '../packs/chara'))).toContain(c.id + '.bin'); } });
  it('every sound the code plays is recorded', () => { const d = readFileSync(resolve(src, '../packs/sfx.bin')), h = JSON.parse(d.subarray(4, 4 + d.readUInt32LE(0)).toString()); for (const m of code.matchAll(/\bsfx\('([a-z0-9]+)'/g)) expect(Object.keys(h)).toContain(m[1]); for (const m of code.matchAll(/\bmusic\('([a-z]+)'/g)) expect(readdirSync(resolve(src, '../packs/music'))).toContain(m[1] + '.ogg'); });
  it('nothing is left in Italian', () => { const T = [...INTRO, ...EVIDENCE.flatMap(e => [e.title, e.text]), ...STEPS.map(s => s.goal), ...Object.values(SCENES).flatMap(s => s.lines.map(l => l[2])), ...Object.values(FIRST), ...Object.values(TALK).flatMap(t => [...t.say, ...t.chat.flat().map(l => l[2])]), ...REST.flat().map(l => l[2]), ...CHARS.flatMap(c => [c.title, c.bio, c.quote, c.price, c.passive.desc])]; for (const t of T) expect(t).not.toMatch(/\b(della|delle|degli|che|perché|sono|questo|questa|anche|nella|alla|uno|gli)\b/i); });
});
