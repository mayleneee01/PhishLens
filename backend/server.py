import json
import re
from email import policy
from email.parser import BytesParser
from email.utils import parseaddr
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from .parser import LIMIT, inspect_email

ROOT = Path(__file__).resolve().parents[1]


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.urls.append(dict(attrs).get('href') or '')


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

    urls = {}
    for part in msg.walk():
        if part.is_attachment() or part.get_content_type() not in ('text/plain','text/html'):
            continue
        body = part.get_content()
        if part.get_content_type() == 'text/html':
            reader = Links()
            reader.feed(body)
            candidates = reader.urls
        else:
            candidates = re.findall(r"""https?://[^\s<>"']+""", body, re.I)
        for url in candidates:
            try:
                parsed = urlsplit(url)
                if parsed.scheme in ('http','https') and parsed.hostname:
                    urls[url] = parsed.hostname
            except ValueError:
                continue

    findings = []
    def flag(points, reason):
        findings.append(dict(points=points, reason=reason))

    if sender and reply and sender != reply:
        flag(20, 'Replies go to a different domain')
    if len(report['from']) > 1:
        flag(20, 'Multiple From headers')
    for method, weight in [('spf',15), ('dkim',15), ('dmarc',25)]:
        if checks[method] in ('fail','softfail'):
            flag(weight, method.upper() + ' reported ' + checks[method])
    if any(name.lower().endswith(('.exe','.scr','.js','.vbs','.bat','.cmd','.ps1','.lnk','.iso','.docm','.xlsm')) for name in report['attachments']):
        flag(30, 'Potentially executable attachment')
    if any(url.lower().startswith('http:') for url in urls):
        flag(10, 'Unencrypted HTTP link')
    if any('xn--' in host or re.fullmatch(r'[\d.]+', host) for host in urls.values()):
        flag(15, 'Numeric or internationalized link host')
    return dict(**report, checks=checks, findings=findings,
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
        if self.path == '/sample':
            result = analyze((ROOT/'samples/demo.eml').read_bytes())
            return self.send_data(json.dumps(result).encode())
        files = {'/': ('index.html','text/html'), '/app.js': ('app.js','text/javascript'),
                 '/style.css': ('style.css','text/css')}
        if self.path not in files:
            return self.send_error(404)
        name, mime = files[self.path]
        self.send_data((ROOT/'frontend'/name).read_bytes(), mime)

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
