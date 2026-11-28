# Engagement: meta-bugbounty

**Target:** meta-bugbounty
**Started:** 2026-11-28
**Platform:** Meta Bug Bounty (self-hosted — NOT HackerOne/Bugcrowd)
**Program URL:** https://bugbounty.meta.com · scope /scope/ · terms /terms/ · report /report/

## Quick context for Claude

This folder is the working directory for a single bug-bounty engagement.
Files in this folder:

- `scope.md` — parsed scope, OOS list, focus areas, bounty bands
- `findings/` — one markdown file per finding draft (naming: `finding-<NN>-<short-name>.md`)
- `submissions.txt` — submission IDs tracker (used for chain cross-references)
- `evidence/` — screenshots, HARs, raw transcripts (gitignored — never share)
- `notes.md` — running notes, leads, dead ends, hypotheses

## Workflow

1. **Plan** — fill in `scope.md` from the program page, or run
   `cbh scope import <platform>:<handle> -o scope.md` to import the program's
   published scope (then read `## Needs manual review`). Use the `bb-methodology`
   and `osint-methodology` skills. Note Focus Areas and Bounty bands.

2. **Recon** — `offensive-osint`, `web2-recon`, and `bb-local-toolkit` for
   discovery. Pipe Burp through every browser session for proxy history.

3. **Hunt** — `web2-vuln-classes` (or per-class `hunt-*` skills if installed)
   plus `security-arsenal` for payloads.

4. **Validate** — run `/triage` on every lead BEFORE drafting a report.
   Apply the 7-Question Gate from `triage-validation`.

5. **Capture evidence** — `evidence-hygiene` BEFORE any screenshot.
   Cookies / PII / HARs all redacted per protocol.

6. **Report** — `report-writing` for the body template. `bugcrowd-reporting`
   if filing on Bugcrowd (VRT search, severity request, OOS rebuttals).

7. **Track** — append every submitted finding's UUID to `submissions.txt`
   so chained reports can cross-reference each other.

## Engagement-specific rules (Meta /terms/ — binding)

- **Test accounts only.** Real account solo si no reproduce con test, y NUNCA para testing automatizado. Cuenta ajena = consentimiento escrito.
- **NO automated scanning/fuzzing against production** (regla "except for automated testing"). Las skills son metodología manual + Burp, no autopilot.
- Al toparte con datos/PII de otro usuario: **detente → notifica a Meta → borra → decláralo**. No lo compartas. Seguir = pierdes safe harbor.
- Buena fe: cero DoS, cero degradación del servicio, cero violación de privacidad.
- No divulgación pública hasta que Meta investigue/mitigue y lo apruebe.
- No contactar al staff directamente; dudas = nuevo reporte.
- Burp proxy capturando TODAS las sesiones de navegador/app de este target.
- Elegibilidad: no país sancionado, no afiliado a Meta, 14+.

## Useful commands during the engagement

- `/scope <asset>` — verify a specific asset is in scope
- `/triage` — quick 7-Question Gate on a finding
- `/validate` — full 4-gate finding validator
- `/report` — draft a submission-ready report
- `/remember` — log a finding to hunt memory
