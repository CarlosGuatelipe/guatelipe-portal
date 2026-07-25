/**
 * Copia os assets do frontend (na raiz do repo) para backend/public, para que
 * o mesmo serviço Express sirva o site e a API na MESMA origem em produção.
 * Roda no build do Render. cwd = backend/.
 */
import { cpSync, mkdirSync, existsSync, rmSync, readdirSync, statSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd(), '..');      // raiz do repo (pasta do portal)
const out = resolve(process.cwd(), 'public');

const DIRS = ['css', 'js', 'images'];
const rootFiles = readdirSync(root).filter((f) => f.endsWith('.html'));

if (existsSync(out)) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const d of DIRS) {
  const src = join(root, d);
  if (existsSync(src)) cpSync(src, join(out, d), { recursive: true });
}
for (const f of rootFiles) {
  copyFileSync(join(root, f), join(out, f));
}

console.log(`✔ Frontend copiado para public/ (${rootFiles.join(', ')} + ${DIRS.join('/')})`);
