import http from 'node:http';
import readline from 'node:readline';

const PRESETS = {
  '1': 'BONUS UNLOCKED!',
  '2': 'WELCOME BACK, BERTING_VIP! YOUR BONUS IS WAITING.',
  '3': 'WE MISS YOU, JOMAR! ₱200 FREE SPINS.',
};

const PORT = Number(process.env.PORT ?? 8787);
const session = Date.now().toString(36);
let seq = 0;
let latestId = null;
const waiters = new Set();
const seenClients = new Set();

function sendJson(res, payload) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname === '/status') {
    const msg = url.searchParams.get('msg') ?? '';
    if (msg) console.log(`Phone -> ${msg}`);
    res.writeHead(204).end();
    return;
  }
  if (url.pathname !== '/wait') {
    res.writeHead(404).end();
    return;
  }

  const clientIp = req.socket.remoteAddress ?? 'phone';
  if (!seenClients.has(clientIp)) {
    seenClients.add(clientIp);
    console.log(`Phone connected (${clientIp}).`);
  }

  const sameSession = url.searchParams.get('session') === session;
  const after = Number(url.searchParams.get('after') ?? '0');

  if (!sameSession) {
    sendJson(res, { seq, session, id: null });
    return;
  }
  if (seq > after && latestId) {
    sendJson(res, { seq, session, id: latestId });
    return;
  }

  const timer = setTimeout(() => {
    waiters.delete(waiter);
    res.writeHead(204).end();
  }, 25000);

  const waiter = { res, timer };
  waiters.add(waiter);
  req.on('close', () => {
    clearTimeout(timer);
    waiters.delete(waiter);
  });
});

function trigger(id) {
  seq += 1;
  latestId = id;
  const delivered = waiters.size;
  for (const waiter of waiters) {
    clearTimeout(waiter.timer);
    sendJson(waiter.res, { seq, session, id });
  }
  waiters.clear();
  const status = delivered > 0 ? `Sent to ${delivered} client(s)` : 'Queued (waiting for phone)';
  console.log(`[${id}] ${status}: ${PRESETS[id]}`);
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Listening on Wi-Fi port ${PORT}. Waiting for phone...`);
  console.log('Press 1, 2, or 3 to send a notification (q to quit):');
  for (const [id, text] of Object.entries(PRESETS)) {
    console.log(`  ${id} -> ${text}`);
  }
});

if (process.stdin.isTTY) {
  readline.emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.on('keypress', (str, key) => {
    if (key.ctrl && key.name === 'c') process.exit(0);
    if (str === 'q' || str === 'Q') process.exit(0);
    if (str === '1' || str === '2' || str === '3') trigger(str);
  });
} else {
  const rl = readline.createInterface({ input: process.stdin });
  rl.on('line', (line) => {
    const ch = line.trim();
    if (ch === '1' || ch === '2' || ch === '3') trigger(ch);
  });
}
