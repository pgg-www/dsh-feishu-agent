/**
 * Guard rails for the Blake client bundle.
 *
 * These checks exist because a wrong `dsh.client.inject` entry silently removes
 * the sidebar panel after a restart: the client row waits for a dependency that
 * never arrives. Run with `node --test test/`.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const DSH_INSTALL = process.env.DSH_INSTALL_DIR
  || '/Applications/DeepSeek Harness.app/Contents/Resources/app.asar/dsh/node_modules/@deepseek-ai/dsh'
const NODE_MODULES = path.resolve(DSH_INSTALL, '..', '..')
const ELECTRON = process.env.DSH_NODE_EXECUTABLE
  || '/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness'

/** Check a path through the Electron runtime, which is the only one that can read app.asar. */
function existsInInstall(file) {
  const script = `process.stdout.write(require('node:fs').existsSync(${JSON.stringify(file)}) ? '1' : '0')`
  const run = spawnSync(ELECTRON, ['-e', script], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    encoding: 'utf8',
  })
  return run.status === 0 && run.stdout.trim() === '1'
}

// Package names that look like client slots but are not loadable client rows.
const RETIRED = [
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-runtime',
]

const manifest = async () => JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'))

test('manifest declares a web client with the client entry', async () => {
  const pkg = await manifest()
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh?.client?.platform, 'web')
  assert.ok(pkg.exports['./client'], 'client export missing')
})

test('inject list contains only real client packages', async () => {
  const pkg = await manifest()
  const inject = pkg.dsh?.client?.inject || []
  assert.ok(inject.length > 0, 'inject list must not be empty')
  for (const name of inject) {
    assert.ok(!RETIRED.includes(name), `${name} is retired and must not be injected`)
    const candidate = path.join(NODE_MODULES, name, 'package.json')
    assert.ok(existsInInstall(candidate), `${name} is not installed: client row would wait forever`)
    const probe = spawnSync(ELECTRON, ['-e',
      `process.stdout.write(require('node:fs').readFileSync(${JSON.stringify(candidate)}, 'utf8'))`], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      encoding: 'utf8',
    })
    assert.equal(probe.status, 0, `cannot read ${name}/package.json`)
    const dep = JSON.parse(probe.stdout)
    assert.ok(dep.exports?.['./client'] || dep.main, `${name} exposes no client entry`)
  }
})

test('bundle patch inserts a row named after the package', async () => {
  const pkg = await manifest()
  const patch = await readFile(path.join(ROOT, 'cordis.patch.yml'), 'utf8')
  assert.ok(patch.includes(`name: '${pkg.name}'`), 'patch row must reference the package name')
  assert.ok(/config:\s*\n/.test(patch), 'patch row must carry a config block')
})

test('client module registers the sidebar entry and main panel', async () => {
  const source = await readFile(path.join(ROOT, 'client.js'), 'utf8')
  let module
  const sandbox = {
    window: { __ModuleLoader__: { load(def) { module = def } } },
    console,
    setTimeout,
    clearTimeout,
    setInterval: () => 0,
    clearInterval: () => {},
    fetch: async () => { throw new Error('network disabled in test') },
  }
  vm.createContext(sandbox)
  vm.runInContext(source, sandbox)
  assert.ok(module, 'client module did not call __ModuleLoader__.load')
  assert.equal(module.id, 'dsh-feishu-agent')

  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
  }
  const requireStub = (name) => {
    assert.equal(name, 'react', 'client must only require react')
    return React
  }
  const api = module.factory(requireStub)
  assert.equal(JSON.stringify(api.inject), JSON.stringify(['slots']))

  const registrations = []
  const effects = []
  const ctx = {
    slots: {
      inject: (owner, callback) => { callback(); },
      register: (options, component) => {
        registrations.push({ options, component })
        return () => {}
      },
      entriesOfSlot: () => registrations.map((r) => ({ options: r.options })),
    },
    effect: (fn) => { effects.push(fn); return () => {} },
  }
  api.apply(ctx)

  const sidebar = registrations.find((r) => r.options.name === 'sidebar.panellist')
  const main = registrations.find((r) => r.options.name === 'main')
  assert.ok(sidebar, 'sidebar.panellist was not registered')
  assert.ok(main, 'main panel was not registered')
  assert.equal(sidebar.options.id, 'feishu-agent')
  assert.equal(main.options.key, 'feishu-agent')
  assert.equal(typeof sidebar.component, 'function')
  assert.ok(effects.length > 0, 'watchdog effect missing')

  // The panel must render without throwing even before any data arrives.
  const tree = main.component()
  assert.ok(tree, 'panel returned nothing')
  const inner = typeof tree.type === 'function' ? tree.type(tree.props || {}) : tree
  assert.ok(inner, 'panel component produced no output')
})

test('declares DSH 0.4 compatibility and ESM host exports', async () => {
  const pkg = await manifest()
  assert.ok(pkg.engines?.dsh, 'engines.dsh must be declared for the running DSH')
  assert.ok(pkg.dsh?.client?.immediately === true, 'client must load immediately on 0.4')
  const host = await import('../index.js')
  assert.equal(typeof host.apply, 'function')
  assert.equal(host.name, 'feishu-agent')
  assert.ok(Array.isArray(host.inject))
})
