// Fails when a JSX component is used but never imported or declared in its file — the bug class
// that blanks the whole page at runtime (e.g. `<Sparkles>` without importing it), which `vite build`
// does not catch. Also reports unused named imports. No dependencies: run with `npm run check:jsx`.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : /\.jsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  );

function declaredNames(src) {
  const names = new Set();
  for (const m of src.matchAll(/import\s+([\s\S]*?)\s+from\s+['"]/g)) {
    const clause = m[1];
    const def = clause.match(/^([A-Za-z_$][\w$]*)/);
    if (def) names.add(def[1]);
    const ns = clause.match(/\*\s+as\s+([\w$]+)/);
    if (ns) names.add(ns[1]);
    const braces = clause.match(/\{([\s\S]*)\}/);
    if (braces) {
      for (const part of braces[1].split(',')) {
        const n = part.trim().split(/\s+as\s+/).pop().trim();
        if (n) names.add(n);
      }
    }
  }
  for (const m of src.matchAll(/\b(?:function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  // destructuring: { Icon }, ({ Icon, ... }), [A, B], and renames { as: Tag = 'section' }
  for (const m of src.matchAll(/[{,(\[]\s*([A-Z][\w$]*)\s*(?=[,}\]:=)])/g)) names.add(m[1]);
  for (const m of src.matchAll(/[\w$]+\s*:\s*([A-Z][\w$]*)\s*(?=[=,})])/g)) names.add(m[1]);
  return names;
}

const problems = [];
let warnings = 0;
for (const file of walk(join(root, 'src'))) {
  const src = readFileSync(file, 'utf8');
  const rel = relative(root, file);
  const names = declaredNames(src);
  for (const tag of new Set([...src.matchAll(/<([A-Z][\w$]*)[\s/>]/g)].map((m) => m[1]))) {
    if (!names.has(tag)) problems.push(`${rel}: <${tag}> is used but never imported or declared`);
  }
  for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from/g)) {
    for (const part of m[1].split(',')) {
      const n = part.trim().split(/\s+as\s+/).pop().trim();
      if (!n) continue;
      const uses = src.match(new RegExp(`(?<![\\w$])${n.replace(/\$/g, '\\$')}(?![\\w$])`, 'g')) || [];
      if (uses.length < 2) {
        console.warn(`warning  ${rel}: unused import ${n}`);
        warnings += 1;
      }
    }
  }
}

if (problems.length) {
  problems.forEach((p) => console.error(`error    ${p}`));
  console.error(`\n${problems.length} undefined JSX component(s).`);
  process.exit(1);
}
console.log(`check:jsx passed (${warnings} warning(s)).`);
