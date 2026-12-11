/**
 * Run a read-only SQL statement on HoloWeb by reusing the already signed-in
 * Chrome tab over CDP. No credentials are read or stored: requests execute in
 * the page context, so the browser session supplies authentication.
 *
 * Usage: node holo-sql.mjs --sql "select 1" [--port 9780] [--timeout 120]
 */
import { spawn } from 'node:child_process';

const SUBMIT = '/rest/v0/connection/job/submit';
const RUNNER = 'https://holorunner-us-west-1.data.aliyun.com/rest/runner/get?jobId=';
const READONLY = /^\s*(select|with|show|explain|describe|desc)\b/i;

function parseArgs(argv) {
  const out = { port: process.env.HOLO_CDP_PORT || '9780', timeout: 120 };
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    if (key === '--sql') out.sql = argv[++i];
    else if (key === '--file') out.file = argv[++i];
    else if (key === '--port') out.port = argv[++i];
    else if (key === '--timeout') out.timeout = Number(argv[++i]);
    else if (key === '--connection') out.connection = argv[++i];
    else if (key === '--database') out.database = argv[++i];
  }
  return out;
}

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PROFILE = process.env.HOLO_CHROME_PROFILE
  || '/Users/fanyuzhen/Documents/deepseek-harness/default-workspace/jinguo-bi/.state/chrome-profile';
const TARGET_URL = process.env.HOLO_URL || 'https://holoweb-us-west-1.data.aliyun.com/query#/';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function httpJson(url, options) {
  const res = await fetch(url, options);
  return res.json();
}

/** Launch Chrome with the automation profile when it is not running yet. */
function launchChrome(port) {
  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${PROFILE}`,
    '--no-sandbox', '--disable-crash-reporter', '--disable-gpu',
    '--no-first-run', '--no-default-browser-check',
    '--window-size=1280,900', '--window-position=60,60',
    TARGET_URL,
  ];
  const child = spawn(CHROME, args, { detached: true, stdio: 'ignore' });
  child.unref();
  return child.pid;
}

async function waitForPort(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      await httpJson(`http://127.0.0.1:${port}/json/version`);
      return true;
    } catch { await sleep(500); }
  }
  return false;
}

/** Open the HoloWeb tab in an already running debug Chrome. */
async function openTab(port) {
  try {
    await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(TARGET_URL)}`, { method: 'PUT' });
  } catch {
    try {
      await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(TARGET_URL)}`);
    } catch { /* ignore */ }
  }
}

/** Ensure a HoloWeb page target exists, launching or navigating Chrome as needed. */
async function ensurePage(port, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  let launched = false;
  while (Date.now() < deadline) {
    try {
      const page = await findPageOrNull(port);
      if (page) return page;
      if (!launched) { launched = true; await openTab(port); }
    } catch {
      if (!launched) { launched = true; launchChrome(port); }
      else if (await waitForPort(port, 2000)) { await openTab(port); }
    }
    await sleep(1000);
  }
  throw new Error(`HoloWeb 页面未能打开（CDP 端口 ${port}）。已尝试启动 Chrome，请检查是否被系统拦截。`);
}

async function findPageOrNull(port) {
  const list = await httpJson(`http://127.0.0.1:${port}/json/list`);
  return list.find((t) => t.type === 'page' && /holoweb/i.test(t.url || '')) || null;
}

async function findPage(port) {
  const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
  const page = list.find((t) => t.type === 'page' && /holoweb/i.test(t.url || ''));
  if (!page) throw new Error(`HoloWeb 页面未打开（CDP 端口 ${port}）。请先在 Chrome 打开 https://holoweb-us-west-1.data.aliyun.com/query#/`);
  return page;
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let seq = 0;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    const slot = msg.id && pending.get(msg.id);
    if (!slot) return;
    pending.delete(msg.id);
    if (msg.error) slot.reject(new Error(msg.error.message));
    else slot.resolve(msg.result);
  });
  const ready = new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('CDP 连接失败')), { once: true });
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = (seq += 1);
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  return { ws, ready, send };
}

async function evaluate(send, expression, timeoutMs = 60000) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, timeout: timeoutMs });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || '页面执行失败');
  }
  return res.result?.value;
}

/** Primary path: submit through the page API when a CSRF token is available. */
async function runViaApi(send, sql, args) {
  const expression = `(async () => {
    const sql = ${JSON.stringify(sql)};
    const auth = {'Accept':'application/json','x-requested-with':'XMLHttpRequest',
      'x-xsrf-token': (document.cookie.match(/(?:^|; )XSRF_TOKEN=([^;]*)/)||[])[1]||''};
    const listed = await (await fetch('/rest/v0/connection/list', {credentials:'include', headers:auth})).json().catch(()=>null);
    const conn = ${JSON.stringify(args.connection || null)} || listed?.data?.[0]?.connId || null;
    if (!conn) return {ok:false, stage:'connection'};
    const res = await fetch(${JSON.stringify(SUBMIT)}, {method:'POST', credentials:'include',
      headers:{...auth, 'Content-Type':'application/json'},
      body: JSON.stringify({type:'QUERY', fileName:null, connId:conn,
        databaseName:${JSON.stringify(args.database || 'dw_prod')}, warehouse:'init_warehouse', sql, timezone:null})});
    const body = await res.json().catch(()=>null);
    const jobId = body?.data?.jobId || body?.jobId || null;
    if (!jobId) return {ok:false, stage:'submit', body: JSON.stringify(body).slice(0,300)};
    return {ok:true, jobId};
  })()`;
  const value = await evaluate(send, expression);
  if (!value?.ok) throw new Error(`api:${value?.stage || 'unknown'} ${value?.body || ''}`.trim());
  return value.jobId;
}

/** Fallback: type into the visible editor, click Run, and read the job id from the UI request. */
async function runViaUi(send, sql, jobSink) {
  const prep = `(() => {
    const vis = [...document.querySelectorAll('.monaco-editor')].find(e => e.getBoundingClientRect().width > 0);
    if (!vis) return {ok:false, error:'找不到可见的 SQL 编辑器'};
    const text = (vis.innerText || '').replace(/\\s+/g, '');
    const models = window.monaco.editor.getModels();
    const index = models.findIndex(m => { const v = m.getValue().replace(/\\s+/g, ''); return v.slice(0, 12) && text.includes(v.slice(0, 12)); });
    if (index < 0) return {ok:false, error:'无法定位当前编辑器模型'};
    window.__blakePrevSql = models[index].getValue();
    models[index].setValue(${JSON.stringify(sql)});
    return {ok:true};
  })()`;
  const prepared = await evaluate(send, prep);
  if (!prepared?.ok) throw new Error(prepared?.error || '注入 SQL 失败');
  const clicked = await evaluate(send, `(() => {
    const vis = [...document.querySelectorAll('.monaco-editor')].find(e => e.getBoundingClientRect().width > 0);
    const runs = [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Run' && !b.disabled)
      .map(b => ({b, d: Math.abs(b.getBoundingClientRect().top - vis.getBoundingClientRect().top)}))
      .sort((x, y) => x.d - y.d);
    if (!runs.length) return {ok:false, error:'找不到运行按钮'};
    runs[0].b.click();
    return {ok:true};
  })()`);
  if (!clicked?.ok) throw new Error(clicked?.error || '点击运行失败');
  const jobId = await jobSink();
  return {jobId, restore: true};
}

async function restoreEditor(send) {
  try {
    await evaluate(send, `(() => { if (window.__blakePrevSql == null) return 0;
      const vis = [...document.querySelectorAll('.monaco-editor')].find(e => e.getBoundingClientRect().width > 0);
      const text = (vis.innerText || '').replace(/\\s+/g, '');
      const models = window.monaco.editor.getModels();
      const index = models.findIndex(m => { const v = m.getValue().replace(/\\s+/g, ''); return v.slice(0, 12) && text.includes(v.slice(0, 12)); });
      if (index >= 0) models[index].setValue(window.__blakePrevSql);
      delete window.__blakePrevSql; return 1; })()`, 15000);
  } catch { /* best effort */ }
}

async function collectJobId(pending) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (pending.jobId) return pending.jobId;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('未捕获到查询作业号');
}

async function pollResult(send, jobId, timeoutSec) {
  const expression = `(async () => {
    const jobId = ${JSON.stringify('__JOB__')};
    const deadline = Date.now() + ${Number(timeoutSec)} * 1000;
    let text = '';
    while (Date.now() < deadline) {
      const res = await fetch(${JSON.stringify(RUNNER)} + encodeURIComponent(jobId), { credentials: 'include' });
      text = await res.text();
      if (/\"status\":\"(finish|error)\"/.test(text)) return { ok: true, text };
      await new Promise((r) => setTimeout(r, 800));
    }
    return { ok: false, text };
  })()`.replace(JSON.stringify('__JOB__'), JSON.stringify(jobId));
  const value = await evaluate(send, expression, (Number(timeoutSec) + 30) * 1000);
  if (!value?.ok) throw new Error('查询超时');
  return value.text;
}

async function main() {
  const args = parseArgs(process.argv);
  let sql = args.sql;
  if (!sql && args.file) sql = (await import('node:fs/promises')).readFile(args.file, 'utf8');
  sql = (sql || '').trim().replace(/;+\s*$/, '');
  if (!sql) throw new Error('缺少 --sql 或 --file');
  if (!READONLY.test(sql)) throw new Error('只允许只读语句：select / with / show / explain / describe');
  if (/;\s*\S/.test(sql)) throw new Error('一次只允许一条语句');

  const page = await ensurePage(args.port);
  const { ws, ready, send } = connect(page.webSocketDebuggerUrl);
  await ready;
  const pendingJob = { jobId: null };
  ws.addEventListener('message', (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (msg.method !== 'Network.requestWillBeSent') return;
    const url = msg.params?.request?.url || '';
    const hit = url.match(/runner\/get\?jobId=([^&]+)/);
    if (hit && !pendingJob.jobId) pendingJob.jobId = decodeURIComponent(hit[1]);
  });
  try {
    await send('Network.enable');
    // The SPA sets XSRF_TOKEN while booting; wait for it so the API path works.
    for (let i = 0; i < 30; i += 1) {
      const ready = await evaluate(send, `(() => ({
        token: /XSRF_TOKEN=/.test(document.cookie),
        app: !!document.querySelector('.monaco-editor') || !!window.monaco,
      }))()`).catch(() => ({ token: false, app: false }));
      if (ready?.token && ready?.app) break;
      await new Promise((r) => setTimeout(r, 1000));
    }
    let jobId = null;
    let usedUi = false;
    try {
      jobId = await runViaApi(send, sql, args);
    } catch {
      const ui = await runViaUi(send, sql, () => collectJobId(pendingJob));
      jobId = ui.jobId;
      usedUi = true;
    }
    const started = Date.now();
    const text = await pollResult(send, jobId, args.timeout);
    if (usedUi) await restoreEditor(send);
    const parsed = parseSse(text);
    const failed = parsed.events.find((e) => e && (e.status === 'error'
      || (e.queryResult && e.queryResult.success === false)));
    if (failed) {
      const detail = failed.queryResult?.error || failed.console?.msg || failed.status;
      throw new Error(`HoloWeb 执行失败：${JSON.stringify(detail).slice(0, 400)}`);
    }
    const rows = extractRows(parsed.result);
    console.log(JSON.stringify({ ok: true, jobId, viaUi: usedUi, elapsedMs: Date.now() - started, ...rows }, null, 2));
  } finally {
    try { ws.close(); } catch {}
  }
}

/** Parse the runner's server-sent events into terminal state and rows. */
function parseSse(text) {
  const events = [];
  for (const chunk of String(text || '').split(/\n\n/)) {
    const line = chunk.split('\n').find((l) => l.startsWith('data:'));
    if (!line) continue;
    try { events.push(JSON.parse(line.slice(5).trim())); } catch { /* partial frame */ }
  }
  const withRows = events.filter((e) => e && e.queryResult).pop() || null;
  const finished = events.some((e) => e && (e.status === 'finish' || e.status === 'error'));
  return { events, result: withRows ? withRows.queryResult : null, finished };
}

/** Normalize one queryResult into {columns, rows, rowCount}. */
function extractRows(result) {
  if (!result) return { status: 'no-result', columns: [], rowCount: 0, rows: [], note: '查询没有返回结果集（可能是非 SELECT 语句）' };
  const columns = Array.isArray(result.header) ? result.header : [];
  const body = Array.isArray(result.body) ? result.body : [];
  const rows = body.map((row) => {
    if (!Array.isArray(row)) return row;
    const obj = {};
    columns.forEach((c, i) => { obj[c] = row[i] ?? null; });
    return obj;
  });
  return {
    status: result.success === false ? 'failed' : 'ok',
    columns,
    rowCount: result.count ?? rows.length,
    rows: rows.slice(0, 500),
    truncated: rows.length > 500,
    tookMs: result.nanoTime ? Math.round(result.nanoTime / 1e6) : null,
    warnings: result.warning || [],
  };
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, error: String(err.message || err) }));
  process.exit(1);
});
