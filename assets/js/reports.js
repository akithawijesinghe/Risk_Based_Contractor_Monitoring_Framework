/**
 * RCMF Reports Page
 */

let contractors = [];
let assessments = [];

document.addEventListener('DOMContentLoaded', async () => {
  if (!RCMF.requireAuth()) return;
  try {
    [contractors, assessments] = await Promise.all([
      RCMF.getContractors(),
      RCMF.getAssessments()
    ]);
    setupTabs();
    renderContractorSummary();
    renderRiskReport();
    document.getElementById('export-pdf')?.addEventListener('click', exportPDF);
  } catch (err) {
    console.error(err);
    RCMF.showToast('Failed to load reports', 'error');
  }
});

function setupTabs() {
  document.querySelectorAll('.report-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.report-tab').forEach(t => t.classList.remove('active', 'bg-blue-700', 'text-white'));
      tab.classList.add('active', 'bg-blue-700', 'text-white');
      document.querySelectorAll('.report-section').forEach(s => s.classList.add('hidden'));
      document.getElementById(tab.dataset.section)?.classList.remove('hidden');
    });
  });
}

function reportHeader(title) {
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  return `
    <div class="border-b-2 border-blue-800 pb-4 mb-6">
      <div class="flex justify-between items-start">
        <div>
          <h2 class="text-xl font-bold text-blue-900">${title}</h2>
          <p class="text-sm text-gray-500">Risk-Based Contractor Monitoring Framework (RCMF)</p>
          <p class="text-xs text-gray-400 mt-1">Irrigation Construction Project Monitoring</p>
        </div>
        <div class="text-right text-sm text-gray-500">
          <p>Generated: ${date}</p>
          <p class="text-xs">Internal Use Only</p>
        </div>
      </div>
    </div>`;
}

function renderContractorSummary() {
  const el = document.getElementById('contractor-summary-report');
  if (!el) return;

  const dist = { Low: 0, Medium: 0, High: 0 };
  contractors.forEach(c => dist[c.riskLevel]++);

  el.innerHTML = reportHeader('Contractor Summary Report') + `
    <div class="grid grid-cols-3 gap-4 mb-6">
      <div class="bg-green-50 rounded-lg p-4 text-center"><p class="text-2xl font-bold text-green-700">${dist.Low}</p><p class="text-xs text-gray-600">Low Risk</p></div>
      <div class="bg-amber-50 rounded-lg p-4 text-center"><p class="text-2xl font-bold text-amber-700">${dist.Medium}</p><p class="text-xs text-gray-600">Medium Risk</p></div>
      <div class="bg-red-50 rounded-lg p-4 text-center"><p class="text-2xl font-bold text-red-700">${dist.High}</p><p class="text-xs text-gray-600">High Risk</p></div>
    </div>
    <div class="table-wrapper">
      <table class="data-table">
        <thead><tr>
          <th>Contractor</th><th>Project</th><th>Progress</th><th>Risk Score</th><th>Level</th><th>Status</th><th>Contract Value</th>
        </tr></thead>
        <tbody>${contractors.map(c => `
          <tr>
            <td class="font-medium">${c.name}</td>
            <td>${c.project}</td>
            <td>${c.progress}%</td>
            <td class="font-semibold">${c.riskScore}/15</td>
            <td><span class="badge ${RCMF.getRiskBadgeClass(c.riskLevel)}">${c.riskLevel}</span></td>
            <td>${c.status}</td>
            <td>${RCMF.formatCurrency(c.contractValue)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function renderRiskReport() {
  const el = document.getElementById('risk-analysis-report');
  if (!el) return;

  el.innerHTML = reportHeader('Risk Analysis Report') + `
    <p class="text-sm text-gray-600 mb-4">
      Risk scoring methodology: Low = 1 pt, Medium = 2 pts, High = 3 pts (5 factors, max 15 pts).
      Classification: 0–7 Low · 8–12 Medium · 13–15 High.
    </p>
    ${contractors.map(c => {
      const recs = RCMF.getLevelRecommendations(c.riskLevel);
      return `
        <div class="border border-gray-200 rounded-lg p-4 mb-4 ${c.riskLevel === 'High' ? 'bg-red-50' : c.riskLevel === 'Medium' ? 'bg-amber-50' : ''}">
          <div class="flex justify-between items-start mb-3">
            <div>
              <h4 class="font-semibold text-gray-900">${c.name}</h4>
              <p class="text-sm text-gray-500">${c.project}</p>
            </div>
            <div class="text-right">
              <span class="text-2xl font-bold">${c.riskScore}</span><span class="text-gray-400">/15</span>
              <br><span class="badge ${RCMF.getRiskBadgeClass(c.riskLevel)}">${c.riskLevel}</span>
            </div>
          </div>
          <div class="grid grid-cols-2 md:grid-cols-5 gap-2 mb-3">
            ${RCMF.RISK_FACTORS.map(f => `
              <div class="text-center p-2 bg-white rounded border border-gray-100">
                <p class="text-xs text-gray-500">${f.label.split(' ')[0]}</p>
                <span class="badge ${RCMF.getRiskBadgeClass(c.riskFactors[f.key] === 'High' ? 'High' : c.riskFactors[f.key] === 'Medium' ? 'Medium' : 'Low')}">${c.riskFactors[f.key]}</span>
              </div>`).join('')}
          </div>
          <div>
            <p class="text-xs font-semibold text-gray-700 mb-1">Recommendations:</p>
            <ul class="list-disc list-inside text-xs text-gray-600">${recs.map(r => `<li>${r}</li>`).join('')}</ul>
          </div>
        </div>`;
    }).join('')}
    <h4 class="font-semibold text-gray-800 mt-6 mb-3">Assessment History</h4>
    <div class="table-wrapper">
      <table class="data-table">
        <thead><tr><th>ID</th><th>Contractor</th><th>Date</th><th>Score</th><th>Level</th><th>Assessor</th></tr></thead>
        <tbody>${assessments.map(a => `
          <tr>
            <td class="font-mono text-xs">${a.id}</td>
            <td>${a.contractorName}</td>
            <td>${RCMF.formatDate(a.assessmentDate)}</td>
            <td>${a.riskScore}/15</td>
            <td><span class="badge ${RCMF.getRiskBadgeClass(a.riskLevel)}">${a.riskLevel}</span></td>
            <td>${a.assessor}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function exportPDF() {
  const active = document.querySelector('.report-tab.active')?.dataset.section || 'contractor-summary';
  const section = document.getElementById(active);
  if (!section) return;

  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <!DOCTYPE html><html><head>
      <title>RCMF Report</title>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
      <style>
        body { font-family: Inter, sans-serif; padding: 40px; color: #111; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 12px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background: #f3f4f6; }
        .badge { padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; }
        .badge-high { background: #fef2f2; color: #dc2626; }
        .badge-medium { background: #fffbeb; color: #d97706; }
        .badge-low { background: #f0fdf4; color: #16a34a; }
        h2 { color: #1e3a5f; }
      </style>
    </head><body>${section.innerHTML}</body></html>`);
  printWindow.document.close();
  printWindow.onload = () => { printWindow.print(); };
  RCMF.showToast('PDF export dialog opened — use Save as PDF', 'info');
}
