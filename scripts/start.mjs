import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';
import {
  ANSI,
  PRESETS,
  boxLines,
  createNotifyServer,
  fitText,
  timestamp,
} from './notify.mjs';

const MAX_EXPO_LINES = 500;
const MAX_NOTIFY_LOGS = 200;

// Tiny PTY shim so Expo gets a real TTY (QR code + interactive shortcuts) with zero npm deps.
// shortcut: PTY size is fixed at launch (no live SIGWINCH resize to child), upgrade if Expo output needs dynamic re-wrapping.
const PYTHON_PTY_SHIM = [
  'import fcntl, os, pty, select, signal, struct, sys, termios',
  'rows, cols = int(sys.argv[1]), int(sys.argv[2])',
  'pid, fd = pty.fork()',
  'if pid == 0:',
  '    os.execvp(sys.argv[3], sys.argv[3:])',
  'fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))',
  'def fwd(sig, _f):',
  '    try: os.kill(pid, sig)',
  '    except ProcessLookupError: pass',
  'signal.signal(signal.SIGTERM, fwd)',
  'signal.signal(signal.SIGINT, fwd)',
  'fds = [fd, 0]',
  'while fd in fds:',
  '    try: r, _, _ = select.select(fds, [], [])',
  '    except InterruptedError: continue',
  '    if fd in r:',
  '        try:',
  '            d = os.read(fd, 4096)',
  '            if not d: break',
  '            os.write(1, d)',
  '        except OSError: break',
  '    if 0 in r:',
  '        d = os.read(0, 4096)',
  '        if not d:',
  '            fds.remove(0)',
  '            continue',
  '        try: os.write(fd, d)',
  '        except OSError: break',
  '_, st = os.waitpid(pid, 0)',
  'sys.exit(os.waitstatus_to_exitcode(st))',
].join('\n');

export function sanitizeTerminalChunk(chunk) {
  return chunk
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, '  ')
    // Treat erase-line CSI codes as carriage return so spinners overwrite cleanly.
    .replace(/\x1b\[[0-2]?K/g, '\r')
    // Strip OSC sequences (window titles, hyperlinks, etc.).
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
    // Strip non-SGR CSI sequences while keeping SGR (\x1b[...m) colors intact.
    .replace(/\x1b\[[0-9;?]*[A-LN-Za-ln-z]/g, '')
    // Strip remaining 2-byte escapes (charset/keypad switches).
    .replace(/\x1b[()][A-Za-z0-9]|\x1b[=>]/g, '')
    // Strip any stray ESC not starting an SGR sequence.
    .replace(/\x1b(?!\[[0-9;]*m)/g, '')
    // Strip C0/DEL control chars (BEL \x07, BS \x08, etc.) that have 0 or negative width.
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1a\x1c-\x1f\x7f]/g, '');
}

export function applyTerminalChunk(buffer, rawChunk, maxLines = MAX_EXPO_LINES) {
  let combined = (buffer.pending ?? '') + rawChunk;
  // Hold an incomplete trailing ANSI escape sequence for the next chunk.
  const trailingEsc = combined.match(/\x1b(?:\[[0-9;?]*)?$/);
  if (trailingEsc) {
    buffer.pending = trailingEsc[0];
    combined = combined.slice(0, -trailingEsc[0].length);
  } else {
    buffer.pending = '';
  }

  const clean = sanitizeTerminalChunk(combined);
  let i = 0;
  while (i < clean.length) {
    const nl = clean.indexOf('\n', i);
    const cr = clean.indexOf('\r', i);
    const next =
      nl === -1 ? cr : cr === -1 ? nl : Math.min(nl, cr);

    if (next === -1) {
      buffer.current += clean.slice(i);
      break;
    }

    buffer.current += clean.slice(i, next);
    if (clean[next] === '\n') {
      buffer.lines.push(buffer.current);
      if (buffer.lines.length > maxLines) {
        buffer.lines.splice(0, buffer.lines.length - maxLines);
      }
      buffer.current = '';
    } else {
      buffer.current = '';
    }
    i = next + 1;
  }
}

export function extractMetroUrl(line) {
  const plain = line.replace(/\x1b\[[0-9;]*m/g, '');
  const match = plain.match(/exp:\/\/[^\s]+/);
  return match ? match[0] : null;
}

function getBufferLines(buffer) {
  return buffer.current ? [...buffer.lines, buffer.current] : buffer.lines;
}

function sliceScrollable(lines, height, scrollOffset) {
  const maxOffset = Math.max(0, lines.length - height);
  const clamped = Math.min(Math.max(0, scrollOffset), maxOffset);
  const end = lines.length - clamped;
  const start = Math.max(0, end - height);
  const visible = lines.slice(start, end);
  return {
    clamped,
    lines:
      visible.length < height
        ? [...visible, ...Array(height - visible.length).fill('')]
        : visible,
  };
}

function resolveExpoCommand(extraArgs) {
  const localBin = path.resolve(
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'expo.cmd' : 'expo',
  );
  if (fs.existsSync(localBin)) {
    return { cmd: localBin, args: ['start', ...extraArgs] };
  }
  return {
    cmd: process.platform === 'win32' ? 'npx.cmd' : 'npx',
    args: ['expo', 'start', ...extraArgs],
  };
}

function spawnExpo(extraArgs, { rows, cols, onData, onExit, onNote }) {
  const { cmd, args } = resolveExpoCommand(extraArgs);
  const env = { ...process.env, FORCE_COLOR: '1' };

  const attach = (child) => {
    child.stdout?.on('data', (buf) => onData(buf.toString('utf8')));
    child.stderr?.on('data', (buf) => onData(buf.toString('utf8')));
    child.on('exit', (code, signal) => onExit(code, signal));
    return child;
  };

  if (process.platform === 'win32') {
    return attach(spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], env }));
  }

  let child = spawn(
    'python3',
    ['-u', '-c', PYTHON_PTY_SHIM, String(rows), String(cols), cmd, ...args],
    { stdio: ['pipe', 'pipe', 'pipe'], env },
  );

  child.on('error', (err) => {
    if (err.code === 'ENOENT') {
      onNote('python3 not found; running Expo without PTY (interactive keys disabled).');
      child = attach(spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], env }));
      return;
    }
    onNote(`Failed to start Expo: ${err.message}`);
    onExit(1, null);
  });

  return attach(child);
}

function run() {
  const extraArgs = process.argv.slice(2);
  const isTTY = Boolean(process.stdin.isTTY && process.stdout.isTTY);

  const expoBuffer = { lines: [], current: '', pending: '' };
  const notifyLogs = [];
  let expoStatus = 'starting';
  let expoUrl = null;
  let focus = 'expo';
  let expoScroll = 0;
  let notifyScroll = 0;
  let tuiActive = false;
  let renderTimer = null;
  let exiting = false;
  let expoProc = null;

  function scheduleRender() {
    if (!tuiActive || renderTimer) return;
    renderTimer = setTimeout(() => {
      renderTimer = null;
      render();
    }, 16);
  }

  function pushNotifyLog(text, color = '') {
    const line = `${ANSI.dim}${timestamp()}${ANSI.reset} ${color}${text}${color ? ANSI.reset : ''}`;
    notifyLogs.push(line);
    if (notifyLogs.length > MAX_NOTIFY_LOGS) notifyLogs.shift();
    if (tuiActive) {
      scheduleRender();
    } else {
      console.log(`[notify] ${text}`);
    }
  }

  function pushExpoNote(text, color = ANSI.yellow) {
    applyTerminalChunk(expoBuffer, `${color}${text}${ANSI.reset}\n`);
    if (tuiActive) {
      scheduleRender();
    } else {
      console.log(`[expo] ${text}`);
    }
  }

  const notify = createNotifyServer({
    onLog: pushNotifyLog,
    onUpdate: scheduleRender,
    onReady({ port, basePort }) {
      if (port !== basePort) {
        pushNotifyLog(`Port ${basePort} in use, using ${port}`, ANSI.yellow);
      }
      pushNotifyLog(`Listening on Wi-Fi port ${port}`, ANSI.dim);
    },
    onError(err) {
      pushNotifyLog(`Server error: ${err.message}`, ANSI.red);
    },
  });

  function buildExpoColumn(width, height) {
    const badge =
      expoStatus === 'running'
        ? `${ANSI.green}● RUNNING${ANSI.reset}`
        : expoStatus === 'starting'
          ? `${ANSI.yellow}◌ STARTING${ANSI.reset}`
          : `${ANSI.red}○ ${expoStatus.toUpperCase()}${ANSI.reset}`;
    const urlPart = expoUrl
      ? `  ${ANSI.cyan}${expoUrl}${ANSI.reset}`
      : `  ${ANSI.dim}waiting for Metro…${ANSI.reset}`;

    const headerBox = boxLines('Expo App', [`${badge}${urlPart}`], width, {
      active: focus === 'expo',
    });

    const outHeight = Math.max(3, height - headerBox.length - 2);
    const allLines = getBufferLines(expoBuffer);
    const sliced = sliceScrollable(allLines, outHeight, expoScroll);
    expoScroll = sliced.clamped;
    const title = expoScroll > 0 ? `Expo Output (↑${expoScroll})` : 'Expo Output';
    const outBox = boxLines(title, sliced.lines, width, { active: focus === 'expo' });
    return [...headerBox, ...outBox];
  }

  function buildNotifyColumn(width, height) {
    const { port, session, clientCount, activePolls, phoneLabels, lastSeenAt } =
      notify.getState();
    const phoneList = phoneLabels.join(', ');
    const statusBadge =
      clientCount > 0
        ? `${ANSI.green}● ${clientCount} CONNECTED${ANSI.reset}  ${ANSI.dim}polls: ${activePolls}  ${phoneList}${ANSI.reset}`
        : `${ANSI.red}○ DISCONNECTED${ANSI.reset}  ${ANSI.dim}${
            lastSeenAt ? `last seen ${timestamp()}` : 'waiting for phones…'
          }${ANSI.reset}`;

    const connBox = boxLines(
      'Notify Server',
      [
        statusBadge,
        `${ANSI.dim}Wi-Fi port ${port} (session ${session})${ANSI.reset}`,
      ],
      width,
      { active: focus === 'notify' },
    );

    const ctrlLines = Object.entries(PRESETS).map(
      ([id, text]) => `${ANSI.bold}${ANSI.yellow}[${id}]${ANSI.reset} ${text}`,
    );
    const ctrlBox = boxLines('Notification Controls', ctrlLines, width, {
      active: focus === 'notify',
    });

    const outHeight = Math.max(3, height - connBox.length - ctrlBox.length - 2);
    const source =
      notifyLogs.length > 0
        ? notifyLogs
        : [`${ANSI.dim}No outputs yet. Press 1, 2, or 3 once phone connects.${ANSI.reset}`];
    const sliced = sliceScrollable(source, outHeight, notifyScroll);
    notifyScroll = sliced.clamped;
    const title = notifyScroll > 0 ? `Notify Outputs (↑${notifyScroll})` : 'Notify Outputs';
    const outBox = boxLines(title, sliced.lines, width, { active: focus === 'notify' });
    return [...connBox, ...ctrlBox, ...outBox];
  }

  function render() {
    if (!tuiActive) return;
    const cols = Math.max(50, process.stdout.columns ?? 100);
    const rows = Math.max(18, process.stdout.rows ?? 30);
    const footerText =
      focus === 'expo'
        ? `${ANSI.cyan}Expo focused${ANSI.reset}${ANSI.dim} (keys go to Expo)  •  [1-3] notify  •  [Tab] Notify  [PgUp/Dn] scroll  [q] quit${ANSI.reset}`
        : `${ANSI.cyan}Notify focused${ANSI.reset}${ANSI.dim}  •  [1-3] notify  [c] clear  [↑↓] scroll  •  [Tab] Expo  [q] quit${ANSI.reset}`;
    const footer = fitText(footerText, cols);

    let bodyLines;
    if (cols >= 100) {
      const leftWidth = Math.max(52, Math.floor((cols - 1) * 0.56));
      const rightWidth = cols - 1 - leftWidth;
      const paneHeight = rows - 1;
      const left = buildExpoColumn(leftWidth, paneHeight);
      const right = buildNotifyColumn(rightWidth, paneHeight);
      bodyLines = Array.from({ length: paneHeight }, (_, i) => `${left[i] ?? ''} ${right[i] ?? ''}`);
    } else {
      const { port, clientCount } = notify.getState();
      const expoTab =
        focus === 'expo'
          ? `${ANSI.bold}${ANSI.cyan}[Expo: ${expoStatus}]${ANSI.reset}`
          : `${ANSI.dim} Expo: ${expoStatus} ${ANSI.reset}`;
      const notifyTab =
        focus === 'notify'
          ? `${ANSI.bold}${ANSI.cyan}[Notify: ${clientCount} phone(s) :${port}]${ANSI.reset}`
          : `${ANSI.dim} Notify: ${clientCount} phone(s) :${port} ${ANSI.reset}`;
      const tabBar = fitText(`${expoTab}  ${notifyTab}  ${ANSI.dim}(Tab to switch)${ANSI.reset}`, cols);
      const pane =
        focus === 'expo'
          ? buildExpoColumn(cols, rows - 2)
          : buildNotifyColumn(cols, rows - 2);
      bodyLines = [tabBar, ...pane];
    }

    process.stdout.write(ANSI.clearHome + [...bodyLines, footer].join('\n'));
  }

  function cleanupAndExit(code = 0) {
    if (exiting) return;
    exiting = true;
    if (renderTimer) {
      clearTimeout(renderTimer);
      renderTimer = null;
    }
    if (tuiActive) {
      tuiActive = false;
      process.stdout.write(ANSI.showCursor + ANSI.altOff);
    }
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(false);
    }
    notify.close();

    if (!expoProc || expoProc.exitCode !== null) {
      process.exit(code);
      return;
    }

    const done = () => process.exit(code);
    expoProc.once('exit', done);
    try {
      expoProc.stdin?.write('\x03');
    } catch {
      // Ignore if pipe already closed.
    }
    const termTimer = setTimeout(() => {
      try {
        expoProc.kill('SIGTERM');
      } catch {
        done();
      }
    }, 1200);
    const killTimer = setTimeout(() => {
      try {
        expoProc.kill('SIGKILL');
      } catch {
        // Already gone.
      }
      done();
    }, 2500);
    termTimer.unref();
    killTimer.unref();
  }

  notify.start();

  const cols = Math.max(50, process.stdout.columns ?? 100);
  const rows = Math.max(18, process.stdout.rows ?? 30);
  const ptyCols = cols >= 100 ? Math.max(48, Math.floor((cols - 1) * 0.56) - 4) : cols - 4;
  const ptyRows = Math.max(14, rows - 6);

  expoProc = spawnExpo(extraArgs, {
    rows: ptyRows,
    cols: ptyCols,
    onData(chunk) {
      if (expoStatus === 'starting') expoStatus = 'running';
      const prevLen = expoBuffer.lines.length;
      applyTerminalChunk(expoBuffer, chunk);
      for (let i = prevLen; i < expoBuffer.lines.length; i += 1) {
        const url = extractMetroUrl(expoBuffer.lines[i]);
        if (url) expoUrl = url;
      }
      const curUrl = extractMetroUrl(expoBuffer.current);
      if (curUrl) expoUrl = curUrl;

      if (tuiActive) {
        scheduleRender();
      } else {
        process.stdout.write(chunk);
      }
    },
    onExit(code, signal) {
      expoStatus = code === 0 ? 'stopped' : `exited (${code ?? signal ?? '?'})`;
      if (!exiting) {
        pushExpoNote(`Expo process ${expoStatus}. Press q or Ctrl+C to quit.`, ANSI.red);
      }
    },
    onNote(msg) {
      pushExpoNote(msg);
    },
  });

  if (isTTY) {
    tuiActive = true;
    process.stdout.write(ANSI.altOn + ANSI.hideCursor);
    render();
    process.stdout.on('resize', render);

    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.on('keypress', (str, key) => {
      if (key?.ctrl && key.name === 'c') {
        cleanupAndExit(0);
        return;
      }
      if (str === 'q' || str === 'Q') {
        cleanupAndExit(0);
        return;
      }
      if (str === '1' || str === '2' || str === '3') {
        notify.trigger(str);
        return;
      }
      if (key?.name === 'tab') {
        focus = focus === 'expo' ? 'notify' : 'expo';
        render();
        return;
      }
      if (key?.name === 'pageup') {
        if (focus === 'expo') expoScroll += 10;
        else notifyScroll += 10;
        render();
        return;
      }
      if (key?.name === 'pagedown') {
        if (focus === 'expo') expoScroll = Math.max(0, expoScroll - 10);
        else notifyScroll = Math.max(0, notifyScroll - 10);
        render();
        return;
      }
      if (focus === 'notify') {
        if (key?.name === 'up') {
          notifyScroll += 1;
          render();
          return;
        }
        if (key?.name === 'down') {
          notifyScroll = Math.max(0, notifyScroll - 1);
          render();
          return;
        }
        if (str === 'c' || str === 'C') {
          notifyLogs.length = 0;
          notifyScroll = 0;
          render();
          return;
        }
        return;
      }

      // Expo focused: forward raw key sequence (Enter, y/n, arrows, r/i/a/m, Esc, etc.) to Expo PTY.
      const seq = key?.sequence ?? str;
      if (seq && expoProc?.stdin?.writable) {
        expoScroll = 0;
        expoProc.stdin.write(seq);
      }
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
  run();
}
