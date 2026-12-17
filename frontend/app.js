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

async function handleManualTokenSave(event) {
  event.preventDefault();

  const form = event.target;
  const saveBtn = form.querySelector('#save-token-btn');
  const feedbackEl = document.querySelector('#auth-feedback');
  const rawToken = form.token.value
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim();

  if (!rawToken) {
    showFeedback(feedbackEl, 'Tempelkan token JWT terlebih dahulu sebelum menyimpan.', 'error');
    return;
  }

  showFeedback(feedbackEl, '');
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Memverifikasi...';
  }

  localStorage.setItem('token', rawToken);

  try {
    const result = await apiFetch('/auth/me');
    const user = result?.user || {};
    const role = user.role || 'user';

    localStorage.setItem('userRole', role);
    localStorage.setItem('userName', user.name || '');
    localStorage.setItem('userEmail', user.email || '');

    form.reset();
    updateAuthUI();

    if (role === 'admin') {
      showFeedback(
        feedbackEl,
        `Token valid! Login sebagai ${user.name || 'Admin'} (role: admin).`,
        'success'
      );
    } else {
      showFeedback(
        feedbackEl,
        `Token valid sebagai ${user.name || user.email || 'User'} (role: ${role}). Role non-admin akan mendapat 403 saat tambah/hapus buku.`,
        'info'
      );
    }
  } catch (error) {
    if (error.status === 401) {
      showFeedback(feedbackEl, 'Token JWT tidak valid atau sudah kedaluwarsa (401).', 'error');
    } else {
      clearAuthStorage();
      updateAuthUI();
      showFeedback(feedbackEl, `Gagal memverifikasi token: ${error.message}`, 'error');
    }
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Simpan Token';
    }
  }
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

function clearFieldErrors(form) {
  form.querySelectorAll('[id^="error-"]').forEach((el) => {
    el.textContent = '';
  });

  form.querySelectorAll('[aria-invalid="true"]').forEach((input) => {
    input.removeAttribute('aria-invalid');
  });
}

function showFieldErrors(form, errors = {}) {
  let firstInvalidInput = null;

  Object.entries(errors).forEach(([field, messages]) => {
    const errorEl = form.querySelector(`#error-${field}`);
    const inputEl = form.querySelector(`[name="${field}"]`);
    const firstMessage = Array.isArray(messages) ? messages[0] : String(messages);

    if (errorEl) {
      errorEl.textContent = firstMessage;
    }

    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
      if (!firstInvalidInput) {
        firstInvalidInput = inputEl;
      }
    }
  });

  if (firstInvalidInput) {
    firstInvalidInput.focus();
  }
}

function renderBooks(books) {
  const listEl = document.querySelector('#book-list');
  const countEl = document.querySelector('#book-count');

  if (!listEl || !countEl) return;

  listEl.replaceChildren();
  countEl.textContent = `${books.length} buku ditemukan`;

  if (books.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'empty-state';
    emptyItem.textContent = 'Belum ada buku di katalog. Tambahkan buku pertama melalui form di samping.';
    listEl.appendChild(emptyItem);
    return;
  }

  books.forEach((book) => {
    const item = document.createElement('li');
    item.className = 'book-card';

    const info = document.createElement('div');
    info.className = 'book-info';

    const titleEl = document.createElement('h3');
    titleEl.className = 'book-title';
    titleEl.textContent = book.title || 'Tanpa Judul';

    const authorEl = document.createElement('p');
    authorEl.className = 'book-author';
    authorEl.textContent = `Penulis: ${book.author || '-'}`;

    info.append(titleEl, authorEl);

    const actions = document.createElement('div');
    actions.className = 'book-actions';

    const statusPill = document.createElement('span');
    statusPill.className = 'availability-pill';
    const isAvailable = Boolean(book.is_available);
    statusPill.dataset.available = String(isAvailable);
    statusPill.textContent = isAvailable ? 'Tersedia' : 'Dipinjam';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-danger';
    deleteBtn.textContent = 'Hapus';
    deleteBtn.setAttribute('aria-label', `Hapus buku ${book.title || ''}`.trim());
    deleteBtn.addEventListener('click', () => deleteBook(book.id, book.title));

    actions.append(statusPill, deleteBtn);
    item.append(info, actions);
    listEl.appendChild(item);
  });
}

async function getBooks({ preserveStatus = false } = {}) {
  const statusEl = document.querySelector('#status-message');
  const countEl = document.querySelector('#book-count');

  if (!preserveStatus) {
    showFeedback(statusEl, 'Memuat data...', 'loading');
  }
  if (countEl) {
    countEl.textContent = 'Memuat data...';
  }

  try {
    const result = await apiFetch('/books');
    const books = Array.isArray(result?.data) ? result.data : [];

    if (!preserveStatus) {
      showFeedback(statusEl, '');
    }
    renderBooks(books);
  } catch (error) {
    if (countEl) {
      countEl.textContent = 'Gagal memuat katalog';
    }
    showFeedback(
      statusEl,
      `Gagal memuat data: ${error.message} Pastikan server Laravel berjalan di http://127.0.0.1:8000 dan CORS sudah dikonfigurasi.`,
      'error'
    );
  }
}

async function submitBook(event) {
  event.preventDefault();

  const form = event.target;
  const submitBtn = form.querySelector('#book-submit-btn');
  const feedbackEl = document.querySelector('#form-feedback');

  clearFieldErrors(form);
  showFeedback(feedbackEl, '');

  submitBtn.disabled = true;
  submitBtn.textContent = 'Menyimpan...';

  const payload = {
    title: form.title.value.trim(),
    author: form.author.value.trim(),
  };

  try {
    await apiFetch('/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    form.reset();
    showFeedback(feedbackEl, 'Buku berhasil ditambahkan ke katalog.', 'success');
    await getBooks({ preserveStatus: true });
  } catch (error) {
    if (error.status === 422) {
      showFieldErrors(form, error.body?.errors || {});
      showFeedback(feedbackEl, 'Periksa kembali kolom yang masih salah.', 'error');
    } else if (error.status === 403) {
      showFeedback(
        feedbackEl,
        'Akses ditolak (403): hanya akun admin yang dapat menambah buku.',
        'error'
      );
    } else if (error.status === 401) {
      showFeedback(
        feedbackEl,
        'Belum login atau sesi berakhir (401). Silakan login sebagai admin terlebih dahulu.',
        'error'
      );
    } else {
      showFeedback(feedbackEl, `Gagal menyimpan buku: ${error.message}`, 'error');
    }
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Simpan Buku';
  }
}

async function deleteBook(bookId, bookTitle) {
  const label = bookTitle ? `"${bookTitle}"` : 'ini';
  const confirmed = confirm(`Yakin ingin menghapus buku ${label}? Tindakan ini tidak dapat dibatalkan.`);
  if (!confirmed) {
    return;
  }

  const statusEl = document.querySelector('#status-message');

  try {
    await apiFetch(`/books/${bookId}`, { method: 'DELETE' });
    showFeedback(statusEl, 'Buku berhasil dihapus dari katalog.', 'success');
    await getBooks({ preserveStatus: true });
  } catch (error) {
    if (error.status === 403) {
      showFeedback(
        statusEl,
        'Akses ditolak (403): hanya akun admin yang dapat menghapus buku.',
        'error'
      );
    } else if (error.status === 404) {
      showFeedback(
        statusEl,
        'Buku tidak ditemukan (404), kemungkinan sudah dihapus sebelumnya.',
        'error'
      );
      await getBooks({ preserveStatus: true });
    } else if (error.status === 401) {
      showFeedback(
        statusEl,
        'Belum login atau sesi berakhir (401). Silakan login sebagai admin untuk menghapus buku.',
        'error'
      );
    } else {
      showFeedback(statusEl, `Gagal menghapus buku: ${error.message}`, 'error');
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updateAuthUI();

  document.querySelector('#login-form')?.addEventListener('submit', handleLogin);
  document.querySelector('#token-form')?.addEventListener('submit', handleManualTokenSave);
  document.querySelector('#clear-token-btn')?.addEventListener('click', handleClearToken);
  document.querySelector('#logout-btn')?.addEventListener('click', handleLogout);

  const bookForm = document.querySelector('#book-form');
  bookForm?.addEventListener('submit', submitBook);
  bookForm?.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', () => {
      const errorEl = bookForm.querySelector(`#error-${input.name}`);
      if (errorEl) {
        errorEl.textContent = '';
      }
      input.removeAttribute('aria-invalid');
    });
  });

  document.querySelector('#refresh-btn')?.addEventListener('click', () => getBooks());

  getBooks();
});
