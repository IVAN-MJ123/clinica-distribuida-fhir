#!/usr/bin/env python3
import http.server, json, urllib.request, threading, time
from datetime import datetime

NODOS = {
    'sincelejo': {'url': 'http://172.20.0.11:8080/fhir', 'region': 'Caribe'},
    'bogota':    {'url': 'http://172.20.0.21:8080/fhir', 'region': 'Centro'},
    'medellin':  {'url': 'http://172.20.0.31:8080/fhir', 'region': 'Antioquia'}
}

class SyncMgr:
    def __init__(self):
        self.pending = []
        self.completed = 0
        self.failed = 0
        self.lock = threading.Lock()

    def sync_to_node(self, target, recurso, rid, data):
        url_put = f"{NODOS[target]['url']}/{recurso}/{rid}"
        headers = {'Content-Type': 'application/fhir+json'}
        body = json.dumps(data).encode()

        # Intentar PUT
        req = urllib.request.Request(url_put, data=body, headers=headers, method='PUT')
        try:
            with urllib.request.urlopen(req, timeout=5) as r:
                return r.status in (200,201)
        except:
            pass

        # Fallback: POST
        url_post = f"{NODOS[target]['url']}/{recurso}"
        req_post = urllib.request.Request(url_post, data=body, headers=headers, method='POST')
        try:
            with urllib.request.urlopen(req_post, timeout=5) as r:
                return r.status in (200,201)
        except:
            return False

    def replicate(self, origen, recurso, rid, data):
        for n in NODOS:
            if n != origen:
                ok = self.sync_to_node(n, recurso, rid, data)
                with self.lock:
                    if ok:
                        self.completed += 1
                        print(f"[{datetime.now().strftime('%H:%M:%S')}] ✅ {origen} → {n}: {recurso}/{rid}")
                    else:
                        self.failed += 1
                        # Encolar para reintento ilimitado
                        self.pending.append({
                            'origen': origen, 'destino': n,
                            'recurso': recurso, 'id': rid,
                            'data': data, 'intentos': 0
                        })

    def retry_pending(self):
        with self.lock:
            items = self.pending[:]
            self.pending = []

        for item in items:
            item['intentos'] += 1
            ok = self.sync_to_node(item['destino'], item['recurso'], item['id'], item['data'])
            with self.lock:
                if ok:
                    self.completed += 1
                    print(f"[RETRY] ✅ {item['origen']} → {item['destino']}: {item['recurso']}/{item['id']}")
                else:
                    # Volver a encolar (intentos ilimitados)
                    self.pending.append(item)

    def get_status(self):
        with self.lock:
            return {
                'pendientes': len(self.pending),
                'completadas': self.completed,
                'fallidas': self.failed
            }

sync_mgr = SyncMgr()

def retry_loop():
    while True:
        time.sleep(2)
        if sync_mgr.pending:
            sync_mgr.retry_pending()

threading.Thread(target=retry_loop, daemon=True).start()

class Handler(http.server.BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin','*')
        self.send_header('Access-Control-Allow-Methods','GET,POST,OPTIONS')
        self.send_header('Access-Control-Allow-Headers','Content-Type')
        self.end_headers()

    def do_POST(self):
        if self.path == '/sync':
            try:
                data = json.loads(self.rfile.read(int(self.headers.get('Content-Length',0))))
                if all(k in data for k in ('origen','recurso','id')):
                    threading.Thread(target=sync_mgr.replicate, args=(data['origen'],data['recurso'],data['id'],data.get('data',{})), daemon=True).start()
                    self.send_json(200, {'status':'ok'})
                else:
                    self.send_json(400, {'error':'Faltan campos'})
            except Exception as e:
                self.send_json(500, {'error':str(e)})
        else:
            self.send_json(404, {})

    def do_GET(self):
        if self.path == '/status':
            self.send_json(200, sync_mgr.get_status())
        elif self.path == '/health':
            self.send_json(200, {'status':'healthy'})
        else:
            self.send_json(404, {})

    def send_json(self, code, data):
        self.send_response(code)
        self.send_header('Content-Type','application/json')
        self.send_header('Access-Control-Allow-Origin','*')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

if __name__ == '__main__':
    print("🔄 Sincronizador FHIR (reintentos ilimitados) en puerto 9000")
    http.server.HTTPServer(('0.0.0.0', 9000), Handler).serve_forever()
