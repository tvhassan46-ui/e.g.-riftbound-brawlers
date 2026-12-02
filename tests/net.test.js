import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 18787;
let server;
const wsClients = [];

function waitFor(ws, type, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.removeEventListener('message', onMsg);
      reject(new Error(`timeout waiting for "${type}"`));
    }, timeoutMs);
    const onMsg = (ev) => {
      const data = JSON.parse(ev.data);
      if (data.t === type) {
        clearTimeout(timer);
        ws.removeEventListener('message', onMsg);
        resolve(data);
      }
    };
    ws.addEventListener('message', onMsg);
  });
}

function send(ws, obj) {
  ws.send(JSON.stringify(obj));
}

async function connect() {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}`);
  wsClients.push(ws);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout waiting for open')), 4000);
    ws.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
    ws.addEventListener('error', () => { clearTimeout(timer); reject(new Error('connect failed')); }, { once: true });
  });
  send(ws, { t: 'hello', name: 'Tester' });
  return ws;
}

before(async () => {
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'index.js')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe'
  });
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/health`);
      if (res.ok) return;
    } catch (e) { void e; }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not start');
});

after(() => {
  for (const ws of wsClients) {
    try { ws.close(); } catch (e) { void e; }
  }
  if (server) server.kill();
});

test('full online flow: create, join, lobby, input relay, snapshot relay', async () => {
  const a = await connect();
  await waitFor(a, 'welcome');

  send(a, { t: 'create' });
  const created = await waitFor(a, 'created');
  assert.ok(created.code, 'room code issued');
  assert.equal(typeof created.id, 'number');

  const b = await connect();
  await waitFor(b, 'welcome');

  send(b, { t: 'join', code: created.code });
  const joined = await waitFor(b, 'joined');
  assert.equal(joined.code, created.code);

  const lobby = await waitFor(a, 'lobby');
  assert.equal(lobby.players.length, 2, 'host sees two players');

  send(b, { t: 'charPick', charId: 'nyx' });
  const lobby2 = await waitFor(a, 'lobby');
  const picked = lobby2.players.find((p) => p.id === joined.id);
  assert.equal(picked.charId, 'nyx', 'character pick relayed');

  send(b, { t: 'input', frame: 42, inputs: { left: 1, light: 1 } });
  const input = await waitFor(a, 'input');
  assert.equal(input.id, joined.id);
  assert.equal(input.inputs.left, 1);

  send(a, { t: 'snap', data: { frame: 42, fighters: [] } });
  const snap = await waitFor(b, 'snap');
  assert.equal(snap.data.frame, 42);

  const health = await fetch(`http://127.0.0.1:${PORT}/health`);
  const healthData = await health.json();
  assert.equal(healthData.ok, true);
  assert.ok(healthData.rooms >= 1);
});

test('join with unknown code returns error', async () => {
  const c = await connect();
  await waitFor(c, 'welcome');
  send(c, { t: 'join', code: 'ZZZZZ' });
  const err = await waitFor(c, 'error');
  assert.match(err.msg, /not found/i);
});

test('guest cannot start the match', async () => {
  const a = await connect();
  await waitFor(a, 'welcome');
  send(a, { t: 'create' });
  const created = await waitFor(a, 'created');

  const b = await connect();
  await waitFor(b, 'welcome');
  send(b, { t: 'join', code: created.code });
  await waitFor(b, 'joined');
  await waitFor(a, 'lobby');

  send(b, { t: 'start' });
  let gotStart = false;
  const timer = setTimeout(() => {}, 500);
  b.addEventListener('message', (ev) => {
    if (JSON.parse(ev.data).t === 'start') gotStart = true;
  });
  await new Promise((r) => setTimeout(r, 400));
  clearTimeout(timer);
  assert.equal(gotStart, false, 'guest start rejected');
  void created;
});
