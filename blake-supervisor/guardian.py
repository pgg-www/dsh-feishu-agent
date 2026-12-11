#!/usr/bin/env python3
"""Blake guardian: owns the panel API and keeps the Feishu consumer running.

The panel API stays up even when the consumer is stopped, so the DSH sidebar
panel can start and stop the service. The consumer is a supervised thread; if it
exits unexpectedly the guardian restarts it after a short delay.
"""
from __future__ import annotations
import json, os, signal, sys, threading, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import long_listener as L


class Service:
    def __init__(self):
        self.lock = threading.Lock()
        self.thread: threading.Thread | None = None
        self.stop_flag = threading.Event()
        self.restarts = 0

    def _run(self):
        while not self.stop_flag.is_set():
            try:
                L.SERVICE['state'] = 'running'
                L.consume_once(lambda: self.stop_flag.is_set())
            except Exception as exc:
                L.audit({'kind': 'consumer-crash', 'error': type(exc).__name__})
            if self.stop_flag.is_set():
                break
            self.restarts += 1
            L.SERVICE['state'] = 'restarting'
            time.sleep(3)
        L.SERVICE['state'] = 'stopped'
        L.CURRENT['proc'] = None

    def start(self):
        with self.lock:
            if self.thread and self.thread.is_alive():
                if not self.stop_flag.is_set():
                    return {'state': 'running'}
                # A stop is still draining: wait for the consumer thread to exit.
                self.thread.join(timeout=15)
            self.stop_flag.clear()
            self.thread = threading.Thread(target=self._run, name='blake-consumer', daemon=True)
            self.thread.start()
            return {'state': 'running'}

    def stop(self):
        with self.lock:
            self.stop_flag.set()
            proc = L.CURRENT.get('proc')
            if proc is not None:
                try:
                    proc.terminate()
                except Exception:
                    pass
            L.SERVICE['state'] = 'stopped'
            return {'state': 'stopped'}

    def state(self):
        alive = bool(self.thread and self.thread.is_alive()) and not self.stop_flag.is_set()
        return {'state': 'running' if alive else 'stopped', 'restarts': self.restarts}


SERVICE = Service()


class GuardianHandler(L.PanelHandler):
    def do_POST(self):
        path = self.path.split('?')[0]
        if path == '/service':
            if self.headers.get('X-Blake-Panel') != '1':
                return self._json(403, {'ok': False, 'error': 'panel header required'})
            try:
                length = int(self.headers.get('Content-Length') or 0)
                body = json.loads(self.rfile.read(length) or b'{}')
            except Exception:
                return self._json(400, {'ok': False, 'error': 'bad json'})
            action = body.get('action')
            if action == 'start':
                SERVICE.start()
            elif action == 'stop':
                SERVICE.stop()
            else:
                return self._json(400, {'ok': False, 'error': 'action must be start|stop'})
            L.audit({'kind': 'service', 'action': action})
            time.sleep(0.5)
            payload = L.panel_payload()
            payload['service_info'] = SERVICE.state()
            return self._json(200, payload)
        return super().do_POST()

    def do_GET(self):
        path = self.path.split('?')[0]
        if path in ('/status', '/blake/status'):
            payload = L.panel_payload()
            payload['service_info'] = SERVICE.state()
            return self._json(200, payload)
        return super().do_GET()


def single_instance():
    """Refuse a second guardian so two consumers never race on one session."""
    import fcntl
    lock = open(L.DIR / 'guardian.lock', 'w')
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        print(json.dumps({'error': 'guardian already running'}), flush=True)
        raise SystemExit(0)
    lock.write(str(os.getpid()))
    lock.flush()
    L.GUARDIAN_LOCK = lock  # keep the descriptor open for the process lifetime
    return lock


def main():
    from http.server import ThreadingHTTPServer
    single_instance()
    L.SERVICE['state'] = 'running'
    httpd = ThreadingHTTPServer(('127.0.0.1', L.PANEL_PORT), GuardianHandler)
    threading.Thread(target=httpd.serve_forever, name='blake-panel', daemon=True).start()
    print(json.dumps({'guardian': os.getpid(), 'panel': f'http://127.0.0.1:{L.PANEL_PORT}/status'}), flush=True)
    try:
        L.sync_model_options(L.load_config())
    except Exception:
        pass
    try:
        L.rebuild_session_index()
    except Exception:
        pass
    try:
        L.recover_deferred()
    except Exception:
        pass

    def deliver_loop():
        while True:
            try:
                L.deliver_deferred()
            except Exception as exc:
                L.audit({'kind': 'deliver-error', 'error': type(exc).__name__})
            time.sleep(5)

    threading.Thread(target=deliver_loop, name='blake-deliver', daemon=True).start()

    HOUSEKEEPING = {'cleanup_at': 0.0}

    def mirror_loop():
        while True:
            try:
                L.mirror_loop_once(L.load_config())
            except Exception as exc:
                L.audit({'kind': 'mirror-error', 'error': type(exc).__name__})
            time.sleep(20)

    threading.Thread(target=mirror_loop, name='blake-mirror', daemon=True).start()

    def housekeeping_loop():
        while True:
            try:
                config = L.load_config()
                now = time.time()
                if now - HOUSEKEEPING['cleanup_at'] > 6 * 3600:
                    HOUSEKEEPING['cleanup_at'] = now
                    L.run_cleanup(config)
                if L.knowledge_config(config)['enabled']:
                    last = L.knowledge_config(config)['last_run']
                    due = True
                    if last:
                        try:
                            age = (L.datetime.now(L.timezone.utc)
                                   - L.datetime.fromisoformat(last)).total_seconds()
                            due = age >= L.knowledge_config(config)['interval_hours'] * 3600
                        except ValueError:
                            due = True
                    if due:
                        L.refresh_knowledge(config)
            except Exception as exc:
                L.audit({'kind': 'housekeeping-error', 'error': type(exc).__name__})
            time.sleep(600)

    threading.Thread(target=housekeeping_loop, name='blake-housekeeping', daemon=True).start()
    SERVICE.start()

    def bye(*_):
        SERVICE.stop()
        try:
            httpd.shutdown()
        except Exception:
            pass
        sys.exit(0)

    signal.signal(signal.SIGTERM, bye)
    signal.signal(signal.SIGINT, bye)
    while True:
        time.sleep(5)


if __name__ == '__main__':
    main()
