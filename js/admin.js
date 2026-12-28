const token = localStorage.getItem('token');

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

const renderAdminDashboard = async () => {
  if (!token) {
    window.location.href = '/admin-login';
    return;
  }

  try {
    const dashboard = await fetchJson('/api/admin/dashboard');
    const stats = await fetchJson('/api/admin/statistics');
    const statsContainer = document.getElementById('adminStats');
    statsContainer.innerHTML = `
      <div class="stat-box"><span>${dashboard.totalVoters}</span><small>Total Voters</small></div>
      <div class="stat-box"><span>${dashboard.totalElections}</span><small>Total Elections</small></div>
      <div class="stat-box"><span>${dashboard.activeElections}</span><small>Active Elections</small></div>
      <div class="stat-box"><span>${dashboard.totalCandidates}</span><small>Total Candidates</small></div>
      <div class="stat-box"><span>${dashboard.totalVotes}</span><small>Total Votes</small></div>
      <div class="stat-box"><span>${dashboard.completedElections}</span><small>Completed Elections</small></div>
      <div class="stat-box"><span>${stats.participationRate}%</span><small>Participation</small></div>
    `;

    const activityContainer = document.getElementById('recentActivity');
    activityContainer.innerHTML = dashboard.recentActivity.map((item) => `
      <div class="activity-item">
        <strong>${item.action}</strong>
        <p>${item.description}</p>
        <small>${new Date(item.created_at).toLocaleString()}</small>
      </div>
    `).join('');

    const labels = stats.electionStats.map((item) => item.election_name);
    const values = stats.electionStats.map((item) => Number(item.total_votes || 0));

    if (typeof Chart !== 'undefined') {
      new Chart(document.getElementById('statsChart'), {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Votes per Election',
            data: values,
            backgroundColor: '#2563eb',
          }],
        },
        options: { responsive: true },
      });
    }
  } catch (error) {
    console.error(error);
  }
};

const renderVoters = async () => {
  try {
    const voters = await fetchJson('/api/voters');
    const container = document.getElementById('voterTableContainer');
    container.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Voter ID</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            ${voters.map((voter) => `
              <tr>
                <td>${voter.name}</td>
                <td>${voter.email}</td>
                <td>${voter.voter_id}</td>
                <td>${voter.status}</td>
                <td>
                  <button class="btn btn-warning" data-action="toggle-voter" data-id="${voter.id}">${voter.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.querySelectorAll('[data-action="toggle-voter"]').forEach((button) => {
      button.addEventListener('click', async () => {
        const id = button.dataset.id;
        const currentStatus = button.textContent.includes('Deactivate') ? 'INACTIVE' : 'ACTIVE';
        await fetchJson(`/api/voters/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ status: currentStatus }),
        });
        renderVoters();
      });
    });
  } catch (error) {
    console.error(error);
  }
};

const renderElectionsTable = async () => {
  try {
    const elections = await fetchJson('/api/elections');
    const container = document.getElementById('electionTableContainer');
    container.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Name</th><th>Type</th><th>Status</th><th>Start</th><th>End</th><th>Action</th></tr>
          </thead>
          <tbody>
            ${elections.map((election) => `
              <tr>
                <td>${election.election_name}</td>
                <td>${election.election_type}</td>
                <td>${election.status}</td>
                <td>${new Date(election.start_datetime).toLocaleString()}</td>
                <td>${new Date(election.end_datetime).toLocaleString()}</td>
                <td>
                  <button class="btn btn-primary" data-election-action="activate" data-id="${election.id}">Activate</button>
                  <button class="btn btn-danger" data-election-action="delete" data-id="${election.id}">Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.querySelectorAll('[data-election-action="activate"]').forEach((button) => {
      button.addEventListener('click', async () => {
        const id = button.dataset.id;
        await fetchJson(`/api/elections/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'ACTIVE' }),
        });
        renderElectionsTable();
      });
    });

    document.querySelectorAll('[data-election-action="delete"]').forEach((button) => {
      button.addEventListener('click', async () => {
        const id = button.dataset.id;
        await fetchJson(`/api/elections/${id}`, { method: 'DELETE' });
        renderElectionsTable();
      });
    });
  } catch (error) {
    console.error(error);
  }
};

const renderCandidatesTable = async () => {
  try {
    const elections = await fetchJson('/api/elections');
    const container = document.getElementById('candidateTableContainer');
    const rows = [];

    for (const election of elections) {
      const candidates = await fetchJson(`/api/candidates?electionId=${election.id}`);
      rows.push(...candidates.map((candidate) => `
        <tr>
          <td>${election.election_name}</td>
          <td>${candidate.candidate_name}</td>
          <td>${candidate.party_name}</td>
          <td>${candidate.status}</td>
          <td><button class="btn btn-danger" data-candidate-delete="${candidate.id}">Delete</button></td>
        </tr>
      `));
    }

    container.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Election</th><th>Candidate</th><th>Party</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>${rows.join('')}</tbody>
        </table>
      </div>
    `;

    document.querySelectorAll('[data-candidate-delete]').forEach((button) => {
      button.addEventListener('click', async () => {
        const id = button.dataset.candidateDelete;
        await fetchJson(`/api/candidates/${id}`, { method: 'DELETE' });
        renderCandidatesTable();
      });
    });
  } catch (error) {
    console.error(error);
  }
};

document.addEventListener('DOMContentLoaded', async () => {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/';
    });
  }

  if (document.getElementById('adminStats')) {
    renderAdminDashboard();
  }

  if (document.getElementById('voterTableContainer')) {
    renderVoters();
  }

  if (document.getElementById('electionForm')) {
    try {
      const elections = await fetchJson('/api/elections');
      const form = document.getElementById('electionForm');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const payload = {
          electionName: document.getElementById('electionName').value,
          description: document.getElementById('electionDescription').value,
          electionType: document.getElementById('electionType').value,
          startDate: document.getElementById('startDate').value,
          startTime: document.getElementById('startTime').value,
          endDate: document.getElementById('endDate').value,
          endTime: document.getElementById('endTime').value,
          status: document.getElementById('electionStatus').value,
        };

        const response = await fetch('/api/elections', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        const data = await response.json();
        if (!response.ok) {
          alert(data.message || 'Could not create election.');
          return;
        }
        form.reset();
        renderElectionsTable();
      });
    } catch (error) {
      console.error(error);
    }
    renderElectionsTable();
  }

  if (document.getElementById('candidateForm')) {
    try {
      const elections = await fetchJson('/api/elections');
      const select = document.getElementById('candidateElectionId');
      select.innerHTML = elections.map((election) => `<option value="${election.id}">${election.election_name}</option>`).join('');

      const form = document.getElementById('candidateForm');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const payload = {
          electionId: document.getElementById('candidateElectionId').value,
          candidateName: document.getElementById('candidateName').value,
          partyName: document.getElementById('partyName').value,
          partySymbol: document.getElementById('partySymbol').value,
          candidatePhoto: document.getElementById('candidatePhoto').value,
          description: document.getElementById('candidateDescription').value,
          status: document.getElementById('candidateStatus').value,
        };

        const response = await fetch('/api/candidates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        const data = await response.json();
        if (!response.ok) {
          alert(data.message || 'Could not create candidate.');
          return;
        }
        form.reset();
        renderCandidatesTable();
      });
    } catch (error) {
      console.error(error);
    }
    renderCandidatesTable();
  }
});
