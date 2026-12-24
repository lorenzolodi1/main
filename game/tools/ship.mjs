// After the build: puts the packs beside the page (web) and inside the app, with the table of requires Metro needs.
import { cpSync, mkdirSync, readdirSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
const G = resolve(import.meta.dirname, '..'), A = resolve(G, '../app'), names = readdirSync(join(G, 'packs'), { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(join(G, 'packs').length + 1)).sort();
cpSync(join(G, 'packs'), join(G, 'dist/packs'), { recursive: true });
if (process.argv.includes('--app') && existsSync(A)) {
  copyFileSync(join(G, 'dist/index.html'), join(A, 'assets/game.html')); mkdirSync(join(A, 'assets/packs'), { recursive: true });
  const flat = n => n.replace(/[/.]/g, '_') + '.pk'; for (const n of names) copyFileSync(join(G, 'packs', n), join(A, 'assets/packs', flat(n)));
  writeFileSync(join(A, 'packs.ts'), `// Written by game/tools/ship.mjs\nexport const PACKS: Record<string, number> = {\n${names.map(n => `  '${n}': require('./assets/packs/${flat(n)}'),`).join('\n')}\n};\n`);
}
console.log(names.length, 'packs');
