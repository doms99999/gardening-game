// Glasshouse Almanac — hand-in program for the make.fun gardening game bounty
// (best-gardening-game-20261201-2200), Node 22, standard library only.
//
// The game itself lives in game/ as plain static files (game/index.html plus its
// ES modules and stylesheet; no build step, no network). This program copies
// game/ and screenshots/ from beside this file into the output directory and
// writes dossier.json there with buildDossier from vendor/makefun-game.ts —
// the summary the judge reads. The grader runs this in a sandbox whose working
// directory is not the repository, so every path here is resolved from this
// file's own location, never from the process working directory. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: the dossier text budget, at most 4
// screenshots of at most 256 KiB each, and game/ within 993 entries / 48 MiB /
// 1000-byte paths, sharing /output's own 1000-entry, 64 MiB ceiling.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handInGame(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  const shots = join(repoRoot, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(outDir, 'screenshots'), { recursive: true });
}

function writeDossier(): void {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
}

/** One line per screenshot that would break a cap, so a local run names the culprit. */
function screenshotProblems(): string[] {
  const dir = join(outDir, 'screenshots');
  if (!existsSync(dir)) return ['screenshots/ is missing'];
  const names = readdirSync(dir).filter((name) => !name.startsWith('.')).sort();
  const problems: string[] = [];
  if (names.length < 3 || names.length > 4) problems.push(`screenshots/ holds ${names.length} files (needs 3 or 4)`);
  for (const name of names) {
    const bytes = lstatSync(join(dir, name)).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: name must be letters, digits and . _ -`);
  }
  return problems;
}

/** Game-tree problems buildDossier would refuse on: caps, links, the page itself. */
function gameProblems(): string[] {
  const root = join(outDir, 'game');
  if (!existsSync(root)) return ['game/ is missing'];
  const problems: string[] = [];
  let entries = 0;
  let totalBytes = 0;
  let indexBytes = -1;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop() as string;
    for (const entry of readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > 1000) problems.push(`game/${path}: path over 1000 bytes`);
      const stat = lstatSync(join(root, path));
      if (stat.isDirectory()) stack.push(path);
      else if (stat.isFile()) {
        totalBytes += stat.size;
        if (path === 'index.html') indexBytes = stat.size;
      } else {
        problems.push(`game/${path}: symbolic link or special file (plain files only)`);
      }
    }
  }
  if (entries > 993) problems.push(`game/ has ${entries} files and directories (max 993)`);
  if (totalBytes > 50331648) problems.push(`game/ files come to ${totalBytes} bytes (max 50331648)`);
  if (indexBytes < 0) problems.push('game/index.html is missing');
  else if (indexBytes > 1048576) problems.push(`game/index.html is ${indexBytes} bytes (max 1048576)`);
  return problems;
}

handInGame();
try {
  writeDossier();
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const problem of [...gameProblems(), ...screenshotProblems()]) console.error(`  ${problem}`);
  process.exitCode = 1;
}
