// Keep the workbench usable from a single file, including sandboxed previews.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../skills/ui-design/', import.meta.url);
const engine = readFileSync(new URL('scripts/color.mjs', root), 'utf8');
const file = new URL('examples/palette-lab.html', root);
const html = readFileSync(file, 'utf8');
const core = engine.match(/\/\/ <palette-core>\n([\s\S]+?)\n\/\/ <\/palette-core>/)?.[1];
const script = /<script id="palette-core">[\s\S]*?<\/script>/;
if (!core || !script.test(html)) throw new Error('Missing palette-core boundaries');
const code = core.replace(/^export /gm, '').trimEnd();
writeFileSync(file, html.replace(script, () => `<script id="palette-core">\n${code}\n</script>`));
