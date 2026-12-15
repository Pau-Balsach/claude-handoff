// Empaqueta el repositorio en un ZIP versionado. NUNCA sobrescribe una entrega existente.
// Uso: node tools/package-release.mjs [--out <carpeta>] [--label <texto>]
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const label = opt('label', 'source');
const outDir = opt('out', join(root, 'releases'));
const top = `claude-handoff-v${pkg.version}`;
const zipName = `${top}-${label}.zip`;
const zipPath = join(outDir, zipName);

if (existsSync(zipPath)) {
  // Privacidad (6.2): solo el NOMBRE del ZIP, nunca la ruta absoluta (contiene el directorio del usuario).
  console.error(`ERROR: ya existe ${zipName}. Las entregas no se sobrescriben: sube la version en package.json y CHANGELOG.md.`);
  process.exit(1);
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.wxt', 'releases', 'exports']);
const files = {};
const manifest = [];

function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const rel = relative(root, full).split(sep).join('/');
    if (statSync(full).isDirectory()) {
      if (SKIP_DIRS.has(name)) continue;
      // Datos reales del usuario: solo se incluye el README de la carpeta.
      if (rel === 'fixtures/real') {
        const readme = join(full, 'README.md');
        if (existsSync(readme)) add(readme, 'fixtures/real/README.md');
        continue;
      }
      walk(full);
    } else {
      if (name.endsWith('.zip') || name.endsWith('.log') || name === '.env' || name.startsWith('.env.')) continue;
      add(full, rel);
    }
  }
}
function add(full, rel) {
  if (rel === 'RELEASE-MANIFEST.json') return; // se genera al final: no arrastrar la entrada de la version anterior
  const data = readFileSync(full);
  files[`${top}/${rel}`] = new Uint8Array(data);
  manifest.push({ path: rel, bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') });
}

walk(root);
const release = { name: 'claude-handoff', version: pkg.version, label, createdAt: new Date().toISOString(), files: manifest };
files[`${top}/RELEASE-MANIFEST.json`] = new TextEncoder().encode(JSON.stringify(release, null, 2) + '\n');

mkdirSync(outDir, { recursive: true });
writeFileSync(zipPath, zipSync(files, { level: 9 }), { flag: 'wx' }); // 'wx': falla si existe
const zsha = createHash('sha256').update(readFileSync(zipPath)).digest('hex');
console.log(`OK ${zipName}\n${manifest.length} ficheros\nSHA-256 del ZIP: ${zsha}`);
