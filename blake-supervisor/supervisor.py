#!/usr/bin/env python3
"""Safe Blake/Lark supervisor skeleton.

Default mode is dry-run: it may read config/state and emit commands, but never sends.
The live event loop is intentionally not started by importing this module.
"""
from __future__ import annotations
import argparse, hashlib, json, os, subprocess, sys, time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CONFIG = ROOT / 'blake-supervisor' / 'config.json'

def load_json(path: Path, default):
    if not path.exists(): return default
    with path.open(encoding='utf-8') as f: return json.load(f)

def save_json(path: Path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + '.tmp')
    with tmp.open('w', encoding='utf-8') as f: json.dump(value, f, ensure_ascii=False, indent=2)
    tmp.replace(path)

def load_config(path=DEFAULT_CONFIG):
    return load_json(path, {})

def load_state(config):
    return load_json(ROOT / config.get('state_path', 'personal/blake-supervisor/state.json'), {'seen_messages': {}, 'docs': {}, 'edited_since': ''})

def message_is_target(event, bot_open_id=None):
    if event.get('sender_type') != 'user': return False
    if bot_open_id and event.get('sender_id') == bot_open_id: return False
    if event.get('chat_type') == 'p2p': return True
    mentions = event.get('mentions') or []
    return any((m.get('id') == bot_open_id or (not bot_open_id and m.get('name') == 'Blake')) for m in mentions)

def chat_rule(config, chat_id):
    return (config.get('chats') or {}).get(chat_id)

def decision_like(event):
    text = str(event.get('content') or '').lower()
    terms = ('决定', '确认上线', '排期', '承诺', '价格', '指标', '上线', '发布', '同意', '批准', '是否可以直接')
    return any(term in text for term in terms)

def clean_content(event):
    text = str(event.get('content') or '')
    for token in ('@_user_1', '@_user_2', '@_user_3', '@_user_4', '@_user_5'):
        text = text.replace(token, '')
    return ' '.join(text.split())

def ensure_chat(config, event):
    """Auto-enroll a group when Blake is @-mentioned; returns True when config changed."""
    if not config.get('auto_enroll_groups', True):
        return False
    if event.get('chat_type') != 'group':
        return False
    chat_id = event.get('chat_id')
    if not chat_id:
        return False
    chats = config.setdefault('chats', {})
    if chat_id in chats:
        return False
    chats[chat_id] = {
        'name': (event.get('chat_name') or chat_id),
        'chat_type': 'group',
        'enabled': True,
        'auto_send': True,
        'trigger_mode': 'every_mention',
        'auto_enrolled_at': iso_now(),
    }
    return True

def classify(event, config, bot_open_id=None):
    if not message_is_target(event, bot_open_id): return {'action': 'ignore', 'reason': 'not-target'}
    chat_id = event.get('chat_id')
    rule = chat_rule(config, chat_id)
    if not rule or not rule.get('enabled', False): return {'action': 'record', 'reason': 'not-whitelisted', 'chat_id': chat_id}
    if decision_like(event) and config.get('decision_review_required', True):
        return {'action': 'draft', 'reason': 'decision-review-required', 'chat_id': chat_id}
    if not config.get('global_auto_send', False) or not rule.get('auto_send', False):
        return {'action': 'draft', 'reason': 'chat-auto-reply-off', 'chat_id': chat_id}
    if rule.get('trigger_mode', 'manual_review_only') == 'manual_review_only':
        return {'action': 'draft', 'reason': 'manual-review', 'chat_id': chat_id}
    return {'action': 'auto-send-candidate', 'reason': 'rule-match', 'chat_id': chat_id}

def dedupe_key(event):
    return event.get('message_id') or hashlib.sha256(json.dumps(event, sort_keys=True).encode()).hexdigest()

def consume_command(as_identity='bot'):
    return ['lark-cli', 'event', 'consume', 'im.message.receive_v1', '--as', as_identity]

def check_event(path, config, bot_open_id=None):
    event = json.load(sys.stdin) if str(path) == '-' else load_json(Path(path), {})
    return {'key': dedupe_key(event), 'decision': classify(event, config, bot_open_id), 'safe_send': False}

def iso_now():
    return datetime.now(timezone.utc).isoformat()

def audit_path(config):
    return ROOT / config.get('audit_path', 'personal/blake-supervisor/audit.jsonl')

def audit(config, record):
    path = audit_path(config)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('a', encoding='utf-8') as f:
        f.write(json.dumps({'at': iso_now(), **record}, ensure_ascii=False) + '\\n')

def normalize_event(event):
    if isinstance(event.get('event'), dict):
        merged = dict(event.get('event'))
        merged.update({k: v for k, v in event.items() if k not in ('event', 'header', 'schema')})
        return merged
    return event

def process_event(event, config, state, bot_open_id=None, dry_run=True):
    event = normalize_event(event)
    key = dedupe_key(event)
    if key in state.setdefault('seen_messages', {}):
        return {'action': 'duplicate', 'key': key}
    config_changed = ensure_chat(config, event)
    decision = classify(event, config, bot_open_id)
    state['seen_messages'][key] = {'at': iso_now(), 'chat_id': event.get('chat_id')}
    conversations = state.setdefault('conversations', {})
    cid = event.get('chat_id') or 'unknown'
    previous = conversations.get(cid, {'id': cid, 'chatId': cid, 'messageCount': 0})
    conversations[cid] = {**previous, 'lastTriggeredAt': iso_now(), 'lastMessageId': key,
                           'messageCount': previous.get('messageCount', 0) + 1,
                           'status': 'waiting-review' if decision.get('action') == 'draft' else decision.get('action')}
    audit(config, {'kind': 'message', 'key': key, 'chat_id': cid, 'decision': decision, 'dry_run': dry_run})
    result = {'key': key, 'decision': decision, 'conversation': conversations[cid], 'safe_send': False}
    if config_changed:
        result['config_changed'] = True
    return result

def task_for_event(event, config, state, decision):
    event = normalize_event(event)
    chat_id = event.get('chat_id') or 'unknown'
    message_id = dedupe_key(event)
    sessions = state.setdefault('chat_sessions', {})
    session_id = sessions.get(chat_id, {}).get('session_id')
    if not session_id:
        session_id = f'blake-chat-{hashlib.sha256(chat_id.encode()).hexdigest()[:16]}'
        sessions[chat_id] = {'session_id': session_id, 'created_at': iso_now()}
    tasks = state.setdefault('tasks', {})
    task = {'message_id': message_id, 'chat_id': chat_id, 'session_id': session_id,
            'status': 'waiting-review' if decision.get('action') == 'draft' else 'remote-unavailable',
            'execution': {'adapter': 'dsh-session-controller', 'status': 'not-connected', 'reason': 'supervisor has no DSH Remote Gateway transport'},
            'prompt': event.get('content', ''), 'created_at': iso_now()}
    tasks[message_id] = task
    return task

def state_for_ui(config):
    state = load_state(config)
    return {'config': config, 'conversations': list(state.get('conversations', {}).values()),
            'chat_sessions': state.get('chat_sessions', {}), 'tasks': list(state.get('tasks', {}).values()),
            'seenCount': len(state.get('seen_messages', {}))}

def scan_docs(config, state, dry_run=True):
    """Run a bounded owner search; never advances the cursor on failure."""
    since = state.get('edited_since') or config.get('docs', {}).get('edited_since') or '1m'
    cmd = ['lark-cli', 'drive', '+search', '--as', 'user', '--query', '', '--mine', '--edited-since', since, '--sort', 'edit_time', '--page-size', '20']
    if dry_run:
        return {'command': cmd, 'dry_run': True, 'advanced': False}
    result = subprocess.run(cmd, cwd=ROOT, text=True, capture_output=True, check=False)
    if result.returncode != 0:
        audit(config, {'kind': 'docs', 'status': 'error', 'stderr': result.stderr[-1000:]})
        return {'status': 'error', 'advanced': False}
    payload = json.loads(result.stdout)
    rows = payload.get('data', {}).get('results', [])
    for row in rows:
        meta = row.get('result_meta', {})
        token = meta.get('token') or meta.get('url')
        if token:
            state.setdefault('docs', {})[token] = {'title': row.get('title_highlighted', ''), 'updated': meta.get('update_time_iso')}
    state['edited_since'] = iso_now()
    audit(config, {'kind': 'docs', 'status': 'ok', 'count': len(rows), 'advanced': True})
    return {'status': 'ok', 'count': len(rows), 'advanced': True}

def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument('--config', type=Path, default=DEFAULT_CONFIG)
    p.add_argument('--check-event', type=Path)
    p.add_argument('--process-event', type=Path)
    p.add_argument('--scan-docs', action='store_true')
    p.add_argument('--write-state', action='store_true')
    p.add_argument('--bot-open-id', default=None)
    p.add_argument('--ui-state', action='store_true')
    args = p.parse_args(argv)
    cfg = load_config(args.config)
    state = load_state(cfg)
    if args.check_event:
        print(json.dumps(check_event(args.check_event, cfg, args.bot_open_id), ensure_ascii=False, indent=2)); return 0
    if args.process_event:
        event = json.load(sys.stdin) if str(args.process_event) == '-' else load_json(args.process_event, {})
        result = process_event(event, cfg, state, args.bot_open_id, dry_run=not args.write_state)
        if result.get('config_changed'):
            save_json(args.config, cfg)
        task_for_event(event, cfg, state, result.get('decision', {}))
        if args.write_state: save_json(ROOT / cfg.get('state_path', 'personal/blake-supervisor/state.json'), state)
        print(json.dumps(result, ensure_ascii=False, indent=2)); return 0
    if args.scan_docs:
        result = scan_docs(cfg, state, dry_run=not args.write_state)
        if args.write_state and result.get('advanced'): save_json(ROOT / cfg.get('state_path', 'personal/blake-supervisor/state.json'), state)
        print(json.dumps(result, ensure_ascii=False, indent=2)); return 0
    if args.ui_state:
        print(json.dumps(state_for_ui(cfg), ensure_ascii=False, indent=2)); return 0
    if args.print_consume_command:
        print(json.dumps(consume_command(), ensure_ascii=False)); return 0
    print('Blake supervisor is a safe skeleton; no listener or sender starts without an explicit runner.')
    return 0

if __name__ == '__main__': sys.exit(main())
