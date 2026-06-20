/**
 * RCMF Alerts Page
 */

let alerts = [];
let contractors = [];

document.addEventListener('DOMContentLoaded', async () => {
  if (!RCMF.requireAuth()) return;
  try {
    [alerts, contractors] = await Promise.all([
      RCMF.getAlerts(),
      RCMF.getContractors()
    ]);
    renderHighRiskSection();
    renderAlertStats();
    renderAlerts(alerts);
    setupFilters();
  } catch (err) {
    console.error(err);
    RCMF.showToast('Failed to load alerts', 'error');
  }
});

function renderHighRiskSection() {
  const el = document.getElementById('high-risk-contractors');
  if (!el) return;
  const high = contractors.filter(c => c.riskLevel === 'High');
  const medium = contractors.filter(c => c.riskLevel === 'Medium');

  el.innerHTML = `
    <div class="mb-6">
      <h3 class="text-sm font-semibold text-red-700 uppercase tracking-wide mb-3">High Risk Contractors (${high.length})</h3>
      ${high.length ? high.map(c => warningCard(c, 'critical')).join('') : '<p class="text-sm text-gray-500">No high risk contractors currently.</p>'}
    </div>
    <div>
      <h3 class="text-sm font-semibold text-amber-700 uppercase tracking-wide mb-3">Medium Risk Contractors (${medium.length})</h3>
      ${medium.length ? medium.map(c => warningCard(c, 'warning')).join('') : '<p class="text-sm text-gray-500">No medium risk contractors currently.</p>'}
    </div>`;
}

function warningCard(c, type) {
  const recs = RCMF.getLevelRecommendations(c.riskLevel);
  return `
    <div class="border rounded-lg p-4 mb-3 ${type === 'critical' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="font-semibold text-gray-900">${c.name}</p>
          <p class="text-sm text-gray-600">${c.project}</p>
          <p class="text-xs text-gray-500 mt-1">Risk Score: <strong>${c.riskScore}/15</strong> · Progress: ${c.progress}%</p>
        </div>
        <span class="badge ${RCMF.getRiskBadgeClass(c.riskLevel)}">${c.riskLevel}</span>
      </div>
      <div class="mt-3">
        <p class="text-xs font-semibold text-gray-700 mb-1">Recommended Actions:</p>
        <ul class="list-disc list-inside text-xs text-gray-600 space-y-0.5">
          ${recs.slice(0, 3).map(r => `<li>${r}</li>`).join('')}
        </ul>
      </div>
    </div>`;
}

function renderAlertStats() {
  const el = document.getElementById('alert-stats');
  if (!el) return;
  const stats = [
    { label: 'Total Alerts', value: alerts.length, color: 'text-blue-600' },
    { label: 'Open', value: alerts.filter(a => a.status === 'Open').length, color: 'text-red-600' },
    { label: 'In Progress', value: alerts.filter(a => a.status === 'In Progress').length, color: 'text-amber-600' },
    { label: 'Critical', value: alerts.filter(a => a.severity === 'Critical').length, color: 'text-red-700' }
  ];
  el.innerHTML = stats.map(s => `
    <div class="stat-card text-center">
      <p class="text-2xl font-bold ${s.color}">${s.value}</p>
      <p class="text-sm text-gray-500 mt-1">${s.label}</p>
    </div>`).join('');
}

function renderAlerts(list) {
  const el = document.getElementById('alerts-list');
  if (!el) return;
  if (!list.length) {
    el.innerHTML = '<div class="empty-state">No alerts match your filters.</div>';
    return;
  }

  el.innerHTML = list.map(a => `
    <div class="panel mb-4 overflow-hidden">
      <div class="p-4 ${a.severity === 'Critical' ? 'border-l-4 border-red-500' : a.severity === 'High' ? 'border-l-4 border-orange-500' : 'border-l-4 border-amber-400'}">
        <div class="flex items-start justify-between gap-3 flex-wrap">
          <div class="flex items-start gap-3">
            <div class="severity-dot ${RCMF.getSeverityClass(a.severity)} mt-2"></div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="font-semibold text-gray-900">${a.type}</h3>
                <span class="badge ${RCMF.getStatusBadgeClass(a.status)}">${a.status}</span>
              </div>
              <p class="text-sm text-gray-600 mt-1">${a.message}</p>
              <p class="text-xs text-gray-500 mt-1">${a.contractorName} · ${a.project} · Score: ${a.riskScore}/15 · ${RCMF.formatDateTime(a.timestamp)}</p>
            </div>
          </div>
          ${a.status !== 'Resolved' ? `<button class="btn btn-primary text-xs resolve-btn" data-id="${a.id}">Mark Resolved</button>` : ''}
        </div>
        ${a.recommendedActions?.length ? `
          <div class="mt-4 bg-gray-50 rounded-lg p-3">
            <p class="text-xs font-semibold text-gray-700 mb-2">Recommended Actions</p>
            <ul class="list-disc list-inside text-sm text-gray-600 space-y-1">
              ${a.recommendedActions.map(r => `<li>${r}</li>`).join('')}
            </ul>
          </div>` : ''}
      </div>
    </div>`).join('');

  el.querySelectorAll('.resolve-btn').forEach(btn =>
    btn.addEventListener('click', () => {
      const alert = alerts.find(x => x.id === btn.dataset.id);
      if (alert) {
        alert.status = 'Resolved';
        RCMF.saveAlerts(alerts);
        renderAlertStats();
        applyFilters();
        RCMF.showToast('Alert resolved', 'success');
      }
    }));
}

function setupFilters() {
  document.getElementById('filter-severity')?.addEventListener('change', applyFilters);
  document.getElementById('filter-status')?.addEventListener('change', applyFilters);
  document.getElementById('search-alerts')?.addEventListener('input', applyFilters);
  document.querySelectorAll('.alert-filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.alert-filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      document.getElementById('filter-status').value = chip.dataset.status || '';
      applyFilters();
    });
  });
}

function applyFilters() {
  const sev = document.getElementById('filter-severity')?.value || '';
  const status = document.getElementById('filter-status')?.value || '';
  const q = document.getElementById('search-alerts')?.value.toLowerCase() || '';
  const filtered = alerts.filter(a => {
    if (sev && a.severity !== sev) return false;
    if (status && a.status !== status) return false;
    if (q && !`${a.type} ${a.message} ${a.contractorName}`.toLowerCase().includes(q)) return false;
    return true;
  });
  renderAlerts(filtered);
}
