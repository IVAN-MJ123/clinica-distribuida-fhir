#!/usr/bin/env python3
import subprocess, http.server, json, re

# Mapeo de nombres del frontend a nombres de contenedor
CONTAINERS = {
    'sincelejo': 'fhir-sincelejo',
    'bogota':    'fhir-bogota',
    'medellin':  'fhir-medellin'
}

class Handler(http.server.BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin','*')
        self.send_header('Access-Control-Allow-Methods','GET,POST,OPTIONS')
        self.send_header('Access-Control-Allow-Headers','Content-Type')
        self.end_headers()

    def do_POST(self):
        # URL esperada: /pause/<nodo> o /unpause/<nodo>
        match = re.match(r'/(pause|unpause)/(\w+)', self.path)
        if not match:
            self.send_json(404, {'error': 'Ruta no válida'})
            return
        action, nodo = match.groups()
        if nodo not in CONTAINERS:
            self.send_json(404, {'error': 'Nodo desconocido'})
            return

        container = CONTAINERS[nodo]
        cmd = ['docker', action, container]
        try:
            subprocess.run(cmd, check=True, capture_output=True, timeout=10)
            self.send_json(200, {'status': 'ok', 'action': action, 'nodo': nodo})
        except subprocess.CalledProcessError as e:
            self.send_json(500, {'error': e.stderr.decode().strip()})
        except Exception as e:
            self.send_json(500, {'error': str(e)})

    def do_GET(self):
        if self.path == '/status':
            estado = {}
            for nodo, container in CONTAINERS.items():
                try:
                    result = subprocess.run(
                        ['docker', 'inspect', '-f', '{{.State.Status}}', container],
                        capture_output=True, text=True, timeout=5
                    )
                    estado[nodo] = 'running' if 'running' in result.stdout else 'paused' if 'paused' in result.stdout else 'stopped'
                except:
                    estado[nodo] = 'error'
            self.send_json(200, estado)
        else:
            self.send_json(404, {})

    def send_json(self, code, data):
        self.send_response(code)
        self.send_header('Content-Type','application/json')
        self.send_header('Access-Control-Allow-Origin','*')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

if __name__ == '__main__':
    print('🔌 Node Manager en puerto 9001')
    http.server.HTTPServer(('0.0.0.0', 9001), Handler).serve_forever()
