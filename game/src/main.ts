import './ui/style.css';
import { load, flush, save } from './core/save';
import { Stage } from './gfx/stage';
import { boot } from './game';
import { covered, goBack } from './ui/nav';
import { world } from './ui/dom';
import { music, setActive, unlock } from './core/audio';
/** 1rem = 1/10 della larghezza utile, limitata dall'altezza: niente si rompe da 4:3 a 22:9. */
function layout() {
  const W = innerWidth, H = innerHeight, w = Math.min(W, H * 0.64), u = Math.min(w / 10, H / 17.2), ins = window.__ERRATA_BOOT__?.insets, d = document.documentElement;
  d.style.fontSize = u.toFixed(3) + 'px'; d.style.setProperty('--w', w + 'px'); d.classList.toggle('full', w >= W - 1); d.classList.toggle('wide', w / u > 10.2);
  if (ins) { d.style.setProperty('--st', ins.top + 'px'); d.style.setProperty('--sb', ins.bottom + 'px'); } else { d.style.setProperty('--st', 'env(safe-area-inset-top,0px)'); d.style.setProperty('--sb', 'env(safe-area-inset-bottom,0px)'); }
}
load(); layout(); addEventListener('resize', layout);
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
addEventListener('pointerdown', unlock); addEventListener('contextmenu', e => e.preventDefault());
Object.assign(window, { __errataBack: () => goBack(), __errataActive: (v: boolean) => { setActive(v); if (!v) flush(); }, __errataInsets: (top: number, bottom: number) => { (window.__ERRATA_BOOT__ ??= {}).insets = { top, bottom }; layout(); } });
await Promise.all(['Anton', 'Abril Fatface', 'Grenze', 'Special Elite', 'Firma', 'Barlow'].flatMap(f => [document.fonts.load(`40px "${f}"`), ...(f === 'Barlow' ? [document.fonts.load('700 40px Barlow')] : [])]));
const stage = new Stage(document.getElementById('c') as HTMLCanvasElement); stage.cover = covered; Object.assign(world, { hold: (v: boolean) => { stage.held = v; }, ready: () => stage.ready(), settle: (n?: number, c?: number) => stage.settle(n, c) });
if (import.meta.env.DEV) Object.assign(window, { G: { stage, save, music } });
void boot(stage);
