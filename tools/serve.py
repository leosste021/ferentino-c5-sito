# server locale del sito Ferentino C5: come python -m http.server, ma dice al browser di non tenere copie (niente cache)
# uso: python3 tools/serve.py <cartella> [host] [porta]  — host 0.0.0.0 = raggiungibile dal telefono sulla stessa rete Wi-Fi
import http.server, functools, sys
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate'); self.send_header('Pragma', 'no-cache'); self.send_header('Expires', '0')
        super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer((sys.argv[2] if len(sys.argv) > 2 else '127.0.0.1', int(sys.argv[3]) if len(sys.argv) > 3 else 8767), functools.partial(H, directory=sys.argv[1])).serve_forever()
