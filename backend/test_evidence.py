import hashlib
import unittest
from email.message import EmailMessage

from .server import ROOT, analyze
from .evidence import lookalike


class EvidenceTests(unittest.TestCase):
    def test_safe_view_and_link(self):
        msg = EmailMessage()
        msg.set_content('<style>hidden</style><script>hidden</script>'
                        '<a href="https://other.example.org"><b>example.com</b></a>'
                        '<img src="https://example.org/pixel">', subtype='html')
        result = analyze(msg.as_bytes())
        self.assertEqual(result['preview'], 'example.com')
        self.assertEqual(result['mismatches'], ['example.com → other.example.org'])
        self.assertEqual(result['score'], 25)

    def test_decoded_attachment(self):
        msg = EmailMessage()
        msg.set_content('Body')
        payload = b'hello\x00'
        msg.add_attachment(payload, maintype='application',
                           subtype='octet-stream', filename='example.bin')
        result = analyze(msg.as_bytes())
        self.assertEqual(result['files'][0]['sha256'], hashlib.sha256(payload).hexdigest())
        self.assertEqual(result['files'][0]['size'], 6)

    def test_mixed_script(self):
        domain = 'ex\u0430mple.org'
        self.assertTrue(lookalike(domain))
        self.assertTrue(lookalike(domain.encode('idna').decode()))
        self.assertFalse(lookalike('example.org'))
        self.assertFalse(lookalike('café.org'))

    def test_demo(self):
        result = analyze((ROOT/'samples/demo.eml').read_bytes())
        self.assertEqual(result['score'], 70)
        self.assertTrue(all(f['evidence'] and f['recommendation'] for f in result['findings']))
        self.assertEqual(sum(k=='Received' for k, v in result['headers']),2)
