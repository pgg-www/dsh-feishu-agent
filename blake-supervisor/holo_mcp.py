"""Read-only MCP adapter that runs Holo SQL through the signed-in HoloWeb tab.

The actual query is executed by holo-sql.mjs over Chrome DevTools Protocol, so
this server never handles credentials: the browser session authenticates.
"""
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
RUNNER = HERE / 'holo-sql.mjs'

TOOLS = [
    {
        'name': 'holo_query',
        'description': '在 HoloWeb（Hologres）执行只读 SQL 并返回结果行。仅支持 SELECT/WITH/SHOW/EXPLAIN。',
        'inputSchema': {
            'type': 'object',
            'properties': {
                'sql': {'type': 'string', 'description': '单条只读 SQL'},
                'timeout': {'type': 'integer', 'minimum': 5, 'maximum': 600, 'description': '超时秒数，默认 120'},
            },
            'required': ['sql'],
            'additionalProperties': False,
        },
    },
    {
        'name': 'holo_status',
        'description': '检查 HoloWeb 取数通道是否可用（浏览器标签、连接列表）。',
        'inputSchema': {'type': 'object', 'properties': {}, 'additionalProperties': False},
    },
]

STATUS_JS = r"""
(async () => {
  const auth = {'Accept':'application/json','x-requested-with':'XMLHttpRequest',
    'x-xsrf-token': (document.cookie.match(/(?:^|; )XSRF_TOKEN=([^;]*)/)||[])[1]||''};
  const res = await fetch('/rest/v0/connection/list', {credentials:'include', headers:auth});
  const data = await res.json().catch(() => null);
  const rows = Array.isArray(data?.data) ? data.data : [];
  return {ok: res.ok, connections: rows.map(r => ({connId: r.connId, name: r.name, db: r.initDbName}))};
})()
"""


def _cdp_eval(expression, timeout=30):
    script = (
        'const port=process.env.HOLO_CDP_PORT||9780;'
        'const list=await fetch(`http://127.0.0.1:${port}/json/list`).then(r=>r.json());'
        'const page=list.find(t=>t.type==="page"&&/holoweb/i.test(t.url||""));'
        'if(!page){console.log(JSON.stringify({ok:false,error:"HoloWeb 页面未打开"}));process.exit(0)}'
        'const ws=new WebSocket(page.webSocketDebuggerUrl);let id=0;const pending=new Map();'
        'ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);const p=m.id&&pending.get(m.id);'
        'if(!p)return;pending.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result)});'
        'await new Promise((r,j)=>{ws.addEventListener("open",r,{once:true});ws.addEventListener("error",j,{once:true})});'
        'const send=(method,params={})=>new Promise((resolve,reject)=>{const i=++id;pending.set(i,{resolve,reject});'
        'ws.send(JSON.stringify({id:i,method,params}))});'
        'const out=await send("Runtime.evaluate",{expression:' + json.dumps(expression) + ',returnByValue:true,awaitPromise:true});'
        'console.log(JSON.stringify(out.result?.value ?? {ok:false,error:"empty"}));ws.close();'
    )
    proc = subprocess.run(['node', '--input-type=module', '-e', script], text=True,
                          capture_output=True, timeout=timeout)
    if proc.returncode != 0:
        raise RuntimeError((proc.stderr or 'holo cdp failed')[-300:])
    return json.loads((proc.stdout or '{}').strip() or '{}')


def invoke(name, args):
    if name == 'holo_status':
        return _cdp_eval(STATUS_JS)
    if name != 'holo_query':
        raise ValueError('无效工具')
    sql = (args or {}).get('sql') or ''
    if not sql.strip():
        raise ValueError('sql 不能为空')
    timeout = int((args or {}).get('timeout') or 120)
    proc = subprocess.run(['node', str(RUNNER), '--sql', sql, '--timeout', str(timeout)],
                          text=True, capture_output=True, timeout=timeout + 90)
    text = (proc.stdout or '').strip()
    if not text:
        raise RuntimeError((proc.stderr or 'holo-sql 无输出')[-300:])
    result = json.loads(text)
    if not result.get('ok'):
        raise RuntimeError(str(result.get('error'))[:400])
    return result


def reply(req):
    method, params = req.get('method'), req.get('params', {})
    if 'id' not in req:
        return
    out = {'jsonrpc': '2.0', 'id': req['id']}
    if method == 'initialize':
        versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
        wanted = params.get('protocolVersion')
        out['result'] = {
            'protocolVersion': wanted if wanted in versions else versions[0],
            'capabilities': {'tools': {}},
            'serverInfo': {'name': 'holo_sql', 'version': '1.0.0'},
        }
    elif method == 'tools/list':
        out['result'] = {'tools': TOOLS}
    elif method == 'ping':
        out['result'] = {}
    elif method == 'tools/call':
        try:
            payload = invoke(params.get('name'), params.get('arguments') or {})
            out['result'] = {'content': [{'type': 'text', 'text': json.dumps(payload, ensure_ascii=False)}]}
        except (OSError, ValueError, RuntimeError, KeyError, TypeError) as exc:
            out['result'] = {'isError': True,
                             'content': [{'type': 'text', 'text': 'Holo 查询失败：' + str(exc)[:300]}]}
    else:
        out['error'] = {'code': -32601, 'message': 'method not found'}
    sys.stdout.write(json.dumps(out, ensure_ascii=False) + '\n')
    sys.stdout.flush()


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except json.JSONDecodeError:
            continue
        if req.get('method') == 'tools/call':
            try:
                reply(req)
            except Exception as exc:  # keep the server alive
                sys.stdout.write(json.dumps({'jsonrpc': '2.0', 'id': req.get('id'),
                                             'error': {'code': -32000, 'message': str(exc)[:200]}}) + '\n')
                sys.stdout.flush()
            continue
        if 'id' in req:
            reply(req)


if __name__ == '__main__':
    main()
