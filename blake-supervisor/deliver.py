#!/usr/bin/env python3
"""Proactive delivery CLI for Blake.

    python3 deliver.py targets
    python3 deliver.py send --to 测试单聊 --text "今晚 8 点复盘"
    python3 deliver.py send --to oc_xxx --text "$(cat report.md)" --file report.md
"""
from __future__ import annotations
import argparse
import json
import sys
import urllib.request
from pathlib import Path

PANEL = 'http://127.0.0.1:8791'


def call(path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(PANEL + path, data=data, method='POST' if data else 'GET',
                                 headers={'Content-Type': 'application/json', 'X-Blake-Panel': '1'})
    with urllib.request.urlopen(req, timeout=30) as res:
        return json.loads(res.read().decode())


def main(argv=None):
    parser = argparse.ArgumentParser(description='Blake 主动投递')
    sub = parser.add_subparsers(dest='cmd', required=True)
    sub.add_parser('targets')
    send = sub.add_parser('send')
    send.add_argument('--to', required=True, help='投递目标别名或 chat_id')
    send.add_argument('--text', default='')
    send.add_argument('--file', help='把文件路径作为附件行附在消息里')
    args = parser.parse_args(argv)

    if args.cmd == 'targets':
        data = call('/status')
        print(json.dumps({'targets': data.get('deliveries') or {}}, ensure_ascii=False, indent=2))
        return 0

    text = args.text or ''
    if args.file:
        path = Path(args.file).expanduser().resolve()
        if not path.exists():
            print(json.dumps({'ok': False, 'error': f'文件不存在：{path}'}, ensure_ascii=False))
            return 1
        text = f"{text}\nBL4KE_SEND_FILE: {path}".strip()
    if not text.strip():
        print(json.dumps({'ok': False, 'error': 'text 或 file 至少给一个'}, ensure_ascii=False))
        return 1
    result = call('/send', {'target': args.to, 'text': text})
    print(json.dumps(result.get('send_result') or result, ensure_ascii=False, indent=2))
    return 0 if (result.get('send_result') or {}).get('ok') else 1


if __name__ == '__main__':
    sys.exit(main())
