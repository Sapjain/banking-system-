// account.js – Account details page logic
document.addEventListener('DOMContentLoaded', async () => {
    const user = await requireAuth();
    if (!user) return;
    renderNav('account', user);

    try {
        const { account } = await API.get('/api/account');
        document.getElementById('balance-display').textContent = formatCurrency(account.balance);
        document.getElementById('acct-number').textContent = String(account.account_id).padStart(8, '0');
        document.getElementById('acct-username').textContent = escapeHtml(account.username);
        document.getElementById('acct-created').textContent = formatDate(account.created_at);
        document.getElementById('acct-role').innerHTML =
            `<span class="badge badge-${account.role}">${account.role}</span>`;
    } catch (err) {
        showToast(err.message, 'error');
    }

    document.getElementById('update-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('update-btn');
        const username = document.getElementById('new-username').value.trim();
        if (!username) return showAlert('update-alert', 'Username cannot be empty.');
        setLoading(btn, true);
        try {
            await API.put('/api/account/update', { username });
            showAlert('update-alert', 'Username updated! Please log in again.', 'success');
            setTimeout(() => { API.post('/api/auth/logout').finally(() => { window.location.href = '/login.html'; }); }, 1500);
        } catch (err) {
            showAlert('update-alert', err.message);
        } finally {
            setLoading(btn, false);
        }
    });
});
