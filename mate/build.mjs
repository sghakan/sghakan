// Build de Mate: une los parciales, genera la versión minificada,
// copia el JS e inyecta el sprite de íconos en la documentación.
// Sin dependencias: node build.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
const dist = join(here, 'dist');
mkdirSync(dist, { recursive: true });

const parts = readdirSync(join(src, 'css')).filter((f) => f.endsWith('.css')).sort();
const css = parts.map((f) => readFileSync(join(src, 'css', f), 'utf8').trim()).join('\n\n') + '\n';

// Minificado conservador: comentarios (salvo /*! */), espacios y saltos.
const min = css
  .replace(/\/\*(?!!)[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};,>])\s*/g, '$1')
  .replace(/;}/g, '}')
  .replace(/\s*!important/g, '!important')
  .trim() + '\n';

const js = readFileSync(join(src, 'mate.js'), 'utf8');
const icons = readFileSync(join(src, 'icons.svg'), 'utf8').trim();

writeFileSync(join(dist, 'mate.css'), css);
writeFileSync(join(dist, 'mate.min.css'), min);
writeFileSync(join(dist, 'mate.js'), js);
writeFileSync(join(dist, 'mate-icons.svg'), icons + '\n');

// La documentación lleva el sprite adentro para funcionar abriéndola con doble click.
const docPath = join(here, 'index.html');
try {
  const doc = readFileSync(docPath, 'utf8');
  const out = doc.replace(/<!-- icons:start -->[\s\S]*?<!-- icons:end -->/, `<!-- icons:start -->\n${icons}\n<!-- icons:end -->`);
  if (out !== doc) writeFileSync(docPath, out);
} catch { /* sin docs, no pasa nada */ }

const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(1) + ' KB';
const gz = (s) => (gzipSync(s).length / 1024).toFixed(1) + ' KB';
console.log(`mate.css      ${kb(css).padStart(9)}  (gzip ${gz(css)})`);
console.log(`mate.min.css  ${kb(min).padStart(9)}  (gzip ${gz(min)})`);
console.log(`mate.js       ${kb(js).padStart(9)}  (gzip ${gz(js)})`);
console.log(`${parts.length} parciales · ${(icons.match(/<symbol/g) || []).length} íconos`);
