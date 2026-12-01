import yargs from 'yargs';
import chalk from 'chalk';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';
import { createRequire } from 'module';
import { createInterface } from 'readline';
import { setupPrimary, fork } from 'cluster';
import { watchFile, unwatchFile } from 'fs';

const rl = createInterface(process.stdin, process.stdout);
const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(__dirname);
const { name, author } = require(join(__dirname, './package.json'));

console.log(chalk.hex('#9b5cff')('┌──────────────────────────────────────┐'))
console.log(chalk.magentaBright('│                                      │'))
console.log(chalk.cyanBright.bold('│   ██████╗ ██╗   ██╗ ██████╗          │'))
console.log(chalk.cyanBright.bold('│   ██╔══██╗╚██╗ ██╔╝██╔═══██╗         │'))
console.log(chalk.yellowBright.bold('│   ██████╔╝ ╚████╔╝ ██║   ██║         │'))
console.log(chalk.yellowBright.bold('│   ██╔══██╗  ╚██╔╝  ██║   ██║         │'))
console.log(chalk.greenBright.bold('│   ██║  ██║   ██║   ╚██████╔╝         │'))
console.log(chalk.greenBright.bold('│   ╚═╝  ╚═╝   ╚═╝    ╚═════╝          │'))
console.log(chalk.magentaBright('│                                      │'))
console.log(chalk.hex('#9b5cff')('├──────────────────────────────────────┤'))
console.log(chalk.white(`│ Bot Name : ${name || 'ryo-yamada-md'}           │`))
console.log(chalk.white(`│ Author   : @${author.name || author || 'Hilman'}               │`))
console.log(chalk.hex('#9b5cff')('└──────────────────────────────────────┘'))
console.log(chalk.green('🎸 [SYSTEM] Ryo Yamada MD is booting up...\n'));

let isRunning = false;
let worker = null;
let manualReset = false;
let restartTimer = null;
let crashStreak = 0;

const MIN_DELAY = 3000;
const MAX_DELAY = 30000;
const STABLE_AFTER = 10000;

const opts = yargs(process.argv.slice(2)).exitProcess(false).parse();

if (!opts['test']) {
  rl.on('line', line => {
    worker?.emit('message', line.trim());
  });
}

// --- pairing code capture (shown on /pair of the health page) ----------------
const pairLines = [];
let pairWindowUntil = 0;
function scanOutput(buf) {
  const text = String(buf).replace(/\x1b\[[0-9;]*m/g, '');
  for (const line of text.split(/\r?\n/)) {
    if (Date.now() < pairWindowUntil && /pair|kode|code/i.test(line) && line.length < 300) {
      pairLines.push({ at: Date.now(), line: line.trim() });
      if (pairLines.length > 10) pairLines.shift();
    }
  }
}
// ---------------------------------------------------------------------------

function start(file) {
  if (isRunning) return;
  isRunning = true;

  const args = [join(__dirname, file), ...process.argv.slice(2)];
  
  setupPrimary({ exec: args[0], args: args.slice(1), silent: true });
  pairLines.length = 0; pairWindowUntil = Date.now() + 240000;
  const p = fork();
  p.process.stdout.on('data', d => { process.stdout.write(d); scanOutput(d); });
  p.process.stderr.on('data', d => { process.stderr.write(d); });
  worker = p;
  const startedAt = Date.now();

  p.on('message', data => {
    console.log('[✅RECEIVED]', data);
    switch (data) {
      case 'reset':
        manualReset = true;
        p.kill();
        break;
      case 'uptime':
        p.send(process.uptime());
        break;
      default:
        console.warn('[⚠️ UNRECOGNIZED MESSAGE]', data);
    }
  });

  p.on('exit', (code, signal) => {
    isRunning = false;
    if (worker === p) worker = null;
    console.error('[❗] Exited with code:', code, signal ? `signal: ${signal}` : '');

    if (manualReset) {
      manualReset = false;
      crashStreak = 0;
      return start(file);
    }

    if (code !== 0) {
      crashStreak = Date.now() - startedAt < STABLE_AFTER ? crashStreak + 1 : 0;
      const delay = Math.min(MIN_DELAY * 2 ** Math.max(crashStreak - 1, 0), MAX_DELAY);
      console.log(`[🔄] Restarting worker in ${delay / 1000}s...`);
      clearTimeout(restartTimer);
      restartTimer = setTimeout(() => start(file), delay);
      return;
    }

    crashStreak = 0;
    watchFile(args[0], () => {
      unwatchFile(args[0]);
      start(file);
    });
  });
}


// --- PaaS (Cloady) support: health check server + bundled ffmpeg -----------
import http from 'node:http';
import { restoreSession } from './lib/sessionSync.js';
import ffmpegPath from 'ffmpeg-static';
if (ffmpegPath) {
  process.env.FFMPEG_PATH = ffmpegPath;
  process.env.PATH = dirname(ffmpegPath) + ':' + (process.env.PATH || '');
}
const HEALTH_PORT = Number(process.env.PORT || 3000);
http.createServer((req, res) => {
  if (req.url && req.url.startsWith('/pair')) {
    const rows = pairLines.map(r => new Date(r.at).toISOString() + '  ' + r.line).join('\n') || 'no pairing line yet';
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(rows + '\n\nnow: ' + new Date().toISOString() + '\n');
  }
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('ryo-yamada-md ok');
}).listen(HEALTH_PORT, '0.0.0.0', () => console.log('[SYSTEM] HTTP health server on :' + HEALTH_PORT));
// ---------------------------------------------------------------------------

await restoreSession();
start('main.js');
