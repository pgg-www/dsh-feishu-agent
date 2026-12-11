#!/usr/bin/env python3
"""Rolling chat history for Blake.

Every message the bot actually receives is stored locally (no model call), so
an @-mention can query "上周谁说过预算" instead of relying on the last N
messages. Records are per chat, shared across sessions, and pruned by retention.

CLI (used by the agent through bash):

    python3 history.py search --chat oc_xxx [--since 7d] [--until ...] [--keyword 预算] [--limit 50]
    python3 history.py files  --chat oc_xxx [--since 7d] [--limit 50]
    python3 history.py stats  --chat oc_xxx
"""
from __future__ import annotations
import argparse
import json
import re
import sqlite3
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

DIR = Path(__file__).resolve().parent
DB = Path(__import__('os').environ.get('BLAKE_HISTORY_DB', DIR / 'history.sqlite3'))
RETENTION_DAYS = int(__import__('os').environ.get('BLAKE_HISTORY_DAYS', '14'))

SCHEMA = """
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id TEXT NOT NULL,
  chat_name TEXT,
  chat_type TEXT,
  message_id TEXT,
  sender_id TEXT,
  sender_name TEXT,
  sent_at TEXT,
  msg_type TEXT,
  text TEXT,
  thread_id TEXT,
  attachments TEXT,
  ingested_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_mid ON messages(message_id);
CREATE INDEX IF NOT EXISTS idx_messages_chat_time ON messages(chat_id, sent_at);
"""


def connect():
    conn = sqlite3.connect(DB, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn


def iso(ts_ms=None):
    if ts_ms:
        try:
            return datetime.fromtimestamp(int(ts_ms) / 1000, timezone.utc).isoformat()
        except (TypeError, ValueError):
            pass
    return datetime.now(timezone.utc).isoformat()


def record(chat_id, chat_name, chat_type, message_id, sender_id, sender_name,
           sent_at, msg_type, text, thread_id=None, attachments=None):
    """Insert one received message; identical message ids are ignored."""
    if not chat_id or not message_id:
        return False
    conn = connect()
    try:
        cur = conn.execute(
            """INSERT OR IGNORE INTO messages
               (chat_id, chat_name, chat_type, message_id, sender_id, sender_name,
                sent_at, msg_type, text, thread_id, attachments, ingested_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
            (chat_id, chat_name, chat_type, message_id, sender_id, sender_name, sent_at,
             msg_type, (text or '')[:4000], thread_id,
             json.dumps(attachments or [], ensure_ascii=False), iso()))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def prune(days=None):
    days = days or RETENTION_DAYS
    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    conn = connect()
    try:
        removed = conn.execute('DELETE FROM messages WHERE sent_at < ?', (cutoff,)).rowcount
        conn.commit()
        return removed
    finally:
        conn.close()


def _window(since):
    if not since:
        return None
    match = re.fullmatch(r'(\d+)([dhm])', str(since).strip())
    if match:
        value, unit = int(match.group(1)), match.group(2)
        delta = {'d': timedelta(days=value), 'h': timedelta(hours=value),
                 'm': timedelta(minutes=value)}[unit]
        return (datetime.now(timezone.utc) - delta).isoformat()
    return str(since)


def search(chat_id, since=None, until=None, keyword=None, limit=50):
    sql = 'SELECT sent_at, sender_name, text, message_id, msg_type, attachments FROM messages WHERE chat_id = ?'
    args = [chat_id]
    start = _window(since)
    if start:
        sql += ' AND sent_at >= ?'
        args.append(start)
    if until:
        sql += ' AND sent_at <= ?'
        args.append(str(until))
    if keyword:
        sql += ' AND text LIKE ?'
        args.append(f'%{keyword}%')
    sql += ' ORDER BY sent_at DESC LIMIT ?'
    args.append(max(1, min(200, int(limit))))
    conn = connect()
    try:
        rows = [dict(r) for r in conn.execute(sql, args)]
    finally:
        conn.close()
    for row in rows:
        try:
            row['attachments'] = json.loads(row.get('attachments') or '[]')
        except json.JSONDecodeError:
            row['attachments'] = []
    return rows


def files(chat_id, since=None, limit=50):
    rows = search(chat_id, since=since, limit=200)
    out = []
    for row in rows:
        for item in row.get('attachments') or []:
            out.append({'sent_at': row['sent_at'], 'sender': row['sender_name'],
                        'name': item.get('name'), 'path': item.get('path'),
                        'kind': item.get('kind')})
    return out[:limit]


def stats(chat_id):
    conn = connect()
    try:
        row = conn.execute(
            """SELECT COUNT(*) AS n, MIN(sent_at) AS first_at, MAX(sent_at) AS last_at
               FROM messages WHERE chat_id = ?""", (chat_id,)).fetchone()
        senders = conn.execute(
            """SELECT sender_name, COUNT(*) AS n FROM messages WHERE chat_id = ?
               GROUP BY sender_name ORDER BY n DESC LIMIT 10""", (chat_id,)).fetchall()
    finally:
        conn.close()
    return {'chat_id': chat_id, 'messages': dict(row)['n'],
            'first': dict(row)['first_at'], 'last': dict(row)['last_at'],
            'top_senders': [dict(r) for r in senders],
            'retention_days': RETENTION_DAYS}


def main(argv=None):
    parser = argparse.ArgumentParser(description='Blake 本地聊天历史')
    sub = parser.add_subparsers(dest='cmd', required=True)
    for name in ('search', 'files', 'stats'):
        item = sub.add_parser(name)
        item.add_argument('--chat', required=True)
        if name != 'stats':
            item.add_argument('--since', default='7d')
            item.add_argument('--limit', type=int, default=50)
        if name == 'search':
            item.add_argument('--until')
            item.add_argument('--keyword')
    args = parser.parse_args(argv)
    if args.cmd == 'search':
        result = search(args.chat, args.since, args.until, args.keyword, args.limit)
    elif args.cmd == 'files':
        result = files(args.chat, args.since, args.limit)
    else:
        result = stats(args.chat)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())
