"""Read email metadata locally without rendering content or opening links."""
from email import policy
from email.parser import BytesParser
from pathlib import Path
import json
import argparse

LIMIT = 5 * 1024 * 1024


def inspect_email(data: bytes) -> dict:
    if len(data) > LIMIT:
        raise ValueError("Email exceeds 5 MiB")
    msg = BytesParser(policy=policy.default).parsebytes(data)
    if not msg.keys():
        raise ValueError("Missing email headers")
    return {
        "subject": str(msg.get("Subject", "")),
        "from": [str(v) for v in msg.get_all("From", [])],
        "reply_to": [str(v) for v in msg.get_all("Reply-To", [])],
        "attachments": [
            part.get_filename() or "(unnamed)"
            for part in msg.walk() if part.is_attachment() or part.get_filename()
        ],
    }


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("email", type=Path)
    args = cli.parse_args()
    try:
        with args.email.open("rb") as f:
            print(json.dumps(inspect_email(f.read(LIMIT + 1)), indent=2))
    except (OSError, ValueError) as error:
        cli.error(str(error))
