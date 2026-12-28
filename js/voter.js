const token = localStorage.getItem('token');

const ensureVoter = () => {
  if (!token) {
    window.location.href = '/login';
    return false;
  }
  return true;
};

const fetchJson = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
};

const renderDashboard = async () => {
  if (!ensureVoter()) return;

  try {
    const profile = await fetchJson('/api/voters/profile');
    document.getElementById('welcomeName').textContent = profile.name || 'Voter';

    const elections = await fetchJson('/api/elections');
    const active = elections.filter((e) => e.status === 'ACTIVE');
    const upcoming = elections.filter((e) => e.status === 'UPCOMING');
    const completed = elections.filter((e) => e.status === 'COMPLETED');

    const cards = [
      { label: 'Active Elections', value: active.length },
      { label: 'Upcoming Elections', value: upcoming.length },
      { label: 'Completed Elections', value: completed.length },
      { label: 'Voting Status', value: active.length ? 'Available' : 'No active election' },
    ];

    const container = document.getElementById('dashboardCards');
    container.innerHTML = cards.map((item) => `
      <div class="stat-box">
        <span>${item.value}</span>
        <small>${item.label}</small>
      </div>
    `).join('');

    const list = document.getElementById('electionList');
    list.innerHTML = elections.slice(0, 6).map((election) => `
      <div class="election-card">
        <header>
          <h4>${election.election_name}</h4>
          <span class="badge ${election.status === 'ACTIVE' ? 'success' : election.status === 'UPCOMING' ? 'warning' : 'danger'}">${election.status}</span>
        </header>
        <p><strong>Start:</strong> ${new Date(election.start_datetime).toLocaleString()}</p>
        <p><strong>End:</strong> ${new Date(election.end_datetime).toLocaleString()}</p>
        <a class="btn btn-primary" href="/voting?electionId=${election.id}">View Election</a>
      </div>
    `).join('');
  } catch (error) {
    console.error(error);
    const container = document.getElementById('dashboardCards');
    if (container) {
      container.innerHTML = '<div class="alert alert-error">Unable to load dashboard data.</div>';
    }
  }
};

const renderProfile = async () => {
  if (!ensureVoter()) return;
  try {
    const profile = await fetchJson('/api/voters/profile');
    const container = document.getElementById('profileContainer');
    container.innerHTML = `
      <div class="form-grid">
        <div class="field"><label>Full Name</label><input value="${profile.name || ''}" readonly /></div>
        <div class="field"><label>Voter ID</label><input value="${profile.voter_id || ''}" readonly /></div>
        <div class="field"><label>Email</label><input value="${profile.email || ''}" readonly /></div>
        <div class="field"><label>Gender</label><input value="${profile.gender || ''}" readonly /></div>
        <div class="field"><label>Mobile Number</label><input value="${profile.mobile || ''}" readonly /></div>
        <div class="field"><label>Status</label><input value="${profile.status || ''}" readonly /></div>
        <div class="field full-span"><label>Address</label><textarea readonly>${profile.address || ''}</textarea></div>
      </div>
    `;
  } catch (error) {
    console.error(error);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const refreshButton = document.getElementById('refreshDashboard');
  if (document.getElementById('dashboardCards')) renderDashboard();
  if (document.getElementById('profileContainer')) renderProfile();
  if (refreshButton) refreshButton.addEventListener('click', renderDashboard);

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/';
    });
  }
});
