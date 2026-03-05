/**
 * api.js – Shared fetch wrapper
 * - Automatically includes credentials (cookies)
 * - Unified error handling
 * - Redirects to login on 401
 */

const API = {
    /**
     * @param {string} method  HTTP method
     * @param {string} path    API path (e.g. '/api/account')
     * @param {object} body    Request body (optional)
     * @returns {Promise<any>} Parsed JSON response
     */
    async request(method, path, body = null) {
        const options = {
            method,
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
        };
        if (body !== null) {
            options.body = JSON.stringify(body);
        }

        const res = await fetch(path, options);
        const data = await res.json().catch(() => ({}));

        if (res.status === 401) {
            // Not authenticated – redirect to login
            if (!window.location.pathname.includes('login')) {
                window.location.href = '/login.html';
            }
            throw new Error(data.error || 'Authentication required.');
        }

        if (!res.ok) {
            throw new Error(data.error || `Request failed (${res.status})`);
        }

        return data;
    },

    get: (path) => API.request('GET', path),
    post: (path, body) => API.request('POST', path, body),
    put: (path, body) => API.request('PUT', path, body),
    delete: (path) => API.request('DELETE', path),
};

/**
 * Toast notification
 */
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${type === 'success' ? '✅' : '❌'}</span> ${escapeHtml(message)}`;
    container.appendChild(toast);

    setTimeout(() => toast.remove(), 3100);
}

/**
 * Show/hide alert box
 */
function showAlert(elementId, message, type = 'error') {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.className = `alert alert-${type}`;
    el.innerHTML = `<span>${type === 'error' ? '⚠️' : '✅'}</span> ${escapeHtml(message)}`;
    el.classList.remove('hidden');
}

function clearAlert(elementId) {
    const el = document.getElementById(elementId);
    if (el) el.classList.add('hidden');
}

/**
 * Set button loading state
 */
function setLoading(btn, loading) {
    if (!btn) return;
    if (loading) {
        btn.dataset.originalText = btn.innerHTML;
        btn.innerHTML = `<span class="spinner" style="width:16px;height:16px;border-width:2px;"></span> Processing...`;
        btn.disabled = true;
    } else {
        btn.innerHTML = btn.dataset.originalText || btn.innerHTML;
        btn.disabled = false;
    }
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(str) {
    if (typeof str !== 'string') return String(str ?? '');
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Format currency
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

/**
 * Format date/time
 */
function formatDate(dateStr) {
    return new Intl.DateTimeFormat('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    }).format(new Date(dateStr));
}

/**
 * Get current user from /api/auth/me – redirect if not logged in
 */
async function requireAuth() {
    try {
        const data = await API.get('/api/auth/me');
        return data.user;
    } catch {
        window.location.href = '/login.html';
        return null;
    }
}

/**
 * Render navigation sidebar
 */
function renderNav(activeItem, user) {
    const nav = document.getElementById('sidebar-nav');
    const userPill = document.getElementById('user-pill');
    const adminLink = document.getElementById('admin-nav-link');

    if (nav) {
        nav.querySelectorAll('.nav-item').forEach(el => {
            if (el.dataset.page === activeItem) el.classList.add('active');
        });
    }

    if (userPill && user) {
        document.getElementById('nav-username').textContent = user.username;
        document.getElementById('nav-role').textContent = user.role;
        document.getElementById('nav-avatar').textContent = user.username[0].toUpperCase();
    }

    if (adminLink) {
        adminLink.style.display = user?.role === 'admin' ? 'flex' : 'none';
    }

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try { await API.post('/api/auth/logout'); } catch { }
            window.location.href = '/login.html';
        });
    }

    // Mobile hamburger
    const hamburger = document.getElementById('hamburger-btn');
    const sidebar = document.getElementById('sidebar');
    if (hamburger && sidebar) {
        hamburger.addEventListener('click', () => sidebar.classList.toggle('open'));
        document.addEventListener('click', (e) => {
            if (!sidebar.contains(e.target) && !hamburger.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        });
    }
}
