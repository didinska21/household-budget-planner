// Chrome screenshots and real-browser verification, using only Node's standard library.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { access, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const base = 'http://127.0.0.1:8123/';
const captures = [
  { file: '1-cover-dashboard.jpg', width: 1280, height: 800, hash: '#/', mobile: false, ready: '.donut-chart, .trend-chart, .kpi-card, .budget-table', count: 7 },
  { file: '2-expenses.jpg', width: 1280, height: 800, hash: '#/expenses', mobile: false, ready: '.donut-chart, .expenses-table', count: 2 },
  { file: '3-goals.jpg', width: 1280, height: 800, hash: '#/goals', mobile: false, ready: '.goal-card, .goal-ring', count: 6 },
  { file: '4-phone.jpg', width: 390, height: 844, hash: '#/', mobile: true, ready: '.donut-chart, .trend-chart, .kpi-card, .budget-table', count: 7 }
];

class CDP {
  constructor(socket) {
    this.socket = socket; this.serial = 0; this.pending = new Map(); this.listeners = [];
    socket.addEventListener('message', event => {
      const message = JSON.parse(String(event.data));
      if (message.id) {
        const entry = this.pending.get(message.id);
        if (!entry) return;
        clearTimeout(entry.timer); this.pending.delete(message.id);
        if (message.error) entry.reject(new Error(`${entry.method}: ${message.error.message}`));
        else entry.resolve(message.result);
      } else this.listeners.forEach(listener => listener(message));
    });
    socket.addEventListener('close', () => {
      for (const entry of this.pending.values()) { clearTimeout(entry.timer); entry.reject(new Error('Chrome connection closed')); }
      this.pending.clear();
    });
  }
  static async connect(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', () => reject(new Error('Unable to connect to Chrome')), { once: true }); });
    return new CDP(socket);
  }
  send(method, params = {}) {
    const id = ++this.serial;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`CDP timed out: ${method}`)); }, 15000);
      this.pending.set(id, { resolve, reject, timer, method });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(`${result.exceptionDetails.exception?.description || result.exceptionDetails.text}\nExpression: ${expression.slice(0, 180)}`);
    return result.result.value;
  }
  async wait(expression, description = expression) {
    for (let i = 0; i < 120; i++) {
      try { if (await this.evaluate(expression)) return; } catch (error) { if (!/context|Cannot find|undefined/i.test(error.message)) throw error; }
      await pause(75);
    }
    throw new Error(`Timed out waiting for ${description}`);
  }
}

async function verifySources() {
  const files = await readdir(join(root, 'app'));
  let total = 0;
  for (const file of files) {
    const bytes = await readFile(join(root, 'app', file));
    total += bytes.length;
    if (/https?:\/\/|wss?:\/\//i.test(bytes.toString())) throw new Error(`External URL found in app/${file}`);
    if (/Math\.random\s*\(|Date\.now\s*\(/.test(bytes.toString())) throw new Error(`Non-deterministic data found in app/${file}`);
  }
  if (total >= 102400) throw new Error(`App source must stay under 100 KiB; got ${total} bytes`);
  console.log(`Static source: ${files.length} files, ${total} bytes; no external URLs or variable-time data.`);
}

async function verifyServer() {
  const index = await fetch(base);
  if (index.status !== 200 || !index.headers.get('content-type')?.includes('text/html')) throw new Error('Server did not serve index.html');
  for (const path of ['/%2e%2e%2fREADME.md', '/%2e%2e%2fvendor/makefun-frontend.ts', '/..%5cREADME.md']) {
    if ((await fetch(base + path.slice(1))).status !== 403) throw new Error(`Server path containment failed: ${path}`);
  }
  if ((await fetch(base + 'missing-file')).status !== 404) throw new Error('Missing paths must return 404');
  if ((await fetch(base, { method: 'POST' })).status !== 405) throw new Error('Unexpected server write method');
  const head = await fetch(base + 'style.css', { method: 'HEAD' });
  if (head.status !== 200 || !head.headers.get('content-type')?.includes('text/css') || (await head.text()) !== '') throw new Error('HEAD request or CSS MIME failed');
  console.log('Static server: MIME, HEAD, missing files, method restriction, and path containment passed.');
}

async function verifyFeatures(c) {
  let checks = 0;
  const assert = async (expression, label) => { if (!await c.evaluate(expression)) throw new Error(`Browser verification failed: ${label}`); checks++; };
  const run = expression => c.evaluate(expression);
  const route = async key => { await run(`location.hash = ${JSON.stringify(key)}`); await c.wait(`document.querySelector('main').dataset.view === ${JSON.stringify(key === '#/' ? 'overview' : key.slice(2))}`); };
  await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await c.send('Page.navigate', { url: base + '#/' });
  await c.wait('document.querySelectorAll(".kpi-card").length === 4 && !!document.querySelector(".budget-table")');
  await assert('RTData.totals("2026-11").income === 6800 && RTData.totals("2026-11").spent === 4328 && RTData.totals("2026-11").saved === 1360 && RTData.totals("2026-11").left === 1112', 'initial accounting');
  await assert('document.querySelector(".dashboard-bottom").getBoundingClientRect().bottom <= 800 && document.querySelector(".trend-chart").getBoundingClientRect().bottom <= 800', 'dense 1280 × 800 dashboard');
  await run('document.querySelector("#donut-mode").value="all"; document.querySelector("#donut-mode").dispatchEvent(new Event("change",{bubbles:true}))');
  await assert('document.querySelector(".donut-value").textContent === "$5,688" && document.querySelectorAll(".legend-row").length === 9 && document.querySelector(".legend-row:last-child").getBoundingClientRect().bottom <= document.querySelector(".spending-panel").getBoundingClientRect().bottom', 'donut includes savings without clipping');
  await run('document.querySelector("#donut-mode").value="expenses"; document.querySelector("#donut-mode").dispatchEvent(new Event("change",{bubbles:true}))');
  await run('document.querySelector("[data-action=month-prev]").click()');
  await assert('document.querySelector(".page-caption").textContent.includes("October 2026") && document.querySelectorAll(".kpi-value")[1].textContent.includes("4,526")', 'October own figures');
  await run('document.querySelector("[data-action=month-prev]").click()');
  await assert('document.querySelector(".page-caption").textContent.includes("September 2026") && document.querySelectorAll(".kpi-value")[1].textContent.includes("4,652") && document.querySelector("[data-action=month-prev]").disabled', 'September and month boundary');
  await run(`document.querySelector('[data-chart-month="2026-10"]').dispatchEvent(new KeyboardEvent('keydown', {key:'Enter',bubbles:true}))`);
  await assert('document.querySelector("#month-select").value === "2026-10"', 'keyboard chart month switching');
  await run('document.querySelector("#month-select").value="2026-11"; document.querySelector("#month-select").dispatchEvent(new Event("change",{bubbles:true}))');
  await route('#/expenses');
  await run('document.querySelector("#category-filter").value="groceries"; document.querySelector("#category-filter").dispatchEvent(new Event("change",{bubbles:true}))');
  await assert('document.querySelector("#ledger-count").textContent === "5 expenses in this view" && document.querySelector("#ledger-sum").textContent === "$732.40"', 'category filter');
  await run('document.querySelector("#category-filter").value="all"; document.querySelector("#category-filter").dispatchEvent(new Event("change",{bubbles:true})); document.querySelector("[data-kind=wants]").click()');
  await assert('document.querySelector("#ledger-sum").textContent === "$781.50"', 'needs and wants filter');
  await run('document.querySelector("#expense-search").value="Friday"; document.querySelector("#expense-search").dispatchEvent(new Event("input",{bubbles:true})); document.querySelector("#expense-sort").value="amount"; document.querySelector("#expense-sort").dispatchEvent(new Event("change",{bubbles:true}))');
  await assert('document.querySelector("#ledger-sum").textContent === "$150.50" && document.querySelector("#transaction-rows .amount").textContent === "$86.50"', 'search and amount sort');
  await run('document.querySelector("#expense-search").value="nothing matches"; document.querySelector("#expense-search").dispatchEvent(new Event("input",{bubbles:true}))');
  await assert('!!document.querySelector(".empty-state") && document.querySelector("#ledger-sum").textContent === "$0.00"', 'useful empty search state');
  await run('document.querySelector("[data-action=clear-filters]").click(); document.querySelector("[data-action=add-expense]").click(); document.querySelector("[name=name]").value="Pantry & staples"; document.querySelector("[name=amount]").value="42.50"; document.querySelector("[name=date]").value="2026-11-26"; document.querySelector("#editor-form").requestSubmit()');
  await assert('!document.querySelector("#editor").open && RTData.totals("2026-11").spent === 4370.5 && document.querySelector(".donut-value").textContent === "$4,370.50" && document.querySelector("#ledger-sum").textContent === "$4,370.50"', 'add updates ledger and donut');
  await run('[...document.querySelectorAll("#transaction-rows tr")].find(r=>r.textContent.includes("Pantry & staples")).querySelector("[data-action=edit-expense]").click(); document.querySelector("[name=amount]").value="57.25"; document.querySelector("#editor-form").requestSubmit()');
  await assert('RTData.totals("2026-11").spent === 4385.25 && document.querySelector(".donut-value").textContent === "$4,385.25"', 'edit updates totals');
  await run('[...document.querySelectorAll("#transaction-rows tr")].find(r=>r.textContent.includes("Pantry & staples")).querySelector("[data-action=delete-expense]").click(); document.querySelector("#editor-form").requestSubmit()');
  await assert('RTData.totals("2026-11").spent === 4328 && !document.querySelector("#transaction-rows").textContent.includes("Pantry & staples")', 'delete restores accounting');
  await run('window.exportRecord=null; window.savedAnchorClick=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){window.exportRecord={name:this.download,url:this.href}}; document.querySelector("[data-action=export-expenses]").click(); HTMLAnchorElement.prototype.click=window.savedAnchorClick');
  await assert('window.exportRecord.name === "alvarez-expenses-2026-11.csv" && window.exportRecord.url.startsWith("blob:")', 'local CSV download');
  console.log('Browser: month navigation, category filters, search, sort, expense CRUD, and CSV passed.');
  await route('#/budget');
  await run('document.querySelector("[data-action=edit-income]").click(); document.querySelector("[name=income0]").value="4000"; document.querySelector("#editor-form").requestSubmit()');
  await assert('RTData.totals("2026-11").income === 7000 && document.querySelector(".kpi-value").textContent.includes("7,000")', 'income editing');
  await run('document.querySelector("[data-action=edit-income]").click(); document.querySelector("[name=income0]").value="3800"; document.querySelector("#editor-form").requestSubmit(); document.querySelector("[data-action=edit-budget]").click(); document.querySelector("[name=groceries]").value="800"; document.querySelector("[name=savingsPlan]").value="1400"; document.querySelector("#editor-form").requestSubmit()');
  await assert('RTData.totals("2026-11").budget === 4500 && RTData.months["2026-11"].savingsPlan === 1400 && RTData.totals("2026-11").saved === 1360', 'planned amounts separate from actual savings');
  await run('document.querySelector("[data-action=edit-budget]").click(); document.querySelector("[name=groceries]").value="750"; document.querySelector("[name=savingsPlan]").value="1360"; document.querySelector("#editor-form").requestSubmit(); document.querySelector("#calc-needs").value="60"; document.querySelector("#calc-needs").dispatchEvent(new Event("input",{bubbles:true})); document.querySelector("#calc-wants").value="50"; document.querySelector("#calc-wants").dispatchEvent(new Event("input",{bubbles:true}))');
  await assert('[...document.querySelectorAll("[data-calc-percent]")].reduce((n,x)=>n+parseInt(x.textContent),0)===100 && document.querySelector("[data-calc-percent=savings]").textContent === "0%"', 'allocation sliders keep 100%');
  await run('document.querySelector("[data-action=calc-reset]").click(); document.querySelector("#calc-income").value="10000"; document.querySelector("#calc-income").dispatchEvent(new Event("input",{bubbles:true}))');
  await assert('document.querySelector("[data-calc-amount=needs]").textContent === "$5,000" && document.querySelector("[data-calc-amount=wants]").textContent === "$3,000" && document.querySelector("[data-calc-amount=savings]").textContent === "$2,000"', 'live 50/30/20 calculation');
  await run('document.querySelector("[data-action=calc-use-income]").click()');
  await assert('document.querySelector("#calc-income").value === "6800"', 'use actual selected income');
  await route('#/goals');
  await run('document.querySelector("[data-action=contribute][data-id=emergency]").click(); document.querySelector("[name=amount]").value="123.45"; document.querySelector("#editor-form").requestSubmit()');
  await assert('RTData.goalSaved(RTData.goals[0],"2026-11")===5873.45 && RTData.totals("2026-11").saved===1483.45 && RTData.totals("2026-11").left===988.55 && document.querySelector(".goal-figures").textContent.includes("5,873.45")', 'savings contribution updates goal and cash');
  await route('#/');
  await assert('document.querySelectorAll(".kpi-value")[2].textContent.includes("1,483.45") && document.querySelectorAll(".kpi-value")[3].textContent.includes("988.55")', 'shared state across views');
  await route('#/goals');
  await run('document.querySelector("[data-action=month-prev]").click()');
  await assert('document.querySelector(".goal-figures").textContent.includes("5,100") && RTData.goalSaved(RTData.goals[0],"2026-10")===5100', 'historical goal balance excludes future contributions');
  await run('document.querySelector("[data-action=month-next]").click(); document.querySelector("[data-action=edit-goal][data-id=emergency]").click(); document.querySelector("[name=label]").value="Rainy day fund"; document.querySelector("[name=target]").value="11000"; document.querySelector("#editor-form").requestSubmit()');
  await assert('document.querySelector(".goal-card").textContent.includes("Rainy day fund") && document.querySelector(".goal-card").textContent.includes("11,000")', 'goal editing');
  await run('document.querySelector("[data-action=add-goal]").click(); document.querySelector("[name=label]").value="Bike fund"; document.querySelector("[name=target]").value="500"; document.querySelector("[name=base]").value="100"; document.querySelector("#editor-form").requestSubmit()');
  await assert('document.querySelectorAll(".goal-card").length===4 && document.querySelector(".goal-card:last-child .goal-ring").textContent==="20%"', 'create goal and progress');
  await run('document.querySelector("[data-action=contribute]").click(); document.querySelector("[name=amount]").value="999999"; document.querySelector("#editor-form").requestSubmit()');
  await assert('document.querySelector("#editor").open && !document.querySelector("[name=amount]").validity.valid && RTData.totals("2026-11").saved===1483.45', 'oversized contribution rejected');
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await assert('!document.querySelector("#editor").open', 'keyboard closes editor');
  await route('#/guides');
  await run(`document.querySelector('[data-guide-category="Getting started"]').click()`);
  await assert('document.querySelectorAll(".guide-card").length===2', 'guide topic filter');
  await run('document.querySelector("[data-guide=first-plan]").click()');
  await assert('document.querySelector("#editor").open && document.querySelectorAll(".article-body section").length===4', 'full original guide article');
  await run('document.querySelector(".article-action").click()');
  await c.wait('document.querySelector("main").dataset.view === "budget"');
  await assert('!document.querySelector("#editor").open', 'guide links to working route');
  console.log('Browser: income and budget editing, live calculator, savings tracking, goal editors, and guides passed.');
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844 });
  for (const key of ['#/', '#/budget', '#/expenses', '#/goals', '#/guides']) {
    await route(key);
    await assert('document.documentElement.scrollWidth <= 390 && document.querySelectorAll(".main-nav a").length===5', `phone layout ${key}`);
    await assert('document.querySelector(".page-actions").getBoundingClientRect().right <= 390 && [...document.querySelectorAll(".main-nav a")].every(a=>a.getBoundingClientRect().right<=390)', `phone controls ${key}`);
  }
  console.log(`Browser verification: ${checks} assertions passed, including all five phone layouts.`);
  for (const width of [320, 360, 479, 768, 1024]) {
    await c.send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width < 480 });
    for (const key of ['#/', '#/budget', '#/expenses', '#/goals', '#/guides']) {
      await route(key);
      await assert(`document.documentElement.scrollWidth <= ${width} && document.querySelector('.page-actions').getBoundingClientRect().right <= ${width}`, `${width}px layout ${key}`);
    }
  }
  await c.send('Page.navigate', { url: new URL('./app/index.html#/', import.meta.url).href });
  await c.wait('document.querySelectorAll(".kpi-card").length === 4 && !!document.querySelector(".trend-chart")', 'direct-file static app');
  await assert('location.protocol === "file:" && document.querySelector(".donut-value").textContent === "$4,328"', 'direct file without a server');
  console.log(`Extended verification: ${checks} total assertions passed, including 320–1024px layouts and direct-file opening.`);
}

let server, chrome, client, profile;
async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit').catch(() => {});
  child.kill('SIGTERM');
  await Promise.race([exited, pause(2000)]);
  if (child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await Promise.race([exited, pause(1000)]); }
}
try {
  await verifySources();
  const serverReady = new Promise((resolve, reject) => {
    server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', '8123'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    let errors = '';
    const timer = setTimeout(() => reject(new Error('Local server startup timed out')), 10000);
    server.stdout.on('data', data => { if (String(data).includes('is ready at')) { clearTimeout(timer); resolve(); } });
    server.stderr.on('data', data => { errors += String(data); });
    server.once('error', error => { clearTimeout(timer); reject(error); });
    server.once('exit', () => { clearTimeout(timer); reject(new Error(`Local server exited: ${errors}`)); });
  });
  await serverReady;
  await verifyServer();
  let binary;
  for (const path of ['/home/hatch/.cache/ms-playwright/chromium-1194/chrome-linux/chrome', '/opt/meta-chromium/chrome']) {
    try { await access(path); binary = path; break; } catch { /* Try the documented fallback. */ }
  }
  if (!binary) throw new Error('Neither supplied Chrome binary is available');
  profile = await mkdtemp('/tmp/rumah-tangga-chrome-');
  const browserSocket = await new Promise((resolve, reject) => {
    chrome = spawn(binary, ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--disable-default-apps', '--disable-sync', '--disable-features=Translate,MediaRouter,OptimizationHints', '--force-color-profile=srgb', '--font-render-hinting=none', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { cwd: root, stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('Chrome startup timed out')), 15000);
    chrome.stderr.on('data', data => { stderr = (stderr + String(data)).slice(-30000); const match = stderr.match(/DevTools listening on (ws:\/\/\S+)/); if (match) { clearTimeout(timer); resolve(match[1]); } });
    chrome.once('error', error => { clearTimeout(timer); reject(error); });
    chrome.once('exit', () => { clearTimeout(timer); reject(new Error(`Chrome exited during startup: ${stderr}`)); });
  });
  const debuggerOrigin = `http://${new URL(browserSocket).host}`;
  const targets = await (await fetch(debuggerOrigin + '/json/list')).json();
  const target = targets.find(t => t.type === 'page');
  if (!target) throw new Error('Chrome did not expose a page target');
  client = await CDP.connect(target.webSocketDebuggerUrl);
  const browserErrors = [], remoteRequests = [];
  client.listeners.push(message => {
    if (message.method === 'Runtime.exceptionThrown') browserErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') browserErrors.push(message.params.args.map(a => a.value || a.description).join(' '));
    if (message.method === 'Network.requestWillBeSent') { const url = message.params.request.url; if (/^https?:/.test(url) && !url.startsWith(base)) remoteRequests.push(url); }
  });
  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Network.enable');
  await client.send('Emulation.setEmulatedMedia', { media: 'screen', features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await client.send('Emulation.setLocaleOverride', { locale: 'en-US' });
  await client.send('Emulation.setTimezoneOverride', { timezoneId: 'UTC' });
  await verifyFeatures(client);
  await mkdir(join(root, 'screenshots'), { recursive: true });
  const previousHashes = new Map();
  if (process.argv.includes('--assert-stable')) {
    for (const shot of captures) previousHashes.set(shot.file, createHash('sha256').update(await readFile(join(root, 'screenshots', shot.file))).digest('hex'));
  }
  for (const shot of captures) {
    await client.send('Page.navigate', { url: 'about:blank' });
    await client.wait('location.href === "about:blank"');
    await client.send('Emulation.setDeviceMetricsOverride', { width: shot.width, height: shot.height, deviceScaleFactor: 1, mobile: shot.mobile, screenWidth: shot.width, screenHeight: shot.height });
    await client.send('Emulation.setTouchEmulationEnabled', { enabled: shot.mobile });
    await client.send('Page.navigate', { url: base + shot.hash });
    await client.wait(`document.readyState === "complete" && document.querySelectorAll(${JSON.stringify(shot.ready)}).length >= ${shot.count}`, `chart elements for ${shot.file}`);
    await client.evaluate('document.fonts.ready.then(() => true)');
    await pause(1200);
    const result = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 80, fromSurface: true, captureBeyondViewport: false });
    const bytes = Buffer.from(result.data, 'base64');
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (previousHashes.has(shot.file) && previousHashes.get(shot.file) !== hash) throw new Error(`${shot.file} differs from its previous capture`);
    await writeFile(join(root, 'screenshots', shot.file), bytes);
    const size = (await stat(join(root, 'screenshots', shot.file))).size;
    console.log(`${shot.file}: ${size} bytes | sha256 ${hash}`);
    if (size > 262144) throw new Error(`${shot.file} exceeds 256 KiB`);
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error(`${shot.file} is not a JPEG`);
  }
  const images = (await readdir(join(root, 'screenshots'))).filter(name => /\.(jpe?g|png)$/i.test(name));
  if (images.length !== 4) throw new Error(`Expected exactly four screenshots, found ${images.length}`);
  if (browserErrors.length) throw new Error(`Browser errors: ${browserErrors.join('\n')}`);
  if (remoteRequests.length) throw new Error(`Unexpected remote requests: ${remoteRequests.join(', ')}`);
  console.log('Four unmodified JPEG captures verified, each ≤ 262144 bytes. No browser errors or external page requests.');
  if (previousHashes.size) console.log('All four screenshot hashes match the previous run byte for byte.');
} catch (error) {
  console.error(error.stack || error.message); process.exitCode = 1;
} finally {
  if (client) client.socket.close();
  await stop(chrome);
  await stop(server);
  if (profile) await rm(profile, { recursive: true, force: true });
}
