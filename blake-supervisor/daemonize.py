#!/usr/bin/env python3
"""Detach the Blake listener into its own session so DSH restarts cannot kill it."""
import os, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
LOG = ROOT / 'personal/blake-supervisor/listener.log'
ERR = ROOT / 'personal/blake-supervisor/listener.err.log'
SCRIPT = ROOT / 'personal/blake-supervisor/guardian.py'

if os.fork():
    sys.exit(0)
os.setsid()
if os.fork():
    sys.exit(0)
os.chdir(ROOT)
out = os.open(LOG, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o644)
err = os.open(ERR, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o644)
os.dup2(out, 1)
os.dup2(err, 2)
os.execv(sys.executable, [sys.executable, '-B', str(SCRIPT)])
