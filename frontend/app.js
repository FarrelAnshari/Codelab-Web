const API_BASE_URL = 'http://127.0.0.1:8000/api';

function showFeedback(element, message, type = 'info') {
  if (!element) return;
  if (!message) {
    element.textContent = '';
    element.hidden = true;
    element.removeAttribute('data-type');
    return;
  }

  element.textContent = message;
  element.dataset.type = type;
  element.hidden = false;
}

function clearAuthStorage() {
  localStorage.removeItem('token');
  localStorage.removeItem('userRole');
  localStorage.removeItem('userName');
  localStorage.removeItem('userEmail');
}

function updateAuthUI() {
  const badgeEl = document.querySelector('#auth-status-badge');
  const logoutBtn = document.querySelector('#logout-btn');
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('userRole');
  const name = localStorage.getItem('userName');

  if (!badgeEl || !logoutBtn) return;

  if (!token) {
    badgeEl.textContent = 'Belum login';
    badgeEl.dataset.state = 'guest';
    logoutBtn.hidden = true;
    return;
  }

  logoutBtn.hidden = false;

  if (role === 'admin') {
    badgeEl.textContent = name ? `Admin: ${name}` : 'Login: Admin';
    badgeEl.dataset.state = 'admin';
  } else if (role) {
    badgeEl.textContent = name ? `${name} (${role})` : `Login: ${role}`;
    badgeEl.dataset.state = 'user';
  } else {
    badgeEl.textContent = 'Token tersimpan';
    badgeEl.dataset.state = 'admin';
  }
}

function handleExpiredSession() {
  clearAuthStorage();
  updateAuthUI();

  const authDetails = document.querySelector('#auth-details');
  if (authDetails) {
    authDetails.open = true;
  }

  const message = 'Sesi berakhir atau token tidak valid (401). Silakan login ulang sebagai admin.';
  showFeedback(document.querySelector('#auth-feedback'), message, 'error');
  showFeedback(document.querySelector('#status-message'), message, 'error');
}

async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const headers = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (!(options.body instanceof FormData) && options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    const errorBody = await response.json().catch(() => null);
    if (endpoint !== '/auth/login') {
      handleExpiredSession();
    }
    const error = new Error(
      errorBody?.message || 'Sesi berakhir atau token tidak valid. Silakan login ulang.'
    );
    error.status = 401;
    error.body = errorBody;
    throw error;
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const error = new Error(errorBody?.message || 'Terjadi kesalahan pada server.');
    error.status = response.status;
    error.body = errorBody;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

async function handleLogin(event) {
  event.preventDefault();

  const form = event.target;
  const submitBtn = form.querySelector('#login-submit-btn');
  const feedbackEl = document.querySelector('#auth-feedback');
  const email = form.email.value.trim();
  const password = form.password.value;

  showFeedback(feedbackEl, '');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Memproses...';

  try {
    const result = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    localStorage.setItem('token', result.token);
    localStorage.setItem('userRole', result.user?.role || '');
    localStorage.setItem('userName', result.user?.name || '');
    localStorage.setItem('userEmail', result.user?.email || '');

    form.reset();
    updateAuthUI();

    const roleLabel = result.user?.role || 'user';
    showFeedback(
      feedbackEl,
      `Login berhasil sebagai ${result.user?.name || email} (role: ${roleLabel}).`,
      roleLabel === 'admin' ? 'success' : 'info'
    );
  } catch (error) {
    if (error.status === 422 && error.body?.errors) {
      const firstError = Object.values(error.body.errors)[0]?.[0];
      showFeedback(feedbackEl, firstError || error.message, 'error');
    } else if (error.status === 401) {
      showFeedback(feedbackEl, 'Email atau password salah (401).', 'error');
    } else {
      showFeedback(feedbackEl, `Gagal login: ${error.message}`, 'error');
    }
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Masuk';
  }
}

function handleManualTokenSave(event) {
  event.preventDefault();

  const form = event.target;
  const feedbackEl = document.querySelector('#auth-feedback');
  const rawToken = form.token.value.trim().replace(/^Bearer\s+/i, '');

  if (!rawToken) {
    showFeedback(feedbackEl, 'Tempelkan token JWT terlebih dahulu sebelum menyimpan.', 'error');
    return;
  }

  localStorage.setItem('token', rawToken);
  localStorage.removeItem('userRole');
  localStorage.removeItem('userName');
  localStorage.removeItem('userEmail');

  form.reset();
  updateAuthUI();
  showFeedback(feedbackEl, 'Token JWT berhasil disimpan ke localStorage.', 'success');
}

function handleClearToken() {
  clearAuthStorage();
  updateAuthUI();
  showFeedback(document.querySelector('#auth-feedback'), 'Token dihapus dari localStorage.', 'info');
}

async function handleLogout() {
  const logoutBtn = document.querySelector('#logout-btn');
  const feedbackEl = document.querySelector('#auth-feedback');

  logoutBtn.disabled = true;

  try {
    await apiFetch('/auth/logout', { method: 'POST' });
  } catch {
    // Tetap bersihkan token di client meskipun token sudah kedaluwarsa di server.
  } finally {
    clearAuthStorage();
    updateAuthUI();
    logoutBtn.disabled = false;
    showFeedback(feedbackEl, 'Anda telah keluar. Token sudah dihapus.', 'info');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updateAuthUI();

  document.querySelector('#login-form')?.addEventListener('submit', handleLogin);
  document.querySelector('#token-form')?.addEventListener('submit', handleManualTokenSave);
  document.querySelector('#clear-token-btn')?.addEventListener('click', handleClearToken);
  document.querySelector('#logout-btn')?.addEventListener('click', handleLogout);
});
