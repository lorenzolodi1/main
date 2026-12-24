// Punto unico per ottenere l'atlas di un personaggio, costume compreso.
import { getAtlas, type Atlas } from './atlas';
import { buildFigure, type Rig } from './figure';
import { FIG } from './cast';
import { REFUSI } from './refusi';
import { dress } from './cosmetics';
import { save } from '../core/save';
export const skinOf = (id: string, slot: 'skin' | 'aura' | 'ink') => { const k = save()?.chars[id]?.[slot]; return k ? save().skins.find(s => s.id === k) : undefined; };
export function rigAtlas(id: string, scale = 0.62, skinId?: string | null): Promise<Atlas> {
  if (REFUSI[id]) return getAtlas(id, REFUSI[id], id === 'minio' ? (scale > 1 ? 0.9 : 0.5) : scale);
  const s = skinId === null ? undefined : skinId ? save().skins.find(x => x.id === skinId) : skinOf(id, 'skin');
  return getAtlas(id + (s ? ':' + s.id : ''), (): Rig => s ? dress(FIG[id], s) : buildFigure(FIG[id]), scale);
}
