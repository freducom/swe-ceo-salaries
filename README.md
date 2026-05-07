# Swedish CEO Salaries 2024

Dataset of 310 Swedish startup/growth-company CEOs with their 2024 base salary, founder status, and company revenue.

## Data source — `ceo_salaries_2024_augmented.json`

Salaries were extracted from 13 phone screenshots (`salaries/IMG_7979.png` … `IMG_7991.png`) of [Breakit](https://breakit.se)'s annual "Hela lönelistan" feature. The screenshots were captured in April 2025 and cover the 2024 fiscal year (column `Lön 2024`).

Each entry contains:

- `company` — company name
- `ceo` — CEO name
- `salary_2024` — reported 2024 salary in Swedish kronor
- `founder_status` — one of `founder`, `co-founder`, `non-founder`, `unknown`
- `notes` — source/reasoning for the founder classification (also records OCR corrections)
- `revenue_sek` — most recent annual revenue (omsättning/nettoomsättning) in SEK, or `null` if not found
- `revenue_year` — fiscal year the revenue applies to (e.g. 2024, 2023)
- `revenue_source` — origin of the revenue figure (typically `allabolag.se`, sometimes `proff.se`, company annual reports, or business press)
- `revenue_notes` — caveats (e.g. "group level", "operating subsidiary only", growth rate, profitability)

**Caveats:**
- Salary values were OCR'd from low-resolution phone screenshots. Some names retain minor errors (e.g. `Bergstr6m` → Bergström, `Sjédin` → Sjödin) where Swedish diacritics weren't recognized cleanly.
- A few rows merged adjacent entries on the screenshot boundary (e.g. `"Lime Rapunzel" / "Nils Olsson Annika"`, `"Werls" / "Erica Larson Henrik Forsberg"`); these need manual splitting if precision matters.
- Salaries and revenues are direct SEK amounts (not thousands).

Founder status and revenue were researched per-CEO. Founder status came from web search across LinkedIn, company websites, Crunchbase, and Swedish business registries. Revenue was sourced primarily from [allabolag.se](https://www.allabolag.se) (Swedish business registry mirror), with fallbacks to [proff.se](https://www.proff.se), company annual reports (especially for listed groups like Fortnox, Embracer, Hemnet, Apotea), and Swedish business press (Breakit, Affärsvärlden).

Per-batch raw research output lives in:
- `founder_research/batch_1.json` … `batch_8.json` (initial founder pass)
- `founder_research/rerun_chunk_a.json`, `rerun_chunk_b.json` (founder re-research after salary correction)
- `revenue_research/batch_1.json` … `batch_8.json` (revenue research)

## Aggregate stats

### Salaries
- Total entries: 310
- Average 2024 salary: **1,939,017 SEK** (median 1,317,900 SEK)
- Max: **11,605,900 SEK** — Tommy Eklund (Fortnox)
- Min: **101,400 SEK** — Staffan Engström (Fieldstream)

### Revenue
- 299 / 310 companies have a revenue figure
- Median revenue: **68,294,000 SEK** (~68 MSEK)
- Mean revenue: 408 MSEK (skewed by Embracer at 22.4 BSEK and BHG at 10 BSEK)
- Largest: Embracer (22.4 BSEK)
- Smallest reported: Boostify (3,000 SEK — pre-product startup)

### By founder status

| status      | count | avg salary | median salary | median revenue |
|-------------|------:|-----------:|--------------:|---------------:|
| founder     |    52 |  1,361,323 |       924,400 |     31,300,000 |
| co-founder  |   140 |  1,734,849 |     1,007,200 |     42,774,000 |
| non-founder |   113 |  2,495,000 |     1,929,600 |    169,451,000 |
| unknown     |     5 |  1,098,560 |       763,900 |     16,900,000 |

Hired (non-founder) CEOs run materially larger companies (median revenue 169 MSEK vs 31–43 MSEK for founders/co-founders) and earn proportionally more — consistent with the pattern that established companies pay market-rate executive comp while founders take less in salary (often more in equity).

### Salary as % of revenue (extremes)

Highest CEO salary relative to company revenue (mostly very early-stage companies):
- Goals 25,000% (Goals' commercial launch is in 2026)
- Boostify, Talentium, Budbee Holding, Normain — all >500%

Lowest (large established companies — CEOs earn a small fraction of revenue):
- Embracer 0.005%, Sellpy 0.044%, Jollyroom 0.061%, Apotea 0.064%

### Revenue groups

Each row in the augmented file has a `revenue_group` bucket:

| group       | count |
|-------------|------:|
| 0–100 MSEK  |   170 |
| 100–200     |    37 |
| 200–300     |    22 |
| 300–500     |    24 |
| 500–1000    |    18 |
| 1000+       |    28 |
| unknown     |    11 |

## Website

A static dashboard lives in `website/`. Open `website/index.html` directly in a browser, or serve the directory with any static file server (e.g. `python3 -m http.server` from inside `website/`). It has two tabs:

1. **Table** — scrollable, sortable, filterable view of all 310 rows. Filter by founder status (founder/co-founder grouped), by revenue group, or by free-text search across company/CEO names.
2. **Charts** — median and average salary by revenue group (bar charts), plus a salary-vs-revenue scatter (log-x) with a linear trendline. A founder-status filter at the top of the tab applies to all three charts.

The site is fully static: just `index.html`, `app.js`, `data.js` (the dataset embedded as a JS constant), and `styles.css`. Charts use [Chart.js](https://www.chartjs.org/) loaded from a CDN.

## PDF report

`ceo_salaries_2024_charts.pdf` contains a description page plus all 9 chart permutations (3 chart types × 3 founder filters: All / Founder & Co-founder / Non-founder).

Regenerate from the current augmented JSON:

```
.venv/bin/python generate_pdf.py
```

The script reads `ceo_salaries_2024_augmented.json` and overwrites the PDF. Re-run any time the source data changes. (`.venv/` is a local virtualenv with `matplotlib` installed; create with `python3 -m venv .venv && .venv/bin/pip install matplotlib` if it's missing.)

## Files

```
.
├── salaries/                              # Source screenshots from Breakit
│   └── IMG_7979.png … IMG_7991.png
├── ceo_salaries_2024_augmented.json       # Salary + founder status + revenue + revenue_group
├── founder_research/                      # Per-batch founder lookups
│   ├── batch_1.json … batch_8.json
│   └── rerun_chunk_a.json, rerun_chunk_b.json
├── revenue_research/                      # Per-batch revenue lookups
│   └── batch_1.json … batch_8.json
├── website/                               # Static dashboard
│   ├── index.html
│   ├── app.js
│   ├── data.js
│   └── styles.css
├── generate_pdf.py                        # Regenerate the PDF from augmented JSON
├── ceo_salaries_2024_charts.pdf           # PDF report (description + 9 charts)
├── README.md
└── CLAUDE.md
```
