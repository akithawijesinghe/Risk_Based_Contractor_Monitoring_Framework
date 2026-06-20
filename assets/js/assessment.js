/**
 * RCMF Risk Assessment Page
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
    populateContractorSelect();
    renderHistory();
    setupForm();
    updateLiveScore();
  } catch (err) {
    console.error(err);
    RCMF.showToast('Failed to load assessment data', 'error');
  }
});

function populateContractorSelect() {
  const sel = document.getElementById('assessment-contractor');
  if (!sel) return;
  sel.innerHTML = '<option value="">Select contractor...</option>' +
    contractors.map(c => `<option value="${c.id}">${c.name} — ${c.project}</option>`).join('');
}

function getFormFactors() {
  const factors = {};
  RCMF.RISK_FACTORS.forEach(f => {
    factors[f.key] = document.getElementById(`score-${f.key}`)?.value || 'Low';
  });
  return factors;
}

function updateLiveScore() {
  const factors = getFormFactors();
  const { score, level } = RCMF.calculateRisk(factors);

  document.getElementById('live-score').textContent = score;
  document.getElementById('live-max').textContent = '/ 15';

  const badge = document.getElementById('live-level');
  badge.textContent = level + ' Risk';
  badge.className = `badge ${RCMF.getRiskBadgeClass(level)} text-base px-4 py-1`;

  const bar = document.getElementById('score-bar');
  if (bar) {
    bar.style.width = `${(score / 15) * 100}%`;
    bar.className = `progress-fill h-full rounded-full transition-all ${
      level === 'High' ? 'bg-red-500' : level === 'Medium' ? 'bg-amber-500' : 'bg-green-500'
    }`;
  }

  document.getElementById('score-breakdown').innerHTML = RCMF.RISK_FACTORS.map(f => {
    const val = factors[f.key];
    const pts = RCMF.scoreFactor(val);
    return `<div class="flex justify-between text-sm py-1 border-b border-gray-50">
      <span class="text-gray-600">${f.label}</span>
      <span><span class="badge ${RCMF.getRiskBadgeClass(val === 'High' ? 'High' : val === 'Medium' ? 'Medium' : 'Low')}">${val}</span> <span class="text-gray-400 ml-1">(${pts} pt)</span></span>
    </div>`;
  }).join('');

  const recs = [
    ...RCMF.getFactorRecommendations(factors),
    ...RCMF.getLevelRecommendations(level)
  ];
  document.getElementById('live-recommendations').innerHTML = recs.length
    ? `<ul class="list-disc list-inside text-sm text-gray-600 space-y-1">${recs.map(r => `<li>${r}</li>`).join('')}</ul>`
    : '<p class="text-sm text-gray-500">No recommendations — all factors are low risk.</p>';

  document.getElementById('classification-info').innerHTML = `
    <div class="grid grid-cols-3 gap-2 text-center text-xs mt-3">
      <div class="p-2 rounded ${level === 'Low' ? 'bg-green-100 ring-2 ring-green-500' : 'bg-gray-50'}"><span class="font-bold text-green-700">0–7</span><br>Low</div>
      <div class="p-2 rounded ${level === 'Medium' ? 'bg-amber-100 ring-2 ring-amber-500' : 'bg-gray-50'}"><span class="font-bold text-amber-700">8–12</span><br>Medium</div>
      <div class="p-2 rounded ${level === 'High' ? 'bg-red-100 ring-2 ring-red-500' : 'bg-gray-50'}"><span class="font-bold text-red-700">13–15</span><br>High</div>
    </div>`;
}

function setupForm() {
  RCMF.RISK_FACTORS.forEach(f => {
    document.getElementById(`score-${f.key}`)?.addEventListener('change', updateLiveScore);
  });

  document.getElementById('assessment-form')?.addEventListener('submit', e => {
    e.preventDefault();
    submitAssessment();
  });

  document.getElementById('assessment-contractor')?.addEventListener('change', e => {
    const c = contractors.find(x => x.id === e.target.value);
    if (c) {
      RCMF.RISK_FACTORS.forEach(f => {
        const el = document.getElementById(`score-${f.key}`);
        if (el) el.value = c.riskFactors[f.key];
      });
      updateLiveScore();
    }
  });
}

function submitAssessment() {
  const contractorId = document.getElementById('assessment-contractor').value;
  const assessor = document.getElementById('assessor-name').value.trim();
  if (!contractorId || !assessor) {
    RCMF.showToast('Please select a contractor and enter assessor name', 'warning');
    return;
  }

  const contractor = contractors.find(c => c.id === contractorId);
  const riskFactors = getFormFactors();
  const { score, level } = RCMF.calculateRisk(riskFactors);
  const recommendations = [
    ...RCMF.getFactorRecommendations(riskFactors),
    ...RCMF.getLevelRecommendations(level)
  ];

  const assessment = {
    id: RCMF.generateId('ASM', assessments),
    contractorId,
    contractorName: contractor.name,
    project: contractor.project,
    assessmentDate: new Date().toISOString().split('T')[0],
    assessor,
    riskFactors,
    riskScore: score,
    riskLevel: level,
    recommendations,
    status: 'Completed'
  };

  assessments.unshift(assessment);
  RCMF.saveAssessments(assessments);

  const idx = contractors.findIndex(c => c.id === contractorId);
  if (idx >= 0) {
    contractors[idx] = { ...contractors[idx], riskFactors, riskScore: score, riskLevel: level, lastAssessment: assessment.assessmentDate };
    RCMF.saveContractors(contractors);
  }

  if (level === 'High' || level === 'Medium') {
    generateAlert(contractor, score, level, recommendations);
  }

  renderHistory();
  document.getElementById('assessment-form').reset();
  updateLiveScore();
  RCMF.showToast(`Assessment submitted — ${level} Risk (Score: ${score})`, level === 'High' ? 'error' : 'success');
}

async function generateAlert(contractor, score, level, recommendations) {
  const alerts = await RCMF.getAlerts();
  alerts.unshift({
    id: RCMF.generateId('ALT', alerts),
    contractorId: contractor.id,
    contractorName: contractor.name,
    project: contractor.project,
    type: `${level} Risk Assessment Alert`,
    severity: level === 'High' ? 'Critical' : 'High',
    riskScore: score,
    message: `${contractor.name} assessed as ${level.toUpperCase()} RISK with score ${score}/15 on ${contractor.project}.`,
    recommendedActions: recommendations.slice(0, 4),
    timestamp: new Date().toISOString(),
    status: 'Open'
  });
  RCMF.saveAlerts(alerts);
}

function renderHistory() {
  const tbody = document.getElementById('assessment-history-tbody');
  if (!tbody) return;
  tbody.innerHTML = assessments.map(a => `
    <tr>
      <td class="font-mono text-xs">${a.id}</td>
      <td class="font-medium">${a.contractorName}</td>
      <td class="text-sm">${a.project}</td>
      <td>${RCMF.formatDate(a.assessmentDate)}</td>
      <td class="font-semibold">${a.riskScore}/15</td>
      <td><span class="badge ${RCMF.getRiskBadgeClass(a.riskLevel)}">${a.riskLevel}</span></td>
      <td>${a.assessor}</td>
    </tr>`).join('');
}
