# Come tools/serve.py ma in https (certificato autofirmato in tools/.cert), per i telefoni che rifiutano http.
# uso: python3 tools/serve_https.py <cartella>  -> https://<ip del Mac>:8768  (il telefono chiede di confermare il certificato)
import http.server, functools, ssl, sys, os
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate'); super().end_headers()
    def log_message(self, *a): pass
here = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(('0.0.0.0', 8768), functools.partial(H, directory=sys.argv[1]))
ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); ctx.load_cert_chain(os.path.join(here, '.cert/cert.pem'), os.path.join(here, '.cert/key.pem'))
srv.socket = ctx.wrap_socket(srv.socket, server_side=True)
srv.serve_forever()
