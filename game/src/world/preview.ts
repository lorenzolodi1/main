import '../ui/fonts.css';
import { load } from '../core/save';
import { Stage } from '../gfx/stage';
import { Hub } from './hub';
load(); await Promise.all(['Anton', 'Abril Fatface', 'Grenze', 'Barlow'].map(f => document.fonts.load(`40px "${f}"`)));
const st = new Stage(document.getElementById('c') as HTMLCanvasElement);
const q = new URLSearchParams(location.search);
if (q.get('room')) { const { Room, THEMES } = await import('./room'); const r = await Room.make(st, 'rigo', +q.get('room')!, 'fight', THEMES[+(q.get('t') ?? 0)]); const { rng } = await import('../core/rng'); const R = rng(3); for (const f of ['virgola', 'parentesi', 'asterisco']) { const [x, z] = r.spawnPoint(R); await r.addFoe([f], x, z, false); } r.addChest(1.4, 4); r.locked = true; if (q.get('z')) { r.player.p.z = +q.get('z')!; r.look.z = +q.get('z')!; } st.set(r); await new Promise(() => {}); }
const h = await Hub.make(st, 'rigo', [{ id: 'bodo', fig: 'bodo', x: -1.8, z: 5.4, h: 2.05 }, { id: 'alda', fig: 'alda', x: 2, z: 2.2, flip: true }, { id: 'caslon', fig: 'caslon', x: -2, z: -5.6 }, { id: 'nerina', fig: 'npc_nerina', x: -3.1, z: 1.9 }, { id: 'tullio', fig: 'npc_tullio', x: 3.2, z: 3.2, flip: true }, { id: 'pia', fig: 'npc_pia', x: 1.4, z: -2.6, h: 1.4 }]);
const z = new URLSearchParams(location.search).get('z'); if (z) { h.player.p.z = +z; h.look.z = +z; }
st.set(h); (window as any).h = h;
