import yargs from 'yargs';
import chalk from 'chalk';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';
import { createRequire } from 'module';
import { createInterface } from 'readline';
import { setupPrimary, fork } from 'cluster';
import { watchFile, unwatchFile, mkdirSync } from 'fs';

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
console.log(chalk.white(`│ Bot Name : ${name || 'LOSKER'}           │`))
console.log(chalk.white(`│ Author   : @${author.name || author || 'Eslam Al-Huwaiti'}               │`))
console.log(chalk.hex('#9b5cff')('└──────────────────────────────────────┘'))
console.log(chalk.green('🎸 [SYSTEM] LOSKER is booting up...\n'));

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
    if (Date.now() < pairWindowUntil && line.trim() && line.length < 400) {
      pairLines.push({ at: Date.now(), line: line.trim() });
      if (pairLines.length > 80) pairLines.shift();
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
  p.process.stderr.on('data', d => { process.stderr.write(d); scanOutput(d); });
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
let lastGo = 0;
function sessionRegistered() {
  try { return JSON.parse(readFileSync('./sessions/creds.json', 'utf8')).registered === true; } catch { return false; }
}
http.createServer((req, res) => {
  if (req.url && req.url.startsWith('/pair')) {
    const pairToken = process.env.PAIR_TOKEN || '';
    if (!pairToken || new URL(req.url, 'http://x').searchParams.get('t') !== pairToken) {
      res.writeHead(404, { 'content-type': 'text/plain', 'cache-control': 'no-store' });
      return res.end('Not found');
    }
    let note = '';
    if (req.url.includes('go=1')) {
      if (sessionRegistered()) note = 'Already linked. Nothing to do.';
      else if (Date.now() - lastGo < 15000) note = 'Just restarted, wait a few seconds.';
      else if (worker) { lastGo = Date.now(); manualReset = true; try { worker.kill(); } catch {} note = 'Restarting the bot, new code in about 10 seconds...'; }
      else note = 'Bot is starting, wait.';
      res.writeHead(302, { location: '/pair?n=' + encodeURIComponent(note), 'cache-control': 'no-store' });
      return res.end();
    }
    const m = new URL(req.url, 'http://x').searchParams.get('n') || '';
    let code = '', at = 0;
    for (const r of pairLines) { const x = /Pairing Code\s*:\s*([A-Z0-9-]{6,12})/i.exec(r.line); if (x) { code = x[1]; at = r.at; } }
    const age = at ? Math.round((Date.now() - at) / 1000) : 0;
    const linked = sessionRegistered();
    const rows = pairLines.map(r => new Date(r.at).toISOString() + '  ' + r.line).join('\n');
    const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="3">'
      + '<body style="font-family:sans-serif;text-align:center;padding:24px">'
      + (linked ? '<h1>Linked</h1>' : code ? '<h2>Pairing code</h2><div style="font-size:56px;font-weight:bold;letter-spacing:4px">' + code + '</div><p>age: ' + age + ' s (valid about 60-90 s)</p>' : '<h2>No code yet</h2>')
      + '<p><a href="/pair?go=1" style="font-size:24px">Get a new code</a></p><p>' + m.replace(/[<>&]/g, '') + '</p>'
      + '<pre style="text-align:left;font-size:12px">' + rows.replace(/[<>&]/g, '') + '\n\nnow: ' + new Date().toISOString() + '</pre>';
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(html);
  }
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('LOSKER ok');
}).listen(HEALTH_PORT, '0.0.0.0', () => console.log('[SYSTEM] HTTP health server on :' + HEALTH_PORT));
// ---------------------------------------------------------------------------

// --- tmp dir: lib/core/converter.js and lib/core/sticker.js write temp files here,
// and tmp/ is gitignored so a fresh container has no such folder (ENOENT on every conversion)
try {
  const tmpDir = join(dirname(fileURLToPath(import.meta.url)), 'tmp');
  mkdirSync(tmpDir, { recursive: true });
  console.log('[SYSTEM] tmp dir ready: ' + tmpDir);
} catch (e) {
  console.error('[SYSTEM] tmp dir failed:', e.message);
}

await restoreSession();
start('main.js');
