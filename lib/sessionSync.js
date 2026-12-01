// Keeps ./sessions (WhatsApp login) in MongoDB so it survives restarts/deploys.
// Needs env MONGODB_URI. Without it, does nothing (old behaviour).
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';

const DIR = path.join(process.cwd(), 'sessions');
// Either MONGODB_URI, or MONGODB_HOST + MONGODB_USER + MONGODB_PASSWORD (host defaults to the project cluster).
const HOST = process.env.MONGODB_HOST || 'cluster0.eym8ac5.mongodb.net';
const USER = process.env.MONGODB_USER || 'wabot';
const PASS = process.env.MONGODB_PASSWORD;
const URI = process.env.MONGODB_URI || (PASS ? `mongodb+srv://${encodeURIComponent(USER)}:${encodeURIComponent(PASS)}@${HOST}/?retryWrites=true&w=majority` : '');
const DBNAME = process.env.MONGODB_DB || 'wabot';
let col = null;
const known = new Map(); // filename -> last uploaded content

async function connect() {
  const client = new MongoClient(URI, { serverSelectionTimeoutMS: 15000 });
  await client.connect();
  col = client.db(DBNAME).collection('sessions');
}

export async function restoreSession() {
  if (!URI) { console.log('[SESSION] MONGODB_PASSWORD not set, session stays on local disk only'); return false; }
  try {
    await connect();
    fs.mkdirSync(DIR, { recursive: true });
    const docs = await col.find({}).toArray();
    for (const d of docs) {
      fs.writeFileSync(path.join(DIR, d._id), d.data);
      known.set(d._id, d.data);
    }
    console.log(`[SESSION] restored ${docs.length} file(s) from MongoDB`);
    startSync();
    return true;
  } catch (e) {
    console.log('[SESSION] restore failed:', e.message);
    return false;
  }
}

let busy = false;
async function syncNow() {
  if (!col || busy) return;
  busy = true;
  try {
    const files = fs.existsSync(DIR) ? fs.readdirSync(DIR) : [];
    const seen = new Set();
    for (const f of files) {
      const p = path.join(DIR, f);
      let data;
      try { if (!fs.statSync(p).isFile()) continue; data = fs.readFileSync(p, 'utf8'); } catch { continue; }
      seen.add(f);
      if (known.get(f) === data) continue;
      await col.updateOne({ _id: f }, { $set: { data, at: new Date() } }, { upsert: true });
      known.set(f, data);
    }
    for (const f of [...known.keys()]) {
      if (!seen.has(f)) { await col.deleteOne({ _id: f }); known.delete(f); }
    }
  } catch (e) {
    console.log('[SESSION] sync error:', e.message);
  } finally { busy = false; }
}

function startSync() {
  let t = null;
  try {
    fs.watch(DIR, () => { clearTimeout(t); t = setTimeout(syncNow, 2000); });
  } catch (e) { console.log('[SESSION] watch failed:', e.message); }
  setInterval(syncNow, 60000);
  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.on(sig, async () => { await syncNow(); process.exit(0); });
  }
}
