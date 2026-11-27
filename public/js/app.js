'use strict';

document.addEventListener('DOMContentLoaded', async () => {
  const statusEl = document.getElementById('server-status');
  if (!statusEl) return;

  try {
    const response = await fetch('/api/health');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    statusEl.textContent = `Connected to PantryPal Express backend (${data.service}).`;
  } catch (err) {
    statusEl.classList.add('is-error');
    statusEl.textContent = `Could not reach backend health endpoint: ${err.message}`;
  }
});
