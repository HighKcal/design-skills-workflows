/** Run a local synthetic GTK4 app on its own loopback Broadway display. */
import { spawn } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { existsSync, mkdtempSync, mkdirSync, realpathSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const host = '127.0.0.1';

async function unusedPort() {
  const reservation = createServer();
  await new Promise((ok, fail) => reservation.once('error', fail).listen({ host, port: 0 }, ok));
  const { port } = reservation.address();
  await new Promise(ok => reservation.close(ok));
  return port;
}

async function stop(proc) {
  if (!proc.pid || proc.exitCode !== null || proc.signalCode !== null) return;
  await new Promise(done => {
    const timer = setTimeout(() => proc.kill('SIGKILL'), 1000);
    proc.once('exit', () => { clearTimeout(timer); done(); });
    proc.kill('SIGTERM');
  });
}

export async function withGtk(file, callback, { width = 1120, height = 780, args = [], dataDir } = {}) {
  assert.equal(process.env.PLAYWRIGHT_BROWSERS_PATH, resolve('.local/browsers'), 'Use bash research/env.sh');
  assert.ok(realpathSync(file) === resolve(file) && resolve(file).startsWith(process.cwd() + '/'));
  if (dataDir) {
    assert.ok(realpathSync(dataDir) === resolve(dataDir) && resolve(dataDir).startsWith(resolve('.local') + '/'),
      'Use a dedicated data directory under .local');
  }
  const home = mkdtempSync(resolve('.local/g-'));
  const display = randomInt(12000, 51000);
  const env = {
    PATH: '/usr/bin:/bin', LANG: 'C.UTF-8', GTK_A11Y: 'none', GSETTINGS_BACKEND: 'memory',
    GDK_BACKEND: 'broadway', GSK_RENDERER: 'broadway', BROADWAY_DISPLAY: ':' + display,
    XDG_RUNTIME_DIR: home,
  };
  for (const key of ['HOME', 'TMPDIR', 'XDG_CONFIG_HOME', 'XDG_CACHE_HOME', 'XDG_DATA_HOME']) {
    env[key] = join(home, key);
    mkdirSync(env[key], { mode: 0o700 });
  }
  if (dataDir) env.XDG_DATA_HOME = resolve(dataDir);
  const children = [], errors = [], warnings = [], snapshots = [];
  let launch, browser, closing;
  function start(command, params, onLine) {
    const proc = spawn(command, params, { env, stdio: ['pipe', 'pipe', 'pipe'] });
    children.push(proc);
    proc.on('error', err => errors.push(err));
    proc.stdin.on('error', err => errors.push(err));
    proc.once('exit', (code, signal) => {
      if (!closing) errors.push(Error(command + ' ended: ' + (signal || code) + ' ' + warnings.join(' ')));
    });
    proc.stderr.on('data', chunk => warnings.push(chunk.toString()));
    createInterface({ input: proc.stdout }).on('line', line => {
      try { onLine(line); } catch (error) { errors.push(error); }
    });
    return proc;
  }
  async function until(test, description) {
    const end = Date.now() + 6000;
    while (!await test()) {
      if (errors.length) throw errors[0];
      if (Date.now() >= end) throw Error(description + ' timeout ' + warnings.join(' '));
      await delay(25);
    }
  }
  function close() {
    return closing ??= (async () => {
      if (launch) await launch.catch(() => {});
      if (browser) await browser.close().catch(err => errors.push(err));
      for (const proc of children.reverse()) await stop(proc);
      rmSync(home, { recursive: true, force: true });
    })();
  }
  const abort = () => close().finally(() => process.exit(1));
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'];
  for (const sig of signals) process.once(sig, abort);
  try {
    const port = await unusedPort();
    const address = `http://${host}:${port}`;
    const socket = join(home, 'broadway' + (display + 1) + '.socket');
    let ready = false;
    start('/usr/bin/gtk4-broadwayd', ['--address=' + host, '--port=' + port, ':' + display],
      line => { if (line === 'Listening on ' + socket) ready = true; });
    await until(() => ready && existsSync(socket), 'Broadway');
    launch = chromium.launch({
      headless: true, handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false,
    });
    browser = await launch;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error));
    await page.route('**/*', route => new URL(route.request().url()).origin === address
      ? route.continue() : route.abort());
    const [ws] = await Promise.all([page.waitForEvent('websocket'), page.goto(address)]);
    assert.equal(new URL(ws.url()).host, host + ':' + port);
    const app = start('/usr/bin/python3', ['-IB', 'research/gtk_observe.py', file, ...args],
      line => { if (line.startsWith('GTK_VIEW ')) snapshots.push(JSON.parse(line.slice(9))); });
    const surface = page.locator('body > div').first();
    async function read(request = 'view') {
      app.stdin.write(request + '\n');
      await until(() => snapshots.length, 'GTK snapshot');
      const result = snapshots.shift();
      if (result.error) throw Error(result.error);
      return result;
    }
    async function tree() {
      const windows = await read();
      assert.equal(windows.length, 1, 'tree() expects one mapped GTK window');
      return windows[0];
    }
    async function resize(width, height) {
      assert.ok([width, height].every(n => Number.isInteger(n) && n > 0));
      await read('size ' + width + ' ' + height);
      // GTK may enforce a minimum size. Report the allocation that actually settled.
      let previous, stable = 0;
      await delay(90);
      await until(async () => {
        const rect = (await tree())[0].rect;
        stable = String(rect) === String(previous) ? stable + 1 : 0;
        previous = rect;
        return stable >= 2;
      }, 'GTK allocation');
      return previous.slice(2);
    }
    async function click(widget) {
      const box = await surface.boundingBox();
      const [x, y, w, h] = widget.rect;
      assert.ok(w > 0 && h > 0 && x + w/2 >= 0 && y + h/2 >= 0 &&
        x + w/2 < box.width && y + h/2 < box.height, 'Widget center outside window');
      await page.mouse.click(box.x + x + w/2, box.y + y + h/2);
    }
    async function capture(path, widget) {
      await page.evaluate(() => Promise.all(Array.from(document.images, img => img.decode().catch(() => {}))));
      if (!widget) return surface.screenshot({ path });
      const box = await surface.boundingBox();
      const [x, y, width, height] = widget.rect;
      return page.screenshot({ path, clip: { x: box.x + x, y: box.y + y, width, height } });
    }
    await until(async () => (await read()).length, 'GTK window');
    await surface.waitFor({ state: 'visible' });
    const value = await callback({ page, tree, read, click, capture, resize, until, warnings, runtime: home });
    if (errors.length) throw errors[0];
    return value;
  } finally {
    await close();
    for (const sig of signals) process.removeListener(sig, abort);
  }
}
