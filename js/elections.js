const token = localStorage.getItem('token');

const fetchJson = async (url, options = {}) => {
  const response = await fetch(url, {
    ...(options || {}),
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Failed to fetch data');
  return data;
};

const renderElections = async () => {
  if (!token) {
    window.location.href = '/login';
    return;
  }

  try {
    const elections = await fetchJson('/api/elections');
    const list = document.getElementById('electionList');

    list.innerHTML = elections.map((election) => `
      <div class="election-card">
        <header>
          <h4>${election.election_name}</h4>
          <span class="badge ${election.status === 'ACTIVE' ? 'success' : election.status === 'UPCOMING' ? 'warning' : 'danger'}">${election.status}</span>
        </header>
        <p>${election.description}</p>
        <p><strong>Type:</strong> ${election.election_type}</p>
        <p><strong>Start:</strong> ${new Date(election.start_datetime).toLocaleString()}</p>
        <p><strong>End:</strong> ${new Date(election.end_datetime).toLocaleString()}</p>
        <a href="/voting?electionId=${election.id}" class="btn btn-primary">View Details</a>
      </div>
    `).join('');
  } catch (error) {
    console.error(error);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/';
    });
  }

  renderElections();
});
