# PhishLens

A local email inspector using Python 3.10+ and browser JavaScript. No installation or API key required. Open demo.html directly for a synthetic report, or run from the repository root to inspect your own messages.

```sh
python3 -m backend.server
```

Open http://127.0.0.1:8765 and select **Open .eml** (up to 5 MiB). Stop with Ctrl+C. The local service processes messages in memory. It does not open attachments, visit links or contact reputation services. Keep this development server on loopback.

## Standalone report and tests

```sh
python3 -m backend.report samples/demo.eml > demo.html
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

Use only the static docs directory for public hosting. For GitHub Pages select the main branch and /docs. Open [the portfolio page](docs/index.html), [the video](docs/phishlens.mp4) or [the post draft](docs/linkedin.md). Run `python3 -m backend.demo` to reproduce the video findings. Regenerate both HTML samples after UI changes with `python3 -m backend.report samples/demo.eml > demo.html && cp demo.html docs/report.html`.

## Investigation workspace · v1.2

Choose a graph branch to inspect sender addresses, reply addresses, destinations or attachment hashes. The preview extracts text without rendering email HTML. Alternative MIME bodies may both appear. Header search preserves repeated fields and folded lines. The full header list is included when printing to PDF. Reports now include message text and headers, so treat exports as sensitive.

The score adds 25 points once for differing HTTP(S) link and visible domain names, and 20 once for selected Cyrillic or Greek lookalikes mixed with Latin letters. This heuristic has limited script coverage. Redirects and multilingual domains can be legitimate. Confidence describes the observation. Authentication values marked Reported are unverified. Digests cover decoded leaf attachment bytes. Nested message containers may have no digest.

Run `node tests/dashboard.cjs` for the simulated dashboard checks. Print / Save PDF uses the browser print dialog. Choose Save as PDF there.

## License

Copyright (c) 2026 Maylene. Released under the [MIT License](LICENSE).
