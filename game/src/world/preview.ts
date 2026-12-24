// Dev only: walk-throughs of the places. ?room=seed&t=theme&k=kind&far=1  |  (hub) ?z=
import '../ui/fonts.css';
import { load } from '../core/save';
import { Stage } from '../gfx/stage';
import { Hub } from './hub';
import { Room, THEMES, type RoomKind } from './room';
import { U } from '../gfx/toon';
(window as any).dbg = () => (st as any).view; load(); await Promise.all(['Anton', 'Abril Fatface', 'Grenze', 'Special Elite', 'Barlow'].map(f => document.fonts.load(`40px "${f}"`)));
const st = new Stage(document.getElementById('c') as HTMLCanvasElement), q = new URLSearchParams(location.search), far = q.has('far');
if (q.get('room')) { const kind = (q.get('k') ?? 'fight') as RoomKind, r = await Room.make(st, 'rigo', +q.get('room')!, kind, THEMES[+(q.get('t') ?? 0)]); for (const [i, [x, z]] of r.plan.foes.entries()) await r.addFoe([['virgola', 'parentesi', 'asterisco'][i]], x, z, false); if (r.plan.foes.length) r.addChest(...r.plan.chest); if (kind === 'boss') await r.addFoe(['minio'], 0, -6.4, true); r.locked = true; if (q.get('z')) { r.player.p.set(+(q.get('x') ?? 0), 0, +q.get('z')!); } if (far) { r.dist = 46; r.pitch = 1; r.bounds = { x0: 0, x1: 0, z0: 0, z1: 0 }; r.look.set(0, 0, 0); } st.set(r); if (far) U.fogR.value.set(40, 80); }
else { const h = await Hub.make(st, 'rigo', [{ id: 'bodo', fig: 'bodo', x: -1.9, z: 5.2 }, { id: 'alda', fig: 'alda', x: 1.9, z: 1.6, flip: true }, { id: 'caslon', fig: 'caslon', x: -2.1, z: -5.6 }, { id: 'nerina', fig: 'npc_nerina', x: -3.1, z: 1.9 }, { id: 'tullio', fig: 'npc_tullio', x: 3.2, z: 3.2, flip: true }, { id: 'pia', fig: 'npc_pia', x: -1, z: -1.6 }, { id: 'gatto', fig: 'npc_gatto', x: 1.7, z: -4.3 }]); if (q.get('z')) { h.player.p.z = +q.get('z')!; h.look.z = +q.get('z')!; } st.set(h); }
