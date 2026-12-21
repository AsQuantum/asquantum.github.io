import argparse
import functools
import time
import webbrowser
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

parser = argparse.ArgumentParser()
parser.add_argument('--delay', type=float, default=1.5)
parser.add_argument('--kbps', type=float, default=128)
parser.add_argument('--port', type=int, default=8765)
args = parser.parse_args()
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def do_GET(self):
        if not self.path.split('?')[0].endswith(('/', '.html')):
            time.sleep(max(0, args.delay))
        try:
            super().do_GET()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass
    def copyfile(self, source, outputfile):
        try:
            while chunk := source.read(8192):
                outputfile.write(chunk)
                outputfile.flush()
                if args.kbps > 0:
                    time.sleep(len(chunk) / (args.kbps * 1024))
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass
root = Path(__file__).resolve().parent.parent
with ThreadingHTTPServer(('127.0.0.1', args.port), functools.partial(Handler, directory=str(root))) as server:
    url = f'http://127.0.0.1:{args.port}/'
    print(f'{url} | delay={args.delay}s | per-request={args.kbps} KiB/s', flush=True)
    webbrowser.open(url)
    server.serve_forever()
