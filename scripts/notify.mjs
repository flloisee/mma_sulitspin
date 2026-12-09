import http from 'node:http';
import path from 'node:path';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

export const PRESETS = {
  '1': 'BONUS UNLOCKED!',
  '2': 'WELCOME BACK, BERTING_VIP! YOUR BONUS IS WAITING.',
  '3': 'WE MISS YOU, JOMAR! ₱200 FREE SPINS.',
};

const DISCONNECT_GRACE_MS = 1500;
const MAX_LOGS = 200;

export const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
  altOn: '\x1b[?1049h',
  altOff: '\x1b[?1049l',
  hideCursor: '\x1b[?25l',
  showCursor: '\x1b[?25h',
  clearHome: '\x1b[2J\x1b[H',
};

export function visibleLength(str) {
  return [...str.replace(/\x1b\[[0-9;]*m/g, '')].length;
}

export function fitText(str, maxWidth) {
  if (maxWidth <= 0) return '';
  if (visibleLength(str) <= maxWidth) return str;
  // Strip ANSI when truncating so we never slice mid-escape sequence or surrogate pair.
  const chars = [...str.replace(/\x1b\[[0-9;]*m/g, '')];
  return maxWidth > 1 ? `${chars.slice(0, maxWidth - 1).join('')}…` : chars.slice(0, maxWidth).join('');
}

export function padRight(str, width) {
  const fitted = fitText(str, width);
  const pad = Math.max(0, width - visibleLength(fitted));
  return `${fitted}${ANSI.reset}${' '.repeat(pad)}`;
}

export function boxLines(title, contentLines, width, { active = false } = {}) {
  const inner = Math.max(10, width - 4);
  const border = active ? ANSI.cyan : ANSI.gray;
  const titleText = ` ${title} `;
  const topFill = Math.max(0, width - 2 - visibleLength(titleText) - 1);
  const top = `${border}┌─${ANSI.reset}${ANSI.bold}${ANSI.cyan}${titleText}${ANSI.reset}${border}${'─'.repeat(topFill)}┐${ANSI.reset}`;
  const bottom = `${border}└${'─'.repeat(Math.max(0, width - 2))}┘${ANSI.reset}`;
  const body = contentLines.map(
    (line) => `${border}│${ANSI.reset} ${padRight(line, inner)} ${border}│${ANSI.reset}`,
  );
  return [top, ...body, bottom];
}

export function timestamp() {
  return new Date().toTimeString().slice(0, 8);
}

function normalizeIp(addr) {
  if (!addr) return 'phone';
  return addr.replace(/^::ffff:/, '');
}

function clientFromReq(url, req) {
  const ip = normalizeIp(req.socket.remoteAddress);
  const clientId = url.searchParams.get('client')?.trim() || '';
  const key = clientId || ip;
  const label = clientId ? `${clientId} (${ip})` : ip;
  return { key, ip, label };
}

function sendJson(res, payload) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ app: 'sulitspin-notify', ...payload }));
}

export function createNotifyServer({
  basePort = Number(process.env.PORT ?? 8787),
  maxPortTries = 20,
  onLog = () => {},
  onUpdate = () => {},
  onReady = () => {},
  onError = () => {},
} = {}) {
  let port = basePort;
  const session = Date.now().toString(36);
  let seq = 0;
  let latestId = null;
  // key -> { key, ip, label, waiter, lastSeenAt, disconnectTimer }
  const clients = new Map();
  let lastSeenAt = 0;

  function touchClient({ key, ip, label }) {
    let client = clients.get(key);
    if (!client) {
      client = { key, ip, label, waiter: null, lastSeenAt: 0, disconnectTimer: null };
      clients.set(key, client);
      onLog(`Phone connected: ${label}`, ANSI.green);
    } else {
      client.ip = ip;
      client.label = label;
      onUpdate();
    }
    if (client.disconnectTimer) {
      clearTimeout(client.disconnectTimer);
      client.disconnectTimer = null;
    }
    client.lastSeenAt = Date.now();
    lastSeenAt = client.lastSeenAt;
    return client;
  }

  function scheduleDisconnectCheck(client) {
    if (client.waiter || client.disconnectTimer) return;
    client.disconnectTimer = setTimeout(() => {
      client.disconnectTimer = null;
      if (!client.waiter && clients.get(client.key) === client) {
        clients.delete(client.key);
        onLog(`Phone disconnected: ${client.label}`, ANSI.yellow);
      }
    }, DISCONNECT_GRACE_MS);
  }

  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/status') {
      const { label } = clientFromReq(url, req);
      const msg = url.searchParams.get('msg') ?? '';
      if (msg) onLog(`${label} -> ${msg}`, ANSI.cyan);
      res.writeHead(204).end();
      return;
    }
    if (url.pathname !== '/wait') {
      res.writeHead(404).end();
      return;
    }

    const client = touchClient(clientFromReq(url, req));

    // Replace any stale waiter from the same phone (e.g. reload or network blip).
    if (client.waiter) {
      clearTimeout(client.waiter.timer);
      client.waiter.res.writeHead(204).end();
      client.waiter = null;
    }

    const sameSession = url.searchParams.get('session') === session;
    const after = Number(url.searchParams.get('after') ?? '0');

    if (!sameSession) {
      sendJson(res, { seq, session, id: null });
      scheduleDisconnectCheck(client);
      return;
    }
    if (seq > after && latestId) {
      sendJson(res, { seq, session, id: latestId });
      scheduleDisconnectCheck(client);
      return;
    }

    const waiter = { res, timer: null };
    waiter.timer = setTimeout(() => {
      if (client.waiter === waiter) {
        client.waiter = null;
        scheduleDisconnectCheck(client);
        onUpdate();
      }
      res.writeHead(204).end();
    }, 25000);

    client.waiter = waiter;
    onUpdate();

    req.on('close', () => {
      clearTimeout(waiter.timer);
      if (client.waiter === waiter) {
        client.waiter = null;
        scheduleDisconnectCheck(client);
        onUpdate();
      }
    });
  });

  function trigger(id) {
    if (!PRESETS[id]) return;
    seq += 1;
    latestId = id;
    let delivered = 0;
    for (const client of clients.values()) {
      if (!client.waiter) continue;
      clearTimeout(client.waiter.timer);
      sendJson(client.waiter.res, { seq, session, id });
      client.waiter = null;
      scheduleDisconnectCheck(client);
      delivered += 1;
    }
    const status =
      delivered > 0 ? `Sent to ${delivered} phone(s)` : 'Queued (waiting for phones)';
    onLog(`[${id}] ${status}: ${PRESETS[id]}`, delivered > 0 ? ANSI.green : ANSI.yellow);
  }

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && port - basePort < maxPortTries && port < 65535) {
      port += 1;
      server.listen(port, '0.0.0.0');
      return;
    }
    onError(err);
  });

  server.once('listening', () => {
    onReady({ port, basePort, session });
  });

  function start() {
    server.listen(port, '0.0.0.0');
  }

  function close() {
    for (const client of clients.values()) {
      if (client.waiter) {
        clearTimeout(client.waiter.timer);
        client.waiter.res.end();
      }
      if (client.disconnectTimer) clearTimeout(client.disconnectTimer);
    }
    clients.clear();
    server.close();
  }

  function getState() {
    const activePolls = [...clients.values()].filter((c) => c.waiter !== null).length;
    const phoneLabels = [...clients.values()].map((c) => c.label);
    return {
      port,
      session,
      clientCount: clients.size,
      activePolls,
      phoneLabels,
      lastSeenAt,
    };
  }

  return { server, clients, trigger, start, close, getState };
}

function runStandalone() {
  const logs = [];
  let tuiActive = false;

  const notify = createNotifyServer({
    onLog(text, color = '') {
      const line = `${ANSI.dim}${timestamp()}${ANSI.reset} ${color}${text}${color ? ANSI.reset : ''}`;
      logs.push(line);
      if (logs.length > MAX_LOGS) logs.shift();
      if (tuiActive) {
        render();
      } else {
        console.log(`[${timestamp()}] ${text}`);
      }
    },
    onUpdate() {
      render();
    },
    onReady({ port, basePort }) {
      if (process.stdin.isTTY && process.stdout.isTTY) {
        tuiActive = true;
        process.stdout.write(ANSI.altOn + ANSI.hideCursor);
        if (port !== basePort) {
          logs.push(`${ANSI.dim}${timestamp()}${ANSI.reset} ${ANSI.yellow}Port ${basePort} in use, using ${port}${ANSI.reset}`);
        }
        logs.push(`${ANSI.dim}${timestamp()}${ANSI.reset} ${ANSI.dim}Server started on Wi-Fi port ${port}${ANSI.reset}`);
        render();
        process.stdout.on('resize', render);
      } else {
        if (port !== basePort) {
          console.log(`Port ${basePort} in use, using ${port}.`);
        }
        console.log(`Listening on Wi-Fi port ${port}. Waiting for phone...`);
        console.log('Press 1, 2, or 3 to send a notification:');
        for (const [id, text] of Object.entries(PRESETS)) {
          console.log(`  ${id} -> ${text}`);
        }
      }
    },
    onError(err) {
      console.error(err.message);
      cleanupAndExit(1);
    },
  });

  function render() {
    if (!tuiActive) return;
    const cols = Math.max(44, process.stdout.columns ?? 80);
    const rows = Math.max(16, process.stdout.rows ?? 24);
    const { port, session, clientCount, activePolls, phoneLabels, lastSeenAt } = notify.getState();

    const phoneList = phoneLabels.join(', ');
    const statusBadge =
      clientCount > 0
        ? `${ANSI.green}● ${clientCount} CONNECTED${ANSI.reset}  ${ANSI.dim}polls: ${activePolls}  ${phoneList}${ANSI.reset}`
        : `${ANSI.red}○ DISCONNECTED${ANSI.reset}  ${ANSI.dim}${
            lastSeenAt ? `last seen ${timestamp()}` : 'waiting for phones…'
          }${ANSI.reset}`;

    const connectionBox = boxLines(
      'Phone Connection',
      [
        statusBadge,
        `${ANSI.dim}Listening on Wi-Fi port ${port} (session ${session})${ANSI.reset}`,
      ],
      cols,
    );

    const controlLines = [
      ...Object.entries(PRESETS).map(
        ([id, text]) => `${ANSI.bold}${ANSI.yellow}[${id}]${ANSI.reset} ${text}`,
      ),
      `${ANSI.dim}Press 1, 2, or 3 to send  •  c to clear  •  q or Ctrl+C to quit${ANSI.reset}`,
    ];
    const controlsBox = boxLines('Notification Controls', controlLines, cols);

    // Reserve 2 lines for Output box borders.
    const usedRows = connectionBox.length + controlsBox.length + 2;
    const outputHeight = Math.max(3, rows - usedRows);
    const visibleLogs = logs.slice(-outputHeight);
    const paddedLogs =
      visibleLogs.length > 0
        ? [
            ...visibleLogs,
            ...Array(Math.max(0, outputHeight - visibleLogs.length)).fill(''),
          ]
        : [
            `${ANSI.dim}No outputs yet. Press 1, 2, or 3 once phone connects.${ANSI.reset}`,
            ...Array(Math.max(0, outputHeight - 1)).fill(''),
          ];

    const outputBox = boxLines('Outputs', paddedLogs, cols);

    const frame = [...connectionBox, ...controlsBox, ...outputBox].join('\n');
    process.stdout.write(ANSI.clearHome + frame);
  }

  function cleanupAndExit(code = 0) {
    if (tuiActive) {
      tuiActive = false;
      process.stdout.write(ANSI.showCursor + ANSI.altOff);
    }
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(false);
    }
    notify.close();
    process.exit(code);
  }

  notify.start();

  if (process.stdin.isTTY) {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.on('keypress', (str, key) => {
      if (key.ctrl && key.name === 'c') cleanupAndExit(0);
      if (str === 'q' || str === 'Q') cleanupAndExit(0);
      if (str === 'c' || str === 'C') {
        logs.length = 0;
        render();
      }
      if (str === '1' || str === '2' || str === '3') notify.trigger(str);
    });
  } else {
    const rl = readline.createInterface({ input: process.stdin });
    rl.on('line', (line) => {
      const ch = line.trim();
      if (ch === '1' || ch === '2' || ch === '3') notify.trigger(ch);
    });
  }

  process.on('SIGINT', () => cleanupAndExit(0));
  process.on('SIGTERM', () => cleanupAndExit(0));
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  runStandalone();
}
