"""Serveur local du jeu ; Python standard uniquement."""
import argparse
import functools
import pathlib
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = pathlib.Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description='Bannières de Brume — serveur local')
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    handler = functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    try:
        server = ThreadingHTTPServer(('127.0.0.1', args.port), handler)
    except OSError:
        print('Port indisponible. Relancer avec --port 8766 ou --port 0.')
        return 1
    url = f'http://127.0.0.1:{server.server_port}/'
    print(f'Bannieres de Brume : {url}\nLaisser cette fenetre ouverte. Ctrl+C pour arreter.', flush=True)
    if not args.no_browser:
        threading.Timer(.5, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
