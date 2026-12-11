#!/usr/bin/env python3
import argparse, json, secrets, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
CONFIG=ROOT/'blake-supervisor/config.json'
STATE=ROOT/'blake-supervisor/state.json'

def load(p,d):
 try:return json.loads(p.read_text())
 except:return d

def save(p,x):
 p.write_text(json.dumps(x,ensure_ascii=False,indent=2))
class Handler(BaseHTTPRequestHandler):
 def auth(self): return self.headers.get('X-Blake-Bridge-Secret')==self.server.secret
 def sendj(self,code,obj):
  b=json.dumps(obj,ensure_ascii=False).encode(); self.send_response(code); self.send_header('Content-Type','application/json'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
 def do_GET(self):
  if not self.auth(): return self.sendj(401,{'error':'unauthorized'})
  state=load(STATE,{}); return self.sendj(200,{'tasks':list(state.get('tasks',{}).values())})
 def do_POST(self):
  if not self.auth(): return self.sendj(401,{'error':'unauthorized'})
  n=int(self.headers.get('Content-Length','0')); body=json.loads(self.rfile.read(n) or '{}'); state=load(STATE,{}); tasks=state.setdefault('tasks',{}); tid=body.get('message_id') or secrets.token_hex(8)
  tasks[tid]={**body,'message_id':tid,'status':body.get('status','queued')}; save(STATE,state); self.sendj(200,tasks[tid])
 def log_message(self,*a): pass
def main():
 p=argparse.ArgumentParser(); p.add_argument('--port',type=int,default=0); p.add_argument('--secret'); a=p.parse_args(); s=a.secret or secrets.token_urlsafe(24); http=ThreadingHTTPServer(('127.0.0.1',a.port),Handler); http.secret=s; print(json.dumps({'port':http.server_address[1],'secret':s}),flush=True); http.serve_forever()
if __name__=='__main__':main()
