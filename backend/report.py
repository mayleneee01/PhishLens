import argparse
import json
from pathlib import Path
from .server import analyze, ROOT, LIMIT

def build(path):
    with path.open('rb') as stream:
        data = analyze(stream.read(LIMIT + 1))
    payload = json.dumps(dict(name=path.name, data=data)).replace('<', r'\u003c')
    front = ROOT / 'frontend'
    html = (front/'index.html').read_text()
    html = html.replace('<link rel="stylesheet" href="/style.css">',
                        '<style>' + (front/'style.css').read_text() + '</style>')
    return html.replace('<script src="/app.js"></script>',
                        '<script>window.snapshot=' + payload + ';\n' +
                        (front/'app.js').read_text() + '</script>')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('message', type=Path)
    args = parser.parse_args()
    print(build(args.message), end='')
