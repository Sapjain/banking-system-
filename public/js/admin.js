// admin.js – Admin panel page logic
let pendingDeleteId = null;

function openModal(userId, username) {
  pendingDeleteId = userId;
  document.getElementById('modal-message').textContent =
    `This will permanently delete user "${username}" and their account. This cannot be undone.`;
  document.getElementById('modal-overlay').style.display = 'flex';
}

function closeModal() {
  pendingDeleteId = null;
  document.getElementById('modal-overlay').style.display = 'none';
}

async function loadData() {
  try {
    const { stats } = await API.get('/api/admin/stats');
    document.getElementById('stat-users').textContent = stats.totalUsers;
    document.getElementById('stat-tx').textContent = stats.totalTransactions;
    document.getElementById('stat-balance').textContent = formatCurrency(stats.totalDeposited);

    const { users } = await API.get('/api/admin/users');
    const content = document.getElementById('users-content');

    if (users.length === 0) {
      content.innerHTML = `<div class="empty-state"><div class="empty-icon">👥</div><h3>No users found</h3></div>`;
      return;
    }

    content.innerHTML = `
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Username</th>
              <th>Role</th>
              <th>Account #</th>
              <th style="text-align:right">Balance</th>
              <th>Member Since</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${users.map(u => `
              <tr>
                <td class="text-muted text-sm">#${u.id}</td>
                <td>
                  <div style="display:flex;align-items:center;gap:8px">
                    <div style="width:28px;height:28px;background:${u.role === 'admin' ? 'var(--color-admin)' : 'var(--color-primary)'};border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700">
                      ${escapeHtml(u.username[0].toUpperCase())}
                    </div>
                    <span class="fw-600">${escapeHtml(u.username)}</span>
                  </div>
                </td>
                <td><span class="badge badge-${u.role}">${u.role}</span></td>
                <td class="text-sm">${u.account_id ? String(u.account_id).padStart(8, '0') : '—'}</td>
                <td style="text-align:right" class="fw-600">${u.balance != null ? formatCurrency(u.balance) : '—'}</td>
                <td class="text-muted text-sm">${formatDate(u.created_at)}</td>
                <td>
                  ${u.role !== 'admin' ? `
                    <button class="btn btn-danger btn-sm delete-user-btn"
                      data-id="${u.id}" data-username="${escapeHtml(u.username)}">
                      🗑️ Delete
                    </button>` : '<span class="text-muted text-xs">Protected</span>'}
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  } catch (err) {
    showToast(err.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await requireAuth();
  if (!user) return;

  if (user.role !== 'admin') {
    showToast('Access denied. Admin only.', 'error');
    setTimeout(() => { window.location.href = '/dashboard.html'; }, 1500);
    return;
  }

  renderNav('admin', user);
  loadData();

  // Event Listeners
  document.getElementById('admin-refresh-btn').addEventListener('click', loadData);
  document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);

  // Event delegation for delete buttons
  document.getElementById('users-content').addEventListener('click', (e) => {
    const btn = e.target.closest('.delete-user-btn');
    if (btn) {
      openModal(btn.dataset.id, btn.dataset.username);
    }
  });

  document.getElementById('modal-confirm-btn').addEventListener('click', async () => {
    if (!pendingDeleteId) return;
    const btn = document.getElementById('modal-confirm-btn');
    setLoading(btn, true);
    try {
      await API.delete(`/api/admin/user/${pendingDeleteId}`);
      showToast('User deleted successfully', 'success');
      closeModal();
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
      closeModal();
    } finally {
      setLoading(btn, false);
    }
  });
});
