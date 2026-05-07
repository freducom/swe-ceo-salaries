# Project notes for Claude

## What this is

Static dataset of Swedish CEO salaries (2024) sourced from Breakit's "Hela lönelistan", augmented with founder status and company revenue. Not an application — no build, no tests, no deps. Just JSON files and the source screenshots.

## Data quality caveats

- The data lives in `ceo_salaries_2024_augmented.json` (310 rows, sorted descending by salary). Salaries went through one correction round and are much more accurate than the initial OCR pass, but a few rows still have OCR-mangled diacritics in CEO names (e.g. `Bergstr6m` → Bergström, `Sjédin` → Sjödin), and a handful merge two adjacent screenshot rows into one entry (e.g. `"Lime Rapunzel" / "Nils Olsson Annika"`, `"Werls" / "Erica Larson Henrik Forsberg"`). Handle these with judgment.
- Each row carries `salary_2024`, `founder_status`, `notes`, `revenue_sek`, `revenue_year`, `revenue_source`, `revenue_notes`. The notes fields often record OCR corrections — when reasoning about a row, prefer info in notes over inferring from `company` alone.
- 5 rows have `founder_status: "unknown"`; 11 rows have `revenue_sek: null` (mostly very-early-stage cos with no filed accounts, or mangled names that don't resolve to a single allabolag entity).
- Revenue figures vary in scope — sometimes a holding/parent entity, sometimes the operating subsidiary, sometimes consolidated group revenue. The `revenue_notes` field records this. For listed groups (Fortnox, Embracer, Hemnet, Apotea, BHG, Pierce, etc.) the figure is typically group-level from the published annual report; for private cos it's whatever allabolag returns for the most prominent entity.
- Salaries and revenues are direct SEK amounts. Don't assume kSEK.

## Conventions

- `ceo_salaries_2024_augmented.json` field order: company, ceo, salary_2024, founder_status, notes, revenue_sek, revenue_year, revenue_source, revenue_notes.
- Rows are sorted descending by salary; row indices in `revenue_research/*` and `founder_research/*` files reference positions in the augmented file.
- Research artifacts under `founder_research/` and `revenue_research/` are immutable batch outputs — regenerate the augmented file by re-merging from these rather than editing it directly.

## Common tasks

- **Re-aggregate stats**: `python3` over `ceo_salaries_2024_augmented.json`. Filter `revenue_sek is not None and > 0` to exclude unknowns when computing revenue stats.
- **Fix a row**: edit `ceo_salaries_2024_augmented.json` directly, or regenerate it from research artifacts.
- **Add new revenue research**: append to a new batch JSON in `revenue_research/` and re-merge by index into the augmented file.
- **Regenerate PDF report**: run `.venv/bin/python generate_pdf.py` after any change to `ceo_salaries_2024_augmented.json`. The script overwrites `ceo_salaries_2024_charts.pdf` with a description page + 9 chart permutations (3 chart types × 3 founder filters). The site's `website/data.js` also needs to be regenerated separately when the augmented JSON changes; do that with `python3 -c "import json; d=json.load(open('ceo_salaries_2024_augmented.json')); open('website/data.js','w').write('const DATA = '+json.dumps(d, ensure_ascii=False)+';\n')"`.
- **Cross-cut analysis**: salary vs revenue is a useful angle — large established cos pay big absolute CEO salaries but tiny % of revenue, while early-stage founders show >100% ratios where the CEO salary exceeds revenue.
