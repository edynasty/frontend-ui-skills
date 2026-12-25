#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');
const SKILLS_SRC = path.join(PKG_ROOT, 'skills');
const PKG_JSON_PATH = path.join(PKG_ROOT, 'package.json');
const IGNORED_NAMES = new Set(['.DS_Store', '__pycache__', 'node_modules']);

function readPackageInfo() {
  return JSON.parse(fs.readFileSync(PKG_JSON_PATH, 'utf8'));
}

function getPaths() {
  const homeDir = process.env.HOME || os.homedir();
  const agentsRoot = path.join(homeDir, '.agents');
  return {
    homeDir,
    agentsRoot,
    agentsDir: path.join(agentsRoot, 'skills'),
    claudeDir: path.join(homeDir, '.claude', 'skills'),
    codexDir: path.join(homeDir, '.codex', 'skills'),
    manifestPath: path.join(agentsRoot, '.frontend-ui-skills-manifest.json'),
    geminiSkillsJson: path.join(homeDir, '.gemini', 'config', 'skills.json'),
  };
}

function usage() {
  return `Usage: npx frontend-ui-skills [options]

Install the 14 frontend UI & desktop design skills into:
  ~/.agents/skills/<name>      (copied directory, safe across npx cache cleanups)
  ~/.claude/skills/<name>      -> ../../.agents/skills/<name>
  ~/.codex/skills/<name>       -> ../../.agents/skills/<name>

Options:
  --dry-run        Preview actions without changing the filesystem
  --replace        Back up conflicting files/dirs and replace stale symlinks or local edits
  --uninstall      Remove only skills managed by this CLI and their downstream symlinks
  --list           Print bundled skill names and exit
  --skill <name>   Install or uninstall only the named skill(s) (repeatable or comma-separated)
  -v, --version    Show package version
  -h, --help       Show this help message
`;
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    replace: false,
    uninstall: false,
    list: false,
    help: false,
    version: false,
    skills: [],
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--replace') {
      opts.replace = true;
    } else if (arg === '--uninstall') {
      opts.uninstall = true;
    } else if (arg === '--list') {
      opts.list = true;
    } else if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '-v' || arg === '--version') {
      opts.version = true;
    } else if (arg === '--skill' || arg.startsWith('--skill=')) {
      let raw;
      if (arg === '--skill') {
        i += 1;
        if (i >= argv.length) {
          throw new Error('Option --skill requires a value.');
        }
        raw = argv[i];
      } else {
        raw = arg.slice('--skill='.length);
      }
      const names = raw
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
      if (names.length === 0) {
        throw new Error('Option --skill requires at least one non-empty skill name.');
      }
      opts.skills.push(...names);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  opts.skills = [...new Set(opts.skills)];
  return opts;
}

function compareAscii(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function discoverBundledSkills() {
  if (!fs.existsSync(SKILLS_SRC) || !fs.statSync(SKILLS_SRC).isDirectory()) {
    throw new Error(`skills directory not found: ${SKILLS_SRC}`);
  }
  const names = [];
  for (const entry of fs.readdirSync(SKILLS_SRC, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || !entry.isDirectory()) continue;
    const skillMd = path.join(SKILLS_SRC, entry.name, 'SKILL.md');
    if (fs.existsSync(skillMd) && fs.statSync(skillMd).isFile()) {
      names.push(entry.name);
    }
  }
  names.sort(compareAscii);
  if (names.length === 0) {
    throw new Error(`no skills with SKILL.md found in ${SKILLS_SRC}`);
  }
  return names;
}

function lstatOrNull(target) {
  try {
    return fs.lstatSync(target);
  } catch (err) {
    if (err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) return null;
    throw err;
  }
}

function safeRealpath(target) {
  try {
    return fs.realpathSync(target);
  } catch {
    const parent = path.dirname(target);
    if (parent !== target) {
      return path.join(safeRealpath(parent), path.basename(target));
    }
    return path.resolve(target);
  }
}

function computeDirDigest(rootDir) {
  const hash = crypto.createHash('sha256');
  const walk = (dir) => {
    const entries = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => !IGNORED_NAMES.has(entry.name))
      .sort((a, b) => compareAscii(a.name, b.name));
    if (entries.length === 0 && dir !== rootDir) {
      const rel = path.relative(rootDir, dir).split(path.sep).join('/');
      hash.update(`D\0${rel}\0`);
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const rel = path.relative(rootDir, fullPath).split(path.sep).join('/');
      const stat = fs.lstatSync(fullPath);
      if (stat.isSymbolicLink()) {
        hash.update(`L\0${rel}\0${fs.readlinkSync(fullPath)}\0`);
      } else if (stat.isDirectory()) {
        hash.update(`D\0${rel}\0`);
        walk(fullPath);
      } else if (stat.isFile()) {
        const data = fs.readFileSync(fullPath);
        hash.update(`F\0${rel}\0${data.length}\0`);
        hash.update(data);
      }
    }
  };
  walk(rootDir);
  return hash.digest('hex');
}

function readManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) return null;
  const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || typeof parsed.skills !== 'object' || !parsed.skills) {
    throw new Error(`Invalid manifest file: ${manifestPath}`);
  }
  return parsed;
}

function writeManifest(manifestPath, manifest) {
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  const tmpPath = `${manifestPath}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  fs.renameSync(tmpPath, manifestPath);
}

function formatStamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
    `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  );
}

function copyDirAtomic(srcDir, dstDir) {
  const parentDir = path.dirname(dstDir);
  fs.mkdirSync(parentDir, { recursive: true });
  const baseName = path.basename(dstDir);
  const nonce = `${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
  const stageDir = path.join(parentDir, `.frontend-ui-skills-tmp-${baseName}-${nonce}`);
  const oldDir = path.join(parentDir, `.frontend-ui-skills-old-${baseName}-${nonce}`);

  fs.cpSync(srcDir, stageDir, {
    recursive: true,
    filter: (source) => !IGNORED_NAMES.has(path.basename(source)),
  });

  try {
    const existing = lstatOrNull(dstDir);
    if (!existing) {
      fs.renameSync(stageDir, dstDir);
      return;
    }
    if (existing.isSymbolicLink() || !existing.isDirectory()) {
      fs.unlinkSync(dstDir);
      fs.renameSync(stageDir, dstDir);
      return;
    }
    fs.renameSync(dstDir, oldDir);
    try {
      fs.renameSync(stageDir, dstDir);
    } catch (err) {
      fs.renameSync(oldDir, dstDir);
      throw err;
    }
    fs.rmSync(oldDir, { recursive: true, force: true });
  } catch (err) {
    fs.rmSync(stageDir, { recursive: true, force: true });
    throw err;
  }
}

function backupEntry(srcPath, backupDir, host, name) {
  const dstDir = path.join(backupDir, host);
  const dstPath = path.join(dstDir, name);
  fs.mkdirSync(dstDir, { recursive: true });
  fs.renameSync(srcPath, dstPath);
  return dstPath;
}

function isLinkUpToDate(dst, desiredRaw, expectedTargetReal) {
  const stat = lstatOrNull(dst);
  if (!stat || !stat.isSymbolicLink()) return false;
  const raw = fs.readlinkSync(dst);
  const resolved = fs.existsSync(dst)
    ? safeRealpath(dst)
    : path.resolve(path.dirname(dst), raw);
  const normalizedExpected = path.resolve(expectedTargetReal);
  const matchesRaw =
    raw === desiredRaw ||
    (process.platform === 'win32' && path.resolve(path.dirname(dst), raw) === normalizedExpected);
  return matchesRaw && path.resolve(resolved) === normalizedExpected;
}

function isDownstreamOwnedLink(dst, name, agentsTarget) {
  const stat = lstatOrNull(dst);
  if (!stat || !stat.isSymbolicLink()) return false;
  const raw = fs.readlinkSync(dst);
  if (raw === `../../.agents/skills/${name}`) return true;
  const resolved = fs.existsSync(dst)
    ? safeRealpath(dst)
    : path.resolve(path.dirname(dst), raw);
  return path.resolve(resolved) === path.resolve(safeRealpath(agentsTarget));
}

function createDownstreamLink(dst, desiredRaw, targetAbs) {
  if (process.platform === 'win32') {
    try {
      fs.symlinkSync(desiredRaw, dst, 'dir');
      return;
    } catch (err) {
      if (err && (err.code === 'EPERM' || err.code === 'EINVAL')) {
        fs.symlinkSync(targetAbs, dst, 'junction');
        return;
      }
      throw err;
    }
  }
  fs.symlinkSync(desiredRaw, dst);
}

function printGeminiTip(paths) {
  if (fs.existsSync(paths.geminiSkillsJson)) {
    const content = fs.readFileSync(paths.geminiSkillsJson, 'utf8');
    if (content.includes('.agents/skills')) {
      console.log('OK: ~/.gemini/config/skills.json already references .agents/skills');
      return;
    }
    console.log(`TIP: Add ${paths.agentsDir} to ~/.gemini/config/skills.json for Antigravity discovery`);
  } else {
    console.log(`TIP: ~/.gemini/config/skills.json not found; Antigravity users can register ${paths.agentsDir} there`);
  }
}

function runUninstall(opts, paths) {
  const manifest = readManifest(paths.manifestPath);
  if (!manifest) {
    console.log('No managed frontend-ui-skills installation found (nothing to uninstall).');
    console.log(`Summary: removed=0 skipped=0 dry_run=${opts.dryRun ? 1 : 0}`);
    return 0;
  }

  const managedNames = Object.keys(manifest.skills).sort(compareAscii);
  const targets = opts.skills.length > 0 ? opts.skills : managedNames;
  let removed = 0;
  let skipped = 0;

  for (const name of targets) {
    const record = manifest.skills[name];
    if (!record) {
      console.log(`SKIP (not managed): ${name}`);
      skipped += 1;
      continue;
    }

    const agentsDst = path.join(paths.agentsDir, name);
    const stat = lstatOrNull(agentsDst);

    if (stat) {
      if (stat.isSymbolicLink() || !stat.isDirectory()) {
        console.log(`SKIP (not a managed directory): ${agentsDst}`);
        skipped += 1;
        continue;
      }
      const currentDigest = computeDirDigest(agentsDst);
      if (currentDigest !== record.digest && !opts.replace) {
        console.log(`SKIP (locally modified; re-run with --replace to remove): ${agentsDst}`);
        skipped += 1;
        continue;
      }
    }

    // Remove downstream links first so they still resolve during inspection.
    for (const hostDir of [paths.claudeDir, paths.codexDir]) {
      const linkDst = path.join(hostDir, name);
      if (isDownstreamOwnedLink(linkDst, name, agentsDst)) {
        if (opts.dryRun) {
          console.log(`WOULD REMOVE: ${linkDst} -> ${fs.readlinkSync(linkDst)}`);
        } else {
          fs.unlinkSync(linkDst);
          console.log(`REMOVED: ${linkDst}`);
        }
        removed += 1;
      }
    }

    if (stat) {
      if (opts.dryRun) {
        console.log(`WOULD REMOVE: ${agentsDst}`);
      } else {
        fs.rmSync(agentsDst, { recursive: true, force: true });
        console.log(`REMOVED: ${agentsDst}`);
      }
      removed += 1;
    }

    delete manifest.skills[name];
  }

  if (!opts.dryRun) {
    if (Object.keys(manifest.skills).length === 0) {
      fs.unlinkSync(paths.manifestPath);
    } else {
      manifest.updatedAt = new Date().toISOString();
      writeManifest(paths.manifestPath, manifest);
    }
  }

  console.log(`Summary: removed=${removed} skipped=${skipped} dry_run=${opts.dryRun ? 1 : 0}`);
  return 0;
}

function runInstall(opts, pkg, paths, bundledSkills) {
  const bundledSet = new Set(bundledSkills);
  const selected = opts.skills.length > 0 ? opts.skills : bundledSkills;
  if (opts.skills.length > 0) {
    const unknown = selected.filter((name) => !bundledSet.has(name));
    if (unknown.length > 0) {
      console.error(`ERROR: unknown skill(s): ${unknown.join(', ')}`);
      console.error(`Available skills: ${bundledSkills.join(', ')}`);
      return 2;
    }
  }

  const existingManifest = readManifest(paths.manifestPath);
  const nextManifest = {
    package: pkg.name,
    version: pkg.version,
    managedBy: 'frontend-ui-skills-cli',
    updatedAt: new Date().toISOString(),
    skills: existingManifest ? { ...existingManifest.skills } : {},
  };

  const agentsBaseReal = safeRealpath(paths.agentsDir);
  const backupDir = path.join(paths.agentsRoot, `.backup-frontend-ui-skills-${formatStamp()}`);
  const conflicts = [];
  const skillPlans = [];
  const orphanPlans = [];
  const linkPlans = [];

  for (const name of selected) {
    const srcDir = path.join(SKILLS_SRC, name);
    const dst = path.join(paths.agentsDir, name);
    const srcDigest = computeDirDigest(srcDir);
    const prevRecord = existingManifest?.skills?.[name] ?? null;
    const stat = lstatOrNull(dst);

    let action;
    if (!stat) {
      action = 'copy';
    } else if (stat.isSymbolicLink()) {
      action = opts.replace ? 'replace-link' : 'conflict';
    } else if (!stat.isDirectory()) {
      action = opts.replace ? 'backup-and-copy' : 'conflict';
    } else if (prevRecord) {
      const currentDigest = computeDirDigest(dst);
      if (currentDigest === srcDigest) {
        action = 'up-to-date';
      } else if (currentDigest === prevRecord.digest) {
        action = 'update';
      } else {
        action = opts.replace ? 'backup-and-copy' : 'conflict';
      }
    } else {
      action = opts.replace ? 'backup-and-copy' : 'conflict';
    }

    if (action === 'conflict') {
      conflicts.push(dst);
    }
    skillPlans.push({ name, srcDir, dst, srcDigest, action });

    const desiredRaw = `../../.agents/skills/${name}`;
    const expectedReal = path.join(agentsBaseReal, name);
    for (const [host, dir] of [
      ['.claude', paths.claudeDir],
      ['.codex', paths.codexDir],
    ]) {
      const linkDst = path.join(dir, name);
      if (isLinkUpToDate(linkDst, desiredRaw, expectedReal)) {
        linkPlans.push({ host, name, dst: linkDst, desiredRaw, targetAbs: dst, action: 'up-to-date' });
      } else {
        const linkStat = lstatOrNull(linkDst);
        if (!linkStat) {
          linkPlans.push({ host, name, dst: linkDst, desiredRaw, targetAbs: dst, action: 'link' });
        } else if (!opts.replace) {
          conflicts.push(linkDst);
          linkPlans.push({ host, name, dst: linkDst, desiredRaw, targetAbs: dst, action: 'conflict' });
        } else if (linkStat.isSymbolicLink()) {
          linkPlans.push({ host, name, dst: linkDst, desiredRaw, targetAbs: dst, action: 'replace-link' });
        } else {
          linkPlans.push({ host, name, dst: linkDst, desiredRaw, targetAbs: dst, action: 'backup-and-link' });
        }
      }
    }
  }

  // Prune orphaned managed skills only during a full install.
  if (opts.skills.length === 0 && existingManifest) {
    for (const orphan of Object.keys(existingManifest.skills).sort(compareAscii)) {
      if (bundledSet.has(orphan)) continue;
      const agentsDst = path.join(paths.agentsDir, orphan);
      const stat = lstatOrNull(agentsDst);
      let modified = false;
      let skipAgents = false;

      if (stat) {
        if (stat.isSymbolicLink() || !stat.isDirectory()) {
          skipAgents = true;
        } else {
          const currentDigest = computeDirDigest(agentsDst);
          modified = currentDigest !== existingManifest.skills[orphan].digest;
          if (modified && !opts.replace) {
            conflicts.push(agentsDst);
          }
        }
      }
      orphanPlans.push({ name: orphan, agentsDst, stat, modified, skipAgents });
    }
  }

  if (conflicts.length > 0) {
    console.error(
      `ERROR: found ${conflicts.length} conflicting path(s). Re-run with --replace to back up and replace:`,
    );
    for (const c of conflicts) {
      console.error(`  - ${c}`);
    }
    return 1;
  }

  let installed = 0;
  let updated = 0;
  let upToDate = 0;
  let linked = 0;
  let backedUp = 0;
  let replacedLinks = 0;
  let pruned = 0;

  // Prune orphans (downstream links before .agents).
  for (const orphan of orphanPlans) {
    if (orphan.skipAgents) {
      console.log(`SKIP (orphan replaced externally): ${orphan.agentsDst}`);
      continue;
    }
    for (const hostDir of [paths.claudeDir, paths.codexDir]) {
      const linkDst = path.join(hostDir, orphan.name);
      if (isDownstreamOwnedLink(linkDst, orphan.name, orphan.agentsDst)) {
        if (opts.dryRun) {
          console.log(`WOULD PRUNE: ${linkDst} -> ${fs.readlinkSync(linkDst)}`);
        } else {
          fs.unlinkSync(linkDst);
          console.log(`PRUNED: ${linkDst}`);
        }
        pruned += 1;
      }
    }
    if (orphan.stat) {
      if (orphan.modified) {
        const backupPath = path.join(backupDir, '.agents', orphan.name);
        if (opts.dryRun) {
          console.log(`WOULD BACKUP: ${orphan.agentsDst} -> ${backupPath}`);
        } else {
          backupEntry(orphan.agentsDst, backupDir, '.agents', orphan.name);
          console.log(`BACKED UP: ${orphan.agentsDst} -> ${backupPath}`);
        }
        backedUp += 1;
      } else if (opts.dryRun) {
        console.log(`WOULD PRUNE: ${orphan.agentsDst}`);
      } else {
        fs.rmSync(orphan.agentsDst, { recursive: true, force: true });
        console.log(`PRUNED: ${orphan.agentsDst}`);
      }
      pruned += 1;
    }
    delete nextManifest.skills[orphan.name];
  }

  const ensureDir = (dir) => {
    if (opts.dryRun) {
      if (!fs.existsSync(dir)) console.log(`WOULD MKDIR: ${dir}`);
    } else {
      fs.mkdirSync(dir, { recursive: true });
    }
  };

  ensureDir(paths.agentsDir);
  ensureDir(paths.claudeDir);
  ensureDir(paths.codexDir);

  for (const plan of skillPlans) {
    if (plan.action === 'up-to-date') {
      upToDate += 1;
    } else if (plan.action === 'copy') {
      if (opts.dryRun) {
        console.log(`WOULD COPY: ${plan.srcDir} -> ${plan.dst}`);
      } else {
        copyDirAtomic(plan.srcDir, plan.dst);
        console.log(`INSTALLED: ${plan.dst}`);
      }
      installed += 1;
    } else if (plan.action === 'update') {
      if (opts.dryRun) {
        console.log(`WOULD UPDATE: ${plan.dst} (v${pkg.version})`);
      } else {
        copyDirAtomic(plan.srcDir, plan.dst);
        console.log(`UPDATED: ${plan.dst}`);
      }
      updated += 1;
    } else if (plan.action === 'replace-link') {
      if (opts.dryRun) {
        console.log(`WOULD REPLACE LINK: ${plan.dst} (${fs.readlinkSync(plan.dst)}) -> copied directory`);
      } else {
        copyDirAtomic(plan.srcDir, plan.dst);
        console.log(`INSTALLED (replaced symlink): ${plan.dst}`);
      }
      replacedLinks += 1;
      installed += 1;
    } else if (plan.action === 'backup-and-copy') {
      const backupPath = path.join(backupDir, '.agents', plan.name);
      if (opts.dryRun) {
        console.log(`WOULD BACKUP: ${plan.dst} -> ${backupPath}`);
        console.log(`WOULD COPY:   ${plan.srcDir} -> ${plan.dst}`);
      } else {
        backupEntry(plan.dst, backupDir, '.agents', plan.name);
        copyDirAtomic(plan.srcDir, plan.dst);
        console.log(`BACKED UP: ${plan.dst} -> ${backupPath}`);
        console.log(`INSTALLED: ${plan.dst}`);
      }
      backedUp += 1;
      installed += 1;
    }

    nextManifest.skills[plan.name] = {
      version: pkg.version,
      digest: plan.srcDigest,
    };
  }

  for (const plan of linkPlans) {
    if (plan.action === 'up-to-date') {
      upToDate += 1;
    } else if (plan.action === 'link') {
      if (opts.dryRun) {
        console.log(`WOULD LINK: ${plan.dst} -> ${plan.desiredRaw}`);
      } else {
        createDownstreamLink(plan.dst, plan.desiredRaw, plan.targetAbs);
        console.log(`LINKED: ${plan.dst} -> ${plan.desiredRaw}`);
      }
      linked += 1;
    } else if (plan.action === 'replace-link') {
      if (opts.dryRun) {
        console.log(`WOULD REPLACE LINK: ${plan.dst} (${fs.readlinkSync(plan.dst)}) -> ${plan.desiredRaw}`);
      } else {
        fs.unlinkSync(plan.dst);
        createDownstreamLink(plan.dst, plan.desiredRaw, plan.targetAbs);
        console.log(`LINKED (replaced symlink): ${plan.dst} -> ${plan.desiredRaw}`);
      }
      replacedLinks += 1;
      linked += 1;
    } else if (plan.action === 'backup-and-link') {
      const backupPath = path.join(backupDir, plan.host, plan.name);
      if (opts.dryRun) {
        console.log(`WOULD BACKUP: ${plan.dst} -> ${backupPath}`);
        console.log(`WOULD LINK:   ${plan.dst} -> ${plan.desiredRaw}`);
      } else {
        backupEntry(plan.dst, backupDir, plan.host, plan.name);
        createDownstreamLink(plan.dst, plan.desiredRaw, plan.targetAbs);
        console.log(`BACKED UP: ${plan.dst} -> ${backupPath}`);
        console.log(`LINKED:    ${plan.dst} -> ${plan.desiredRaw}`);
      }
      backedUp += 1;
      linked += 1;
    }
  }

  if (!opts.dryRun) {
    writeManifest(paths.manifestPath, nextManifest);
  }

  console.log(
    `Summary: skills=${selected.length} installed=${installed} updated=${updated} up_to_date=${upToDate} ` +
      `linked=${linked} backed_up=${backedUp} replaced_links=${replacedLinks} pruned=${pruned} dry_run=${opts.dryRun ? 1 : 0}`,
  );
  if (backedUp > 0 && !opts.dryRun) {
    console.log(`Backup directory: ${backupDir}`);
  }
  printGeminiTip(paths);
  return 0;
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.stderr.write(usage());
    return 2;
  }

  if (opts.help) {
    process.stdout.write(usage());
    return 0;
  }

  const pkg = readPackageInfo();
  if (opts.version) {
    console.log(pkg.version);
    return 0;
  }

  const bundledSkills = discoverBundledSkills();
  if (opts.list) {
    for (const name of bundledSkills) console.log(name);
    return 0;
  }

  const paths = getPaths();
  if (opts.uninstall) {
    return runUninstall(opts, paths);
  }
  return runInstall(opts, pkg, paths, bundledSkills);
}

try {
  process.exitCode = main();
} catch (err) {
  console.error(`ERROR: ${err.message}`);
  process.exitCode = 1;
}
