/**
 * RCMF Dashboard Page
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!RCMF.requireAuth()) return;
  try {
    const [contractors, alerts] = await Promise.all([
      RCMF.getContractors(),
      RCMF.getAlerts()
    ]);
    const metrics = buildMetrics(contractors, alerts);
    renderKPIs(metrics);
    renderRiskPie(metrics.riskDistribution);
    renderProgressBar(metrics.projectProgress);
    renderRiskSummary(contractors);
    renderRecentAlerts(alerts);
    renderRecentActivity(metrics.recentActivity);
  } catch (err) {
    console.error(err);
    RCMF.showToast('Failed to load dashboard', 'error');
  }
});

function buildMetrics(contractors, alerts) {
  const dist = { Low: 0, Medium: 0, High: 0 };
  contractors.forEach(c => dist[c.riskLevel]++);
  const openAlerts = alerts.filter(a => a.status === 'Open').length;
  const avgScore = contractors.length
    ? (contractors.reduce((s, c) => s + c.riskScore, 0) / contractors.length).toFixed(1)
    : 0;

  return {
    summary: {
      totalContractors: contractors.length,
      activeProjects: contractors.length,
      highRiskCount: dist.High,
      mediumRiskCount: dist.Medium,
      lowRiskCount: dist.Low,
      openAlerts,
      avgRiskScore: avgScore,
      totalContractValue: contractors.reduce((s, c) => s + c.contractValue, 0)
    },
    riskDistribution: dist,
    projectProgress: {
      labels: contractors.map(c => c.project.split(' ').slice(0, 2).join(' ')),
      values: contractors.map(c => c.progress)
    },
    recentActivity: [
      { action: 'Dashboard refreshed', contractor: 'System', time: 'Just now' },
      ...contractors.filter(c => c.riskLevel === 'High').map(c => ({
        action: 'High risk contractor flagged', contractor: c.name, time: 'Today'
      }))
    ].slice(0, 5)
  };
}

function renderKPIs(s) {
  const el = document.getElementById('kpi-cards');
  if (!el) return;
  const cards = [
    { label: 'Total Contractors', value: s.summary.totalContractors, icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z', color: 'text-blue-600 bg-blue-50' },
    { label: 'Irrigation Projects', value: s.summary.activeProjects, icon: 'M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z', color: 'text-cyan-600 bg-cyan-50' },
    { label: 'High Risk', value: s.summary.highRiskCount, icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z', color: 'text-red-600 bg-red-50' },
    { label: 'Open Alerts', value: s.summary.openAlerts, icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9', color: 'text-amber-600 bg-amber-50' },
    { label: 'Avg Risk Score', value: s.summary.avgRiskScore, icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z', color: 'text-blue-600 bg-blue-50' },
    { label: 'Total Contract Value', value: RCMF.formatCurrency(s.summary.totalContractValue), icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', color: 'text-gray-600 bg-gray-100', small: true }
  ];
  el.innerHTML = cards.map(c => `
    <div class="stat-card">
      <div class="flex items-start justify-between">
        <div>
          <p class="text-sm text-gray-500 font-medium">${c.label}</p>
          <p class="${c.small ? 'text-lg' : 'text-2xl'} font-bold text-gray-900 mt-1">${c.value}</p>
        </div>
        <div class="p-2 rounded-lg ${c.color}">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${c.icon}"/></svg>
        </div>
      </div>
    </div>`).join('');
}

function renderRiskPie(dist) {
  const ctx = document.getElementById('riskPieChart');
  if (!ctx) return;
  new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Low Risk', 'Medium Risk', 'High Risk'],
      datasets: [{
        data: [dist.Low, dist.Medium, dist.High],
        backgroundColor: [RCMF.chartColors.green, RCMF.chartColors.orange, RCMF.chartColors.red],
        borderWidth: 2, borderColor: '#fff'
      }]
    },
    options: { ...RCMF.chartDefaults, plugins: { ...RCMF.chartDefaults.plugins, legend: { position: 'bottom' } } }
  });
}

function renderProgressBar(data) {
  const ctx = document.getElementById('progressBarChart');
  if (!ctx) return;
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [{
        label: 'Project Progress (%)',
        data: data.values,
        backgroundColor: RCMF.chartColors.palette,
        borderRadius: 6
      }]
    },
    options: {
      ...RCMF.chartDefaults,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, max: 100, ticks: { callback: v => v + '%' } }
      }
    }
  });
}

function renderRiskSummary(contractors) {
  const el = document.getElementById('risk-summary');
  if (!el) return;
  const sorted = [...contractors].sort((a, b) => b.riskScore - a.riskScore);
  el.innerHTML = sorted.map(c => `
    <div class="flex items-center gap-3 py-3 border-b border-gray-100 last:border-0">
      <div class="w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold
        ${c.riskLevel === 'High' ? 'bg-red-100 text-red-700' : c.riskLevel === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}">
        ${c.riskScore}
      </div>
      <div class="flex-1 min-w-0">
        <p class="text-sm font-medium text-gray-900 truncate">${c.name}</p>
        <p class="text-xs text-gray-500">${c.project}</p>
      </div>
      <span class="badge ${RCMF.getRiskBadgeClass(c.riskLevel)}">${c.riskLevel}</span>
    </div>`).join('');
}

function renderRecentAlerts(alerts) {
  const el = document.getElementById('recent-alerts');
  if (!el) return;
  el.innerHTML = alerts.slice(0, 4).map(a => `
    <div class="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
      <div class="severity-dot ${RCMF.getSeverityClass(a.severity)} mt-1.5"></div>
      <div class="flex-1 min-w-0">
        <p class="text-sm font-medium text-gray-900">${a.type}</p>
        <p class="text-xs text-gray-500">${a.contractorName}</p>
        <p class="text-xs text-gray-400 mt-0.5">${RCMF.formatDateTime(a.timestamp)}</p>
      </div>
      <span class="badge ${RCMF.getStatusBadgeClass(a.status)}">${a.status}</span>
    </div>`).join('');
}

function renderRecentActivity(activities) {
  const el = document.getElementById('recent-activity');
  if (!el) return;
  el.innerHTML = activities.map(a => `
    <div class="flex items-start gap-3 py-2 border-b border-gray-100 last:border-0">
      <div class="w-2 h-2 mt-2 rounded-full bg-blue-500 flex-shrink-0"></div>
      <div class="flex-1"><p class="text-sm text-gray-900">${a.action}</p><p class="text-xs text-gray-500">${a.contractor}</p></div>
      <span class="text-xs text-gray-400">${a.time}</span>
    </div>`).join('');
}
