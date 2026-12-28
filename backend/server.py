import json
import re
from email import policy
from email.parser import BytesParser
from email.utils import parseaddr
from .evidence import collect, lookalike
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from .parser import LIMIT, inspect_email

ROOT = Path(__file__).resolve().parents[1]


def analyze(data):
    report = inspect_email(data)
    msg = BytesParser(policy=policy.default).parsebytes(data)
    def domain(key):
        return parseaddr(str(msg.get(key, '')))[1].rpartition('@')[2].lower()

    sender, reply = domain('From'), domain('Reply-To')
    auth = str(msg.get('Authentication-Results', ''))
    checks = {}
    for method in ('spf', 'dkim', 'dmarc'):
        match = re.search(r'\b' + method + r'\s*=\s*([a-z]+)', auth, re.I)
        checks[method] = match[1].lower() if match else 'unknown'

    evidence = collect(msg)
    urls = evidence['links']
    findings = []

    def flag(points, reason, proof, advice, confidence='High'):
        if proof:
            findings.append(dict(points=points, reason=reason, evidence=proof,
                                 recommendation=advice, confidence=confidence,
                                 severity='High' if points >= 20 else 'Medium'))

    if sender and reply and sender != reply:
        flag(20, 'Replies go to a different domain', f'{sender} → {reply}',
             'Confirm the reply domain with the sender through a known channel.')
    if len(report['from']) > 1:
        flag(20, 'Multiple From headers', ' / '.join(report['from']),
             'Inspect all sender headers before attributing the message.')
    for method, weight in [('spf',15), ('dkim',15), ('dmarc',25)]:
        if checks[method] in ('fail','softfail'):
            flag(weight, method.upper() + ' reported ' + checks[method], auth,
                 'Confirm which gateway inserted this authentication result.', 'Reported')
    risky = [n for n in report['attachments'] if n.lower().endswith(('.exe','.scr','.js','.vbs','.bat','.cmd','.ps1','.lnk','.iso','.docm','.xlsm'))]
    flag(30, 'Potentially executable attachment', ', '.join(risky),
         'Keep the file closed and check its hash against approved sources.', 'Medium')
    flag(10, 'Unencrypted HTTP link', ', '.join(u for u in urls if u.lower().startswith('http:')),
         'Avoid opening the URL. Use a known bookmark instead.')
    flag(15, 'Numeric or internationalized link host',
         ', '.join(h for h in set(urls.values()) if 'xn--' in h or re.fullmatch(r'[\d.]+', h)),
         'Compare the host with the expected service domain.')
    flag(25, 'Link text and destination differ', ', '.join(evidence['mismatches']),
         'Check whether the destination is an approved redirect service.')
    domains = dict.fromkeys([sender, reply, *urls.values()])
    flag(20, 'Possible mixed-script lookalike',
         ', '.join(filter(None, map(lookalike, domains))),
         'Compare the spelling with an independently verified domain.', 'Medium')
    structure = []
    def visit(part, path):
        structure.append(f"{path}  {part.get_content_type()}")
        for index, child in enumerate(part.iter_parts(), 1):
            visit(child, f"{path}.{index}")
    visit(msg, '1')
    return dict(**report, **evidence, checks=checks, findings=findings,
                structure=structure, source=data.decode('utf-8', 'replace'), format='EML',
                score=min(100, sum(f['points'] for f in findings)),
                urls=list(urls), hops=[str(v) for v in reversed(msg.get_all('Received', []))])


class Handler(BaseHTTPRequestHandler):
    def send_data(self, data, mime='application/json', status=200):
        self.send_response(status)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy', "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == '/engine.js':
            bundle = b'\n'.join((ROOT/'frontend'/n).read_bytes() for n in ('postal-mime.js','msg.js','browser.js'))
            return self.send_data(bundle,'text/javascript')
        if self.path == '/sample':
            result = analyze((ROOT/'samples/demo.eml').read_bytes())
            return self.send_data(json.dumps(result).encode())
        files = {'/': ('index.html','text/html'), '/app.js': ('app.js','text/javascript'),
                 '/style.css': ('style.css','text/css')}
        if self.path not in files:
            return self.send_error(404)
        name, mime = files[self.path]
        data = (ROOT/'frontend'/name).read_bytes()
        if name == 'index.html':
            data = data.replace(b'<script src="/app.js"', b'<script src="/engine.js"></script><script src="/app.js"')
        self.send_data(data, mime)

    def do_POST(self):
        if self.path != '/analyze' or self.headers.get('Content-Type') != 'message/rfc822':
            return self.send_error(400)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= LIMIT:
                return self.send_error(413)
            self.connection.settimeout(10)
            result = analyze(self.rfile.read(size))
        except Exception:
            return self.send_data(b'{"error":"Invalid or unsupported email"}', status=422)
        self.send_data(json.dumps(result).encode())


def main():
    import os
    import sys
    address = os.getenv("PHISHLENS_BIND", "127.0.0.1")
    try:
        server = ThreadingHTTPServer((address, 8765), Handler)
    except OSError as error:
        sys.exit(f"Could not start PhishLens on port 8765: {error}")
    with server:
        print("PhishLens ready → http://127.0.0.1:8765\nPress Ctrl+C to stop.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nPhishLens stopped.")


if __name__ == '__main__':
    main()
