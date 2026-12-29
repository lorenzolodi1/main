// Photographs every modelled face once, on the dev server, into packs/faces.bin (same shape as the sound bundles: length, table, clips).
// Run it again whenever a model changes:  npx vite --port 5173 &  then  node tools/faces3d.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const P = path.join(__dirname, '../packs'), URL0 = process.argv[2] || 'http://localhost:5173/?dev&nt';
(async () => {
  const painted = fs.readdirSync(path.join(P, 'art')).filter(f => f.endsWith('.face.webp')).map(f => f.split('.')[0]);
  const ids = fs.readdirSync(path.join(P, 'chara')).map(f => f.replace('.bin', '')).filter(i => !painted.includes(i));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 200, height: 400 } });
  await p.goto(URL0); await p.waitForFunction(() => window.G?.stage?.view, null, { timeout: 40000 }); await p.evaluate(() => { window.G.stage.paused = true; });
  const table = {}, clips = []; let at = 0;
  for (const id of ids) {
    const s = await p.evaluate(async id => {
      const { modelled } = await import('/src/ui/portrait.ts'), c = modelled(id, 256), x = c.getContext('2d'), t0 = performance.now();
      while (performance.now() - t0 < 15000) { await new Promise(r => setTimeout(r, 60)); if (x.getImageData(0, 0, 256, 256).data.some(v => v)) return c.toDataURL('image/webp', 0.9); } return '';
    }, id);
    if (!s.startsWith('data:image/webp')) throw new Error('no photo of ' + id);
    const d = Buffer.from(s.split(',')[1], 'base64'); table[id] = [at, d.length]; at += d.length; clips.push(d);
  }
  const h = Buffer.from(JSON.stringify(table)), n = Buffer.alloc(4); n.writeUInt32LE(h.length); fs.writeFileSync(path.join(P, 'faces.bin'), Buffer.concat([n, h, ...clips])); console.log(ids.length, 'faces', Math.round((at + h.length) / 1024), 'KB'); await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
