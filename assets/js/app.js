/**
 * RCMF – Risk-Based Contractor Monitoring Framework
 * Core application module (Capstone MVP)
 */

const RCMF = {
  dataPath: 'assets/data/',
  STORAGE_KEYS: {
    contractors: 'rcmf_contractors',
    assessments: 'rcmf_assessments',
    alerts: 'rcmf_alerts',
    session: 'rcmf_session'
  },

  RISK_FACTORS: [
    { key: 'financialCapability', label: 'Financial Capability' },
    { key: 'technicalCapability', label: 'Technical Capability' },
    { key: 'resourceAvailability', label: 'Resource Availability' },
    { key: 'projectProgress', label: 'Project Progress' },
    { key: 'managementCapability', label: 'Management Capability' }
  ],

  RISK_VALUES: { Low: 1, Medium: 2, High: 3 },

  RISK_RECOMMENDATIONS: {
    financialCapability: {
      Low: 'Maintain standard financial monitoring procedures.',
      Medium: 'Request quarterly financial statements and monitor cash flow.',
      High: 'Require immediate financial audit and bank guarantee verification.'
    },
    technicalCapability: {
      Low: 'Continue routine technical inspections.',
      Medium: 'Schedule independent technical review within 30 days.',
      High: 'Assign technical oversight team and require corrective action plan.'
    },
    resourceAvailability: {
      Low: 'Verify resource allocation during routine site visits.',
      Medium: 'Monitor equipment and labour deployment weekly.',
      High: 'Require resource mobilization plan with binding milestones.'
    },
    projectProgress: {
      Low: 'Maintain current project monitoring schedule.',
      Medium: 'Schedule weekly progress review meetings with contractor.',
      High: 'Issue formal notice of delay and require recovery schedule.'
    },
    managementCapability: {
      Low: 'Standard management reporting is sufficient.',
      Medium: 'Review project management structure and reporting lines.',
      High: 'Consider replacing project management team or adding oversight.'
    }
  },

  LEVEL_RECOMMENDATIONS: {
    Low: [
      'Continue routine monitoring — no immediate intervention required.',
      'Maintain quarterly risk assessment schedule.',
      'Document performance for future contract evaluations.'
    ],
    Medium: [
      'Increase monitoring frequency to monthly reviews.',
      'Require contractor to submit mitigation action plan.',
      'Assign dedicated monitoring officer to the project.',
      'Review contract milestones and adjust timelines if needed.'
    ],
    High: [
      'Immediate intervention required — escalate to senior management.',
      'Conduct emergency site inspection within 48 hours.',
      'Require corrective action plan within 14 days.',
      'Evaluate contract suspension or termination options.',
      'Assign senior monitoring team with daily reporting.'
    ]
  },

  /* ── Risk Engine ── */

  scoreFactor(rating) {
    return this.RISK_VALUES[rating] ?? 2;
  },

  calculateRisk(riskFactors) {
    const total = this.RISK_FACTORS.reduce(
      (sum, f) => sum + this.scoreFactor(riskFactors[f.key]),
      0
    );
    let level = 'Low';
    if (total >= 13) level = 'High';
    else if (total >= 8) level = 'Medium';
    return { score: total, level };
  },

  getFactorRecommendations(riskFactors) {
    return this.RISK_FACTORS
      .filter(f => riskFactors[f.key] === 'High' || riskFactors[f.key] === 'Medium')
      .map(f => this.RISK_RECOMMENDATIONS[f.key][riskFactors[f.key]]);
  },

  getLevelRecommendations(level) {
    return this.LEVEL_RECOMMENDATIONS[level] || [];
  },

  /* ── Data Layer ── */

  async fetchJSON(filename) {
    const res = await fetch(`${this.dataPath}${filename}`);
    if (!res.ok) throw new Error(`Failed to load ${filename}`);
    return res.json();
  },

  getStored(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },

  setStored(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  },

  async getContractors() {
    const stored = this.getStored(this.STORAGE_KEYS.contractors);
    if (stored) return stored;
    const data = await this.fetchJSON('contractors.json');
    this.setStored(this.STORAGE_KEYS.contractors, data);
    return data;
  },

  saveContractors(data) {
    this.setStored(this.STORAGE_KEYS.contractors, data);
  },

  async getAssessments() {
    const stored = this.getStored(this.STORAGE_KEYS.assessments);
    if (stored) return stored;
    const data = await this.fetchJSON('assessments.json');
    this.setStored(this.STORAGE_KEYS.assessments, data);
    return data;
  },

  saveAssessments(data) {
    this.setStored(this.STORAGE_KEYS.assessments, data);
  },

  async getAlerts() {
    const stored = this.getStored(this.STORAGE_KEYS.alerts);
    if (stored) return stored;
    const data = await this.fetchJSON('alerts.json');
    this.setStored(this.STORAGE_KEYS.alerts, data);
    return data;
  },

  saveAlerts(data) {
    this.setStored(this.STORAGE_KEYS.alerts, data);
  },

  async getProjects() {
    return this.fetchJSON('projects.json');
  },

  generateId(prefix, list) {
    const nums = list.map(item => parseInt(item.id.split('-')[1], 10)).filter(n => !isNaN(n));
    const next = nums.length ? Math.max(...nums) + 1 : 1;
    return `${prefix}-${String(next).padStart(3, '0')}`;
  },

  /* ── Auth (prototype) ── */

  login(username, password) {
    if (username && password.length >= 4) {
      this.setStored(this.STORAGE_KEYS.session, {
        user: username,
        role: 'Monitoring Officer',
        loginAt: new Date().toISOString()
      });
      return true;
    }
    return false;
  },

  logout() {
    localStorage.removeItem(this.STORAGE_KEYS.session);
    window.location.href = 'index.html';
  },

  requireAuth() {
    if (!this.getStored(this.STORAGE_KEYS.session)) {
      window.location.href = 'index.html';
      return false;
    }
    return true;
  },

  getSession() {
    return this.getStored(this.STORAGE_KEYS.session);
  },

  /* ── Formatting ── */

  formatCurrency(v) {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency', currency: 'LKR',
      minimumFractionDigits: 0, maximumFractionDigits: 0
    }).format(v);
  },

  formatDate(d) {
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  },

  formatDateTime(d) {
    return new Date(d).toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  },

  getRiskBadgeClass(level) {
    return { High: 'badge-high', Medium: 'badge-medium', Low: 'badge-low' }[level] || 'badge-medium';
  },

  getStatusBadgeClass(status) {
    return {
      Active: 'badge-active', Suspended: 'badge-suspended',
      'Under Review': 'badge-review', Open: 'badge-open',
      'In Progress': 'badge-in-progress', Resolved: 'badge-resolved',
      Completed: 'badge-resolved'
    }[status] || 'badge-review';
  },

  getSeverityClass(s) {
    return { Critical: 'severity-critical', High: 'severity-high', Medium: 'severity-medium', Low: 'severity-low' }[s] || 'severity-medium';
  },

  chartColors: {
    blue: '#2563eb', blueLight: '#93c5fd', red: '#dc2626',
    orange: '#d97706', green: '#16a34a', gray: '#9ca3af',
    palette: ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#6366f1']
  },

  chartDefaults: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { font: { family: 'Inter, sans-serif', size: 12 }, padding: 16 } } }
  },

  /* ── UI ── */

  initSidebar() {
    const toggle = document.getElementById('sidebar-toggle');
    const close = document.getElementById('sidebar-close');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    const open = () => { sidebar?.classList.remove('-translate-x-full'); overlay?.classList.add('active'); document.body.style.overflow = 'hidden'; };
    const shut = () => { sidebar?.classList.add('-translate-x-full'); overlay?.classList.remove('active'); document.body.style.overflow = ''; };

    toggle?.addEventListener('click', open);
    close?.addEventListener('click', shut);
    overlay?.addEventListener('click', shut);

    document.getElementById('logout-btn')?.addEventListener('click', () => this.logout());

    const session = this.getSession();
    const userEl = document.getElementById('sidebar-user');
    if (session && userEl) {
      userEl.innerHTML = `
        <p class="text-white text-sm font-medium">${session.user}</p>
        <p class="text-blue-300 text-xs">${session.role}</p>`;
    }

    const page = window.location.pathname.split('/').pop();
    document.querySelectorAll('.sidebar-link').forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === page);
    });
  },

  showToast(msg, type = 'info') {
    document.getElementById('rcmf-toast')?.remove();
    const colors = { info: 'bg-blue-700', success: 'bg-green-600', error: 'bg-red-600', warning: 'bg-amber-600' };
    const t = document.createElement('div');
    t.id = 'rcmf-toast';
    t.className = `fixed bottom-4 right-4 z-[60] px-4 py-3 rounded-lg text-white text-sm font-medium shadow-lg ${colors[type]}`;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 3000);
  },

  initAuthPage() {
    if (this.getStored(this.STORAGE_KEYS.session)) {
      window.location.href = 'dashboard.html';
      return;
    }
    document.getElementById('login-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = document.getElementById('username').value.trim();
      const pass = document.getElementById('password').value;
      if (this.login(user, pass)) {
        window.location.href = 'dashboard.html';
      } else {
        document.getElementById('login-error')?.classList.remove('hidden');
      }
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const page = window.location.pathname.split('/').pop();
  if (page === 'index.html' || page === '') {
    RCMF.initAuthPage();
  } else if (page !== 'index.html') {
    RCMF.initSidebar();
  }
});
