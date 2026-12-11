window.__ModuleLoader__.load({
  id: 'dsh-feishu-agent',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    let API = 'http://127.0.0.1:8791'
    const sidebar = { dispose: null, label: '飞书助手', ctx: null, register: null }

    async function call(path, body, retried) {
      const opt = body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Blake-Panel': '1' }, body: JSON.stringify(body) }
        : {}
      let res
      try {
        res = await fetch(API + path, opt)
      } catch (err) {
        if (!retried) {
          API = API.includes('127.0.0.1') ? 'http://localhost:8791' : 'http://127.0.0.1:8791'
          return call(path, body, true)
        }
        throw err
      }
      if (!res.ok) throw new Error('HTTP ' + res.status)
      return res.json()
    }

    const T = {
      fg: 'var(--dsw-alias-label-primary, currentColor)',
      dim: 'var(--dsw-alias-label-tertiary, color-mix(in srgb, currentColor 62%, transparent))',
      line: 'color-mix(in srgb, var(--dsw-alias-border-l2, rgba(127,127,127,.28)) 65%, transparent)',
      lineStrong: 'color-mix(in srgb, var(--dsw-alias-border-l2, rgba(127,127,127,.28)) 95%, transparent)',
      accent: 'var(--dsw-alias-brand-primary, #3b82f6)',
      onAccent: 'var(--dsw-alias-label-on-color, #fff)',
      good: 'var(--dsw-alias-state-success-primary, #2f9e63)',
      warn: 'var(--dsw-alias-state-warn-primary, #b8791a)',
      bad: 'var(--dsw-alias-state-error-primary, #c9453b)',
      card: 'var(--dsw-alias-card-fill, color-mix(in srgb, currentColor 4%, transparent))',
      sunken: 'var(--dsw-alias-bg-layer-2, color-mix(in srgb, currentColor 8%, transparent))',
    }

    const CSS = `
.blk-root{font-feature-settings:"tnum" 0;letter-spacing:-0.006em;color-scheme:light dark}
.blk-btn{transition:filter .14s ease,transform .08s ease,opacity .14s ease;cursor:pointer;border:0}
.blk-btn:hover:not(:disabled){filter:brightness(1.08);background-image:linear-gradient(var(--dsw-alias-interactive-bg-hover, transparent), var(--dsw-alias-interactive-bg-hover, transparent))}
.blk-btn:active:not(:disabled){transform:scale(.975)}
.blk-btn:disabled{opacity:.45;cursor:default}
.blk-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary, #3b82f6);outline-offset:2px}
.blk-seg{display:inline-flex;padding:3px;gap:2px;border-radius:10px;background:var(--dsw-alias-bg-layer-2, color-mix(in srgb, currentColor 10%, transparent))}
.blk-seg button{border:0;border-radius:8px;padding:5px 12px;font-size:12.5px;cursor:pointer;background:transparent;color:var(--dsw-alias-label-tertiary, color-mix(in srgb, currentColor 62%, transparent));transition:background .15s ease,color .15s ease}
.blk-seg button[data-active="1"]{background:var(--dsw-alias-button-ghost-active-fill, var(--dsw-alias-bg-layer-3, color-mix(in srgb, currentColor 22%, transparent)));color:var(--dsw-alias-label-primary, currentColor);font-weight:650;box-shadow:0 1px 2px rgba(0,0,0,.20), inset 0 0 0 1px var(--dsw-alias-border-l2, rgba(127,127,127,.35))}
.blk-seg button:hover{color:var(--dsw-alias-label-primary, currentColor)}
.blk-input,.blk-select{transition:border-color .15s ease,box-shadow .15s ease;border:1px solid ${T.lineStrong};background:transparent;color:${T.fg};border-radius:8px;font-size:12.5px;padding:7px 9px;font-family:inherit}
.blk-input:hover,.blk-select:hover{border-color:color-mix(in srgb, var(--dsw-alias-brand-primary, #3b82f6) 45%, var(--dsw-alias-border-l2, rgba(127,127,127,.28)))}
.blk-input:focus-visible,.blk-select:focus-visible{outline:none;border-color:var(--dsw-alias-brand-primary, #3b82f6);box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary, #3b82f6) 20%, transparent)}
.blk-select{appearance:none;-webkit-appearance:none;cursor:pointer;padding-right:26px;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'><path d='M2.5 4.5 6 8l3.5-3.5' fill='none' stroke='%23999' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/></svg>");background-repeat:no-repeat;background-position:right 8px center}
.blk-link{border:0;background:transparent;color:var(--dsw-alias-brand-primary, #3b82f6);cursor:pointer;font-size:12px;padding:0;border-radius:4px}
.blk-link:hover{text-decoration:underline}
.blk-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary, #3b82f6);outline-offset:2px}
.blk-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid ${T.line}}
.blk-row:first-child{border-top:0}
.blk-switch{position:relative;width:32px;height:19px;border-radius:999px;border:0;cursor:pointer;flex:0 0 auto;transition:background .16s ease;background:color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 62%, var(--dsw-alias-bg-layer-2, transparent));padding:0}
.blk-switch[data-on="1"]{background:color-mix(in srgb, var(--dsw-alias-state-success-primary, #34c759) 64%, var(--dsw-alias-bg-layer-2, transparent))}
.blk-switch i{position:absolute;top:2px;left:2px;width:15px;height:15px;border-radius:50%;background:var(--dsw-alias-switch-thumb, #fff);box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform .16s ease;display:block}
.blk-switch[data-on="1"] i{transform:translateX(13px)}
.blk-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary, #3b82f6);outline-offset:2px}
.blk-card{transition:border-color .15s ease}
.blk-card:hover{border-color:color-mix(in srgb, var(--dsw-alias-brand-primary, #3b82f6) 30%, var(--dsw-alias-border-l2, rgba(127,127,127,.28)))}
.blk-scroll::-webkit-scrollbar{width:8px}
.blk-scroll::-webkit-scrollbar-thumb{background:color-mix(in srgb, var(--dsw-alias-label-tertiary, color-mix(in srgb, currentColor 62%, transparent)) 28%, transparent);border-radius:999px}
`

    function Robot({ size = 30 }) {
      const s = size
      return h('svg', {
        width: s, height: s, viewBox: '0 0 64 64', role: 'img', 'aria-label': '飞书助手',
        style: { flex: '0 0 auto', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.18))' },
      },
      h('defs', null, h('linearGradient', { id: 'blkGrad2', x1: 0, y1: 0, x2: 0, y2: 1 },
        h('stop', { offset: 0, stopColor: 'var(--dsw-alias-brand-primary, #3b82f6)' }),
        h('stop', { offset: 1, stopColor: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #3b82f6) 62%, #000)' }))),
      h('rect', { width: 64, height: 64, rx: 15, fill: 'url(#blkGrad2)' }),
      h('circle', { cx: 32, cy: 11, r: 3, fill: 'rgba(255,255,255,.85)' }),
      h('rect', { x: 30.6, y: 12.5, width: 2.8, height: 6, rx: 1.4, fill: 'rgba(255,255,255,.85)' }),
      h('rect', { x: 12, y: 20, width: 40, height: 30, rx: 10, fill: 'rgba(255,255,255,.95)' }),
      h('rect', { x: 18, y: 26, width: 28, height: 17, rx: 7, fill: 'rgba(16,30,64,.9)' }),
      h('circle', { cx: 25, cy: 34.5, r: 3.2, fill: 'rgba(255,255,255,.94)' }),
      h('circle', { cx: 39, cy: 34.5, r: 3.2, fill: 'rgba(255,255,255,.94)' }),
      h('rect', { x: 27.5, y: 40.4, width: 9, height: 2.4, rx: 1.2, fill: 'rgba(255,255,255,.7)' }),
      h('rect', { x: 8, y: 30, width: 3.6, height: 10, rx: 1.8, fill: 'rgba(255,255,255,.85)' }),
      h('rect', { x: 52.4, y: 30, width: 3.6, height: 10, rx: 1.8, fill: 'rgba(255,255,255,.85)' }))
    }

    const Badge = ({ children, tone = 'mute' }) => {
      const tones = {
        ok: ['color-mix(in srgb, var(--dsw-alias-brand-primary, #3b82f6) 15%, transparent)', 'var(--dsw-alias-brand-primary, #3b82f6)'],
        warn: ['color-mix(in srgb, var(--dsw-alias-state-warn-primary, #b8791a) 16%, transparent)', T.warn],
        bad: ['color-mix(in srgb, var(--dsw-alias-state-error-primary, #c9453b) 15%, transparent)', T.bad],
        mute: ['color-mix(in srgb, var(--dsw-alias-label-tertiary, color-mix(in srgb, currentColor 62%, transparent)) 14%, transparent)', T.dim],
      }
      const [bg, fg] = tones[tone] || tones.mute
      return h('span', {
        style: { background: bg, color: fg, borderRadius: 999, padding: '1.5px 7px', fontSize: 11, fontWeight: 500, whiteSpace: 'nowrap' },
      }, children)
    }

    const Button = ({ children, onClick, disabled, kind = 'filled', size = 'md' }) => {
      const filled = kind === 'filled'
      const tinted = kind === 'tinted'
      return h('button', {
        type: 'button', onClick, disabled,
        className: 'blk-btn',
        style: {
          background: filled ? 'var(--dsw-alias-button-primary-fill, #2563eb)'
            : tinted ? 'color-mix(in srgb, var(--dsw-alias-brand-primary, #3b82f6) 16%, transparent)' : 'transparent',
          color: filled ? 'var(--dsw-alias-label-primary-inverted, #ffffff)'
            : tinted ? 'var(--dsw-alias-brand-primary, #3b82f6)' : T.fg,
          opacity: disabled ? 0.5 : 1,
          border: kind === 'ghost' ? '1px solid ' + T.lineStrong : 0,
          borderRadius: 8,
          padding: size === 'sm' ? '4px 9px' : '6px 13px',
          fontSize: size === 'sm' ? 11.5 : 12.5,
          fontWeight: 500, cursor: disabled ? 'default' : 'pointer',
        },
      }, children)
    }

    const Switch = ({ checked, onChange, disabled, label }) => h('button', {
      type: 'button', role: 'switch', 'aria-checked': !!checked, disabled,
      'data-on': checked ? '1' : '0',
      className: 'blk-switch', onClick: () => onChange(!checked),
      title: label, 'aria-label': label,
    }, h('i'))

    const Card = ({ children, style }) => h('div', {
      className: 'blk-card',
      style: { background: T.card, border: '1px solid ' + T.line, borderRadius: 12, padding: 14, ...style },
    }, children)

    const SectionTitle = ({ children, action }) => h('div', {
      style: { display: 'flex', alignItems: 'baseline', gap: 10, margin: '18px 0 8px' },
    },
    h('div', { style: { fontSize: 12, fontWeight: 600, color: T.dim, textTransform: 'uppercase', letterSpacing: '0.04em' } }, children),
    action && h('div', { style: { marginLeft: 'auto' } }, action))

    const Empty = ({ text }) => h('div', {
      style: { padding: '18px 4px', textAlign: 'center', fontSize: 12.5, color: T.dim },
    }, text)

    const STATUS_TONE = {
      replied: 'ok', running: 'warn', queued: 'mute', 'waiting-review': 'warn',
      'waiting-delivery': 'warn', failed: 'bad', 'steer-pending': 'warn', 'steer-merged': 'ok',
      cancelled: 'mute',
    }
    const STATUS_LABEL = {
      replied: '已回复', running: '执行中', queued: '排队中', 'waiting-review': '待审核',
      'waiting-delivery': '待补发', failed: '失败', 'steer-pending': '补充待合并', 'steer-merged': '已合并',
      cancelled: '已终止',
    }

    // Older records only stored the full prompt; strip the injected blocks for display.
    function displayText(task) {
      if (task.user_text && task.user_text.trim()) return task.user_text.trim()
      let text = (task.prompt || '')
      text = text.replace(/<blake_source>[\s\S]*?<\/blake_source>/g, '')
      text = text.replace(/<blake_source_guidance>[\s\S]*?<\/blake_source_guidance>/g, '')
      text = text.replace(/^\s*（当前聊天 chat_id：[^）]*）\s*$/gm, '')
      text = text.replace(/^\s*（以下是本群最近的聊天记录[^\n]*\n(?:[^\n]*\n)*?）\s*$/gm, '')
      text = text.replace(/你在本次任务中自称[^\n]*\n+/g, '')
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
      return (lines[0] || '').slice(0, 120)
    }

    function TaskRow({ task, onStop, busy }) {
      const running = task.status === 'running'
      const who = task.sender_name || ''
      return h('div', { className: 'blk-row', title: displayText(task) },
        h('span', {
          style: {
            width: 7, height: 7, borderRadius: 999, flex: '0 0 auto',
            background: task.status === 'replied' ? T.good : task.status === 'failed' ? T.bad : T.warn,
          },
        }),
        who ? h('span', {
          style: { fontSize: 11.5, color: T.dim, flex: '0 0 auto', maxWidth: 92, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
        }, who) : null,
        h('span', {
          style: { fontSize: 12.5, color: T.fg, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 },
        }, displayText(task) || '(无正文)'),
        running && onStop
          ? h('button', {
            type: 'button', className: 'blk-btn',
            disabled: busy, onClick: () => onStop(task.chat_id || ''),
            title: '终止这个任务',
            style: {
              background: 'color-mix(in srgb, var(--dsw-alias-state-error-primary, #c9453b) 16%, transparent)',
              color: 'var(--dsw-alias-state-error-primary, #c9453b)',
              borderRadius: 999, padding: '2px 9px', fontSize: 11, fontWeight: 600, cursor: 'pointer',
            },
          }, '终止')
          : null,
        h(Badge, { tone: STATUS_TONE[task.status] || 'mute' }, STATUS_LABEL[task.status] || task.status || '未知'))
    }

    function LegacyTaskRow({ task }) {
      return h('div', { className: 'blk-row' },
        h('span', {
          style: {
            width: 7, height: 7, borderRadius: 999, flex: '0 0 auto',
            background: task.status === 'replied' ? T.good : task.status === 'failed' ? T.bad : T.warn,
          },
        }),
        h('span', {
          style: { fontSize: 12.5, color: T.fg, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 },
        }, (task.prompt || '').replace(/^你在本次任务中自称[^\n]*\n+/, '').slice(0, 90) || '(无正文)'),
        h(Badge, { tone: STATUS_TONE[task.status] || 'mute' }, STATUS_LABEL[task.status] || task.status || '未知'))
    }

    function Modal({ title, subtitle, children, onClose }) {
      React.useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [])
      return h('div', {
        onClick: onClose,
        style: {
          position: 'fixed', inset: 0, zIndex: 40, display: 'flex', alignItems: 'center',
          justifyContent: 'center', padding: 24, background: 'rgba(0,0,0,.34)', backdropFilter: 'blur(8px)',
        },
      }, h('div', {
        onClick: (e) => e.stopPropagation(),
        style: {
          width: 'min(680px, 100%)', maxHeight: '76vh', display: 'flex', flexDirection: 'column',
          background: 'var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1, Canvas))', borderRadius: 16, overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(0,0,0,.30)', border: '1px solid ' + T.line,
        },
      },
      h('div', { style: { padding: '16px 20px 12px', borderBottom: '1px solid ' + T.line } },
        h('div', { style: { fontSize: 15, fontWeight: 650, color: T.fg } }, title),
        subtitle && h('div', { style: { fontSize: 11.5, marginTop: 3, color: T.dim } }, subtitle)),
      h('div', { className: 'blk-scroll', style: { padding: '12px 20px 18px', overflow: 'auto' } }, children)))
    }

    function grantBlock(scope, data, busy, act) {
      const conf = (data.grants || {})[scope] || {}
      const rows = [['mcp', 'MCP'], ['skills', '技能'], ['plugins', '插件'], ['agents', '执行代理']]
      return h('div', {
        key: scope,
        style: { marginTop: 10, paddingTop: 10, borderTop: '1px solid ' + T.line },
      },
      h('div', { style: { fontSize: 11.5, fontWeight: 600, color: T.fg, marginBottom: 4 } },
        scope === 'owner' ? '所有者（你）' : '其他人'),
      rows.map(([key, label]) => h('div', {
        key,
        style: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 },
      },
      h('span', { style: { fontSize: 11, color: T.dim, width: 62 } }, label),
      h('input', {
        defaultValue: conf[key] === '*' ? '*' : (conf[key] || []).join(','),
        className: 'blk-input',
        style: { flex: 1 },
        disabled: busy,
        placeholder: key === 'mcp' ? '*' : '留空表示不允许',
        onBlur: (event) => {
          const raw = event.target.value.trim()
          const next = raw === '*' ? '*' : raw.split(',').map((item) => item.trim()).filter(Boolean)
          act('/grants', { scope, key, value: next })
        },
      }))))
    }

    function sendersBlock(data, busy, act, openPage, setNote) {
      const senders = (data.grants || {}).senders || {}
      const names = data.contacts_reverse || {}
      const rows = Object.keys(senders).map((openId) => h('div', {
        key: openId,
        style: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 },
      },
      h('span', { style: { flex: 1, fontSize: 12, color: T.fg, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
        (names[openId] || '') + ' ' + openId.slice(0, 16)),
      h('button', {
        type: 'button', className: 'blk-btn', disabled: busy,
        onClick: () => openPage({ scope: openId, key: 'mcp' }),
        style: { background: T.sunken, color: T.fg, borderRadius: 8, padding: '4px 9px', fontSize: 11 },
      }, '管理 ›'),
      h('button', {
        type: 'button', className: 'blk-btn', disabled: busy,
        onClick: () => act('/grants/remove', { scope: openId }),
        style: { background: 'transparent', color: 'var(--dsw-alias-state-error-primary, #c9453b)', fontSize: 14, padding: '0 3px' },
      }, '×')))

      return h('div', { style: { marginTop: 12, paddingTop: 10, borderTop: '1px solid ' + T.line } },
        h('div', { style: { fontSize: 11.5, fontWeight: 600, color: T.fg } }, '按成员'),
        h('div', { style: { fontSize: 10.5, color: T.dim, margin: '4px 0 6px' } },
          '给某个具体的人单独授权，优先于「其他人」。'),
        rows,
        h('div', { style: { display: 'flex', gap: 6, marginTop: 8 } },
          h('input', {
            placeholder: '成员 open_id（ou_…）', className: 'blk-input', style: { flex: 1 }, id: 'blk-grant-person',
          }),
          h(Button, {
            size: 'sm', disabled: busy,
            onClick: () => {
              const value = ((document.getElementById('blk-grant-person') || {}).value || '').trim()
              if (!value) return
              act('/grants', { scope: value, key: 'mcp', value: ['holo-sql'] })
              setNote('已添加成员，可在「按成员」里逐项调整')
            },
          }, '添加')))
    }

    function Panel() {
      const [data, setData] = React.useState(null)
      const [err, setErr] = React.useState(null)
      const [tab, setTab] = React.useState('overview')
      const [busy, setBusy] = React.useState(false)
      const [showAll, setShowAll] = React.useState(false)
      const [constraintDraft, setConstraintDraft] = React.useState('')
      const [nameDraft, setNameDraft] = React.useState('')
      const [timeoutDraft, setTimeoutDraft] = React.useState('900')
      const [emojiDraft, setEmojiDraft] = React.useState('OK')
      const [note, setNote] = React.useState('')
      const [grantPage, setGrantPage] = React.useState(null)

      const load = async () => {
        try {
          const next = await call('/status')
          setData(next)
          setErr(null)
          const wanted = (next.agent_name || '飞书助手').trim() || '飞书助手'
          if (wanted !== sidebar.label) reloadPlugin(wanted)
        } catch (e) {
          setErr('无法连接 Blake 监听器（' + e.message + '）。请确认服务在运行：双击桌面「启动 Blake.command」。')
        }
      }
      React.useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t) }, [])
      React.useEffect(() => {
        const ping = () => { call('/ping', { label: 'panel' }).catch(() => {}) }
        ping(); const t = setInterval(ping, 30000); return () => clearInterval(t)
      }, [])
      React.useEffect(() => {
        if (data?.agent_name) setNameDraft(data.agent_name)
        if (data?.task_timeout) setTimeoutDraft(String(data.task_timeout))
        if (data?.reaction_emoji) setEmojiDraft(data.reaction_emoji)
      }, [data?.agent_name, data?.task_timeout, data?.reaction_emoji])

      const act = async (path, body) => {
        setBusy(true)
        try { setData(await call(path, body)); setErr(null) }
        catch (e) { setErr(e.message) } finally { setBusy(false) }
      }

      if (!data) {
        return h('div', { className: 'blk-root', style: { padding: 24, color: T.fg } },
          h('style', null, CSS),
          h('div', { style: { display: 'flex', gap: 10, alignItems: 'center' } }, h(Robot, { size: 30 }),
            h('div', { style: { fontSize: 16, fontWeight: 650 } }, '飞书助手')),
          h('div', { style: { marginTop: 16, fontSize: 12.5, color: err ? T.bad : T.dim, lineHeight: 1.6 } },
            err || '正在连接监听器…'))
      }

      const groups = new Map()
      for (const task of data.tasks || []) {
        const key = task.chat_id || 'unknown'
        if (!groups.has(key)) groups.set(key, { key, name: task.chat_name || key, items: [] })
        groups.get(key).items.push(task)
      }
      const review = (data.tasks || []).filter((t) => t.status === 'waiting-review')
      const counts = data.counts || {}
      const deferred = data.deferred_counts || {}

      const header = h('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
        h(Robot, { size: 30 }),
        h('div', { style: { minWidth: 0 } },
          h('div', { style: { fontSize: 16.5, fontWeight: 650, letterSpacing: '-0.02em', color: T.fg } }, data.agent_name || '飞书助手'),
          h('div', { style: { fontSize: 11.5, color: T.dim, marginTop: 1 } }, '飞书智能体助手')),
        h('div', { style: { marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' } },
          h(Badge, { tone: data.service === 'running' ? 'ok' : 'warn' }, data.service === 'running' ? '在线' : '已停止'),
          h('button', {
            type: 'button', className: 'blk-btn', onClick: load, title: '刷新',
            style: {
              width: 24, height: 24, borderRadius: 7, background: T.sunken, color: T.fg,
              fontSize: 13, lineHeight: 1, display: 'grid', placeItems: 'center',
            },
          }, '↻')))

      const tabs = h('div', { style: { marginTop: 14 } },
        h('div', { className: 'blk-seg' },
          [['overview', '概览'], ['review', '待审核'], ['chats', '会话'], ['settings', '设置']].map(([id, label]) => h('button', {
            key: id, type: 'button', 'data-active': tab === id ? '1' : '0', onClick: () => setTab(id),
          }, label, id === 'review' && review.length ? h('span', { style: { marginLeft: 5 } }, h(Badge, { tone: 'warn' }, String(review.length))) : null))))

      let body = null
      if (tab === 'overview') {
        const stats = [
          ['已回复', counts.replied || 0, null],
          ['待审核', counts.review || 0, counts.review ? 'warn' : null],
          ['失败', counts.failed || 0, counts.failed ? 'bad' : null],
          ['待补发', (deferred.pending || 0) + (deferred.ready || 0), (deferred.pending || deferred.ready) ? 'warn' : null],
        ]
        body = h('div', null,
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 8, marginTop: 14 } },
            stats.map(([label, value, tone]) => h('div', {
              key: label,
              style: { background: T.card, border: '1px solid ' + T.line, borderRadius: 12, padding: '10px 12px' },
            },
            h('div', { style: { fontSize: 11, color: T.dim } }, label),
            h('div', {
              style: {
                fontSize: 19, fontWeight: 650, marginTop: 2, letterSpacing: '-0.02em',
                color: tone === 'bad' ? T.bad : tone === 'warn' ? T.warn : T.fg,
              },
            }, value)))),
          h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 } },
            h(Badge, null, '模型 ' + (data.default_model?.model || '-')),
            h(Badge, null, '并发 ' + (data.busy_mode === 'steer' ? '插话' : '排队')),
            h(Badge, { tone: data.local_agent?.enabled ? 'ok' : 'mute' }, '本地代理 ' + (data.local_agent?.enabled ? '开' : '关')),
            h(Badge, null, (data.constraints || []).length + ' 条约束')),
          (data.running || []).length
            ? h('div', { style: { marginTop: 12 } },
              h(Card, { style: { borderColor: 'color-mix(in srgb, var(--dsw-alias-state-warn-primary, #b8791a) 45%, var(--dsw-alias-outline-variant))' } },
                h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                  h('span', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '正在执行'),
                  h(Badge, { tone: 'warn' }, String((data.running || []).length))),
                (data.running || []).map((r) => h('div', { key: r.chat_id, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderTop: '1px solid ' + T.line } },
                  h('span', { style: { fontSize: 12.5, color: T.fg, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, r.chat_name || r.chat_id),
                  h('span', { style: { fontSize: 11, color: T.dim } }, (r.started_at || '').slice(11, 19)),
                  h(Button, {
                    size: 'sm', kind: 'ghost', disabled: busy,
                    onClick: () => act('/stop', { chat_id: r.chat_id }),
                  }, '终止')))))
            : null,
          h(SectionTitle, { action: h('button', {
              type: 'button', className: 'blk-btn', onClick: () => setShowAll(true),
              style: { background: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #3b82f6) 14%, transparent)',
                color: 'var(--dsw-alias-brand-primary, #3b82f6)', borderRadius: 999, padding: '3px 10px', fontSize: 11.5, fontWeight: 600 },
            }, '查看全部 ›') }, '最近任务'),
          groups.size
            ? h(Card, { style: { padding: '4px 14px' } },
              [...groups.values()].slice(0, 4).map((g) => h('div', { key: g.key, style: { paddingTop: 8, paddingBottom: 4 } },
                h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 } },
                  h('span', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, g.name),
                  h(Badge, null, g.items.length + ' 条')),
                g.items.slice(0, 5).map((t) => h(TaskRow, {
                  key: t.message_id, task: t, busy, onStop: (chatId) => act('/stop', { chat_id: chatId }),
                })))))
            : h(Empty, { text: '还没有任务记录' }))
      } else if (tab === 'review') {
        body = review.length
          ? h('div', { style: { display: 'grid', gap: 10, marginTop: 14 } },
            review.map((t) => h(Card, { key: t.message_id },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                h('span', { style: { fontSize: 13, fontWeight: 600, color: T.fg } }, t.chat_name || t.chat_id),
                h(Badge, { tone: 'warn' }, '待人工确认')),
              h('div', {
                style: {
                  margin: '9px 0 11px', fontSize: 12.5, lineHeight: 1.6, color: T.fg,
                  whiteSpace: 'pre-wrap', maxHeight: 170, overflow: 'auto',
                },
              }, (t.prompt || '').slice(0, 900)),
              h('div', { style: { display: 'flex', gap: 8 } },
                h(Button, { disabled: busy, onClick: () => act('/confirm', { message_id: t.message_id }) }, '确认执行并回复'),
                h(Button, { kind: 'ghost', disabled: busy, onClick: () => act('/drop', { message_id: t.message_id }) }, '忽略')))))
          : h(Empty, { text: '没有待审核的决策类消息' })
      } else if (tab === 'chats') {
        body = (data.chats || []).length
          ? h('div', { style: { display: 'grid', gap: 10, marginTop: 14 } },
            (data.chats || []).map((c) => h(Card, { key: c.chat_id },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                h('span', { style: { fontSize: 13, fontWeight: 600, color: T.fg } }, c.name || c.chat_id),
                h(Badge, null, c.chat_type === 'group' ? '群聊' : '单聊'),
                h('span', { style: { marginLeft: 'auto' } },
                  h(Badge, { tone: c.auto_send ? 'ok' : 'mute' }, c.auto_send ? '自动回复' : '仅草稿'))),
              h('div', { style: { display: 'flex', gap: 18, marginTop: 10 } },
                h('label', { style: { display: 'flex', gap: 7, alignItems: 'center', fontSize: 12.5, color: T.fg } },
                  h(Switch, {
                    checked: c.enabled, disabled: busy, label: '处理该聊天',
                    onChange: (v) => act('/chat', { chat_id: c.chat_id, field: 'enabled', value: v }),
                  }), '处理该聊天'),
                h('label', { style: { display: 'flex', gap: 7, alignItems: 'center', fontSize: 12.5, color: T.fg } },
                  h(Switch, {
                    checked: c.auto_send, disabled: busy, label: '允许自动回复',
                    onChange: (v) => act('/chat', { chat_id: c.chat_id, field: 'auto_send', value: v }),
                  }), '自动回复'),
                h('label', { style: { display: 'flex', gap: 7, alignItems: 'center', fontSize: 12.5, color: T.fg } },
                  h(Switch, {
                    checked: !!c.mirror, disabled: busy, label: '同步网页消息',
                    onChange: (v) => act('/chat', { chat_id: c.chat_id, field: 'mirror', value: v }),
                  }), '同步网页消息')),
              h('div', { style: { display: 'flex', gap: 8, marginTop: 9, flexWrap: 'wrap' } },
                h('select', {
                  value: c.preset || (data.default_preset || ''), disabled: busy, className: 'blk-select',
                  style: { flex: '1 1 140px' },
                  onChange: (e) => act('/chat', { chat_id: c.chat_id, field: 'preset', value: e.target.value }),
                }, h('option', { value: '' }, '默认工作区'), (data.presets || []).map((p) => h('option', { key: p.id, value: p.id }, p.name || p.id))),
                h('select', {
                  value: c.bot || (data.default_bot || 'default'), disabled: busy, className: 'blk-select',
                  style: { flex: '1 1 120px' },
                  onChange: (e) => act('/chat', { chat_id: c.chat_id, field: 'bot', value: e.target.value }),
                }, (data.bots || []).map((b) => h('option', { key: b.id, value: b.id }, b.name || b.id)))),
              h('div', { style: { marginTop: 8, fontSize: 11, color: T.dim } },
                c.session_id ? ('会话 ' + c.session_id) : '尚未绑定会话'))))
          : h(Empty, { text: '还没有聊天配置' })
      } else if (grantPage) {
        const items = ((data.grant_catalog || {})[grantPage.key] || [])
        const scopeConf = (data.grants || {})[grantPage.scope]
          || ((data.grants || {}).senders || {})[grantPage.scope] || {}
        const conf = scopeConf[grantPage.key]
        const selected = conf === '*' ? items.map((i) => i.id) : (conf || [])
        const labels = { mcp: 'MCP', skills: '技能', plugins: '插件', agents: '执行代理' }
        body = h('div', { style: { marginTop: 14 } },
          h('button', {
            type: 'button', className: 'blk-btn',
            onClick: () => setGrantPage(null),
            style: { background: 'transparent', color: 'var(--dsw-alias-brand-primary, #3b82f6)', fontSize: 12.5, padding: 0 },
          }, '‹ 返回设置'),
          h('div', { style: { fontSize: 15, fontWeight: 650, color: T.fg, marginTop: 10 } },
            (grantPage.scope === 'owner' ? '所有者（你）'
              : grantPage.scope === 'others' ? '其他人'
              : ((data.contacts_reverse || {})[grantPage.scope] || grantPage.scope.slice(0, 16))) + ' · ' + labels[grantPage.key]),
          h('div', { style: { display: 'flex', gap: 6, marginTop: 8 } },
            ['mcp', 'skills', 'plugins', 'agents'].map((key) => h('button', {
              key,
              type: 'button',
              className: 'blk-btn',
              onClick: () => setGrantPage({ scope: grantPage.scope, key }),
              style: {
                padding: '4px 10px', borderRadius: 999, fontSize: 11.5,
                background: grantPage.key === key ? 'color-mix(in srgb, var(--dsw-alias-brand-primary, #3b82f6) 18%, transparent)' : T.sunken,
                color: grantPage.key === key ? 'var(--dsw-alias-brand-primary, #3b82f6)' : T.fg,
              },
            }, { mcp: 'MCP', skills: '技能', plugins: '插件', agents: '执行代理' }[key]))),
          h('div', { style: { fontSize: 11, color: T.dim, marginTop: 6 } },
            '已授权 ' + selected.length + ' / ' + items.length + ' 项，改动立即保存。'),
          h('div', { style: { marginTop: 10 } },
            h(Card, { style: { padding: '4px 14px' } },
              items.length
                ? items.map((item) => h('div', {
                  key: item.id,
                  className: 'blk-row',
                  style: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid ' + T.line },
                },
                h('div', { style: { flex: 1, minWidth: 0 } },
                  h('div', { style: { fontSize: 12.5, fontWeight: 550, color: T.fg } }, item.name),
                  h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 2, lineHeight: 1.5 } }, item.desc)),
                h(Switch, {
                  checked: selected.includes(item.id),
                  disabled: busy,
                  label: item.name,
                  onChange: (on) => {
                    const next = on ? [...selected, item.id] : selected.filter((x) => x !== item.id)
                    act('/grants', { scope: grantPage.scope, key: grantPage.key, value: next })
                  },
                })))
                : h(Empty, { text: '这个模块暂无可用项' }))))
      } else {
        const model = (data.default_model?.provider || '') + '/' + (data.default_model?.model || '')
        const ctx = data.context_enhancement || {}
        const ctxScene = (scene, label) => {
          const conf = ctx[scene] || { enabled: false, fields: [], guidance: '' }
          return h('div', { style: { paddingTop: 10, marginTop: 10, borderTop: '1px solid ' + T.line } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('span', { style: { fontSize: 12.5, color: T.fg, flex: 1 } }, label + '来源块'),
              h(Switch, { checked: !!conf.enabled, disabled: busy, label: label + '来源块', onChange: (v) => act('/context', { scene, enabled: v }) })),
            h('div', { style: { display: 'flex', gap: 12, marginTop: 6, flexWrap: 'wrap', fontSize: 11.5 } },
              [
                ['senderName', '谁说的：标注发言人，多人对话里避免张冠李戴'],
                ['conversationTitle', '在哪说：群名或会话名，给模型场景感'],
                ['chatId', '会话 ID：需要调用历史查询时定位到本聊天'],
                ['threadId', '话题 ID：同群多话题时区分上下文'],
              ].map(([f, hint]) => h('label', {
                key: f, title: hint,
                style: { display: 'flex', gap: 5, alignItems: 'center', color: conf.fields.includes(f) ? T.fg : T.dim, cursor: 'pointer' },
              },
              h('input', {
                type: 'checkbox', checked: conf.fields.includes(f), disabled: busy,
                style: { accentColor: 'var(--dsw-alias-brand-primary, #3b82f6)', width: 13, height: 13, cursor: 'pointer' },
                onChange: (e) => {
                  const next = e.target.checked ? [...conf.fields, f] : conf.fields.filter((x) => x !== f)
                  act('/context', { scene, fields: next })
                },
              }), f))),
            h('div', { style: { marginTop: 6, fontSize: 10.5, lineHeight: 1.6, color: T.dim } },
              '选中的字段会写入 <blake_source> 标签：senderName 发言人 · conversationTitle 会话名 · chatId 会话标识 · threadId 话题标识。只输出消息里真实存在的值。'),
            h('input', {
              defaultValue: conf.guidance || '', placeholder: '引导词（可选），例如：先看群历史再回答', disabled: busy,
              className: 'blk-input', style: { width: '100%', marginTop: 8, boxSizing: 'border-box' },
              onBlur: (e) => { if (e.target.value !== (conf.guidance || '')) act('/context', { scene, guidance: e.target.value }) },
            }))
        }

        body = h('div', { style: { display: 'grid', gap: 12, marginTop: 14 } },
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '助手名称'),
            h('div', { style: { display: 'flex', gap: 8, marginTop: 8 } },
              h('input', {
                value: nameDraft, maxLength: 24, className: 'blk-input', style: { flex: 1 },
                onChange: (e) => setNameDraft(e.target.value),
              }),
              h(Button, {
                disabled: busy || !nameDraft.trim() || nameDraft.trim() === (data.agent_name || ''),
                onClick: async () => {
                  await act('/name', { name: nameDraft.trim() })
                  const r = reloadPlugin(nameDraft.trim())
                  setNote(r === 'ok' ? '已保存并重载侧边栏标签' : '已保存，标签将在刷新后更新')
                },
              }, '保存并重载'))),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '默认模型'),
            h('select', {
              value: model, disabled: busy, className: 'blk-select', style: { width: '100%', marginTop: 8, boxSizing: 'border-box' },
              onChange: (e) => { const [p, m] = e.target.value.split('/'); act('/model', { provider: p, model: m }) },
            }, (data.model_options || []).map((o) => h('option', { key: o.provider + '/' + o.model, value: o.provider + '/' + o.model }, o.label || o.model)))),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '执行'),
            h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 9, flexWrap: 'wrap' } },
              h('span', { style: { fontSize: 11.5, color: T.dim } }, '超时'),
              h('input', {
                type: 'number', min: 30, max: 7200, value: timeoutDraft, className: 'blk-input', style: { width: 88 },
                onChange: (e) => setTimeoutDraft(e.target.value),
              }),
              h('span', { style: { fontSize: 11.5, color: T.dim } }, '秒'),
              h('span', { style: { fontSize: 11.5, color: T.dim, marginLeft: 6 } }, '回执表情'),
              h('input', { value: emojiDraft, maxLength: 24, className: 'blk-input', style: { width: 76 }, onChange: (e) => setEmojiDraft(e.target.value) }),
              h(Button, { disabled: busy, onClick: () => act('/runtime', { task_timeout: Number(timeoutDraft) || 900, reaction_emoji: emojiDraft || 'OK' }) }, '保存')),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 } },
              h('span', { style: { fontSize: 11.5, color: T.dim, flex: 1 } }, '任务运行中新消息'),
              h('select', {
                value: data.busy_mode || 'queue', disabled: busy, className: 'blk-select',
                onChange: (e) => act('/busy', { busy_mode: e.target.value }),
              }, h('option', { value: 'queue' }, '排队'), h('option', { value: 'steer' }, '并入补充指令')))),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '来源块'),
            ctxScene('group', '群聊'),
            ctxScene('p2p', '私聊')),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '行为约束'),
            (data.constraints || []).length
              ? h('div', { style: { marginTop: 6 } }, (data.constraints || []).map((c) => h('div', {
                key: c.id,
                style: { display: 'flex', gap: 8, alignItems: 'flex-start', padding: '6px 0', borderTop: '1px solid ' + T.line, fontSize: 12, lineHeight: 1.55, color: T.fg },
              },
              h('span', { style: { color: T.accent } }, '·'),
              h('span', { style: { flex: 1 } }, c.text),
              h('button', {
                type: 'button', className: 'blk-btn', title: '删除',
                disabled: busy, onClick: () => act('/constraints', { action: 'delete', id: c.id }),
                style: { background: 'transparent', color: 'var(--dsw-alias-state-error-primary, #c9453b)', fontSize: 15, lineHeight: 1, padding: '0 3px' },
              }, '×'))))
              : h(Empty, { text: '暂无约束' }),
            h('div', { style: { display: 'flex', gap: 8, marginTop: 8 } },
              h('input', {
                value: constraintDraft, placeholder: '新增一条约束', className: 'blk-input', style: { flex: 1 },
                onChange: (e) => setConstraintDraft(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === 'Enter' && constraintDraft.trim()) {
                    act('/constraints', { action: 'add', text: constraintDraft })
                    setConstraintDraft('')
                  }
                },
              }),
              h(Button, {
                disabled: busy || !constraintDraft.trim(),
                onClick: () => { act('/constraints', { action: 'add', text: constraintDraft }); setConstraintDraft('') },
              }, '添加'))),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '存储与清理'),
            h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 4 } }, '每天自动清理，超过天数的文件、聊天记录与旧任务会被删除。'),
            [['files_days', '附件文件'], ['history_days', '聊天记录'], ['tasks_days', '任务记录']].map(([field, label]) => {
              const ret = data.retention || {}
              return h('div', { key: field, style: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 } },
                h('span', { style: { fontSize: 11.5, color: T.dim, width: 62 } }, label),
                h('input', {
                  type: 'number', min: 1, max: 3650, defaultValue: ret[field], className: 'blk-input',
                  style: { width: 82 }, disabled: busy,
                  onBlur: (e) => {
                    const v = Math.max(1, Math.min(3650, Number(e.target.value) || ret[field]))
                    if (v !== ret[field]) act('/retention', { [field]: v })
                  },
                }),
                h('span', { style: { fontSize: 11, color: T.dim } }, '天'))
            })),
          h(Card, null,
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('span', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg, flex: 1 } }, '知识自动更新'),
              h(Switch, {
                checked: !!(data.knowledge || {}).enabled, disabled: busy, label: '知识自动更新',
                onChange: (v) => act('/knowledge', { enabled: v }),
              })),
            h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 4 } },
              '按间隔把最近的群聊与回答提炼成长期知识，写入 blake-knowledge/latest.md。'),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 9, flexWrap: 'wrap' } },
              h('span', { style: { fontSize: 11.5, color: T.dim } }, '间隔'),
              h('input', {
                type: 'number', min: 1, max: 720, defaultValue: (data.knowledge || {}).interval_hours, className: 'blk-input',
                style: { width: 68 }, disabled: busy,
                onBlur: (e) => {
                  const v = Math.max(1, Math.min(720, Number(e.target.value) || (data.knowledge || {}).interval_hours))
                  if (v !== (data.knowledge || {}).interval_hours) act('/knowledge', { interval_hours: v })
                },
              }),
              h('span', { style: { fontSize: 11.5, color: T.dim } }, '小时 · 回溯'),
              h('input', {
                type: 'number', min: 1, max: 90, defaultValue: (data.knowledge || {}).window_days, className: 'blk-input',
                style: { width: 60 }, disabled: busy,
                onBlur: (e) => {
                  const v = Math.max(1, Math.min(90, Number(e.target.value) || (data.knowledge || {}).window_days))
                  if (v !== (data.knowledge || {}).window_days) act('/knowledge', { window_days: v })
                },
              }),
              h('span', { style: { fontSize: 11.5, color: T.dim } }, '天'),
              h(Button, {
                size: 'sm', kind: 'tinted', disabled: busy,
                onClick: async () => {
                  await act('/knowledge/refresh', {})
                  setNote('已开始提炼知识，完成后写入 blake-knowledge/latest.md')
                },
              }, '立即更新')),
            h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 6 } },
              '上次更新：' + (((data.knowledge || {}).last_run || '—').slice(0, 16).replace('T', ' ')))),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '授权'),
            h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 4 } },
              '按身份限制可用能力，逐项勾选；点开每个模块查看列表与说明。'),
            ['owner', 'others'].map((scope) => h('div', {
              key: scope,
              style: { marginTop: 10, paddingTop: 10, borderTop: '1px solid ' + T.line },
            },
            h('div', { style: { fontSize: 11.5, fontWeight: 600, color: T.fg, marginBottom: 6 } },
              scope === 'owner' ? '所有者（你）' : '其他人'),
            [['mcp', 'MCP'], ['skills', '技能'], ['plugins', '插件'], ['agents', '执行代理']].map(([key, label]) => {
              const conf = ((data.grants || {})[scope] || {})[key]
              const total = ((data.grant_catalog || {})[key] || []).length
              const text = conf === '*' ? '全部 ' + total + ' 项' : (conf || []).length + ' / ' + total + ' 项'
              return h('button', {
                key,
                type: 'button',
                className: 'blk-btn',
                disabled: busy,
                onClick: () => setGrantPage({ scope, key }),
                style: {
                  width: '100%', display: 'flex', alignItems: 'center', gap: 8, marginTop: 6,
                  padding: '8px 10px', borderRadius: 9, textAlign: 'left',
                  background: T.sunken, color: T.fg, fontSize: 12,
                },
              },
              h('span', { style: { flex: 1, fontWeight: 500 } }, label),
              h('span', { style: { fontSize: 11, color: T.dim } }, text),
              h('span', { style: { fontSize: 13, color: T.dim } }, '›'))
            })))),
            sendersBlock(data, busy, act, setGrantPage, setNote),
          h(Card, null,
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('span', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg, flex: 1 } }, '跟随回复'),
              h(Switch, {
                checked: !!(data.followup || {}).enabled, disabled: busy, label: '跟随回复',
                onChange: (v) => act('/followup', { enabled: v }),
              })),
            h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 4 } },
              'Blake 发言后，即使别人没有 @ 它，也会继续留意接下来的回复并作答。'),
            h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 9, flexWrap: 'wrap' } },
              h('span', { style: { fontSize: 11.5, color: T.dim } }, '私聊'),
              h('input', {
                type: 'number', min: 0, max: 20, defaultValue: (data.followup || {}).p2p, className: 'blk-input',
                style: { width: 58 }, disabled: busy,
                onBlur: (e) => act('/followup', { p2p: Number(e.target.value) || 0 }),
              }),
              h('span', { style: { fontSize: 11.5, color: T.dim } }, '条 · 群聊'),
              h('input', {
                type: 'number', min: 0, max: 20, defaultValue: (data.followup || {}).group, className: 'blk-input',
                style: { width: 58 }, disabled: busy,
                onBlur: (e) => act('/followup', { group: Number(e.target.value) || 0 }),
              }),
              h('span', { style: { fontSize: 11.5, color: T.dim } }, '条 · 窗口'),
              h('input', {
                type: 'number', min: 1, max: 240, defaultValue: (data.followup || {}).window_minutes, className: 'blk-input',
                style: { width: 62 }, disabled: busy,
                onBlur: (e) => act('/followup', { window_minutes: Number(e.target.value) || 10 }),
              }),
              h('span', { style: { fontSize: 11.5, color: T.dim } }, '分钟')),
            h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 6 } },
              '每次发言都会重新计数；0 表示关闭该场景。'),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, paddingTop: 10, borderTop: '1px solid ' + T.line } },
              h('span', { style: { fontSize: 11.5, color: T.fg, flex: 1 } }, '群聊回复时 @ 提问者'),
              h(Switch, {
                checked: data.group_mention_asker !== false, disabled: busy, label: '群聊回复时 @ 提问者',
                onChange: (v) => act('/mention', { group_mention_asker: v }),
              }))),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '机器人'),
            h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 4 } }, '同一飞书应用下的逻辑机器人：可各自带模型与人格，按会话分配。'),
            (data.bots || []).map((b) => h('div', { key: b.id, style: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderTop: '1px solid ' + T.line, fontSize: 12 } },
              h('span', { style: { color: T.fg, flex: 1 } }, (b.name || b.id) + (b.model ? ' · ' + b.model : '')),
              h(Badge, null, b.id),
              b.id === 'default' ? null : h('button', {
                type: 'button', className: 'blk-btn', disabled: busy,
                onClick: () => act('/bots', { action: 'delete', id: b.id }),
                style: { background: 'transparent', color: 'var(--dsw-alias-state-error-primary, #c9453b)', fontSize: 14, padding: '0 3px' },
              }, '×'))),
            h('div', { style: { display: 'flex', gap: 6, marginTop: 8 } },
              h('input', { placeholder: 'id', className: 'blk-input', style: { width: 84 }, id: 'blk-bot-id' }),
              h('input', { placeholder: '名称', className: 'blk-input', style: { flex: 1 }, id: 'blk-bot-name' }),
              h(Button, {
                size: 'sm', disabled: busy,
                onClick: () => {
                  const id = (document.getElementById('blk-bot-id') || {}).value || ''
                  const name = (document.getElementById('blk-bot-name') || {}).value || ''
                  if (id.trim()) act('/bots', { action: 'add', id: id.trim(), name: name.trim() || id.trim() })
                },
              }, '添加'))),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, 'Preset 工作区'),
            h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 4 } }, '每个 preset 对应 personal/blake-supervisor/workspaces/<id>，任务会以 --add-dir 暴露该目录。'),
            (data.presets || []).map((p) => h('div', { key: p.id, style: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderTop: '1px solid ' + T.line, fontSize: 12 } },
              h('span', { style: { color: T.fg, flex: 1 } }, p.name || p.id),
              h(Badge, null, p.dir || p.id),
              p.id === 'default' ? null : h('button', {
                type: 'button', className: 'blk-btn', disabled: busy,
                onClick: () => act('/presets', { action: 'delete', id: p.id }),
                style: { background: 'transparent', color: 'var(--dsw-alias-state-error-primary, #c9453b)', fontSize: 14, padding: '0 3px' },
              }, '×'))),
            h('div', { style: { display: 'flex', gap: 6, marginTop: 8 } },
              h('input', { placeholder: 'preset id', className: 'blk-input', style: { width: 110 }, id: 'blk-preset-id' }),
              h('input', { placeholder: '名称', className: 'blk-input', style: { flex: 1 }, id: 'blk-preset-name' }),
              h(Button, {
                size: 'sm', disabled: busy,
                onClick: () => {
                  const id = (document.getElementById('blk-preset-id') || {}).value || ''
                  const name = (document.getElementById('blk-preset-name') || {}).value || ''
                  if (id.trim()) act('/presets', { action: 'add', id: id.trim(), name: name.trim() || id.trim() })
                },
              }, '添加'))),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '主动投递目标'),
            h('div', { style: { fontSize: 10.5, color: T.dim, marginTop: 4 } }, '保存 botId 式的稳定目标后，外部脚本可用 POST /send 或 deliver.py 主动发消息。'),
            Object.entries(data.deliveries || {}).map(([alias, item]) => h('div', { key: alias, style: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderTop: '1px solid ' + T.line, fontSize: 12 } },
              h('span', { style: { color: T.fg, flex: 1 } }, alias),
              h('span', { style: { fontSize: 10.5, color: T.dim } }, item.chat_id),
              h(Button, {
                size: 'sm', kind: 'tinted', disabled: busy,
                onClick: () => act('/send', { target: alias, text: '来自 Blake 面板的投递测试。' }),
              }, '测试'),
              h('button', {
                type: 'button', className: 'blk-btn', disabled: busy,
                onClick: () => act('/deliveries', { action: 'delete', alias }),
                style: { background: 'transparent', color: 'var(--dsw-alias-state-error-primary, #c9453b)', fontSize: 14, padding: '0 3px' },
              }, '×'))),
            h('div', { style: { display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' } },
              h('input', { placeholder: '别名', className: 'blk-input', style: { width: 84 }, id: 'blk-del-alias' }),
              h('select', {
                className: 'blk-select', style: { flex: 1 }, id: 'blk-del-chat',
              }, (data.chats || []).map((c) => h('option', { key: c.chat_id, value: c.chat_id }, c.name || c.chat_id))),
              h(Button, {
                size: 'sm', disabled: busy,
                onClick: () => {
                  const alias = (document.getElementById('blk-del-alias') || {}).value || ''
                  const chat = (document.getElementById('blk-del-chat') || {}).value || ''
                  if (alias.trim() && chat) act('/deliveries', { action: 'add', alias: alias.trim(), chat_id: chat })
                },
              }, '添加'))),
          h(Card, null,
            h('div', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, '命令'),
            h('div', { style: { fontSize: 11.5, color: T.dim, marginTop: 6, lineHeight: 1.9 } },
              (data.commands || []).join('   '))),
          h(Card, null,
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('span', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg, flex: 1 } }, '服务'),
              h(Badge, { tone: data.service === 'running' ? 'ok' : 'warn' }, data.service === 'running' ? '运行中' : '已停止')),
            h('div', { style: { fontSize: 11, color: T.dim, marginTop: 4 } }, '面板 127.0.0.1:8791 · pid ' + (data.pid || '-')),
            h('div', { style: { display: 'flex', gap: 8, marginTop: 9 } },
              h(Button, { disabled: busy || data.service === 'running', onClick: () => act('/service', { action: 'start' }) }, '启动'),
              h(Button, { kind: 'ghost', disabled: busy || data.service !== 'running', onClick: () => act('/service', { action: 'stop' }) }, '停止'))),
          note && h('div', { style: { fontSize: 11.5, color: T.dim } }, note))
      }

      const modal = showAll ? h(Modal, {
        title: '全部任务', subtitle: (data.tasks || []).length + ' 条 · 按聊天分组', onClose: () => setShowAll(false),
      }, [...groups.values()].map((g) => h('div', { key: g.key, style: { marginBottom: 14 } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 } },
          h('span', { style: { fontSize: 12.5, fontWeight: 600, color: T.fg } }, g.name),
          h(Badge, null, g.items.length + ' 条')),
        g.items.map((t) => h(TaskRow, {
          key: t.message_id, task: t, busy, onStop: (chatId) => act('/stop', { chat_id: chatId }),
        })))))
        : null

      return h('div', {
        className: 'blk-root blk-scroll',
        style: { height: '100%', boxSizing: 'border-box', overflow: 'auto', padding: '18px 20px 26px', color: T.fg, background: 'transparent' },
      },
      h('style', null, CSS),
      header, tabs,
      err && h('div', { style: { marginTop: 12, fontSize: 12.5, lineHeight: 1.6, color: T.bad } }, err),
      body, modal)
    }

    function reloadPlugin(nextLabel) {
      if (!sidebar.ctx || !sidebar.register) return 'noop'
      try {
        if (sidebar.dispose) sidebar.dispose()
        sidebar.dispose = sidebar.register((nextLabel || '飞书助手').trim() || '飞书助手')
        sidebar.label = (nextLabel || '飞书助手').trim() || '飞书助手'
        return 'ok'
      } catch (e) {
        return 'error'
      }
    }

    function SidebarIcon() {
      return h('span', { style: { display: 'grid', placeItems: 'center' } }, h(Robot, { size: 18 }))
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        sidebar.ctx = ctx
        ctx.slots.inject('sidebar', () => {
          const register = (label) => ctx.slots.register({
            name: 'sidebar.panellist', id: 'feishu-agent', order: 35, label,
          }, SidebarIcon)
          sidebar.register = register
          sidebar.dispose = (() => {
            const current = register(sidebar.label)
            return () => { try { current() } catch (e) {} }
          })()
          return () => {
            const dispose = sidebar.dispose
            sidebar.register = null
            sidebar.dispose = null
            if (dispose) dispose()
          }
        })
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: 'feishu-agent',
        }, () => h(Panel, {})))
        ctx.effect(() => {
          const ensure = () => {
            try {
              const entries = ctx.slots.entriesOfSlot('sidebar.panellist') || []
              const present = entries.some((e) => (e.options && e.options.id) === 'feishu-agent')
              if (!present && sidebar.register) sidebar.dispose = sidebar.register(sidebar.label)
            } catch (e) {}
          }
          const t = setInterval(ensure, 5000)
          return () => clearInterval(t)
        }, 'blake: sidebar watchdog')
      },
    }
  },
})
