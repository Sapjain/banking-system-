// transactions.js – Transaction history page logic
let currentPage = 1;

async function loadTransactions(page) {
    const content = document.getElementById('tx-content');
    content.innerHTML = '<div class="skeleton skeleton-card" style="margin-bottom:8px"></div><div class="skeleton skeleton-card"></div>';

    try {
        const { transactions, pagination } = await API.get(`/api/transaction/history?page=${page}`);
        currentPage = page;

        if (transactions.length === 0) {
            content.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">💳</div>
          <h3>No transactions yet</h3>
          <p>Make your first transfer to see your history</p>
          <a href="/transfer.html" class="btn btn-primary btn-sm" style="margin-top:16px">Send Money</a>
        </div>`;
            document.getElementById('pagination').innerHTML = '';
            return;
        }

        content.innerHTML = `
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Date &amp; Time</th>
              <th>Counterparty</th>
              <th>Description</th>
              <th>Type</th>
              <th style="text-align:right">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${transactions.map(t => `
              <tr>
                <td class="text-muted text-sm">${escapeHtml(formatDate(t.timestamp))}</td>
                <td>${escapeHtml(t.counterparty || 'System')}</td>
                <td class="text-muted text-sm">${escapeHtml(t.description || '—')}</td>
                <td><span class="badge badge-${t.type}">${t.type}</span></td>
                <td style="text-align:right" class="amount-${t.type} fw-600">
                  ${t.type === 'debit' ? '-' : '+'}${formatCurrency(t.amount)}
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;

        const pagEl = document.getElementById('pagination');
        pagEl.innerHTML = '';
        if (pagination.pages > 1) {
            const prevBtn = document.createElement('button');
            prevBtn.className = 'page-btn';
            prevBtn.textContent = '← Prev';
            prevBtn.disabled = page === 1;
            prevBtn.onclick = () => loadTransactions(page - 1);
            pagEl.appendChild(prevBtn);

            for (let i = 1; i <= pagination.pages; i++) {
                const btn = document.createElement('button');
                btn.className = `page-btn${i === page ? ' active' : ''}`;
                btn.textContent = i;
                btn.onclick = () => loadTransactions(i);
                pagEl.appendChild(btn);
            }

            const nextBtn = document.createElement('button');
            nextBtn.className = 'page-btn';
            nextBtn.textContent = 'Next →';
            nextBtn.disabled = page === pagination.pages;
            nextBtn.onclick = () => loadTransactions(page + 1);
            pagEl.appendChild(nextBtn);
        }
    } catch (err) {
        content.innerHTML = `<div class="alert alert-error">Failed to load transactions: ${escapeHtml(err.message)}</div>`;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    const user = await requireAuth();
    if (!user) return;
    renderNav('transactions', user);
    loadTransactions(1);
});
