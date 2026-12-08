import http from 'node:http';
import readline from 'node:readline';

const PRESETS = {
  '1': 'BONUS UNLOCKED!',
  '2': 'WELCOME BACK, BERTING_VIP! YOUR BONUS IS WAITING.',
  '3': 'WE MISS YOU, JOMAR! ₱200 FREE SPINS.',
};

const PORT = Number(process.env.PORT ?? 8787);
const session = Date.now().toString(36);
const DISCONNECT_GRACE_MS = 1500;
const MAX_LOGS = 200;

let seq = 0;
let latestId = null;
const waiters = new Set();
const logs = [];
let connected = false;
let lastClientIp = null;
let lastSeenAt = 0;
let disconnectTimer = null;
let tuiActive = false;

const ANSI = {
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

function visibleLength(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, '').length;
}

function fitText(str, maxWidth) {
  if (maxWidth <= 0) return '';
  if (visibleLength(str) <= maxWidth) return str;
  // Strip ANSI when truncating so we never slice mid-escape sequence.
  const plain = str.replace(/\x1b\[[0-9;]*m/g, '');
  return maxWidth > 1 ? `${plain.slice(0, maxWidth - 1)}…` : plain.slice(0, maxWidth);
}

function padRight(str, width) {
  const fitted = fitText(str, width);
  const pad = Math.max(0, width - visibleLength(fitted));
  return fitted + ' '.repeat(pad);
}

function boxLines(title, contentLines, width) {
  const inner = Math.max(10, width - 4);
  const titleText = ` ${title} `;
  const topFill = Math.max(0, width - 2 - visibleLength(titleText) - 1);
  const top = `${ANSI.gray}┌─${ANSI.reset}${ANSI.bold}${ANSI.cyan}${titleText}${ANSI.reset}${ANSI.gray}${'─'.repeat(topFill)}┐${ANSI.reset}`;
  const bottom = `${ANSI.gray}└${'─'.repeat(Math.max(0, width - 2))}┘${ANSI.reset}`;
  const body = contentLines.map(
    (line) => `${ANSI.gray}│${ANSI.reset} ${padRight(line, inner)} ${ANSI.gray}│${ANSI.reset}`,
  );
  return [top, ...body, bottom];
}

function timestamp() {
  return new Date().toTimeString().slice(0, 8);
}

function addLog(text, color = '') {
  const line = `${ANSI.dim}${timestamp()}${ANSI.reset} ${color}${text}${color ? ANSI.reset : ''}`;
  logs.push(line);
  if (logs.length > MAX_LOGS) logs.shift();
  if (tuiActive) {
    render();
  } else {
    console.log(`[${timestamp()}] ${text}`);
  }
}

function markConnected(ip) {
  if (disconnectTimer) {
    clearTimeout(disconnectTimer);
    disconnectTimer = null;
  }
  const wasConnected = connected;
  connected = true;
  lastClientIp = ip;
  lastSeenAt = Date.now();
  if (!wasConnected) {
    addLog(`Phone connected (${ip})`, ANSI.green);
  } else {
    render();
  }
}

function scheduleDisconnectCheck() {
  if (waiters.size > 0 || disconnectTimer) return;
  disconnectTimer = setTimeout(() => {
    disconnectTimer = null;
    if (waiters.size === 0 && connected) {
      connected = false;
      addLog(`Phone disconnected (${lastClientIp ?? 'unknown'})`, ANSI.yellow);
    }
  }, DISCONNECT_GRACE_MS);
}

function render() {
  if (!tuiActive) return;
  const cols = Math.max(44, process.stdout.columns ?? 80);
  const rows = Math.max(16, process.stdout.rows ?? 24);

  const statusBadge = connected
    ? `${ANSI.green}● CONNECTED${ANSI.reset}  ${ANSI.dim}ip: ${lastClientIp ?? 'phone'}  active polls: ${waiters.size}${ANSI.reset}`
    : `${ANSI.red}○ DISCONNECTED${ANSI.reset}  ${ANSI.dim}${
        lastSeenAt ? `last seen ${timestamp()}` : 'waiting for phone…'
      }${ANSI.reset}`;

  const connectionBox = boxLines(
    'Phone Connection',
    [
      statusBadge,
      `${ANSI.dim}Listening on Wi-Fi port ${PORT} (session ${session})${ANSI.reset}`,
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

function sendJson(res, payload) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname === '/status') {
    const msg = url.searchParams.get('msg') ?? '';
    if (msg) addLog(`Phone -> ${msg}`, ANSI.cyan);
    res.writeHead(204).end();
    return;
  }
  if (url.pathname !== '/wait') {
    res.writeHead(404).end();
    return;
  }

  const clientIp = req.socket.remoteAddress ?? 'phone';
  markConnected(clientIp);

  const sameSession = url.searchParams.get('session') === session;
  const after = Number(url.searchParams.get('after') ?? '0');

  if (!sameSession) {
    sendJson(res, { seq, session, id: null });
    scheduleDisconnectCheck();
    return;
  }
  if (seq > after && latestId) {
    sendJson(res, { seq, session, id: latestId });
    scheduleDisconnectCheck();
    return;
  }

  const timer = setTimeout(() => {
    waiters.delete(waiter);
    res.writeHead(204).end();
    scheduleDisconnectCheck();
  }, 25000);

  const waiter = { res, timer };
  waiters.add(waiter);
  render();

  req.on('close', () => {
    clearTimeout(timer);
    waiters.delete(waiter);
    scheduleDisconnectCheck();
    render();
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
  scheduleDisconnectCheck();
  const status = delivered > 0 ? `Sent to ${delivered} client(s)` : 'Queued (waiting for phone)';
  addLog(`[${id}] ${status}: ${PRESETS[id]}`, delivered > 0 ? ANSI.green : ANSI.yellow);
}

function cleanupAndExit(code = 0) {
  if (tuiActive) {
    tuiActive = false;
    process.stdout.write(ANSI.showCursor + ANSI.altOff);
  }
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(false);
  }
  server.close();
  process.exit(code);
}

server.listen(PORT, '0.0.0.0', () => {
  if (process.stdin.isTTY && process.stdout.isTTY) {
    tuiActive = true;
    process.stdout.write(ANSI.altOn + ANSI.hideCursor);
    addLog(`Server started on Wi-Fi port ${PORT}`, ANSI.dim);
    render();
    process.stdout.on('resize', render);
  } else {
    console.log(`Listening on Wi-Fi port ${PORT}. Waiting for phone...`);
    console.log('Press 1, 2, or 3 to send a notification:');
    for (const [id, text] of Object.entries(PRESETS)) {
      console.log(`  ${id} -> ${text}`);
    }
  }
});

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
    if (str === '1' || str === '2' || str === '3') trigger(str);
  });
} else {
  const rl = readline.createInterface({ input: process.stdin });
  rl.on('line', (line) => {
    const ch = line.trim();
    if (ch === '1' || ch === '2' || ch === '3') trigger(ch);
  });
}

process.on('SIGINT', () => cleanupAndExit(0));
process.on('SIGTERM', () => cleanupAndExit(0));
