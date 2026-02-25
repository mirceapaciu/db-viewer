'use strict';

let currentDb = null;
let currentTable = null;
let chartInstance = null;

// ─── Utility ─────────────────────────────────────────────────────────────────

async function apiFetch(url, options) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function setStatus(msg, isError = false) {
  const el = document.getElementById('upload-status');
  el.textContent = msg;
  el.className = isError ? 'error' : '';
}

function show(id) {
  document.getElementById(id).style.display = '';
}

function hide(id) {
  document.getElementById(id).style.display = 'none';
}

function populateSelect(id, options, placeholder) {
  const sel = document.getElementById(id);
  sel.innerHTML = `<option value="">${placeholder}</option>`;
  options.forEach((opt) => {
    const o = document.createElement('option');
    o.value = opt;
    o.textContent = opt;
    sel.appendChild(o);
  });
}

// ─── Load existing databases ──────────────────────────────────────────────────

async function loadDatabases() {
  try {
    const dbs = await apiFetch('/api/databases');
    if (dbs.length === 0) return;
    populateSelect('db-select', dbs, '— choose a database —');
    show('db-list-section');
  } catch (_) {
    // ignore
  }
}

// ─── Upload form ──────────────────────────────────────────────────────────────

document.getElementById('upload-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const file = document.getElementById('db-file').files[0];
  if (!file) return;

  setStatus('Uploading…');
  const formData = new FormData();
  formData.append('database', file);

  try {
    const result = await apiFetch('/api/upload', { method: 'POST', body: formData });
    setStatus(`✔ Uploaded: ${result.originalName}`);
    await loadDatabases();
    await selectDatabase(result.filename);
  } catch (err) {
    setStatus(err.message, true);
  }
});

// ─── Database selector ────────────────────────────────────────────────────────

document.getElementById('db-select').addEventListener('change', async (e) => {
  if (e.target.value) await selectDatabase(e.target.value);
});

async function selectDatabase(filename) {
  currentDb = filename;
  hide('section-tables');
  hide('section-chart-config');
  hide('section-chart');

  try {
    const tables = await apiFetch(`/api/databases/${encodeURIComponent(filename)}/tables`);
    if (tables.length === 0) {
      setStatus('Database has no tables.', true);
      return;
    }
    populateSelect('table-select', tables, '— choose a table —');
    show('section-tables');
  } catch (err) {
    setStatus(err.message, true);
  }
}

// ─── Table selector ───────────────────────────────────────────────────────────

document.getElementById('table-select').addEventListener('change', async (e) => {
  const table = e.target.value;
  if (!table) return;
  currentTable = table;
  hide('section-chart-config');
  hide('section-chart');

  try {
    const schema = await apiFetch(
      `/api/databases/${encodeURIComponent(currentDb)}/tables/${encodeURIComponent(table)}/schema`
    );
    const colNames = schema.map((c) => c.name);
    populateSelect('x-col', colNames, '— choose column —');
    populateSelect('y-col', colNames, '— choose column —');

    // Auto-select sensible defaults: first column for X, first numeric for Y
    const xSel = document.getElementById('x-col');
    const ySel = document.getElementById('y-col');
    if (colNames.length > 0) xSel.value = colNames[0];
    const numericCol = schema.find((c) => /int|real|num|float|double/i.test(c.type));
    if (numericCol) {
      ySel.value = numericCol.name;
    } else if (colNames.length > 1) {
      ySel.value = colNames[1];
    }

    show('section-chart-config');
  } catch (err) {
    setStatus(err.message, true);
  }
});

// ─── Plot button ──────────────────────────────────────────────────────────────

document.getElementById('plot-btn').addEventListener('click', async () => {
  const xCol = document.getElementById('x-col').value;
  const yCol = document.getElementById('y-col').value;
  const chartType = document.getElementById('chart-type').value;
  const limit = document.getElementById('row-limit').value || 100;

  if (!xCol || !yCol) {
    setStatus('Please select X and Y columns.', true);
    return;
  }

  try {
    const rows = await apiFetch(
      `/api/databases/${encodeURIComponent(currentDb)}/tables/${encodeURIComponent(currentTable)}/data?limit=${limit}`
    );

    const labels = rows.map((r) => String(r[xCol] ?? ''));
    const values = rows.map((r) => {
      const v = r[yCol];
      return typeof v === 'number' ? v : parseFloat(v) || 0;
    });

    renderChart(chartType, labels, values, xCol, yCol);
    show('section-chart');
  } catch (err) {
    setStatus(err.message, true);
  }
});

// ─── Chart rendering ──────────────────────────────────────────────────────────

function renderChart(type, labels, values, xLabel, yLabel) {
  const ctx = document.getElementById('chart-canvas').getContext('2d');

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const colors = generateColors(values.length);

  const isPolar = type === 'pie' || type === 'doughnut';

  chartInstance = new Chart(ctx, {
    type,
    data: {
      labels,
      datasets: [
        {
          label: yLabel,
          data: values,
          backgroundColor: isPolar ? colors : 'rgba(26, 115, 232, 0.7)',
          borderColor: isPolar ? colors.map((c) => c.replace('0.7', '1')) : '#1a73e8',
          borderWidth: 1,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: isPolar },
        title: {
          display: true,
          text: `${yLabel} by ${xLabel}`,
        },
      },
      scales: isPolar
        ? {}
        : {
            x: { title: { display: true, text: xLabel } },
            y: { title: { display: true, text: yLabel }, beginAtZero: true },
          },
    },
  });
}

function generateColors(n) {
  const palette = [
    'rgba(26,115,232,0.7)',
    'rgba(52,168,83,0.7)',
    'rgba(251,188,5,0.7)',
    'rgba(234,67,53,0.7)',
    'rgba(103,58,183,0.7)',
    'rgba(0,172,193,0.7)',
    'rgba(255,112,67,0.7)',
    'rgba(33,150,243,0.7)',
  ];
  const result = [];
  for (let i = 0; i < n; i++) result.push(palette[i % palette.length]);
  return result;
}

// ─── Init ─────────────────────────────────────────────────────────────────────
loadDatabases();
