// Foglio di controllo per gli artisti: /art.html?ids=rigo,alda&mode=full|bust|expr
import { buildFigure, rigToSvg, EXPRS } from './figure';
import { FIG } from './cast';
import { REFUSI } from './refusi';
import { STAND, BUST } from './poses';
import '../ui/fonts.css';
import { getAtlas } from './atlas';
import { drawRig } from './draw2d';
import { CLIPS, Animator as AnimatorRef } from './anim';
const q = new URLSearchParams(location.search), ids = (q.get('ids') ?? Object.keys(FIG).join(',')).split(','), mode = q.get('mode') ?? 'full';
const r = document.getElementById('r')!; r.style.cssText = 'display:flex;flex-wrap:wrap';
if (mode === 'clips') for (const id of ids) {
  const at = await getAtlas(id, () => buildFigure(FIG[id]), 0.6), c = document.createElement('canvas'), names = ['idle', 'run', 'slash', 'smash', 'thrust', 'punch', 'cast', 'hit', 'ko', 'win'], us = [0.05, 0.3, 0.43, 0.7, 0.9];
  c.width = us.length * 2 * 300; c.height = names.length / 2 * 290; const x = c.getContext('2d')!; r.append(c);
  console.warn('atlas', at.size.join('x'));
  names.forEach((nm, i) => us.forEach((u, j) => { const cl = CLIPS[nm]; const k = cl.keys; let pose = cl.fn?.(u, 0); if (k) { const a = new (AnimatorRef)(at.rig, 'idle'); a.play(nm); for (let t = 0; t < u * cl.dur; t += 1 / 60) a.update(1 / 60); pose = a.pose; } drawRig(x, at, pose!, cl.expr ?? 'neutral', { x: 130 + j * 300 + (i % 2) * 1500, y: 270 + Math.floor(i / 2) * 290, scale: 0.27 }); }));
}
else if (mode === 'refusi') for (const k of Object.keys(REFUSI)) { const rg = REFUSI[k](); r.insertAdjacentHTML('beforeend', `<div style="width:360px"><svg viewBox="-360 ${-Math.max(560, rg.height + 60)} 720 ${Math.max(560, rg.height + 60) + 40}" style="width:100%;height:480px">${rigToSvg(rg, { armN: { r: k === 'parentesi' ? 0 : .3 }, armF: { r: k === 'parentesi' ? 0 : -.3 }, l0: { r: 1.1 }, l1: { r: .4 }, l2: { r: -.4 }, l3: { r: -1.1 }, l4: { r: 1.9 }, l5: { r: -1.9 } })}</svg></div>`); }
else for (const id of ids) {
  const rig = buildFigure(FIG[id]);
  const list = mode === 'expr' ? EXPRS : (['neutral'] as const);
  for (const e of list) {
    const vb = mode === 'full' ? '-260 -900 560 960' : `-170 ${-rig.height - 40} 340 440`;
    r.insertAdjacentHTML('beforeend', `<div style="width:${q.get('w') ?? 300}px"><svg viewBox="${vb}" style="display:block;width:100%">${rigToSvg(mode === 'full' ? rig : { ...rig, slots: rig.slots.filter(s => s.bone !== 'weapon' && s.bone !== 'off') }, mode === 'full' ? STAND : BUST, e)}</svg></div>`);
  }
}
document.fonts.ready.then(() => document.body.dataset.ready = '1');
