import http.server,os,sys,urllib.parse
ROOT=os.path.realpath(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def end_headers(s):
        s.send_header('Cache-Control','no-store'); super().end_headers()
    def do_POST(s):
        # only accept same-origin posts, only inside ROOT
        if s.headers.get('Origin') not in ('http://localhost:8123','http://127.0.0.1:8123'): return s.send_error(403)
        p=os.path.realpath(os.path.join(ROOT,urllib.parse.unquote(s.path).split('?')[0].removeprefix('/save/')))
        if not p.startswith(ROOT+os.sep): return s.send_error(403)
        n=int(s.headers['Content-Length']); os.makedirs(os.path.dirname(p),exist_ok=True)
        with open(p,'ab' if '?append' in s.path else 'wb') as f:
            while n>0:
                b=s.rfile.read(min(n,1<<20)); f.write(b); n-=len(b)
        s.send_response(200); s.end_headers(); s.wfile.write(b'ok')
    def log_message(s,f,*a):
        if 'POST' not in (a[0] if a and isinstance(a[0],str) else ''): super().log_message(f,*a)
H.extensions_map={**H.extensions_map,'.js':'text/javascript','.mjs':'text/javascript'}
http.server.ThreadingHTTPServer(('127.0.0.1',8123),H).serve_forever()
