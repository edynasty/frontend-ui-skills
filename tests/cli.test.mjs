import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const CLI = path.join(REPO_ROOT, 'bin', 'cli.mjs');
const PKG = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));

function makeHome(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fuis-cli-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function runCli(args, homeDir, { expectStatus = 0 } = {}) {
  try {
    const stdout = execFileSync(process.execPath, [CLI, ...args], {
      env: { ...process.env, HOME: homeDir },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    assert.equal(expectStatus, 0, `expected exit ${expectStatus}, got 0\nstdout: ${stdout}`);
    return { status: 0, stdout, stderr: '' };
  } catch (err) {
    const status = err.status ?? 1;
    const stdout = err.stdout?.toString() ?? '';
    const stderr = err.stderr?.toString() ?? '';
    assert.equal(
      status,
      expectStatus,
      `expected exit ${expectStatus}, got ${status}\nstdout: ${stdout}\nstderr: ${stderr}`,
    );
    return { status, stdout, stderr };
  }
}

test('--help, --version, and --list work and list 14 skills excluding README.md', (t) => {
  const home = makeHome(t);
  const help = runCli(['--help'], home);
  assert.match(help.stdout, /Usage: npx frontend-ui-skills/);
  assert.match(help.stdout, /--uninstall/);

  const ver = runCli(['--version'], home);
  assert.equal(ver.stdout.trim(), PKG.version);

  const list = runCli(['--list'], home);
  const names = list.stdout.trim().split('\n').filter(Boolean);
  assert.equal(names.length, 14);
  assert.ok(names.includes('ui-design'));
  assert.ok(names.includes('desktop-principles'));
  assert.ok(!names.includes('README.md'));
});

test('--dry-run creates no files or directories', (t) => {
  const home = makeHome(t);
  const res = runCli(['--dry-run'], home);
  assert.match(res.stdout, /WOULD COPY:/);
  assert.match(res.stdout, /Summary: skills=14 installed=14 updated=0 up_to_date=0 linked=28 .* dry_run=1/);
  assert.deepEqual(fs.readdirSync(home), []);
});

test('fresh install copies all 14 skills, creates relative symlinks, and writes manifest', (t) => {
  const home = makeHome(t);
  const res = runCli([], home);
  assert.match(res.stdout, /Summary: skills=14 installed=14 updated=0 up_to_date=0 linked=28 backed_up=0 replaced_links=0 pruned=0 dry_run=0/);

  const agentsSkills = path.join(home, '.agents', 'skills');
  const installed = fs.readdirSync(agentsSkills).sort();
  assert.equal(installed.length, 14);
  assert.ok(!installed.includes('README.md'));

  for (const name of installed) {
    const dir = path.join(agentsSkills, name);
    assert.ok(fs.lstatSync(dir).isDirectory(), `${name} should be a copied directory`);
    assert.ok(!fs.lstatSync(dir).isSymbolicLink(), `${name} must not be a symlink`);
    assert.ok(fs.existsSync(path.join(dir, 'SKILL.md')));
    for (const host of ['.claude', '.codex']) {
      const link = path.join(home, host, 'skills', name);
      assert.ok(fs.lstatSync(link).isSymbolicLink());
      assert.equal(fs.readlinkSync(link), `../../.agents/skills/${name}`);
      assert.equal(fs.realpathSync(link), fs.realpathSync(dir));
    }
  }

  const manifestPath = path.join(home, '.agents', '.frontend-ui-skills-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.package, 'frontend-ui-skills');
  assert.equal(manifest.version, PKG.version);
  assert.equal(Object.keys(manifest.skills).length, 14);
});

test('re-running install is idempotent', (t) => {
  const home = makeHome(t);
  runCli([], home);
  const second = runCli([], home);
  assert.match(second.stdout, /Summary: skills=14 installed=0 updated=0 up_to_date=42 linked=0 backed_up=0 replaced_links=0 pruned=0 dry_run=0/);
});

test('upgrade updates unmodified managed skill without --replace', (t) => {
  const home = makeHome(t);
  runCli(['--skill', 'ui-design'], home);

  const oldSkillDir = path.join(home, '.agents', 'skills', 'ui-design');
  const markerPath = path.join(oldSkillDir, 'SKILL.md');
  const origContent = fs.readFileSync(markerPath, 'utf8');

  // Replace the installed skill with a synthetic previous release whose digest matches the manifest.
  fs.rmSync(oldSkillDir, { recursive: true, force: true });
  fs.mkdirSync(oldSkillDir, { recursive: true });
  const markerBody = Buffer.from('---\nname: ui-design\ndescription: old\n---\n');
  fs.writeFileSync(markerPath, markerBody);

  const hash = createHash('sha256');
  hash.update(`F\0SKILL.md\0${markerBody.length}\0`);
  hash.update(markerBody);

  const manifestPath = path.join(home, '.agents', '.frontend-ui-skills-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.skills['ui-design'].version = '0.0.1';
  manifest.skills['ui-design'].digest = hash.digest('hex');
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  const upgrade = runCli(['--skill', 'ui-design'], home);
  assert.match(upgrade.stdout, /UPDATED:/);
  assert.match(upgrade.stdout, /Summary: skills=1 installed=0 updated=1 up_to_date=2 linked=0 backed_up=0 replaced_links=0 pruned=0 dry_run=0/);
  assert.equal(fs.readFileSync(markerPath, 'utf8'), origContent);
});

test('local edit protection blocks without --replace and backs up with --replace', (t) => {
  const home = makeHome(t);
  runCli(['--skill', 'ui-design'], home);

  const skillFile = path.join(home, '.agents', 'skills', 'ui-design', 'SKILL.md');
  const original = fs.readFileSync(skillFile, 'utf8');
  fs.writeFileSync(skillFile, `${original}\n# local tweak\n`);

  const fail = runCli(['--skill', 'ui-design'], home, { expectStatus: 1 });
  assert.match(fail.stderr, /conflicting path/);
  assert.match(fail.stderr, /ui-design/);
  assert.match(fs.readFileSync(skillFile, 'utf8'), /# local tweak/);

  const replaced = runCli(['--skill', 'ui-design', '--replace'], home);
  assert.match(replaced.stdout, /BACKED UP:/);
  assert.match(replaced.stdout, /Backup directory:/);
  assert.equal(fs.readFileSync(skillFile, 'utf8'), original);

  const backups = fs.readdirSync(path.join(home, '.agents')).filter((n) => n.startsWith('.backup-frontend-ui-skills-'));
  assert.equal(backups.length, 1);
  const backedFile = path.join(home, '.agents', backups[0], '.agents', 'ui-design', 'SKILL.md');
  assert.match(fs.readFileSync(backedFile, 'utf8'), /# local tweak/);
});

test('unmanaged conflict is protected and unrelated custom-skill is preserved on install and uninstall', (t) => {
  const home = makeHome(t);
  const customDir = path.join(home, '.agents', 'skills', 'custom-skill');
  fs.mkdirSync(customDir, { recursive: true });
  fs.writeFileSync(path.join(customDir, 'SKILL.md'), '---\nname: custom-skill\ndescription: mine\n---\n');

  const conflictDir = path.join(home, '.agents', 'skills', 'ui-design');
  fs.mkdirSync(conflictDir, { recursive: true });
  fs.writeFileSync(path.join(conflictDir, 'note.txt'), 'pre-existing');

  const fail = runCli([], home, { expectStatus: 1 });
  assert.match(fail.stderr, /ui-design/);
  assert.equal(fs.readFileSync(path.join(conflictDir, 'note.txt'), 'utf8'), 'pre-existing');

  const replaced = runCli(['--replace'], home);
  assert.match(replaced.stdout, /BACKED UP:.*ui-design/);
  assert.ok(fs.existsSync(path.join(customDir, 'SKILL.md')));

  const uninst = runCli(['--uninstall'], home);
  assert.match(uninst.stdout, /Summary: removed=42 skipped=0 dry_run=0/);
  assert.ok(fs.existsSync(path.join(customDir, 'SKILL.md')));
  assert.ok(!fs.existsSync(path.join(home, '.agents', '.frontend-ui-skills-manifest.json')));
});

test('--skill installs only requested skills and rejects unknown skill names', (t) => {
  const home = makeHome(t);
  const res = runCli(['--skill', 'ui-design,ui-verification'], home);
  assert.match(res.stdout, /Summary: skills=2 installed=2 updated=0 up_to_date=0 linked=4/);
  assert.deepEqual(fs.readdirSync(path.join(home, '.agents', 'skills')).sort(), ['ui-design', 'ui-verification']);

  const bad = runCli(['--skill', 'does-not-exist'], home, { expectStatus: 2 });
  assert.match(bad.stderr, /unknown skill/);
});

test('--uninstall removes only managed skills, downstream links, and manifest', (t) => {
  const home = makeHome(t);
  const emptyUninst = runCli(['--uninstall'], home);
  assert.match(emptyUninst.stdout, /nothing to uninstall/);

  runCli(['--skill', 'ui-design'], home);
  const uninst = runCli(['--uninstall'], home);
  assert.match(uninst.stdout, /Summary: removed=3 skipped=0 dry_run=0/);
  assert.ok(!fs.existsSync(path.join(home, '.agents', 'skills', 'ui-design')));
  assert.ok(!fs.existsSync(path.join(home, '.claude', 'skills', 'ui-design')));
  assert.ok(!fs.existsSync(path.join(home, '.codex', 'skills', 'ui-design')));
  assert.ok(!fs.existsSync(path.join(home, '.agents', '.frontend-ui-skills-manifest.json')));
});

test('unknown option exits with code 2', (t) => {
  const home = makeHome(t);
  const res = runCli(['--bogus-flag'], home, { expectStatus: 2 });
  assert.match(res.stderr, /Unknown option: --bogus-flag/);
});
