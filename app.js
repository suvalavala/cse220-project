const workloads = [
  {
    id: "prod_cons",
    label: "Producer-Consumer (false sharing)",
    baseline: "data/pc_base.json",
    fix: "data/pc_fix.json",
  },
  {
    id: "hist_fs",
    label: "Histogram (false sharing)",
    baseline: "data/results_hist_fs_base.json",
    fix: "data/results_hist_fs_fix.json",
  },
  {
    id: "hist_padded",
    label: "Histogram (padded control)",
    baseline: "data/results_hist_padded.json",
    fix: "data/results_hist_padded.json",
  },
];

async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}`);
  return res.json();
}

function drawBar(canvas, baseVal, fixVal, labelBase, labelFix, colorBase, colorFix) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.font = "14px sans-serif";
  ctx.fillStyle = "#0f172a";
  ctx.textAlign = "center";

  const maxVal = Math.max(baseVal, fixVal, 1e-6);
  const barWidth = 80;
  const gap = 40;
  const baseX = w / 2 - gap;
  const fixX = w / 2 + gap;
  const scale = (h - 60) / maxVal;

  // Baseline
  ctx.fillStyle = colorBase;
  const baseHeight = baseVal * scale;
  ctx.fillRect(baseX - barWidth / 2, h - 30 - baseHeight, barWidth, baseHeight);
  ctx.fillText(labelBase, baseX, h - 10);
  ctx.fillText(baseVal.toFixed(2), baseX, h - 40 - baseHeight);

  // Fix-up
  ctx.fillStyle = colorFix;
  const fixHeight = fixVal * scale;
  ctx.fillRect(fixX - barWidth / 2, h - 30 - fixHeight, barWidth, fixHeight);
  ctx.fillText(labelFix, fixX, h - 10);
  ctx.fillText(fixVal.toFixed(2), fixX, h - 40 - fixHeight);
}

function populateTable(tableBody, baseline, fix) {
  const rows = [
    ["IPKI", baseline.ipki ?? 0, fix.ipki ?? 0],
    ["IPC proxy", baseline.ipc_proxy ?? 0, fix.ipc_proxy ?? 0],
    ["Invalidations", baseline.invalidations ?? 0, fix.invalidations ?? 0],
    ["Avoided invalidations", baseline.avoided_invalidations ?? 0, fix.avoided_invalidations ?? 0],
    ["Suspect lines", baseline.suspect_lines ?? 0, fix.suspect_lines ?? 0],
    ["Suspect events", baseline.suspect_events ?? 0, fix.suspect_events ?? 0],
  ];
  tableBody.innerHTML = "";
  for (const [metric, baseVal, fixVal] of rows) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${metric}</td><td>${baseVal}</td><td>${fixVal}</td>`;
    tableBody.appendChild(tr);
  }
}

async function updateUI() {
  const select = document.getElementById("workload");
  const showFix = document.getElementById("showFix").checked;
  const choice = workloads.find(w => w.id === select.value);
  if (!choice) return;

  const [baseline, fix] = await Promise.all([loadJson(choice.baseline), loadJson(choice.fix)]);
  const fixStats = showFix ? fix : baseline;

  const ipkiCanvas = document.getElementById("ipkiChart");
  const ipcCanvas = document.getElementById("ipcChart");
  drawBar(ipkiCanvas, baseline.ipki ?? 0, fixStats.ipki ?? 0, "baseline", showFix ? "fix-up" : "baseline", "#1d4ed8", "#0ea5e9");
  drawBar(ipcCanvas, baseline.ipc_proxy ?? 0, fixStats.ipc_proxy ?? 0, "baseline", showFix ? "fix-up" : "baseline", "#1d4ed8", "#0ea5e9");

  const tbody = document.querySelector("#statsTable tbody");
  populateTable(tbody, baseline, fixStats);
}

function init() {
  const select = document.getElementById("workload");
  workloads.forEach(w => {
    const opt = document.createElement("option");
    opt.value = w.id;
    opt.textContent = w.label;
    select.appendChild(opt);
  });
  select.value = workloads[0].id;
  select.addEventListener("change", updateUI);
  document.getElementById("showFix").addEventListener("change", updateUI);
  updateUI();
}

document.addEventListener("DOMContentLoaded", init);
