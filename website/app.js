const REVENUE_GROUPS = ["0-100", "100-200", "200-300", "300-500", "500-1000", "1000+"];

const fmtSEK = n => n == null ? "—" : n.toLocaleString("en-US");
const fmtMSEK = n => n == null ? "—" : (n / 1_000_000).toFixed(2) + " M";

function founderBadge(s) {
  const cls = {
    "founder": "badge-founder",
    "co-founder": "badge-cofounder",
    "non-founder": "badge-nonfounder",
    "unknown": "badge-unknown",
  }[s] || "badge-unknown";
  return `<span class="badge ${cls}">${s}</span>`;
}

function isFounderGroup(status) {
  return status === "founder" || status === "co-founder";
}

// ----- Tabs -----
document.querySelectorAll(".tab-button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-button").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "charts") renderCharts();
  });
});

// ----- Table -----
let tableState = {
  search: "",
  founder: "all",
  group: "all",
  sortKey: "salary_2024",
  sortDir: "desc",
};

function applyTableFilter() {
  const q = tableState.search.toLowerCase();
  return DATA.filter(d => {
    if (q && !(d.company.toLowerCase().includes(q) || d.ceo.toLowerCase().includes(q))) return false;
    if (tableState.founder === "founder-group" && !isFounderGroup(d.founder_status)) return false;
    if (tableState.founder === "non-founder" && d.founder_status !== "non-founder") return false;
    if (tableState.founder === "unknown" && d.founder_status !== "unknown") return false;
    if (tableState.group !== "all" && d.revenue_group !== tableState.group) return false;
    return true;
  });
}

function sortRows(rows) {
  const k = tableState.sortKey;
  const dir = tableState.sortDir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    let av = a[k], bv = b[k];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === "string") return av.localeCompare(bv) * dir;
    return (av - bv) * dir;
  });
}

function renderTable() {
  const filtered = applyTableFilter();
  const sorted = sortRows(filtered);
  const tbody = document.getElementById("tableBody");
  tbody.innerHTML = sorted.map(d => `
    <tr>
      <td>${escapeHtml(d.company)}</td>
      <td>${escapeHtml(d.ceo)}</td>
      <td class="num">${fmtSEK(d.salary_2024)}</td>
      <td>${founderBadge(d.founder_status)}</td>
      <td class="num">${fmtSEK(d.revenue_sek)}</td>
      <td class="num">${d.revenue_year ?? "—"}</td>
      <td>${d.revenue_group}</td>
      <td class="notes">${escapeHtml(d.notes || "")}</td>
    </tr>
  `).join("");
  document.getElementById("rowCount").textContent = `Showing ${sorted.length} of ${DATA.length}`;

  document.querySelectorAll("th").forEach(th => {
    th.classList.toggle("sorted", th.dataset.key === tableState.sortKey);
    const arrow = th.querySelector(".sort-arrow");
    if (th.dataset.key === tableState.sortKey) {
      arrow.textContent = tableState.sortDir === "asc" ? "▲" : "▼";
    } else {
      arrow.textContent = "";
    }
  });
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

document.getElementById("searchInput").addEventListener("input", e => {
  tableState.search = e.target.value;
  renderTable();
});
document.getElementById("tableFounder").addEventListener("change", e => {
  tableState.founder = e.target.value;
  renderTable();
});
document.getElementById("tableGroup").addEventListener("change", e => {
  tableState.group = e.target.value;
  renderTable();
});
document.querySelectorAll("th").forEach(th => {
  th.addEventListener("click", () => {
    const key = th.dataset.key;
    if (tableState.sortKey === key) {
      tableState.sortDir = tableState.sortDir === "asc" ? "desc" : "asc";
    } else {
      tableState.sortKey = key;
      tableState.sortDir = key === "salary_2024" || key === "revenue_sek" || key === "revenue_year" ? "desc" : "asc";
    }
    renderTable();
  });
});

// ----- Charts -----
let chartState = { founder: "non-founder" };
let charts = {};

document.getElementById("chartFounder").addEventListener("change", e => {
  chartState.founder = e.target.value;
  renderCharts();
});

function chartFiltered() {
  return DATA.filter(d => {
    if (chartState.founder === "founder-group") return isFounderGroup(d.founder_status);
    if (chartState.founder === "non-founder") return d.founder_status === "non-founder";
    return true;
  });
}

function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function mean(arr) {
  if (!arr.length) return null;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function renderCharts() {
  const filtered = chartFiltered();
  document.getElementById("chartRowCount").textContent = `${filtered.length} rows`;

  const byGroup = {};
  for (const g of REVENUE_GROUPS) byGroup[g] = [];
  for (const d of filtered) {
    if (REVENUE_GROUPS.includes(d.revenue_group) && d.salary_2024 > 0) {
      byGroup[d.revenue_group].push(d.salary_2024);
    }
  }

  const medianValues = REVENUE_GROUPS.map(g => {
    const m = median(byGroup[g]);
    return m == null ? null : m / 1_000_000;
  });
  const meanValues = REVENUE_GROUPS.map(g => {
    const m = mean(byGroup[g]);
    return m == null ? null : m / 1_000_000;
  });
  const counts = REVENUE_GROUPS.map(g => byGroup[g].length);

  drawBar("medianChart", "Median annual salary (MSEK)", medianValues, counts);
  drawBar("meanChart", "Average annual salary (MSEK)", meanValues, counts);
  drawScatter(filtered);
}

function drawBar(canvasId, label, values, counts) {
  if (charts[canvasId]) charts[canvasId].destroy();
  const ctx = document.getElementById(canvasId);
  charts[canvasId] = new Chart(ctx, {
    type: "bar",
    data: {
      labels: REVENUE_GROUPS.map((g, i) => `${g} (n=${counts[i]})`),
      datasets: [{
        label,
        data: values,
        backgroundColor: "rgba(10, 108, 255, 0.7)",
        borderColor: "rgba(10, 108, 255, 1)",
        borderWidth: 1,
      }]
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => {
              const v = ctx.parsed.y;
              return v == null ? "—" : v.toFixed(2) + " MSEK";
            }
          }
        }
      },
      scales: {
        x: { title: { display: true, text: "Revenue group (MSEK)" } },
        y: { title: { display: true, text: "Annual salary (MSEK)" }, beginAtZero: true }
      }
    }
  });
}

function drawScatter(rows) {
  const points = rows
    .filter(d => d.revenue_sek != null && d.revenue_sek > 0 && d.salary_2024 > 0)
    .map(d => ({
      x: d.revenue_sek / 1_000_000,
      y: d.salary_2024 / 1_000_000,
      company: d.company,
      ceo: d.ceo,
      founder: d.founder_status,
    }));

  const founderPts = points.filter(p => isFounderGroup(p.founder));
  const nonFounderPts = points.filter(p => p.founder === "non-founder");
  const otherPts = points.filter(p => !isFounderGroup(p.founder) && p.founder !== "non-founder");

  // Trendline: linear regression in log(x) space (x = log10(revenue MSEK)).
  const ptsForFit = points.map(p => ({ lx: Math.log10(p.x), y: p.y }));
  const n = ptsForFit.length;
  let trendDS = null;
  if (n >= 2) {
    const sumX = ptsForFit.reduce((s, p) => s + p.lx, 0);
    const sumY = ptsForFit.reduce((s, p) => s + p.y, 0);
    const sumXY = ptsForFit.reduce((s, p) => s + p.lx * p.y, 0);
    const sumXX = ptsForFit.reduce((s, p) => s + p.lx * p.lx, 0);
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    const minLx = Math.min(...ptsForFit.map(p => p.lx));
    const maxLx = Math.max(...ptsForFit.map(p => p.lx));
    const steps = 50;
    const linePts = [];
    for (let i = 0; i <= steps; i++) {
      const lx = minLx + (maxLx - minLx) * i / steps;
      linePts.push({ x: Math.pow(10, lx), y: slope * lx + intercept });
    }
    trendDS = {
      label: "Trendline (linear in log-revenue)",
      type: "line",
      data: linePts,
      borderColor: "rgba(0, 0, 0, 0.7)",
      borderWidth: 2,
      borderDash: [6, 4],
      pointRadius: 0,
      fill: false,
      tension: 0,
    };
  }

  if (charts.scatterChart) charts.scatterChart.destroy();
  const ctx = document.getElementById("scatterChart");

  const datasets = [
    {
      label: `Founder/Co-founder (n=${founderPts.length})`,
      data: founderPts,
      backgroundColor: "rgba(26, 108, 60, 0.7)",
      borderColor: "rgba(26, 108, 60, 1)",
      pointRadius: 4,
      pointHoverRadius: 6,
    },
    {
      label: `Non-founder (n=${nonFounderPts.length})`,
      data: nonFounderPts,
      backgroundColor: "rgba(108, 60, 26, 0.7)",
      borderColor: "rgba(108, 60, 26, 1)",
      pointRadius: 4,
      pointHoverRadius: 6,
    },
  ];
  if (otherPts.length) {
    datasets.push({
      label: `Unknown (n=${otherPts.length})`,
      data: otherPts,
      backgroundColor: "rgba(150, 150, 150, 0.7)",
      pointRadius: 4,
    });
  }
  if (trendDS) datasets.push(trendDS);

  charts.scatterChart = new Chart(ctx, {
    type: "scatter",
    data: { datasets },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top" },
        tooltip: {
          callbacks: {
            label: ctx => {
              const p = ctx.raw;
              if (!p.company) return `(${p.x.toFixed(1)}M, ${p.y.toFixed(2)}M)`;
              return `${p.company} — ${p.ceo}: annual salary ${p.y.toFixed(2)} MSEK, revenue ${p.x.toFixed(1)} MSEK`;
            }
          }
        }
      },
      scales: {
        x: {
          type: "logarithmic",
          title: { display: true, text: "Revenue (MSEK, log scale)" },
          ticks: {
            callback: v => {
              const allowed = [0.001, 0.01, 0.1, 1, 10, 100, 1000, 10000, 100000];
              return allowed.includes(v) ? v.toLocaleString() : "";
            }
          }
        },
        y: {
          title: { display: true, text: "CEO annual salary (MSEK)" },
          beginAtZero: true,
        }
      }
    }
  });
}

// ----- Init -----
renderTable();
