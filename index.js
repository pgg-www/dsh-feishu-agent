'use strict'
/**
 * 飞书智能体助手 — host entry.
 *
 * Installing the bundle copies the Python runtime into the plugin's data
 * directory and supervises it: the service starts with the plugin, restarts if
 * it dies, and is stopped when the plugin is disabled or removed, so the
 * plugin stays hot-pluggable (install → running, remove → gone).
 */
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const VERSION = require('./package.json').version
const DATA_ROOT = process.env.FEISHU_AGENT_DATA || path.join(os.homedir(), '.dsh', 'feishu-agent')
const RUNTIME = path.join(DATA_ROOT, 'blake-supervisor')
const STAMP = path.join(RUNTIME, '.version')
const healthUrl = (port) => `http://127.0.0.1:${port}/status`

function copyRuntime() {
  const source = path.join(__dirname, 'blake-supervisor')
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

module.exports = {
  name: 'feishu-agent',
  inject: ['effect'],
  apply(ctx, config = {}) {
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

    ctx.on?.('dispose', stop)
  },
}

module.exports.copyRuntime = copyRuntime
module.exports.RUNTIME = RUNTIME
