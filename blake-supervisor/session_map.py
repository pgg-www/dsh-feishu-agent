#!/usr/bin/env python3
"""Read-only reverse lookup: DSH session -> IM conversation.

    python3 session_map.py describe --session session-xxx
    python3 session_map.py list [--chat oc_xxx]
"""
from __future__ import annotations
import argparse
import json
import sys
from pathlib import Path

DIR = Path(__file__).resolve().parent
STATE = DIR / 'state.json'


def load():
    try:
        return json.loads(STATE.read_text(encoding='utf-8'))
    except (OSError, json.JSONDecodeError):
        return {}


def describe(session_id):
    if not session_id:
        return None
    return (load().get('session_index') or {}).get(session_id)


def listing(chat_id=None):
    items = list((load().get('session_index') or {}).values())
    if chat_id:
        items = [i for i in items if i.get('chat_id') == chat_id]
    return sorted(items, key=lambda i: i.get('bound_at') or '', reverse=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description='会话 → 对话反查')
    sub = parser.add_subparsers(dest='cmd', required=True)
    d = sub.add_parser('describe')
    d.add_argument('--session', required=True)
    l = sub.add_parser('list')
    l.add_argument('--chat')
    args = parser.parse_args(argv)
    if args.cmd == 'describe':
        print(json.dumps({'ok': True, 'conversation': describe(args.session)}, ensure_ascii=False, indent=2))
    else:
        print(json.dumps({'ok': True, 'conversations': listing(args.chat)}, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())
