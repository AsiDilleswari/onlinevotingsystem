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
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
};

const getSelectedElection = async () => {
  const params = new URLSearchParams(window.location.search);
  const electionId = params.get('electionId');
  if (!electionId) {
    const elections = await fetchJson('/api/elections');
    const active = elections.find((e) => e.status === 'ACTIVE');
    if (!active) {
      throw new Error('No active election is currently available.');
    }
    return active;
  }

  const election = await fetchJson(`/api/elections/${electionId}`);
  return election;
};

const renderVotingPage = async () => {
  if (!token) {
    window.location.href = '/login';
    return;
  }

  const container = document.getElementById('voteContent');

  try {
    const election = await getSelectedElection();
    const voteStatus = await fetchJson(`/api/votes/status/${election.id}`);
    const candidates = await fetchJson(`/api/candidates?electionId=${election.id}`);

    if (voteStatus.hasVoted) {
      container.innerHTML = `
        <div class="alert alert-success">Your vote has already been recorded for this election.</div>
        <p>Election: ${election.election_name}</p>
        <p>Confirmation ID: ${voteStatus.vote.confirmation_id}</p>
      `;
      return;
    }

    let selectedCandidateId = null;

    const renderCandidateCards = () => {
      container.innerHTML = `
        <h3>${election.election_name}</h3>
        <p>${election.description}</p>
        <div class="vote-candidate-grid">
          ${candidates.map((candidate) => `
            <div class="vote-card">
              <img src="${candidate.candidate_photo || 'https://placehold.co/300x180?text=Candidate'}" alt="${candidate.candidate_name}" />
              <h4>${candidate.candidate_name}</h4>
              <p><strong>Party:</strong> ${candidate.party_name}</p>
              <p><strong>Symbol:</strong> ${candidate.party_symbol}</p>
              <p>${candidate.description}</p>
              <button class="btn btn-primary" data-candidate-id="${candidate.id}">Select</button>
            </div>
          `).join('')}
        </div>
      `;

      container.querySelectorAll('[data-candidate-id]').forEach((button) => {
        button.addEventListener('click', () => {
          selectedCandidateId = button.dataset.candidateId;
          const selected = candidates.find((candidate) => String(candidate.id) === String(selectedCandidateId));
          if (!selected) return;

          container.innerHTML = `
            <div class="alert alert-info">You are about to cast your vote.</div>
            <p><strong>Election:</strong> ${election.election_name}</p>
            <p><strong>Selected Candidate:</strong> ${selected.candidate_name}</p>
            <div style="display:flex; gap:12px; flex-wrap:wrap; margin-top:20px;">
              <button id="confirmVoteBtn" class="btn btn-success">Confirm Vote</button>
              <button id="cancelVoteBtn" class="btn btn-danger">Cancel</button>
            </div>
          `;

          document.getElementById('confirmVoteBtn').addEventListener('click', async () => {
            try {
              const response = await fetchJson('/api/votes', {
                method: 'POST',
                body: JSON.stringify({ electionId: election.id, candidateId: selectedCandidateId }),
              });
              container.innerHTML = `
                <div class="alert alert-success">✓ Vote Successfully Recorded</div>
                <p><strong>Election:</strong> ${election.election_name}</p>
                <p><strong>Confirmation ID:</strong> ${response.confirmationId}</p>
                <p><strong>Date and Time:</strong> ${new Date(response.submittedAt).toLocaleString()}</p>
              `;
            } catch (error) {
              container.innerHTML = `<div class="alert alert-error">${error.message}</div>`;
            }
          });

          document.getElementById('cancelVoteBtn').addEventListener('click', renderCandidateCards);
        });
      });
    };

    renderCandidateCards();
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

  renderVotingPage();
});
