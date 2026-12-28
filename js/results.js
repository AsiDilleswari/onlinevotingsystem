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
    throw new Error(data.message || 'Failed to fetch results');
  }
  return data;
};

const renderResults = async () => {
  if (!token) {
    window.location.href = '/login';
    return;
  }

  const container = document.getElementById('resultsContainer');

  try {
    const elections = await fetchJson('/api/elections');
    const selectedElection = elections.find((e) => e.results_published === 1) || elections[0];
    const results = await fetchJson(`/api/results/${selectedElection.id}`);

    const tableRows = results.results.map((item) => `
      <tr>
        <td>${item.candidate_name}</td>
        <td>${item.party_name}</td>
        <td>${item.vote_count}</td>
        <td>${item.vote_percentage}%</td>
      </tr>
    `).join('');

    const chartLabels = results.results.map((item) => item.candidate_name);
    const chartValues = results.results.map((item) => item.vote_count);

    container.innerHTML = `
      <h3>${results.electionName}</h3>
      <p><strong>Total Votes:</strong> ${results.totalVotes}</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Candidate</th>
              <th>Party</th>
              <th>Votes</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
      <div style="margin-top:30px; max-width:540px;">
        <canvas id="resultsChart"></canvas>
      </div>
    `;

    new Chart(document.getElementById('resultsChart'), {
      type: 'doughnut',
      data: {
        labels: chartLabels,
        datasets: [{
          label: 'Votes',
          data: chartValues,
          backgroundColor: ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#8b5cf6'],
        }],
      },
      options: { responsive: true },
    });
  } catch (error) {
    container.innerHTML = `<div class="alert alert-error">${error.message}</div>`;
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

  renderResults();
});
