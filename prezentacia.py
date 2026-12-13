"""Lokálny náhľad produkčného zostavenia Načas. Vyžaduje Python 3.9+."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from functools import partial

class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        path = urlsplit(self.path).path
        if path in ('/app', '/kontakt') or path.startswith(('/app/', '/faktura/')):
            self.path = '/app.html'
        return super().send_head()

if __name__ == '__main__':
    handler = partial(Preview, directory=str(Path(__file__).resolve().parent / 'dist'))
    with ThreadingHTTPServer(('127.0.0.1', 8060), handler) as server:
        print('Načas  http://127.0.0.1:8060/sk/   Ukončenie cez Ctrl+C', flush=True)
        server.serve_forever()
