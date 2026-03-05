// dashboard.js – Dashboard page logic
document.addEventListener('DOMContentLoaded', async () => {
    const user = await requireAuth();
    if (!user) return;

    renderNav('dashboard', user);
    document.getElementById('greeting-name').textContent = escapeHtml(user.username);

    try {
        const { account } = await API.get('/api/account');
        document.getElementById('balance-display').textContent = formatCurrency(account.balance);
        document.getElementById('acct-id-display').textContent = String(account.account_id).padStart(8, '0');

        const { transactions, pagination } = await API.get('/api/transaction/history?page=1');
        let totalSent = 0, totalReceived = 0;
        transactions.forEach(t => {
            if (t.type === 'debit') totalSent += t.amount;
            if (t.type === 'credit') totalReceived += t.amount;
        });
        document.getElementById('total-sent').textContent = formatCurrency(totalSent);
        document.getElementById('total-received').textContent = formatCurrency(totalReceived);
        document.getElementById('tx-count').textContent = pagination.total;

        const container = document.getElementById('recent-tx-body');
        if (transactions.length === 0) {
            container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">💳</div>
          <h3>No transactions yet</h3>
          <p>Make your first transfer to get started</p>
        </div>`;
        } else {
            const recent = transactions.slice(0, 5);
            container.innerHTML = `
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Counterparty</th><th>Type</th><th>Amount</th>
              </tr>
            </thead>
            <tbody>
              ${recent.map(t => `
                <tr>
                  <td class="text-muted text-sm">${escapeHtml(formatDate(t.timestamp))}</td>
                  <td>${escapeHtml(t.counterparty || 'System')}</td>
                  <td><span class="badge badge-${t.type}">${t.type}</span></td>
                  <td class="amount-${t.type}">${t.type === 'debit' ? '-' : '+'}${formatCurrency(t.amount)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
        }
    } catch (err) {
        console.error(err);
    }
});
