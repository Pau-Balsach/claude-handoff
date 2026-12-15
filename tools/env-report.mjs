// Imprime un resumen reproducible del entorno para pegarlo en informes. No incluye rutas, usuario ni datos personales.
import { readFileSync } from 'node:fs';
import { arch, platform, release } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ver = (name) => {
  try {
    return JSON.parse(readFileSync(join(root, 'node_modules', ...name.split('/'), 'package.json'), 'utf8')).version;
  } catch {
    return 'no instalado';
  }
};
const ua = process.env.npm_config_user_agent ?? '';
const npmVersion = /npm\/(\S+)/.exec(ua)?.[1] ?? '(ejecuta via "npm run env-report" para ver la version de npm)';
const proj = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

console.log(
  [
    `claude-handoff ${proj.version}`,
    `SO: ${platform()} ${release()} (${arch()})`,
    `Node: ${process.version}`,
    `npm: ${npmVersion}`,
    ...['typescript', 'vitest', 'vite', 'fflate', '@types/node'].map((n) => `${n}: ${ver(n)}`),
  ].join('\n'),
);
