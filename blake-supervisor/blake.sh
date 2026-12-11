#!/bin/sh
# Blake service control: start | stop | status | log
set -eu
DIR="/Users/fanyuzhen/Documents/fyz/personal/blake-supervisor"
HOLO="/Users/fanyuzhen/Documents/fyz/personal/holo-provider"
LOG="$DIR/listener.log"

pid() { pgrep -f "blake-supervisor/guardian.py" | head -1; }

case "${1:-status}" in
  test)
    echo '== client guard =='
    "$DIR/../blake-control/test/run.sh"
    ;;
  start)
    if [ -n "$(pid)" ]; then echo "already running pid=$(pid)"; exit 0; fi
    cd "$DIR/../.."
    python3 -B personal/blake-supervisor/daemonize.py >/dev/null 2>&1 || true
    sleep 4
    if [ -n "$(pid)" ]; then echo "started pid=$(pid)"; else echo "failed to start"; tail -20 "$LOG"; exit 1; fi
    "$HOLO/holo-chrome.sh" start >/dev/null 2>&1 || true
    ;;
  stop)
    pkill -f "blake-supervisor/guardian.py" 2>/dev/null || true
    pkill -f "blake-supervisor/long_listener.py" 2>/dev/null || true
    rm -f "$DIR/listener.pid"
    "$HOLO/holo-chrome.sh" stop >/dev/null 2>&1 || true
    echo stopped
    ;;
  status)
    if [ -n "$(pid)" ]; then echo "running pid=$(pid)"; else echo "not running"; fi
    printf 'chrome guardian: '; "$HOLO/holo-chrome.sh" status
    ;;
  log) tail -n "${2:-40}" "$LOG" ;;
  *) echo "usage: $0 start|stop|status|log|test [lines]"; exit 2 ;;
esac
