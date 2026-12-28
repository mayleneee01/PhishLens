"""Build the self-contained public analyzer using only the synthetic fixture."""
from .report import build
from .server import ROOT

if __name__ == '__main__':
    html = build(ROOT/'samples/demo.eml')
    front = ROOT/'frontend'
    scripts = '\n'.join((front/name).read_text() for name in ('postal-mime.js','msg.js','browser.js'))
    assert '</script' not in scripts.lower()
    html = html.replace('<script>window.snapshot=', '<script>'+scripts+'\nwindow.snapshot=',1)
    html = html.replace('<title>', """<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'"><title>""",1)
    for name in ('demo.html','docs/report.html'):
        (ROOT/name).write_text(html)
