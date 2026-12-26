import http.server, os, sys, webbrowser
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'web'))
class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs':'text/javascript', '.wasm':'application/wasm'}
with http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv)>1 else 0), Handler) as server:
    url = 'http://127.0.0.1:%s/' % server.server_port
    print(url, flush=True)
    if len(sys.argv)==1:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
