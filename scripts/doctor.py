#!/usr/bin/env python3
"""Offline, read-only inventory of installed frontend UI agent skills (Python 3.9+, PyYAML)."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sys
from difflib import SequenceMatcher
from urllib.parse import unquote

try:
    import yaml
except ImportError:
    print('scripts/doctor.py requires Python 3 with PyYAML installed.', file=sys.stderr)
    sys.exit(2)

ROOT = Path(__file__).resolve().parents[1] / 'skills'
NAME = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
LINK = re.compile(r'\[[^\]\n]*\]\(([^\s)#]+)(?:#[^)]*)?\)')
SCRIPT = re.compile(r'`(?:\./)?((?:scripts|probes|references?)/[\w./-]+\.(?:md|py|mjs|js|sh|cmd))(?=[ `#])')
RISK = {
    'network': r'\b(?:curl|wget|fetch\(|urlopen\(|requests\.|https?\.request\()',
    'write': r'\b(?:writeFileSync|copyFileSync|write_bytes|write_text|renameSync|replaceSync|writestr)\b|open\([^)]*,\s*[\'"][wax]',
    'delete': r'\b(?:rm -|rmSync|unlink|rmtree|removeSync)|[\'"]worktree[\'"],\s*[\'"]remove',
    'permissions': r'\b(?:sudo|chmod|chown|setfacl)\b',
}
BINS = {'ui-design': ['node', 'curl'], 'ui-ux-pro-max': ['python3'], 'impeccable': ['node']}


def load(path):
    return json.loads(path.read_text(encoding='utf8'))


def tree(path):
    if not (path / 'SKILL.md').is_file():
        raise ValueError(f'{path} is missing SKILL.md')
    files = {}
    for parent, dirs, names in os.walk(path):
        dirs[:] = [d for d in dirs if d not in {'.git', 'node_modules', '__pycache__', '.venv'}]
        for name in names + dirs:
            p = Path(parent) / name
            key = str(p.relative_to(path))
            if p.is_symlink():
                files[key] = 'link:' + os.readlink(p)
            elif p.is_file() and name != '.DS_Store':
                h = hashlib.sha256()
                with p.open('rb') as f:
                    for chunk in iter(lambda: f.read(65536), b''):
                        h.update(chunk)
                files[key] = h.digest()
    return files


def comparison(local, other, base):
    ours, theirs, old = tree(local), tree(other), tree(base) if base else {}
    differences = {}
    for key in sorted(ours.keys() | theirs.keys() | old.keys()):
        if ours.get(key) == theirs.get(key):
            continue
        if not base:
            change = 'different' if key in ours and key in theirs else 'local-only' if key in ours else 'upstream-only'
        elif ours.get(key) == old.get(key):
            change = 'upstream-change'
        elif theirs.get(key) == old.get(key):
            change = 'local-change'
        else:
            change = 'conflict'
        differences[key] = change
    return differences


def cases(path):
    source = path / 'evals' / 'evals.json'
    if not source.is_file():
        return []
    suite = load(source)
    items = suite['evals']
    if suite['skill_name'] != path.name or not items or len({case['id'] for case in items}) != len(items):
        raise ValueError('Invalid eval ownership, count, or duplicate IDs')
    for case in items:
        if not case['prompt'] or not case['expected_output'] or not case['assertions']:
            raise ValueError(f"Eval case {case['id']} is missing prompt, expected_output, or assertions")
        for f in case.get('files', []):
            if not (path / f).is_file():
                raise ValueError(f'Referenced eval file does not exist: {f}')
    return items


def inventory(root, check_mirrors=False, check_repo=False):
    result = {'skills': {}, 'errors': [], 'warnings': [], 'review': []}
    errors, warnings, review = result['errors'], result['warnings'], result['review']
    sources = {}
    for record in ('.skill-lock.json', 'ui-skills-provenance.json'):
        file = root.parent / record
        if file.is_file():
            for name, info in load(file)['skills'].items():
                sources.setdefault(name, {}).update(info)
    summaries, texts = {}, {}
    for path in sorted(root.iterdir()):
        name = path.name
        if name.startswith('.') or not (path.is_dir() or path.is_symlink()):
            continue
        entry = path / 'SKILL.md'
        if not entry.is_file():
            errors.append(f'{name}: missing SKILL.md or broken symlink')
            continue
        try:
            text = entry.read_text(encoding='utf8')
            match = re.match(r'\A---\n(.*?)\n---(?:\n|$)', text, re.S)
            meta = yaml.safe_load(match[1]) if match else None
            if not isinstance(meta, dict) or not NAME.fullmatch(name) or meta.get('name') != name or len(name) > 64:
                raise ValueError('frontmatter missing or name does not match directory')
            desc = meta['description']
            if not isinstance(desc, str) or not desc.strip() or len(desc) > 1024:
                raise ValueError('description is empty or exceeds 1024 characters')
            count = len(cases(path))
        except (OSError, KeyError, TypeError, ValueError, yaml.YAMLError) as exc:
            errors.append(f'{name}: {exc}')
            continue
        texts[name] = text
        normalized = ' '.join(desc.lower().split())
        for peer, old in summaries.items():
            if normalized == old or SequenceMatcher(None, normalized, old).quick_ratio() > .85 and SequenceMatcher(None, normalized, old).ratio() > .8:
                warnings.append(f'{peer} / {name}: descriptions are highly similar; verify trigger scope')
        summaries[name] = normalized
        attrs, source = meta.get('metadata', {}), sources.get(name, {})
        version = str(attrs.get('version', meta.get('version', '')))
        if source.get('localVersion') and source['localVersion'] != version:
            errors.append(f'{name}: provenance localVersion does not match SKILL.md version')
        default_owner = 'external' if path.is_symlink() else 'upstream' if source.get('commit') or source.get('sourceUrl') else 'local'
        info = result['skills'][name] = {'version': version or None, 'upstream': source.get('commit'),
            'management': source.get('management', default_owner), 'cases': count}
        required = set(BINS.get(name, [])) | set(attrs.get('requires', {}).get('bins', []))
        missing = sorted(b for b in required if not shutil.which(b))
        if name == 'ui-design':
            browsers = [os.getenv('CHROME_PATH'), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
                        '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
                        '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', r'C:\Program Files\Google\Chrome\Application\chrome.exe']
            if not any(b and os.access(b, os.X_OK) for b in browsers):
                missing.append('Chrome/CHROME_PATH')
        if missing:
            warnings.append(f'{name}: missing optional/required binary: {", ".join(missing)}')
        info['missing'] = missing
        if not path.is_symlink():
            for md in [entry, *(path / 'references').glob('*.md'), *(path / 'probes').glob('*.md')]:
                body = text if md == entry else md.read_text(encoding='utf8')
                for item in set(LINK.findall(body)):
                    if not re.match(r'(?:[\w+.-]+:|/|~|<)', item) and not (md.parent / unquote(item)).exists():
                        errors.append(f'{name}/{md.name}: broken link {item}')
                if md == entry:
                    for item in set(SCRIPT.findall(body)):
                        if not (path / item).is_file():
                            errors.append(f'{name}: missing {item}')
                if re.search(r'/(?:Users|home)/[A-Za-z0-9_.-]+/', body):
                    review.append({'file': str(md.relative_to(root)), 'signals': ['host-path']})
            for script in (path / 'scripts').rglob('*'):
                if script.is_symlink() or not script.is_file() or script.suffix not in ('', '.mjs', '.js', '.py', '.sh', '.cmd'):
                    continue
                if {'tests', 'fixtures', 'node_modules'} & set(script.relative_to(path).parts):
                    continue
                code = script.read_text(encoding='utf8', errors='replace')
                signals = [k for k, pattern in RISK.items() if re.search(pattern, code)]
                if re.search(r'/(?:Users|home)/[A-Za-z0-9_.-]+/', code):
                    signals.append('host-path')
                if signals:
                    review.append({'file': str(script.relative_to(root)), 'signals': signals})
        if check_mirrors:
            agents_root = (Path.home() / '.agents' / 'skills').resolve()
            if root != agents_root:
                agent_mirror = Path.home() / '.agents' / 'skills' / name
                if not (agent_mirror / 'SKILL.md').is_file():
                    errors.append(f'.agents/{name}: missing entry')
                elif agent_mirror.resolve() != path.resolve():
                    errors.append(f'.agents/{name}: does not point to this repository skill')
            for host in ('.claude', '.codex'):
                mirror = Path.home() / host / 'skills' / name
                managed = host == '.claude' and name.startswith('paseo')
                if not (mirror / 'SKILL.md').is_file():
                    errors.append(f'{host}/{name}: missing entry')
                elif managed:
                    info['management'] = 'installer'
                    if (mirror / 'SKILL.md').read_text(encoding='utf8') != text:
                        warnings.append(f'{host}/{name}: managed copy differs; verify with its installer')
                elif not mirror.is_symlink() or mirror.resolve() != path.resolve() or os.path.isabs(os.readlink(mirror)):
                    errors.append(f'{host}/{name}: unexpected non-relative symlink')
    index = root / 'README.md'
    if index.exists():
        refs = re.findall(r'\]\(([\w-]+)/SKILL\.md\)', index.read_text(encoding='utf8'))
        for key in sorted(set(refs) | texts.keys()):
            if key not in texts or refs.count(key) != 1:
                errors.append(f'{key}: index entry missing, duplicated, or extraneous')
    elif check_mirrors:
        errors.append('missing skills/README.md index')
    if check_mirrors or check_repo:
        repo = root.parent
        for doc in (repo / 'README.md', root / 'README.md', repo / 'THIRD_PARTY_NOTICES.md'):
            if doc.is_file():
                for item in set(LINK.findall(doc.read_text(encoding='utf8'))):
                    if not re.match(r'(?:[\w+.-]+:|/|~|<)', item) and not (doc.parent / unquote(item)).exists():
                        errors.append(f'{doc.relative_to(repo)}: broken link {item}')
        notices = repo / 'THIRD_PARTY_NOTICES.md'
        if notices.is_file():
            for line in notices.read_text(encoding='utf8').splitlines():
                row = re.match(r'^\|\s*`([a-z0-9-]+)`\s*\|[^|]+\|\s*([^|]+)\|', line)
                if not row:
                    continue
                sname, ver_col = row[1], row[2]
                if sname not in result['skills']:
                    errors.append(f'THIRD_PARTY_NOTICES.md: unknown skill {sname}')
                    continue
                custom = re.search(r'customized\s+`([^`]+)`', ver_col)
                expected = result['skills'][sname]['version'] or sources.get(sname, {}).get('localVersion')
                if custom and custom[1] != expected:
                    errors.append(f'THIRD_PARTY_NOTICES.md: {sname} customized version {custom[1]} != {expected}')
                elif not custom and result['skills'][sname]['management'] == 'customized':
                    errors.append(f'THIRD_PARTY_NOTICES.md: {sname} missing customized version ({expected})')
    if not texts:
        errors.append('no valid skills found')
    if re.search(r'new (?:project|page).*→ use `--design-system`', texts.get('ui-ux-pro-max', ''), re.I):
        warnings.append('ui-ux-pro-max: body may override ui-design for new-page decisions')
    probe = root / 'ui-verification/references/evidence-output.md'
    if probe.is_file() and 'deterministic failure' in texts.get('ui-verification', '') and 'single-run-fail' in probe.read_text():
        warnings.append('ui-verification: conflicting replay-count rules for deterministic failures')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=None, help='Standalone skills directory; skips host symlink checks')
    parser.add_argument('--check-repo', action='store_true', help='Check repository README and THIRD_PARTY_NOTICES consistency')
    parser.add_argument('--json', action='store_true')
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument('--compare', nargs=2, metavar=('SKILL', 'UPSTREAM'))
    actions.add_argument('--cases', metavar='SKILL')
    parser.add_argument('--base', type=Path)
    args = parser.parse_args()
    check_mirrors = args.root is None
    root = (args.root.expanduser() if args.root else ROOT).resolve()
    if args.base and not args.compare:
        parser.error('--base requires --compare')
    name = args.compare[0] if args.compare else args.cases
    if name is not None and (not NAME.fullmatch(name) or not (root / name / 'SKILL.md').is_file()):
        parser.error('invalid skill name or skill not found')
    if args.compare:
        result = comparison(root / name, Path(args.compare[1]).expanduser(), args.base.expanduser() if args.base else None)
    elif args.cases:
        result = cases(root / name)
    else:
        result = inventory(root, check_mirrors=check_mirrors, check_repo=args.check_repo)
    if args.json or name:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print(
            f"{len(result['skills'])} skills, "
            f"{sum(s['cases'] for s in result['skills'].values())} registered eval cases (not run), "
            f"{len(result['errors'])} errors, "
            f"{len(result['warnings'])} warnings, "
            f"{len(result['review'])} files with review signals (--json for details)"
        )
        for level in ('errors', 'warnings'):
            for msg in result[level]:
                print(f'{level}: {msg}')
    return int(not name and bool(result['errors']))


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (ValueError, OSError, KeyError, TypeError) as exc:
        print(f'doctor.py: {exc}', file=sys.stderr)
        sys.exit(2)
