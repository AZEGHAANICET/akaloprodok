// Post-build: remove framework fingerprints from the static output.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const exts = /\.(html|css|js|xml|txt)$/;

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (exts.test(e.name)) yield p;
  }
}

let n = 0;
for await (const file of walk(DIST)) {
  const src = await readFile(file, 'utf8');
  const out = src
    .replace(/data-astro-cid-/g, 'data-k-')
    .replace(/astro-code/g, 'code-block')
    .replace(/astro_astro_type_script_index_\d+_lang/g, 'app')
    .replace(/<meta name="generator"[^>]*>/g, '');
  if (out !== src) { await writeFile(file, out); n++; }
}
console.log(`scrub: cleaned ${n} files`);
