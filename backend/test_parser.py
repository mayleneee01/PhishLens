import unittest
from pathlib import Path
from backend.parser import inspect_email, LIMIT


class ParserTests(unittest.TestCase):
    def test_demo(self):
        demo = Path(__file__).resolve().parents[1] / "samples/demo.eml"
        report = inspect_email(demo.read_bytes())
        self.assertEqual(report["reply_to"], ["help@example.net"])
        self.assertEqual(report["attachments"], ["ticket.txt"])

    def test_no_headers(self):
        with self.assertRaises(ValueError):
            inspect_email(b"plain text")

    def test_size_limit(self):
        with self.assertRaises(ValueError):
            inspect_email(b"x" * (LIMIT + 1))
