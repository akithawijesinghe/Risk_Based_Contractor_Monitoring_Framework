/**
 * RCMF Contractor Management Page
 */

let contractors = [];
let projects = [];
let editingId = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!RCMF.requireAuth()) return;
  try {
    [contractors, projects] = await Promise.all([
      RCMF.getContractors(),
      RCMF.getProjects()
    ]);
    renderTable(contractors);
    setupSearch();
    setupModal();
    document.getElementById('add-contractor-btn')?.addEventListener('click', () => openModal());
  } catch (err) {
    console.error(err);
    RCMF.showToast('Failed to load contractors', 'error');
  }
});

function renderTable(list) {
  const tbody = document.getElementById('contractors-tbody');
  const count = document.getElementById('contractor-count');
  if (!tbody) return;
  count.textContent = `${list.length} contractor${list.length !== 1 ? 's' : ''}`;

  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="text-center py-8 text-gray-500">No contractors found.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(c => `
    <tr>
      <td class="font-mono text-xs text-gray-500">${c.id}</td>
      <td class="font-medium">${c.name}</td>
      <td>${c.project}</td>
      <td>${c.contactPerson}</td>
      <td><span class="badge ${RCMF.getRiskBadgeClass(c.riskLevel)}">${c.riskLevel}</span></td>
      <td class="font-semibold">${c.riskScore}/15</td>
      <td>${c.progress}%</td>
      <td><span class="badge ${RCMF.getStatusBadgeClass(c.status)}">${c.status}</span></td>
      <td>
        <div class="flex gap-1">
          <button class="btn btn-secondary text-xs px-2 py-1 edit-btn" data-id="${c.id}">Edit</button>
          <button class="btn btn-danger text-xs px-2 py-1 delete-btn" data-id="${c.id}">Delete</button>
        </div>
      </td>
    </tr>`).join('');

  tbody.querySelectorAll('.edit-btn').forEach(btn =>
    btn.addEventListener('click', () => openModal(btn.dataset.id)));
  tbody.querySelectorAll('.delete-btn').forEach(btn =>
    btn.addEventListener('click', () => deleteContractor(btn.dataset.id)));
}

function setupSearch() {
  const input = document.getElementById('search-contractors');
  let timer;
  input?.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = input.value.toLowerCase();
      const filtered = contractors.filter(c =>
        `${c.name} ${c.project} ${c.contactPerson} ${c.id} ${c.location}`.toLowerCase().includes(q)
      );
      renderTable(filtered);
    }, 200);
  });
}

function setupModal() {
  const overlay = document.getElementById('contractor-modal');
  document.getElementById('modal-close')?.addEventListener('click', closeModal);
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
  overlay?.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

  document.getElementById('contractor-form')?.addEventListener('submit', e => {
    e.preventDefault();
    saveContractor();
  });
}

function openModal(id = null) {
  editingId = id;
  const modal = document.getElementById('contractor-modal');
  const form = document.getElementById('contractor-form');
  const title = document.getElementById('modal-title');
  const projectSelect = document.getElementById('f-project');

  projectSelect.innerHTML = projects.map(p => `<option value="${p}">${p}</option>`).join('');

  if (id) {
    const c = contractors.find(x => x.id === id);
    if (!c) return;
    title.textContent = 'Edit Contractor';
    document.getElementById('f-name').value = c.name;
    document.getElementById('f-project').value = c.project;
    document.getElementById('f-contact').value = c.contactPerson;
    document.getElementById('f-phone').value = c.phone;
    document.getElementById('f-email').value = c.email;
    document.getElementById('f-location').value = c.location;
    document.getElementById('f-status').value = c.status;
    document.getElementById('f-value').value = c.contractValue;
    document.getElementById('f-progress').value = c.progress;
    RCMF.RISK_FACTORS.forEach(f => {
      const el = document.getElementById(`f-${f.key}`);
      if (el) el.value = c.riskFactors[f.key];
    });
  } else {
    title.textContent = 'Add Contractor';
    form.reset();
    document.getElementById('f-progress').value = 0;
    RCMF.RISK_FACTORS.forEach(f => {
      const el = document.getElementById(`f-${f.key}`);
      if (el) el.value = 'Low';
    });
  }

  updateModalScorePreview();
  modal.classList.add('active');
}

function closeModal() {
  document.getElementById('contractor-modal')?.classList.remove('active');
  editingId = null;
}

function getFormRiskFactors() {
  const factors = {};
  RCMF.RISK_FACTORS.forEach(f => {
    factors[f.key] = document.getElementById(`f-${f.key}`)?.value || 'Low';
  });
  return factors;
}

function updateModalScorePreview() {
  const factors = getFormRiskFactors();
  const { score, level } = RCMF.calculateRisk(factors);
  document.getElementById('modal-score').textContent = score;
  const badge = document.getElementById('modal-level');
  badge.textContent = level;
  badge.className = `badge ${RCMF.getRiskBadgeClass(level)}`;
}

function saveContractor() {
  const name = document.getElementById('f-name').value.trim();
  if (!name) { RCMF.showToast('Contractor name is required', 'warning'); return; }

  const riskFactors = getFormRiskFactors();
  const { score, level } = RCMF.calculateRisk(riskFactors);

  const data = {
    name,
    project: document.getElementById('f-project').value,
    contactPerson: document.getElementById('f-contact').value.trim(),
    phone: document.getElementById('f-phone').value.trim(),
    email: document.getElementById('f-email').value.trim(),
    location: document.getElementById('f-location').value.trim(),
    status: document.getElementById('f-status').value,
    contractValue: parseInt(document.getElementById('f-value').value, 10) || 0,
    progress: parseInt(document.getElementById('f-progress').value, 10) || 0,
    riskFactors,
    riskScore: score,
    riskLevel: level,
    lastAssessment: new Date().toISOString().split('T')[0]
  };

  if (editingId) {
    const idx = contractors.findIndex(c => c.id === editingId);
    if (idx >= 0) contractors[idx] = { ...contractors[idx], ...data };
    RCMF.showToast('Contractor updated successfully', 'success');
  } else {
    data.id = RCMF.generateId('CTR', contractors);
    data.startDate = new Date().toISOString().split('T')[0];
    data.endDate = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];
    contractors.push(data);
    RCMF.showToast('Contractor added successfully', 'success');
  }

  RCMF.saveContractors(contractors);
  renderTable(contractors);
  closeModal();
}

function deleteContractor(id) {
  const c = contractors.find(x => x.id === id);
  if (!c || !confirm(`Delete contractor "${c.name}"?`)) return;
  contractors = contractors.filter(x => x.id !== id);
  RCMF.saveContractors(contractors);
  renderTable(contractors);
  RCMF.showToast('Contractor deleted', 'success');
}

document.addEventListener('change', e => {
  if (e.target.closest('#contractor-form') && e.target.tagName === 'SELECT' && e.target.id.startsWith('f-')) {
    updateModalScorePreview();
  }
});
