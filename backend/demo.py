"""Print a concise, reproducible demonstration using synthetic data."""
from .server import ROOT, analyze


def sections():
    data = analyze((ROOT/'samples/demo.eml').read_bytes())
    return [
        ('Where would a reply go?', [
            'From      ' + data['from'][0],
            'Reply-To  ' + data['reply_to'][0],
            'Subject   ' + data['subject']]),
        ('What did the gateway report?', [
            f'{key.upper():10}{value.upper()}' for key, value in data['checks'].items()]),
        ('Which artifacts need review?', [
            *data['urls'], *data['attachments'],
            f"{len(data['hops'])} Received headers"]),
        (f"Risk score   {data['score']} / 100", [
            f"+{f['points']}   {f['reason']}" for f in data['findings']])
    ]


if __name__ == '__main__':
    for title, lines in sections():
        print(title, *lines, '', sep='\n')
