import hashlib
import re
from html.parser import HTMLParser
from urllib.parse import urlsplit


class TextView(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text = []
        self.links = []
        self.anchor = None
        self.skip = False

    def handle_starttag(self, tag, attrs):
        if tag in ('style', 'script'):
            self.skip = True
        elif tag == 'a':
            self.anchor = (dict(attrs).get('href') or '', len(self.text))
        elif tag in ('br', 'p', 'div', 'li', 'tr'):
            self.text.append('\n')

    def handle_data(self, text):
        if not self.skip:
            self.text.append(text)

    def handle_endtag(self, tag):
        if tag in ('style', 'script'):
            self.skip = False
        if tag == 'a' and self.anchor:
            href, start = self.anchor
            self.links.append((href, ''.join(self.text[start:]).strip()))
            self.anchor = None


def host(value):
    try:
        parsed = urlsplit(value)
        if parsed.scheme in ('http', 'https'):
            return (parsed.hostname or '').rstrip('.')
    except ValueError:
        pass
    return ''


def collect(msg):
    files, links, mismatches, texts = [], {}, [], []
    for part in msg.walk():
        if part.is_attachment() or part.get_filename():
            payload = part.get_payload(decode=True)
            files.append(dict(name=part.get_filename() or '(unnamed)',
                              mime=part.get_content_type(),
                              size=len(payload) if payload is not None else None,
                              sha256=hashlib.sha256(payload).hexdigest() if payload is not None else None))
            continue
        if part.get_content_type() not in ('text/plain', 'text/html'):
            continue
        try:
            body = part.get_content()
        except LookupError:
            body = part.get_payload(decode=True).decode('utf8', 'replace')
        if part.get_content_type() == 'text/html':
            view = TextView()
            view.feed(body)
            view.close()
            texts.append(''.join(view.text).strip())
            candidates = view.links
            if view.anchor:
                candidates.append((view.anchor[0], ''))
        else:
            texts.append(body.strip())
            candidates = [(url, '') for url in re.findall(r"""https?://[^\s<>"']+""", body, re.I)]
        for url, label in candidates:
            target = host(url)
            if not target:
                continue
            links[url] = target
            if re.fullmatch(r'(?:https?://)?[^\s/]+\.[^\s/]+(?:/\S*)?', label, re.I):
                visible = host(label if '://' in label else 'https://' + label)
                if visible and visible != target:
                    mismatches.append(f'{visible} → {target}')
    return dict(files=files, links=links, mismatches=mismatches,
                preview='\n\n'.join(dict.fromkeys(texts)),
                headers=list(msg.raw_items()))


# Common Cyrillic and Greek lookalikes in otherwise Latin labels.
LOOKALIKES = str.maketrans('аеорсхуіјкмтвαορχ', 'aeopcxyijkmtbaopx')


def lookalike(domain):
    for label in domain.lower().split('.'):
        if label.startswith('xn--'):
            try:
                label = label.encode('ascii').decode('idna')
            except UnicodeError:
                continue
        simplified = label.translate(LOOKALIKES)
        if simplified != label and re.search('[a-z]', label):
            return f'{domain} ({label} ≈ {simplified})'
