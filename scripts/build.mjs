import { rm, mkdir, copyFile } from 'node:fs/promises';
import { build } from 'esbuild';

const output = 'dist';
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await build({
  entryPoints: ['src/content.ts', 'src/note.ts'],
  bundle: true,
  charset: 'utf8',
  target: 'chrome116',
  outdir: output,
});
await Promise.all(['manifest.json', 'note.html', 'note.css'].map(file => copyFile(file, `${output}/${file}`)));

await copyFile('store-assets/icon-128.png', `${output}/icon-128.png`);
