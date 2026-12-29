/**
 * 飞书智能体助手 — host entry (ESM, DSH ≥ 0.4.0).
 *
 * Installing the bundle copies the Python runtime into the plugin's data
 * directory and supervises it: the service starts with the plugin, restarts if
 * it dies, and is stopped when the plugin is disabled or removed, so the
 * plugin stays hot-pluggable (install → running, remove → gone).
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const VERSION = JSON.parse(fs.readFileSync(path.join(HERE, 'package.json'), 'utf8')).version
const DATA_ROOT = process.env.FEISHU_AGENT_DATA || path.join(os.homedir(), '.dsh', 'feishu-agent')
export const RUNTIME = path.join(DATA_ROOT, 'blake-supervisor')
const STAMP = path.join(RUNTIME, '.version')
const healthUrl = (port) => `http://127.0.0.1:${port}/status`

export const name = 'feishu-agent'

/**
 * Cordis service dependencies. `ctx.effect` is part of every plugin context,
 * so the plugin injects no services and loads on a bare headless profile too.
 */
export const inject = []

export function copyRuntime() {
  const source = path.join(HERE, 'blake-supervisor')
  fs.mkdirSync(RUNTIME, { recursive: true })
  let installed = ''
  try { installed = fs.readFileSync(STAMP, 'utf8').trim() } catch { /* first install */ }
  if (installed === VERSION) return false
  for (const entry of fs.readdirSync(source)) {
    if (entry === 'config.example.json') continue
    fs.cpSync(path.join(source, entry), path.join(RUNTIME, entry), { recursive: true, force: true })
  }
  const config = path.join(RUNTIME, 'config.json')
  if (!fs.existsSync(config)) {
    fs.copyFileSync(path.join(source, 'config.example.json'), config)
  }
  fs.writeFileSync(STAMP, VERSION)
  return true
}

async function healthy(port) {
  try {
    const res = await fetch(healthUrl(port), { signal: AbortSignal.timeout(1500) })
    return res.ok
  } catch {
    return false
  }
}

export function apply(ctx, config = {}) {
  const python = config.python || 'python3'
  const port = String(config.port || process.env.BLAKE_PANEL_PORT || '8791')
  let child = null
  let stopped = false

  const start = () => {
    if (stopped || child) return
    copyRuntime()
    child = spawn(python, ['-B', path.join(RUNTIME, 'guardian.py')], {
      cwd: DATA_ROOT,
      env: { ...process.env, FEISHU_AGENT_DATA: DATA_ROOT, BLAKE_PANEL_PORT: port },
      stdio: 'ignore',
      detached: false,
    })
    child.on('exit', () => { child = null })
  }

  const stop = () => {
    stopped = true
    if (child) {
      try { child.kill('SIGTERM') } catch { /* already gone */ }
      child = null
    }
  }

  // Cordis disposes the effect (and so the service) when the row unloads.
  ctx.effect(() => {
    start()
    const timer = setInterval(async () => {
      if (stopped || child) return
      if (!(await healthy(port))) start()
    }, 15000)
    return () => {
      clearInterval(timer)
      stop()
    }
  }, 'feishu-agent: supervise service')
}
