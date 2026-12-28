# PhishLens design verification

Scope covers the dashboard, the case study and the illustrated demo. PASS below is based on source inspection, the Node DOM simulation, the Python suite and rendered video frames. Chromium could not start in this environment. Live device, print and pointer checks remain open. English audio is pending. This is a draft.

## Hard gates
- R02 PASS. Dashboard fallback strings use N/A or Unknown.
- R03 PASS by inspection. The sidebar wraps at 1150 px. The two columns stack at 800 px. Long headers and URLs wrap.
- R17 PASS. The example scores 20 + 15 + 25 + 10. The film checks the fixture at render time.
- R18 PASS. No endorsements or portraits.
- R23 PASS. Retained the PhishLens mark, section links, and example data. The illustration depicts the requested sample.
- R24 PASS. The node test resolves each section anchor against a real ID. Empty reports hide unrelated links.
- R25 PASS. Computed worst text contrast across the tested dark palette is 6.86 to 1 and light is 5.85 to 1.
- R26 PASS by inspection and simulation. File selection, findings, modes, translation, paste, batch, branch selection, notes, filter, print and download dispatch are tested. Clipboard uses writeText with an IOC file fallback. Sample, comparison, clear and history controls call load, compare, reset or render.
- R27 PASS. Loading and invalid file states use the status region. Missing evidence has an empty message.
- R28 PASS. Help addresses Gmail and Outlook export, indicators, scoring and privacy.
- R32 PASS by inspection. Native buttons, anchors, details, select and inputs retain keyboard operation with focus outlines.
- R33 PASS. Layout lives in frontend/index.html, style.css and app.js. The pages command bundles the same files.
- R34 PASS by simulation and CSS review. Theme swaps the palette and preserves the paper colors.
- R35 PASS for the source inspection fallback. Both simulated pages ran, including theme, disclosure and print checks. Native picker, clipboard, actual PDF pagination, mobile fit and browser console need a real browser.
- R36 PASS. The UI identifies header claims and the limits of the score.
- R37 PASS. Existing emerald brand and a forensic reading surface informed the design.
- R38 PASS. The sample is explicitly marked in the film and inspector.
- R39 PASS by inspection. Native text fields, button states, navigation hover, summary and focus rules.
- R40 PASS. Video and poster have a 1536 by 864 frame. SVG has explicit dimensions.

## Purpose
- R01 PASS. The conic fill encodes a score.
- R04 PASS. Magnifier and mail shapes identify the existing tool.
- R06 PASS. Monospace isolates machine data. Lato and system fonts handle controls.
- R07 PASS. No decorative grid behind text.
- R08 PASS. No repeated decorative CTA arrows.
- R09 PASS. Finding points carry numbers from the parser.
- R10 PASS. Solid surfaces keep message contrast predictable.
- R12 PASS. The paper edge separates evidence without repeated shadows.
- R13 PASS. No glow applied to controls.
- R14 PASS. A paper message and expandable evidence column replace uniform tiles.
- R19 PASS. Motion is limited to the score and opened evidence. Reduced motion is respected.
- R22 PASS. The envelope and lens are drawn from the example domains.

## Liveliness
- PASS. Energy 2, rhythm 3, motion 2 declared before design work.
- PASS. A large subject, compact controls and dense technical evidence set distinct reading speeds.
- PASS. The reply destination and its linked finding are the first visual pair.
- PASS. The column gutter separates email from interpretation.
- PASS. Orange marks evidence requiring attention. Green carries identity and actions.
- PASS. The illustrated orange reply line recurs on the message itself.
- PASS. The design read covers reviewers and casual users.

## Craft
- C1 PASS. Paper distinguishes message content from PhishLens guidance.
- C2 PASS by inspection. Export actions download files or invoke print.
- C3 PASS. Every section uses parsed evidence or explains how to interpret it.
- C4 PASS by source review. Narrow layouts stack and long raw text uses bounded scroll regions.
- C5 PASS. The demonstration is synthetic and reproducible.
- R05 PASS. The case study starts with the investigation and a working file action.
- R11 PASS. The score is circular while actions are compact rectangles.
- R15 PASS. The main action names both email formats.
- R16 PASS. Copy discusses a specific support ticket.
- R20 PASS. The reply-domain highlight matches the envelope illustration.
- R21 PASS. Both light and dark palettes remain selectable.
- R29 PASS. Ink, green and paper share one orange warning treatment.
- R30 PASS. The layout follows headers, findings and the reply path.
- R31 PASS. Wide technical fields use full rows and short evidence is grouped with the letter.
