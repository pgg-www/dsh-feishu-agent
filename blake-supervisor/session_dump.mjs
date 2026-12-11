#!/usr/bin/env node
// Dump user/assistant messages of a DSH v4 session as JSON: {messages:[{seq,time,role,text}]}
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { zstdDecompressSync } from 'node:zlib'
import { join } from 'node:path'
import { homedir } from 'node:os'

const sessionId = process.argv[2]
if (!sessionId) { console.log(JSON.stringify({ ok: false, error: 'session id required' })); process.exit(0) }
const root = join(homedir(), '.dsh', 'sessions')

function findFile() {
  let dirs = []
  try { dirs = readdirSync(root) } catch { return null }
  for (const dir of dirs) {
    const candidate = join(root, dir, sessionId, 'session.v4.jsonl.zstd')
    if (existsSync(candidate)) return candidate
  }
  return null
}

const file = findFile()
if (!file) { console.log(JSON.stringify({ ok: true, messages: [], missing: true })); process.exit(0) }

let lines = []
try {
  const buf = zstdDecompressSync(readFileSync(file))
  lines = buf.toString('utf8').split('\n').filter(Boolean)
} catch (err) {
  console.log(JSON.stringify({ ok: false, error: String(err && err.message || err) }))
  process.exit(0)
}

const messages = []
for (const line of lines) {
  let event
  try { event = JSON.parse(line) } catch { continue }
  const type = event.type
  if (type !== 'user/message' && type !== 'assistant/message') continue
  const content = event.data && event.data.message && event.data.message.content
  if (!Array.isArray(content)) continue
  const text = content.filter((c) => c && c.type === 'text').map((c) => c.text || '').join('\n').trim()
  if (!text) continue
  messages.push({
    seq: event.seq,
    time: event.time,
    role: type === 'user/message' ? 'user' : 'assistant',
    text: text.slice(0, 4000),
  })
}
console.log(JSON.stringify({ ok: true, messages, path: file }))
