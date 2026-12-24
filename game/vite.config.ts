import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { resolve } from 'node:path';

// Un solo file HTML autosufficiente: lo stesso output gira nella shell Android,
// nel browser e viene aggiornato OTA senza reinstallare l'APK.
export default defineConfig({
  plugins: [{ name: 'strip-notes', enforce: 'pre', apply: 'build', transform: (s, id) => id.endsWith('data/characters.ts') ? s.replace(/, sources: '(?:[^'\\]|\\.)*'/g, ", sources: ''") : null }, viteSingleFile()], assetsInclude: ['**/*.bin'],
  build: { target: 'es2022', assetsInlineLimit: 1e8, cssCodeSplit: false, chunkSizeWarningLimit: 4000,
    rollupOptions: { input: resolve(import.meta.dirname, 'index.html') } },
});
