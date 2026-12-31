#!/usr/bin/env python3
"""Behaviour checks for the frontend UI skills toolkit. Never point at user data."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SKILLS = Path(__file__).resolve().parents[1] / 'skills'
UI = SKILLS / 'ui-design'
DOCTOR = Path(__file__).with_name('doctor.py')


def _find_chrome():
    candidates = [
        os.environ.get('CHROME_PATH'),
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        shutil.which('chromium'),
        shutil.which('chromium-browser'),
        shutil.which('google-chrome'),
    ]
    return next((p for p in candidates if p and os.access(p, os.X_OK)), None)


class Sandbox(unittest.TestCase):
    def setUp(self):
        box = tempfile.TemporaryDirectory(prefix='skills-regression-')
        self.addCleanup(box.cleanup)
        self.dir = Path(box.name).resolve()

    def invoke(self, *cmd, status=0, env=None, cwd=None):
        p = subprocess.run(cmd, cwd=cwd or self.dir, text=True, capture_output=True, timeout=35, env=env)
        self.assertEqual(p.returncode, status, (cmd[:3], p.stdout[-1000:], p.stderr[-1000:]))
        return p.stdout

    def ui(self, tool, *args, **options):
        return self.invoke('node', UI / 'scripts' / (tool + '.mjs'), *args, **options)


class LocalProtection(Sandbox):
    def test_generation_preflights_all_assets(self):
        for starter, asset in [('admin', 'ui/kit.js'), ('glass', 'img/dunes.jpg'), ('phone', 'ui/wallpaper.jpg')]:
            folder = self.dir / starter
            existing = folder / asset
            existing.parent.mkdir(parents=True)
            existing.write_text('keep')
            options = ['--look=liquid-glass'] if starter == 'phone' else []
            self.ui('start', folder / 'new.html', '--from=' + starter, *options, status=2)
            self.assertEqual([x for x in folder.rglob('*') if x.is_file()], [existing])
            self.assertEqual(existing.read_text(), 'keep')
        (self.dir / 'ui').symlink_to(self.dir / 'admin/ui', target_is_directory=True)
        self.ui('start', 'link.html', '--from=blank', '--force', status=2)
        self.assertEqual((self.dir / 'admin/ui/kit.js').read_text(), 'keep')
        self.ui('start', 'other/a.html', '--from=phone', '--look=frosted-glass', '--wallpaper=missing', status=2)
        self.assertFalse((self.dir / 'other/ui').exists())
        self.ui('start', 'other/a.html', '--from=phone', '--look=liquid-glass', '--offline')
        self.assertTrue((self.dir / 'other/ui/wallpaper.jpg').is_file())
        self.assertTrue((self.dir / 'other/ui/glass.css').is_file())
        self.ui('start', 'admin/new.html', '--from=admin', '--force')
        self.assertTrue((self.dir / 'admin/new.html').is_file())
        self.assertNotEqual((self.dir / 'admin/ui/kit.js').read_text(), 'keep')

    def test_no_implicit_remote_fonts(self):
        self.ui('start', 'sample.html', '--from=web/06')
        html = self.dir / 'sample.html'
        before = html.read_text()
        self.assertNotIn('fonts.googleapis.', before)
        # No network capability is available even on a regression.
        (self.dir / 'deny.cjs').write_text("global.fetch=()=>{process.exit(87)}")
        env = dict(os.environ, NODE_OPTIONS='--require=./deny.cjs')
        self.ui('font', html, 'Public Font', '500', 'Sample chars', env=env, status=2)
        self.ui('font', html, 'Public Font', '500', 'Sample chars', '--offline', '--allow-network', env=env, status=2)
        self.assertEqual(html.read_text(), before)
        for _ in range(2):
            self.ui('font', html, 'Figtree', '500', f'--local={UI}/vendor/figtree.woff2', env=env)
        self.assertEqual(html.read_text().count('data:font/woff2;base64,'), 1)
        self.ui('font', html, 'Figtree', '500', '--local=sample.html', env=env, status=2)

    def test_inventory_and_conflict(self):
        root = self.dir / 'skills'
        local = root / 'art'
        up, base = self.dir / 'upstream', self.dir / 'base'
        for path in (base, local, up):
            path.mkdir(parents=True)
            (path / 'SKILL.md').write_text('---\nname: art\ndescription: compose\n---\n[ref](style.md)')
            (path / 'style.md').write_text(path.name)
        cmd = [sys.executable, DOCTOR, '--root', root, '--json']
        self.assertEqual(json.loads(self.invoke(*cmd, '--compare', 'art', up, '--base', base)), {'style.md': 'conflict'})
        (local / 'style.md').unlink()
        result = json.loads(self.invoke(*cmd, status=1))
        self.assertIn('style.md', result['errors'][0])
        self.assertFalse((local / 'style.md').exists())

    def test_doctor_checks_notices_and_root_docs(self):
        repo = self.dir / 'repo'
        skills = repo / 'skills'
        (skills / 'alpha').mkdir(parents=True)
        (skills / 'alpha' / 'SKILL.md').write_text(
            '---\nname: alpha\ndescription: Use when testing doctor checks.\nmetadata:\n  version: "1.2.0"\n---\n# Alpha\n'
        )
        (repo / 'skills' / 'README.md').write_text('- [`alpha`](alpha/SKILL.md)\n- [missing](nope.md)\n')
        (repo / 'README.md').write_text('See [guide](skills/alpha/missing.md).\n')
        (repo / 'ui-skills-provenance.json').write_text(json.dumps({
            'skills': {'alpha': {'management': 'customized', 'localVersion': '1.2.0'}}
        }))
        (repo / 'THIRD_PARTY_NOTICES.md').write_text(
            '| Skill | Upstream | Commit / Version | License |\n|---|---|---|---|\n'
            '| `alpha` | https://example.com/a | `deadbeef` (customized `1.1.0`) | MIT |\n'
        )
        result = json.loads(self.invoke(sys.executable, DOCTOR, '--root', skills, '--check-repo', '--json', status=1))
        joined = '\n'.join(result['errors'])
        self.assertIn('THIRD_PARTY_NOTICES.md', joined)
        self.assertIn('nope.md', joined)
        self.assertIn('missing.md', joined)
        # Real repository must pass --check-repo cleanly with zero errors.
        live = json.loads(self.invoke(sys.executable, DOCTOR, '--root', SKILLS, '--check-repo', '--json'))
        self.assertEqual(live['errors'], [])

    def test_palette_advisory_and_rail_spring(self):
        script = f"""
import fs from 'node:fs';
import vm from 'node:vm';
import {{ cliche }} from {(UI / 'scripts/color.mjs').as_uri()!r};

const lookSrc = fs.readFileSync({str(UI / 'scripts/look.mjs')!r}, 'utf8');
const railHtml = fs.readFileSync({str(SKILLS / 'ui-animation/examples/rail.html')!r}, 'utf8');
const recipesMd = fs.readFileSync({str(SKILLS / 'ui-animation/references/transition-recipes.md')!r}, 'utf8');
const quickProbe = fs.readFileSync({str(SKILLS / 'ui-verification/probes/chrome-devtools-quick.md')!r}, 'utf8');

// 1. cliche() is an advisory check (not an unconditional order to change brand/background), and look.mjs gates it with !allowStock.
for (const [bg, fg] of [['#F7F6EE', '#B43812'], ['#F8FAFC', '#7C3AED']]) {{
  const msg = cliche(bg, fg);
  if (!msg || /(?:change|shift) the background/i.test(msg)) throw new Error('cliche wording still forces background change: ' + msg);
}}
if (!/!allowStock\\s*&&\\s*cliche\\(/.test(lookSrc) && !/allowStock\\s*\\?\\s*''\\s*:\\s*cliche\\(/.test(lookSrc)) {{
  throw new Error('look.mjs does not gate cliche() on allowStock');
}}

// 2. rail.html palette must not trip cliche(), uses closed-form spring math (not smoothstep 3 - 2 * u), 3-tier ticks, and edge mask.
const paper = railHtml.match(/--paper:\\s*(#[0-9a-fA-F]{{6}})/)?.[1];
const accent = railHtml.match(/--accent:\\s*(#[0-9a-fA-F]{{6}})/)?.[1];
if (!paper || !accent || cliche(paper, accent)) throw new Error(`rail.html palette tripped cliche: ${{paper}} / ${{accent}}`);
if (/3\\s*-\\s*2\\s*\\*/.test(railHtml)) throw new Error('rail.html still uses symmetric smoothstep ease-in-out');
if (!/Math\\.exp/.test(railHtml)) throw new Error('rail.html does not use closed-form exponential spring damping');
if (!/mask-image/.test(railHtml)) throw new Error('rail.html is missing edge fade mask-image');

// Evaluate rail.html deterministic timeline in a minimal DOM stub to verify milestones and front-loaded spring physics.
const jsMatch = railHtml.match(/<script>([\\s\\S]*?)<\\/script>/);
const makeEl = (id = '') => ({{
  id, className: '', textContent: '', hidden: false, valueAsNumber: 0, max: '4',
  style: {{}}, attrs: {{}}, children: [],
  classList: {{ items: new Set(), add(c) {{ this.items.add(c); }} }},
  parentElement: {{ getBoundingClientRect: () => ({{ width: 320 }}) }},
  getBoundingClientRect: () => ({{ width: 42 }}),
  appendChild(child) {{ this.children.push(child); return child; }},
  append(child) {{ this.children.push(child); }},
  setAttribute(k, v) {{ this.attrs[k] = v; }},
  addEventListener() {{}},
}});
const els = {{ '#tape': makeEl('tape'), '#value': makeEl('value'), '#seek': makeEl('seek'), '#play': makeEl('play'), '#clock': makeEl('clock') }};
const ctx = {{
  document: {{ querySelector: (s) => els[s], createElement: () => makeEl() }},
  matchMedia: () => ({{ matches: false, addEventListener() {{}} }}),
  Intl, Number, Math, TypeError,
  ResizeObserver: class {{ observe() {{}} }},
  performance: {{ now: () => 0 }},
  requestAnimationFrame: () => 1,
  cancelAnimationFrame() {{}},
}};
ctx.window = ctx;
vm.runInNewContext(jsMatch[1], ctx);
if (!els['#tape'].children.some(t => t.classList.items.has('mid'))) throw new Error('rail.html missing mid 5mm tick tier');
const expectAt = [[3.2, '1,008'], [0.4, '992'], [1.7, '1,000'], [3.2, '1,008'], [1.7, '1,000'], [0.4, '992']];
const transforms = [];
for (const [sec, label] of expectAt) {{
  ctx.window.renderAt(sec);
  if (els['#value'].textContent !== label) throw new Error(`at ${{sec}}s expected ${{label}}, got ${{els['#value'].textContent}}`);
  transforms.push(els['#tape'].style.transform);
}}
if (transforms[0] !== transforms[3] || transforms[2] !== transforms[4] || transforms[1] !== transforms[5]) {{
  throw new Error('nonsequential seeks produced mismatched transforms');
}}

// 3. Odometer recipe keeps an intact accessible string (visual rolling digits aria-hidden) and chrome-devtools-quick checks elementFromPoint.
const odoSection = recipesMd.split('## Odometer digit roll')[1]?.split('## ')[0] ?? '';
if (!/aria-hidden="true"[^>]*class="t-value"|class="t-value"[^>]*aria-hidden="true"/.test(odoSection)) {{
  throw new Error('Odometer .t-value visual layer must be aria-hidden so screen readers read one intact number');
}}
const odoJs = odoSection.match(/```js\\n([\\s\\S]*?)```/)?.[1];
if (!odoJs) throw new Error('Missing odometer JS block');
let animCount = 0;
const makeNode = (txt = '') => ({{
  dataset: {{}}, children: [], _text: txt,
  get textContent() {{ return this.children.length ? this.children.map(c => typeof c === 'string' ? c : c.textContent).join('') : this._text; }},
  set textContent(v) {{ this.children = []; this._text = String(v); }},
  append(c) {{ this.children.push(c); }},
  replaceChildren(...nodes) {{ this.children = nodes; this._text = ''; }},
  getAnimations() {{ return Array(animCount).fill({{}}); }},
}});
const liveNode = makeNode(' 999 '), valNode = makeNode('999');
const odoWrap = {{ querySelector: (s) => (s === '.t-live' ? liveNode : valNode) }};
const odoCtx = {{ Intl, Number, Array, String, document: {{ createElement: () => makeNode() }} }};
vm.runInNewContext(odoJs + '\\nthis.setCount = setCount;', odoCtx);
odoCtx.setCount(odoWrap, 1000);
if (liveNode.textContent !== '1,000') throw new Error('live accessible value not 1,000: ' + liveNode.textContent);
if (valNode.children[1] !== ',' || valNode.children[0].dataset.roll !== 'up' || valNode.children[0].children.length !== 2) {{
  throw new Error('999 -> 1,000 did not create dual-row upward roll slots');
}}
odoCtx.setCount(odoWrap, 1234);
odoCtx.setCount(odoWrap, 234);
if (liveNode.textContent !== '234' || !valNode.children.every(c => typeof c === 'string')) {{
  throw new Error('1,234 -> 234 should keep unchanged 234 as plain non-rolling characters');
}}
animCount = 1;
odoCtx.setCount(odoWrap, 235);
if (valNode.children.length !== 0 || valNode.textContent !== '235') {{
  throw new Error('mid-roll step should collapse immediately to plain text');
}}
if (!/elementFromPoint/.test(quickProbe)) {{
  throw new Error('chrome-devtools-quick.md must hit-test with elementFromPoint for pseudo-element expanded targets');
}}
"""
        self.invoke('node', '--input-type=module', '-e', script)

    def test_chinese_color_cache_and_rich_palettes(self):
        sample_colors = [
            {'name': '乳白', 'hex': '#f9f4dc', 'pinyin': 'rubai', 'RGB': [249, 244, 220], 'CMYK': [4, 5, 18, 0]},
            {'name': '晴山蓝', 'hex': '#8fb2c9', 'pinyin': 'qingshanlan', 'RGB': [143, 178, 201], 'CMYK': [45, 22, 11, 0]},
            {'name': '宝石蓝', 'hex': '#2486b9', 'pinyin': 'baoshilan', 'RGB': [36, 134, 185], 'CMYK': [82, 35, 10, 0]},
            {'name': '靛青', 'hex': '#1661ab', 'pinyin': 'dianqing', 'RGB': [22, 97, 171], 'CMYK': [88, 60, 4, 0]},
            {'name': '钢青', 'hex': '#142334', 'pinyin': 'gangqing', 'RGB': [20, 35, 52], 'CMYK': [91, 75, 53, 61]},
            {'name': '鹤顶红', 'hex': '#d42517', 'pinyin': 'hedinghong', 'RGB': [212, 37, 23], 'CMYK': [10, 95, 98, 1]},
        ]
        (self.dir / 'fixture-colors.json').write_text(json.dumps(sample_colors, ensure_ascii=False))
        (self.dir / 'hub-colors.json').write_text(json.dumps({'colors': sample_colors, 'license': 'hub-test'}, ensure_ascii=False))
        (self.dir / 'mock-fetch.cjs').write_text(
            "const fs = require('node:fs');\n"
            f"const data = JSON.parse(fs.readFileSync({str(self.dir / 'fixture-colors.json')!r}, 'utf8'));\n"
            "global.fetch = async () => ({ ok: true, status: 200, json: async () => data });\n"
        )
        (self.dir / 'deny.cjs').write_text("global.fetch = () => { process.exit(87); };\n")

        # 1. Importing color.mjs from stdin (`node -`) must not crash on realpathSync('-').
        stdin_run = subprocess.run(
            ['node', '--input-type=module', '-'],
            input=f"import {{ contrast }} from {(UI / 'scripts/color.mjs').as_uri()!r}; if (contrast('#ffffff', '#000000') < 20) process.exit(1);\n",
            cwd=self.dir, text=True, capture_output=True, timeout=15,
        )
        self.assertEqual(stdin_run.returncode, 0, stdin_run.stderr)

        # 2. First query fetches and writes local XDG cache with bilingual attribution metadata.
        cache_home = self.dir / 'xdg-cache'
        mock_env = dict(os.environ, XDG_CACHE_HOME=str(cache_home), NODE_OPTIONS='--require=./mock-fetch.cjs')
        first_out = self.ui('color', 'blue', env=mock_env)
        cache_file = cache_home / 'frontend-ui-skills' / 'zhongguose-colors.json'
        self.assertTrue(cache_file.is_file(), 'zhongguose cache file was not created')
        cached = json.loads(cache_file.read_text())
        self.assertEqual(cached.get('source'), 'https://zhongguose.com/colors.json')
        self.assertIn('数据来自中国色', json.dumps(cached, ensure_ascii=False))
        self.assertIn('zhongguose.com/ai/color-license-hub', json.dumps(cached, ensure_ascii=False))
        self.assertEqual(len(cached.get('colors', [])), len(sample_colors))
        # Rich primary blue (靛青) must appear ahead of pale tint blue (晴山蓝) even when pale tint appears earlier in JSON.
        self.assertLess(first_out.index('靛青'), first_out.index('晴山蓝'), first_out)

        # 3. Subsequent color.mjs and `start.mjs --offline --accent=靛青` work 100% offline with deny.cjs and print attribution.
        offline_env = dict(os.environ, XDG_CACHE_HOME=str(cache_home), NODE_OPTIONS='--require=./deny.cjs')
        offline_blue = self.ui('color', 'blue', env=offline_env)
        self.assertIn('数据来自中国色', offline_blue)
        self.assertIn('zhongguose.com/ai/color-license-hub', offline_blue)
        start_out = self.ui('start', 'cached/index.html', '--from=blank', '--look=deep-ink', '--accent=靛青', '--offline', env=offline_env)
        self.assertIn('数据来自中国色', start_out)
        self.assertIn('zhongguose.com/ai/color-license-hub', start_out)
        generated_html = (self.dir / 'cached/index.html').read_text()
        # Split-tone deep-ink look must preserve light sidebar-foreground on its dark sidebar instead of clobbering with dark body text.
        self.assertRegex(generated_html, r'--sidebar:\s*#1[0-9a-f]{5};')
        self.assertNotIn('--sidebar-foreground: #1c2024;', generated_html)

        # Empty cache under --offline must fail cleanly with status 2 rather than attempting network access.
        empty_env = dict(os.environ, XDG_CACHE_HOME=str(self.dir / 'empty-cache'), NODE_OPTIONS='--require=./deny.cjs')
        self.ui('start', 'nocache/index.html', '--from=blank', '--accent=靛青', '--offline', env=empty_env, status=2)

        # License Hub `{ colors: [...] }` wrapper via UI_CHINESE_COLORS_PATH works offline too.
        hub_env = dict(os.environ, UI_CHINESE_COLORS_PATH=str(self.dir / 'hub-colors.json'), NODE_OPTIONS='--require=./deny.cjs')
        dark_out = self.ui('color', 'dark', env=hub_env)
        self.assertIn('钢青', dark_out)
        surface_out = self.ui('color', 'surface', env=hub_env)
        self.assertIn('乳白', surface_out)
        self.assertIn('钢青', surface_out)
        scheme_out = self.ui('color', '--scheme', '靛青', env=hub_env)
        for stop_label in ('Tint', 'Soft', 'Vivid', 'Deep', 'Ink'):
            self.assertIn(stop_label, scheme_out)

        # 4. Validate 5-stop schemeFrom math, new deep looks (`obsidian`, `deep-ink`), and non-chalky dark-mode primaries.
        palette_check = f"""
import fs from 'node:fs';
import {{ contrast, schemeFrom }} from {(UI / 'scripts/color.mjs').as_uri()!r};

const looks = JSON.parse(fs.readFileSync({str(UI / 'vendor/looks.json')!r}, 'utf8'));
const colors = JSON.parse(fs.readFileSync({str(UI / 'vendor/colors.json')!r}, 'utf8'));

if (!looks.obsidian || looks.obsidian.mode !== 'dark' || looks.obsidian.small) {{
  throw new Error('looks.json must define full-scale dark-stage look "obsidian"');
}}
if (!looks['deep-ink'] || contrast(looks['deep-ink'].light.sidebar, looks['deep-ink'].light['sidebar-foreground']) < 10) {{
  throw new Error('looks.json must define split-tone look "deep-ink" with >=10:1 sidebar contrast');
}}
const chalky = new Set(['#ff9592', '#ff949d', '#ff977d', '#ffa057', '#ff8dcc', '#70b8ff', '#a3cfbb', '#4ccce6']);
for (const [name, c] of Object.entries(colors.accent)) {{
  if (chalky.has(c.dark.toLowerCase())) throw new Error(`accent ${{name}} still uses chalky pastel dark fill ${{c.dark}}`);
  if (contrast(c.light, '#ffffff') < 4.5) throw new Error(`accent ${{name}} light contrast < 4.5`);
  if (contrast(c.dark, c['dark-on']) < 4.5) throw new Error(`accent ${{name}} dark contrast < 4.5`);
}}
for (const [name, look] of Object.entries(looks)) {{
  for (const mode of ['light', 'dark']) {{
    const m = look[mode] || {{}};
    if (m.primary && chalky.has(m.primary.toLowerCase())) throw new Error(`look ${{name}}.${{mode}} uses chalky primary ${{m.primary}}`);
    if (m.primary && m['primary-foreground'] && contrast(m.primary, m['primary-foreground']) < 4.5) {{
      throw new Error(`look ${{name}}.${{mode}} primary contrast < 4.5`);
    }}
  }}
}}
const ladder = schemeFrom('#1661ab');
if (ladder.length !== 5) throw new Error('schemeFrom must return 5 tonal stops');
const byRole = Object.fromEntries(ladder.map((s) => [s.role, s]));
if (byRole.Vivid.hex === byRole.Deep.hex) throw new Error('Vivid and Deep stops must stay distinct');
if (contrast(byRole.Tint.hex, '#16202a') < 10) throw new Error('Tint stop too dark');
if (contrast(byRole.Deep.hex, '#ffffff') < 4.5) throw new Error('Deep stop must support white button text >= 4.5:1');
if (contrast(byRole.Ink.hex, '#ffffff') < 10) throw new Error('Ink stop must provide deep dark anchor >= 10:1');
"""
        self.invoke('node', '--input-type=module', '-e', palette_check)

    def test_algorithmic_palette_engine(self):
        algo_check = f"""
import fs from 'node:fs';
import vm from 'node:vm';
import {{ contrast, gamutCusp, maxChromaAt, derivePalette, oklch }} from {(UI / 'scripts/color.mjs').as_uri()!r};

// 1. sRGB gamut cusp varies accurately by perceptual hue (yellow peaks high L, blue peaks mid-low L).
const yellowCusp = gamutCusp(88);
const blueCusp = gamutCusp(264);
if (yellowCusp.l < 0.80 || yellowCusp.c < 0.16) throw new Error('Invalid yellow cusp: ' + JSON.stringify(yellowCusp));
if (blueCusp.l > 0.52 || blueCusp.c < 0.25) throw new Error('Invalid blue cusp: ' + JSON.stringify(blueCusp));
if (maxChromaAt(0.95, 264) >= maxChromaAt(blueCusp.l, 264)) throw new Error('Chroma envelope did not taper near white');

// 2. Auto-polarity: bright yellow (#ffb61e 藤黄) stays golden with dark ink foreground instead of crushing into muddy brown (#9c6d02).
const gamboge = derivePalette('#ffb61e', {{ weight: 'balanced' }});
if (gamboge.meta.polarity !== 'ink-on-vivid') throw new Error('Expected ink-on-vivid polarity for #ffb61e, got ' + gamboge.meta.polarity);
if (contrast(gamboge.tokens.active.primary, gamboge.tokens.active['primary-foreground']) < 7) {{
  throw new Error('Gamboge primary contrast < 7:1');
}}
if (gamboge.meta.primaryOklch.l < 0.76 || gamboge.meta.primaryOklch.c < 0.14) {{
  throw new Error('Gamboge lost golden lightness/chroma: ' + JSON.stringify(gamboge.meta.primaryOklch));
}}

// 3. Relative chroma preservation + monotonic 11-step lightness ramp across all hues.
const celadonNatural = derivePalette('#9eccab', {{ vibrancy: 'natural' }});
const celadonVivid = derivePalette('#9eccab', {{ vibrancy: 'vivid' }});
if (celadonNatural.meta.vividOklch.c > 0.115) throw new Error('Natural vibrancy over-saturated soft celadon: ' + celadonNatural.meta.vividOklch.c);
if (celadonVivid.meta.vividOklch.c <= celadonNatural.meta.vividOklch.c + 0.03) throw new Error('Vivid vibrancy failed to boost chroma');
if (celadonVivid.meta.polarity !== 'white-on-deep') throw new Error('Pastel celadon should resolve to rich emerald white-on-deep, not neon');
for (const hex of ['#ffb61e', '#9eccab', '#1661ab', '#d42517']) {{
  const r = derivePalette(hex).ramp;
  for (let i = 0; i < r.length - 1; i++) {{
    if (!(r[i].l > r[i + 1].l)) throw new Error(`Non-monotonic ramp lightness for ${{hex}} at ${{r[i].step}}->${{r[i + 1].step}}: ${{r[i].l}} vs ${{r[i + 1].l}}`);
  }}
}}

// 4. Four structural weight modes (`light`, `balanced`, `split`, `dark`) derive distinct, contrast-safe token sets from one seed.
const weights = ['light', 'balanced', 'split', 'dark'].map((w) => [w, derivePalette('#1661ab', {{ weight: w, harmony: 'triadic' }})]);
const byW = Object.fromEntries(weights);
if (byW.balanced.tokens.active.background === '#ffffff' || byW.balanced.tokens.active.card !== '#ffffff') {{
  throw new Error('Balanced weight must separate tinted ground from crisp #ffffff cards');
}}
if (contrast(byW.split.tokens.active.sidebar, byW.split.tokens.active['sidebar-foreground']) < 11) {{
  throw new Error('Split weight must synthesize high-contrast deep-ink sidebar');
}}
if (contrast(byW.dark.tokens.active.background, byW.dark.tokens.active.foreground) < 12) {{
  throw new Error('Dark weight must synthesize high-contrast dark stage');
}}
for (const [w, p] of weights) {{
  const t = p.tokens.active;
  if (contrast(t.primary, t['primary-foreground']) < 4.5) throw new Error(`${{w}} primary contrast < 4.5`);
  if (contrast(t.background, t['muted-foreground']) < 4.5) throw new Error(`${{w}} muted-foreground contrast < 4.5`);
}}

// 5. Harmony parameter rotates chart-2..5 hues and red brand seeds disambiguate destructive color.
const ana = derivePalette('#1661ab', {{ harmony: 'analogous' }});
const tri = derivePalette('#1661ab', {{ harmony: 'triadic' }});
if (ana.tokens.active['chart-2'] === tri.tokens.active['chart-2']) throw new Error('Harmony mode did not change chart-2');
const redBrand = derivePalette('#d42517', {{ weight: 'balanced' }});
if (redBrand.tokens.active.destructive.toLowerCase() === redBrand.tokens.active.primary.toLowerCase()) {{
  throw new Error('Red brand seed must disambiguate destructive token from primary');
}}

// 6. The pastel fills must work as a set without losing the strokes on light or dark panels.
for (const seed of ['#8875d6', '#1661ab', '#ffb61e', '#9eccab', '#ff758e', '#808080']) {{
  const palette = derivePalette(seed, {{ palette: 'macaron' }});
  for (const t of [palette.tokens.light, palette.tokens.dark]) {{
    const fills = [1, 2, 3, 4, 5].map(i => t[`chart-${{i}}-fill`]);
    if (new Set(fills).size !== 5) throw new Error('Indistinguishable fills: ' + seed);
    for (const [i, hex] of fills.entries()) {{
      const color = oklch(hex);
      if (color.l < .71 || color.l > .95 || color.c > .115) throw new Error('Not a light, soft fill: ' + hex);
      if (seed === '#808080' && color.c > .005) throw new Error('Hue invented for gray seed');
      if (contrast(t[`chart-${{i + 1}}`], t.card) < 3) throw new Error('Low contrast stroke: ' + hex);
    }}
    for (const [bg, fg] of [['primary', 'primary-foreground'], ['sidebar-accent', 'sidebar-accent-foreground'], ['card', 'muted-foreground'], ['background', 'destructive']]) {{
      if (contrast(t[bg], t[fg]) < 4.5) throw new Error(`Low contrast ${{seed}} ${{bg}} / ${{fg}}`);
    }}
  }}
}}
if (ana.tokens.active['chart-2-fill'] === tri.tokens.active['chart-2-fill']) throw new Error('Harmony failed to rotate fills');

// 7. Standalone preview and CLI must agree, including the active theme and all exported roles.
const labPath = {str(UI / 'examples/palette-lab.html')!r};
if (!fs.existsSync(labPath)) throw new Error('Missing skills/ui-design/examples/palette-lab.html');
const labHtml = fs.readFileSync(labPath, 'utf8');
if (/<(?:link|script|img)\\b[^>]*https?:/i.test(labHtml)) throw new Error('palette-lab.html must be 100% offline');
const core = labHtml.split('<script id="palette-core">')[1].split('</script>')[0];
const preview = vm.runInNewContext(core + '\\nderivePalette');
for (const args of [[], ['#9eccab', {{ weight: 'split', harmony: 'triadic', undertow: 0.024 }}], ['#ffb61e', {{ weight: 'dark', vibrancy: 'vivid' }}]]) {{
  if (JSON.stringify(preview(...args).tokens) !== JSON.stringify(derivePalette(...args).tokens)) throw new Error('Lab/CLI mismatch: ' + JSON.stringify(args));
}}
"""
        self.invoke('node', '--input-type=module', '-e', algo_check)

        # CLI integration: `color.mjs --derive` JSON output and `start.mjs --weight=split --harmony=triadic`
        (self.dir / 'deny.cjs').write_text("global.fetch = () => { process.exit(87); };\n")
        env = dict(os.environ, NODE_OPTIONS='--require=./deny.cjs')
        derived = json.loads(self.ui('color', '--derive', '#1661ab', '--weight=split', '--harmony=triadic', '--vibrancy=vivid', '--json', env=env))
        self.assertEqual(derived['meta']['weight'], 'split')
        self.assertEqual(len(derived['ramp']), 11)
        ansi_preview = self.ui('color', '--derive', '#1661ab', '--weight=split', '--ansi', env=env)
        self.assertIn('\x1b[48;2;', ansi_preview)
        start_algo_out = self.ui('start', 'algo/index.html', '--from=blank', '--accent=#1661ab', '--weight=split', '--harmony=triadic', '--vibrancy=vivid', '--offline', env=env)
        self.assertIn('weight=split', start_algo_out)
        self.assertIn('harmony=triadic', start_algo_out)
        algo_html = (self.dir / 'algo/index.html').read_text()
        self.assertIn('data-shell="flush"', algo_html)
        self.assertIn(derived['tokens']['light']['chart-2'], algo_html)
        self.assertIn(derived['tokens']['light']['sidebar'], algo_html)

    def test_palette_families(self):
        rows = json.loads(self.ui('color', '--palettes', '--offline', '--json'))
        original = {row['id']: row for row in rows}
        self.assertEqual(len({tuple(row['fills']) for row in rows}), len(rows))
        self.assertNotEqual(original['macaron']['primary'], original['graphite']['primary'])

        # On a fixed brand, changing the treatment must still affect the interface.
        brand = '#126e82'
        fixed = json.loads(self.ui('color', '--palettes', brand, '--json', '--offline'))
        self.assertEqual({row['seed'] for row in fixed}, {brand})
        self.assertEqual(len({tuple(row['fills']) for row in fixed}), len(fixed))
        self.assertEqual(next(row for row in fixed if row['id'] == 'ocean')['fills'][0], brand)
        for row in fixed:
            with self.subTest(palette=row['id']):
                self.assertNotEqual(row['fills'], original[row['id']]['fills'])
                self.assertGreaterEqual(min(row['contrast'].values()), 4.5)
                palette = '--palette=' + row['id']
                derived = json.loads(self.ui('color', palette, brand, '--offline', '--json'))
                active = derived['tokens']['active']
                self.assertEqual(row['fills'], [active[f'chart-{i}-fill'] for i in range(1, 6)])
                self.assertEqual(row['primary'], active['primary'])

        # Dark families can be used on light surfaces. Explicit zero tint is not 'unset'.
        light = json.loads(self.ui('color', '--palette=aurora', '--weight=light', '--undertow=0', '--json', '--offline'))
        self.assertEqual(light['tokens']['active'], light['tokens']['light'])
        bg = light['tokens']['active']['background']
        self.assertEqual(bg[1:3], bg[3:5])
        self.assertEqual(bg[3:5], bg[5:7])
        self.ui('color', '--palette=constructor', '--offline', status=2)
        self.ui('start', 'bad/index.html', '--from=blank', '--palette=unknown', '--offline', status=2)
        self.assertFalse((self.dir / 'bad').exists())

class Browser(Sandbox):
    @classmethod
    def setUpClass(cls):
        try:
            from playwright.sync_api import sync_playwright
        except ImportError as exc:
            raise unittest.SkipTest(f'playwright not installed: {exc}')
        chrome = _find_chrome()
        if not chrome:
            raise unittest.SkipTest('Chrome/Chromium binary not found (set CHROME_PATH)')
        cls.driver = sync_playwright().start()
        cls.addClassCleanup(cls.driver.stop)
        cls.browser = cls.driver.chromium.launch(executable_path=chrome, headless=True)
        cls.addClassCleanup(cls.browser.close)

    def open(self, path, width=1200):
        page = self.browser.new_page(viewport={'width': width, 'height': 800}, reduced_motion='reduce', has_touch=width < 600)
        self.addCleanup(page.close)
        page.set_default_timeout(2600)
        page.goto(path)
        return page

    def test_palette_workbench(self):
        page = self.open((UI / 'examples/palette-lab.html').as_uri(), 640)

        def tokens(selector):
            return page.locator(selector).evaluate('''el => {
                const css = getComputedStyle(el);
                return ['primary', 'primary-foreground', 'sidebar', 'background', 'chart-2-fill', 'chart-4']
                    .map(k => css.getPropertyValue('--' + k).trim());
            }''')

        default = tokens('#liveStage')
        for width in (640, 320):
            page.set_viewport_size({'width': width, 'height': 830})
            self.assertTrue(page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
            self.assertTrue(page.locator('#liveStage nav').evaluate('el => el.scrollWidth <= el.clientWidth'))
            self.assertGreaterEqual(page.locator('#copyCli').bounding_box()['width'], 44 if width == 320 else 24)
            heights = page.locator('#chartBars .bar-fill').evaluate_all('els => els.map(e => e.getBoundingClientRect().height)')
            self.assertEqual(len(heights), 5)
            self.assertGreater(min(heights), 0)
        page.click('[data-palette=aurora]')
        night = tokens('#liveStage')
        night_args = page.locator('#cliOut').inner_text().split()[3:]
        self.assertNotEqual(night[3], default[3])
        page.fill('#hexInput', '#ffb61e')
        page.check('#lockSeed')
        for family in ('earth', 'macaron'):
            sample = page.locator(f'[data-palette={family}]')
            expected_fills = sample.locator('.mini i').evaluate_all('els => els.map(e => getComputedStyle(e).backgroundColor)')
            sample.press('Enter')
            self.assertEqual(page.input_value('#hexInput'), '#ffb61e')
            self.assertEqual(page.locator('#swatches button').evaluate_all('els => els.map(e => getComputedStyle(e).backgroundColor)'), expected_fills)
        page.select_option('#harmony', 'triadic')
        page.click('#weights [data-val=dark]')
        page.click('#tuneToggle')
        page.locator('#underRange').press('ArrowRight')
        tuned = tokens('#liveStage')
        self.assertNotEqual(tuned[4], default[4])
        args = page.locator('#cliOut').inner_text().split()[3:]
        page.uncheck('#lockSeed')
        page.click('[data-palette=aurora]')
        self.assertEqual(tokens('#liveStage'), night)
        for file, options, expected in [('dashboard.html', ['--from=admin', '--offline'], default),
                                        ('compact/demo.html', ['--from=admin', '--look=compact', '--palette=ocean', '--offline'], default),
                                        ('night/demo.html', night_args, night), ('tuned/demo.html', args, tuned)]:
            self.ui('start', file, *options)
            # The overview initializes Chart.js and compiles its utilities before load.
            page.goto((self.dir / file).as_uri(), timeout=10000)
            self.assertEqual(tokens('html'), expected)

    def test_motion_seeks_and_anchors(self):
        page = self.open((SKILLS / 'ui-animation/examples/rail.html').as_uri(), 320)
        slider = page.get_by_role('slider')
        button = page.get_by_role('button')
        reading = page.locator('#value')
        # Reduced motion: reach both endpoints with the keyboard, without waiting for travel.
        button.press('Enter')
        self.assertEqual(reading.inner_text(), '1,008')
        button.press('Space')
        self.assertEqual(reading.inner_text(), '992')
        page.emulate_media(reduced_motion='no-preference')
        probe = (SKILLS / 'ui-verification/probes/motion-anchors.js').read_text()
        recorder = page.evaluate_handle(f"({probe})(['#unit', '#index', '#tape'])")
        button.click()
        page.wait_for_function('document.querySelector("#seek").valueAsNumber > 0')
        # A seek must take ownership from playback, including when seeking backwards.
        for seconds, label in [(3.2, '1,008'), (0.4, '992'), (1.7, '1,000'),
                               (3.2, '1,008'), (1.7, '1,000'), (0.4, '992')]:
            page.evaluate('t => window.renderAt(t)', seconds)
            page.evaluate('() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))')
            self.assertEqual(reading.inner_text(), label)
            self.assertAlmostEqual(float(slider.input_value()), seconds)
            self.assertTrue(page.locator('.scale').evaluate('''scale => {
                const bounds = scale.getBoundingClientRect();
                const labels = [...scale.querySelectorAll('.major span')].filter(el => !el.hidden);
                return labels.length > 0 && labels.every(el => {
                    const box = el.getBoundingClientRect();
                    return box.left >= bounds.left && box.right <= bounds.right;
                });
            }'''))
        trace = recorder.evaluate('probe => probe.stop()')
        recorder.dispose()
        self.assertFalse(trace['capped'])
        boxes = [frame['boxes'] for frame in trace['frames']]
        for unit, index, tape in boxes:
            self.assertNotIn(None, (unit, index, tape))
            self.assertEqual([unit, index], boxes[0][:2])
        # The tape must actually travel in between the identical starting and ending poses.
        positions = [tape[0] for _, _, tape in boxes]
        self.assertEqual(positions[0], positions[-1])
        self.assertGreater(max(positions) - min(positions), 0)

    def test_phone_tabs(self):
        self.ui('start', 'home.html', '--from=phone', '--look=apple')
        src = (self.dir / 'home.html').read_text()
        for n in (2, 3, 4, 5):
            file = self.dir / f'phone-{n}.html'
            tabs = ''.join(f'<a href="#p{i}">Item {i}</a>' for i in range(n - 2))
            file.write_text(src.replace('<div data-bar>', '<div data-bar>' + tabs))
            page = self.open(file.as_uri(), 320)
            for width in (320, 375, 430):
                page.set_viewport_size({'width': width, 'height': 800})
                rects = page.locator('.tabbar a, #add').evaluate_all('(nodes) => nodes.map(el=>el.getBoundingClientRect().toJSON())')
                self.assertEqual(len(rects), n + 1)
                self.assertTrue(all(min(r['width'], r['height']) >= 43.9 and 0 <= r['left'] < r['right'] <= width for r in rects), rects)
                self.assertTrue(all(a['right'] <= b['left'] + .1 for a, b in zip(rects, rects[1:])), rects)
            page.click('#add')
            page.keyboard.press('3')
            page.locator('#kinds button').first.focus()
            page.keyboard.press('Space')
            page.locator('#tray').wait_for(state='hidden')
            self.assertIn('$3', page.locator('#days button').first.inner_text())
            page.close()

    def test_admin_selection_and_empty(self):
        self.ui('start', 'admin.html', '--from=admin')
        page = self.open((self.dir / 'admin.html').as_uri() + '#orders')
        chosen = page.locator('#orders [data-bulk]')
        page.locator('[data-pick]').first.check()
        self.assertTrue(chosen.is_visible())
        page.locator('#orders [data-filter]').select_option(label='Store')
        self.assertTrue(chosen.is_hidden())
        page.locator('[data-pick]').first.check()
        page.fill('#orders [data-search]', 'no-hit')
        self.assertTrue(chosen.is_hidden())
        self.assertIn('Clear filters', page.locator('#orders [data-grid]').inner_text())
        page.click('[data-clear]')
        self.assertTrue(page.locator('[data-pick]').first.is_visible())

    def test_actions_and_focus(self):
        self.ui('start', 'blank.html', '--from=blank')
        file = self.dir / 'fixture.html'
        file.write_text('''<!doctype html><html lang="en"><script defer src="ui/lucide.js"></script><script defer src="ui/basecoat.js"></script><script defer src="ui/kit.js"></script>
<button id="launch">Edit</button><output id="times">0</output><section id="table"><div data-grid></div></section>
<section id="q"><ul data-list></ul><div data-item></div></section><ol id="toaster" class="toaster"></ol>
<script>addEventListener('DOMContentLoaded',()=>{
 // Hold the response until the test releases Shift, independent of machine speed.
 const act=()=>{document.querySelector('#times').textContent++;return new Promise(resolve=>addEventListener('keyup',()=>resolve(),{once:true}))};
 document.querySelector('#launch').onclick=()=>openSheet({title:'Edit',body:'<input value="Keep">',actions:[{label:'Fail',run:async()=>{await act();throw Error('server');}},{label:'Save',run:act}]});
 dataTable('#table',{rows:[],columns:[{key:'id',label:'id'}]});
 queue('#q',{rows:[{id:1},{id:2}],open:r=>!r.done,line:r=>({title:r.id}),detail:r=>'Content '+r.id,actions:[{label:'Process',run:async r=>{await act();r.done=true;return {text:'Done'}}}]});
});</script></html>''')
        page = self.open(file.as_uri())
        self.assertNotIn('Clear filters', page.locator('#table').inner_text())
        self.assertIn('No records yet', page.locator('#table').inner_text())
        page.click('#launch')
        page.get_by_role('button', name='Fail').dblclick()
        self.assertTrue(page.locator('dialog').is_visible())
        page.keyboard.press('Shift')
        page.locator('dialog [role=alert]').wait_for()
        self.assertEqual(page.locator('dialog input').input_value(), 'Keep')
        self.assertEqual(page.locator('#times').inner_text(), '1')
        page.get_by_role('button', name='Save').dblclick()
        self.assertTrue(page.locator('dialog').is_visible())
        page.keyboard.press('Shift')
        page.locator('dialog').wait_for(state='hidden')
        self.assertEqual(page.locator('#times').inner_text(), '2')
        self.assertTrue(page.locator('#launch:focus').count())
        page.get_by_role('button', name='Process').dblclick()
        page.keyboard.press('Shift')
        page.locator('[data-row="2"][aria-current]').wait_for()
        self.assertEqual(page.locator('#times').inner_text(), '3')
        self.assertEqual(page.locator('[data-row]').count(), 1)

    def test_coverage_and_missed_click(self):
        file = self.dir / 'long.html'
        file.write_text('''<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}div{overflow:auto;height:120px}p{margin:0;height:120px}</style>
<h1>Tasks</h1><button disabled>Delete</button><p>Current list</p><div>List<p>First row</p><p>Last row</p></div><div>Notes<p>Summary</p><p>Details</p></div><section style="height:8750px">More</section><p style="color:#fafafa">Bottom hint</p>''')
        output = json.loads(self.ui('look', file, '--widths=1200', '--full', '--json', '--out=shots', status=1))
        r = output['reports'][0]
        self.assertGreater(len(r['files']), 9)
        self.assertGreaterEqual(len(r['coverage']), 3)
        self.assertTrue(any('Bottom hint' in f for f in r['fix']), r['fix'])
        self.assertTrue(all(c['complete'] for c in r['coverage']), r['coverage'])
        output = json.loads(self.ui('look', file, '--widths=1200', '--click=#absent', '--json', '--out=missing', status=1))
        self.assertTrue(any('absent' in x for x in output['reports'][0]['unknown']))
        output = json.loads(self.ui('look', file, '--widths=1200', '--full', '--max-frames=2', '--json', '--out=limited', status=1))
        self.assertTrue(output['reports'][0]['unknown'])

    def test_brand_and_target_size(self):
        file = self.dir / 'brand.html'
        file.write_text('''<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>button{height:44px;width:50px;background:#2563eb;color:white;border:0} @media(max-width:600px){button{width:32px}}</style><h1>Tool</h1><p>Note</p><button>Save</button>''')
        out = json.loads(self.ui('look', file, '--widths=1200,375', '--json', '--out=hits', status=1))
        desktop, mobile = out['reports']
        self.assertEqual(desktop['fix'], [])
        self.assertTrue(any('stock framework color' in msg.lower() for msg in desktop['check']), desktop['check'])
        self.assertTrue(any('hit target too small' in msg.lower() for msg in mobile['fix']), mobile['fix'])


if __name__ == '__main__':
    unittest.main(verbosity=2)
