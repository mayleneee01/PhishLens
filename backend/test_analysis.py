import unittest
from io import BytesIO
from unittest.mock import Mock
from .server import ROOT, Handler, analyze, LIMIT
from .report import build

DEMO = ROOT/'samples/demo.eml'

class AnalysisTests(unittest.TestCase):
    def test_sample(self):
        r = analyze(DEMO.read_bytes())
        self.assertEqual((r['score'],len(r['findings']),len(r['hops'])), (70,4,2))
        self.assertEqual(r['checks']['dkim'],'pass')

    def test_html(self):
        r = analyze(b'From: info@example.org\nContent-Type: text/html\n\n<a href="https://example.org">Example</a>')
        self.assertEqual(r['urls'], ['https://example.org'])
        self.assertEqual(r['checks']['spf'],'unknown')

    def test_cap(self):
        r = analyze(DEMO.read_bytes().replace(b'ticket.txt',b'ticket.exe').replace(b'dkim=pass',b'dkim=fail'))
        self.assertEqual(r['score'],100)

    def test_upload(self):
        h = Mock(path='/analyze', rfile=BytesIO(DEMO.read_bytes()))
        h.headers = {'Content-Type':'message/rfc822','Content-Length':str(DEMO.stat().st_size)}
        Handler.do_POST(h)
        self.assertIn(b'"score": 70', h.send_data.call_args.args[0])
        h.headers['Content-Length'] = str(LIMIT+1)
        Handler.do_POST(h)
        h.send_error.assert_called_once_with(413)

    def test_offline(self):
        html = build(DEMO)
        self.assertIn('window.snapshot=', html)
        self.assertNotIn('src="/app.js"',html)
