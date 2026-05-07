"""Generate ceo_salaries_2024_charts.pdf from ceo_salaries_2024_augmented.json.

Re-run this script after the augmented JSON changes to keep the PDF in sync:

    .venv/bin/python generate_pdf.py

Produces 9 chart permutations (3 chart types x 3 founder filters) plus a
description page.
"""
import json
from datetime import datetime
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib.backends.backend_pdf import PdfPages

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "ceo_salaries_2024_augmented.json"
PDF_PATH = ROOT / "ceo_salaries_2024_charts.pdf"

REVENUE_GROUPS = ["0-100", "100-200", "200-300", "300-500", "500-1000", "1000+"]
FILTERS = [
    ("all",            "All CEOs"),
    ("founder-group",  "Founder & Co-founder only"),
    ("non-founder",    "Non-founder only"),
]


def load_data():
    with open(DATA_PATH) as f:
        return json.load(f)


def apply_filter(data, key):
    if key == "all":
        return list(data)
    if key == "founder-group":
        return [d for d in data if d["founder_status"] in ("founder", "co-founder")]
    if key == "non-founder":
        return [d for d in data if d["founder_status"] == "non-founder"]
    raise ValueError(key)


def median(arr):
    if not arr:
        return None
    s = sorted(arr)
    n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2


def mean(arr):
    return sum(arr) / len(arr) if arr else None


def bar_chart(ax, data, kind, suptitle, subtitle):
    by_group = {g: [] for g in REVENUE_GROUPS}
    for d in data:
        if d["revenue_group"] in REVENUE_GROUPS and d["salary_2024"] > 0:
            by_group[d["revenue_group"]].append(d["salary_2024"])

    agg = median if kind == "median" else mean
    values = [(agg(by_group[g]) or 0) / 1_000_000 for g in REVENUE_GROUPS]
    counts = [len(by_group[g]) for g in REVENUE_GROUPS]

    bars = ax.bar(REVENUE_GROUPS, values, color="#0a6cff", edgecolor="#084ec0")
    ax.tick_params(axis="x", rotation=30)
    for tick in ax.get_xticklabels():
        tick.set_horizontalalignment("right")
    ax.set_xlabel("Revenue group (MSEK)")
    ax.set_ylabel(f"{'Median' if kind == 'median' else 'Average'} annual salary (MSEK)")
    title = f"{suptitle}\n{subtitle}" if subtitle else suptitle
    ax.set_title(title, fontsize=11)
    ax.grid(True, axis="y", alpha=0.3)
    for bar, val, count in zip(bars, values, counts):
        if count > 0:
            ax.text(bar.get_x() + bar.get_width() / 2, val,
                    f"{val:.2f}\nn={count}",
                    ha="center", va="bottom", fontsize=8)
    if any(values):
        ax.set_ylim(0, max(values) * 1.18)


def scatter_chart(ax, data, suptitle, subtitle):
    pts = [
        (d["revenue_sek"] / 1_000_000, d["salary_2024"] / 1_000_000, d["founder_status"])
        for d in data
        if d.get("revenue_sek") and d["revenue_sek"] > 0 and d["salary_2024"] > 0
    ]
    fnd   = [(x, y) for x, y, s in pts if s in ("founder", "co-founder")]
    nf    = [(x, y) for x, y, s in pts if s == "non-founder"]
    other = [(x, y) for x, y, s in pts if s not in ("founder", "co-founder", "non-founder")]

    if fnd:
        xs, ys = zip(*fnd)
        ax.scatter(xs, ys, c="#1a6c3c", alpha=0.7, s=22,
                   label=f"Founder/Co-founder (n={len(fnd)})", edgecolors="none")
    if nf:
        xs, ys = zip(*nf)
        ax.scatter(xs, ys, c="#6c3c1a", alpha=0.7, s=22,
                   label=f"Non-founder (n={len(nf)})", edgecolors="none")
    if other:
        xs, ys = zip(*other)
        ax.scatter(xs, ys, c="#999", alpha=0.5, s=22,
                   label=f"Unknown (n={len(other)})", edgecolors="none")

    if len(pts) >= 2:
        lx = np.log10([p[0] for p in pts])
        ys = np.array([p[1] for p in pts])
        slope, intercept = np.polyfit(lx, ys, 1)
        xl = np.logspace(lx.min(), lx.max(), 100)
        yl = slope * np.log10(xl) + intercept
        ax.plot(xl, yl, "--", color="black", linewidth=1.5,
                label=f"Trendline (slope {slope:.2f} MSEK/decade)")

    ax.set_xscale("log")
    ax.set_xlabel("Revenue (MSEK, log scale)")
    ax.set_ylabel("CEO annual salary (MSEK)")
    title = f"{suptitle}\n{subtitle}" if subtitle else suptitle
    ax.set_title(title, fontsize=11)
    ax.grid(True, which="both", alpha=0.3)
    ax.legend(loc="upper left", fontsize=8, framealpha=0.9)


def description_page(pdf, n_total):
    fig = plt.figure(figsize=(8.5, 11))
    fig.text(0.5, 0.88, "Swedish CEO Salaries 2024",
             ha="center", fontsize=24, fontweight="bold")
    fig.text(0.5, 0.83, "Charts & analysis",
             ha="center", fontsize=14, color="#666")

    body = (
        f"This report visualises 2024 base salaries for {n_total} Swedish startup\n"
        f"and growth-company CEOs, sourced from Breakit's annual\n"
        f'"Hela lönelistan" feature (April 2025 capture).\n'
        f"\n"
        f"Each row in the underlying dataset is augmented with:\n"
        f"\n"
        f"  - Founder status: founder / co-founder / non-founder / unknown,\n"
        f"    researched via LinkedIn, Crunchbase, and company websites.\n"
        f"\n"
        f"  - Company revenue (omsättning), sourced primarily from allabolag.se\n"
        f"    with annual reports for listed groups and Swedish business press\n"
        f"    as fallbacks. Most figures are FY 2024; a few rows fall back to\n"
        f"    2023 or older where 2024 isn't yet filed.\n"
        f"\n"
        f"  - Revenue bucket: 0-100 MSEK, 100-200, 200-300, 300-500,\n"
        f"    500-1000, or 1000+ MSEK.\n"
        f"\n"
        f"The following pages contain three chart types in three filter\n"
        f"variants, giving 9 charts total:\n"
        f"\n"
        f"  - Median CEO salary by revenue group (bar)\n"
        f"  - Average CEO salary by revenue group (bar)\n"
        f"  - CEO salary vs company revenue (log-x scatter, linear trendline)\n"
        f"\n"
        f"Filter variants:  All  |  Founder & Co-founder  |  Non-founder\n"
        f"\n"
        f"All amounts in SEK; charts use MSEK (millions of SEK) for readability.\n"
    )
    fig.text(0.1, 0.72, body, fontsize=10.5, va="top", family="monospace")

    fig.text(0.5, 0.07, f"Generated {datetime.now():%Y-%m-%d %H:%M}",
             ha="center", fontsize=9, color="#888")
    pdf.savefig(fig)
    plt.close(fig)


def filter_page(pdf, subset, flabel):
    n = len(subset)
    fig = plt.figure(figsize=(8.5, 11))
    fig.suptitle(f"{flabel}   (n={n})", fontsize=16, fontweight="bold", y=0.97)

    gs = fig.add_gridspec(2, 2, hspace=0.45, wspace=0.28,
                          left=0.08, right=0.96, top=0.91, bottom=0.07)

    ax_median  = fig.add_subplot(gs[0, 0])
    ax_mean    = fig.add_subplot(gs[0, 1])
    ax_scatter = fig.add_subplot(gs[1, :])

    bar_chart(ax_median, subset, "median",
              "Median CEO annual salary by revenue group", "")
    bar_chart(ax_mean, subset, "mean",
              "Average CEO annual salary by revenue group", "")
    scatter_chart(ax_scatter, subset,
                  "CEO annual salary vs company revenue", "")

    pdf.savefig(fig)
    plt.close(fig)


def main():
    data = load_data()
    with PdfPages(PDF_PATH) as pdf:
        description_page(pdf, len(data))
        for fkey, flabel in FILTERS:
            subset = apply_filter(data, fkey)
            filter_page(pdf, subset, flabel)

    print(f"Wrote {PDF_PATH}")
    print(f"Pages: 1 description + {len(FILTERS)} filter pages (each with 3 charts)")
    for _, flabel in FILTERS:
        print(f"  - {flabel}")


if __name__ == "__main__":
    main()
