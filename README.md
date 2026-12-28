# PhishLens

A local email inspector using Python 3.10+ and browser JavaScript. No installation or API key required. Open demo.html directly for a synthetic report, or select **Open .eml** to analyze a file directly in your browser.

```sh
python3 -m backend.server
```

Open http://127.0.0.1:8765 and select **Open .eml** (up to 5 MiB). Stop with Ctrl+C. The local service processes messages in memory. It does not open attachments, visit links or contact reputation services. Keep this development server on loopback.

## Standalone report and tests

```sh
python3 -m backend.report samples/demo.eml > private-report.html
python3 -m unittest discover -v
```

Replace the input path and use a new output filename for private reports. HTML and JSON exports contain addresses, URLs and routing metadata. Keep private reports out of source control.

## Interpretation

The demo earns 70 points from a different reply domain (+20), reported SPF failure (+15), reported DMARC failure (+25) and HTTP URL (+10). Other factors include repeated From headers, reported DKIM failure, selected attachment extensions and numeric or internationalized hosts. Scores cap at 100. Moderate starts at 25 and high at 60. These thresholds are illustrative, not calibrated probabilities.

The parser reads the first Authentication-Results header, without verifying signatures, DNS or the trustworthiness of the reporting server. Received headers are displayed in reverse order. Forwarding, mailing lists and legitimate international domains can trigger findings. Missing headers can lower scores. A low score is not evidence of safety.

## Architecture

```mermaid
flowchart LR
  A[Local browser] -->|POST /analyze| B[Python HTTP handler]
  B --> C[MIME parser]
  C --> D[Rule scoring]
  D -->|JSON| A
  A --> E[Print or JSON export]
  D --> F[Offline HTML generator]
```

Five recent results stay in page memory. Clear session or reload to discard them. Files exported to disk remain. The public showcase uses synthetic data only.

## Docker and publishing

Run `docker compose up --build` on a machine with Docker Compose. Open http://127.0.0.1:8765 and stop with `docker compose down`. Stop an existing Python server first. The container binds internally to all interfaces and Compose publishes on loopback only.

Use only the static docs directory for public hosting. For GitHub Pages select the main branch and /docs. Open [the portfolio page](docs/index.html), [the video](docs/phishlens.mp4) or [the post draft](docs/linkedin.md). Run `python3 -m backend.demo` to reproduce the video findings. Regenerate both HTML samples after UI changes with `python3 -m backend.pages`.

## Investigation workspace · v1.2

Choose a graph branch to inspect sender addresses, reply addresses, destinations or attachment hashes. The preview extracts text without rendering email HTML. Alternative MIME bodies may both appear. Header search preserves repeated fields and folded lines. The full header list is included when printing to PDF. Reports now include message text and headers, so treat exports as sensitive.

The score adds 25 points once for differing HTTP(S) link and visible domain names, and 20 once for selected Cyrillic or Greek lookalikes mixed with Latin letters. This heuristic has limited script coverage. Redirects and multilingual domains can be legitimate. Confidence describes the observation. Authentication values marked Reported are unverified. Digests cover decoded leaf attachment bytes. Nested message containers may have no digest.

Run `node tests/dashboard.cjs` for the simulated dashboard checks. Print / Save PDF uses the browser print dialog. Choose Save as PDF there.

## License

Released under the [MIT License](LICENSE).

## Browser analyzer

Open docs/report.html or demo.html directly in a modern browser, or follow the upload link on the portfolio page. Select or drop up to five .eml or .msg files of up to 5 MiB each. No server or CDN is needed. The static page disables network connections via Content Security Policy. It includes PostalMime 2.7.4 (MIT, license embedded in frontend/postal-mime.js) and uses Web Crypto for decoded attachment digests. Use HTTPS or a secure local context.

The Python service and browser analyzer use separate MIME parsers. Malformed messages, internationalized domains and transfer encodings can yield different results. In particular, verify hashes of unencoded text parts against the original because line endings can vary. The browser limits results to 2,000 URLs. Header results remain unverified. Keep private reports out of docs and Git. Rebuild public files with python3 -m backend.pages using the synthetic fixture only.

## 2.0 preview · Guided review

Use **Simple** for a decision checklist, sender and authentication explanations, phrase highlights and evidence. Switch to **Analyst** to see routing, the relationship graph, expanded URL fields, raw EML text, MIME hierarchy and notes. **ID / EN** switches the main interface and guidance. Some technical labels, errors and evidence remain in English. Review checkmarks and notes stay with a session report and appear in JSON. Compare uses A for the active report and B for the selection. A batch keeps the latest five successful reports. Paste supports complete RFC 822 text.

**Privacy:** JSON now contains decoded raw source, potentially including encoded attachment data. IOC downloads may include private query strings. Review before sharing. Use synthetic data for demos. The static page stays in browser memory. On localhost, EML analysis uses Python with supplementary browser parsing. MSG parsing happens in the browser. The Python POST endpoint is EML-only.

**Coverage:** The bounded MSG reader handles common CFB streams for plain text, UTF-8 HTML, transport headers and ordinary file attachments. Embedded objects, RTF-only bodies, protected messages and other encodings can be incomplete or unsupported. Export as EML when possible. QR decoding uses the browser BarcodeDetector API on supported PNG, JPEG and GIF attachments up to 2 MiB. Unsupported, skipped or unreadable images cannot rule out QR content. QR text is displayed without navigation. Static analysis includes decoded QR URLs in link checks. The Python service scores original message links only. Signature hints cover PNG, JPEG, GIF, PDF, ZIP and PE-like prefixes. These hints and phrase matches are contextual, not malware verdicts.
