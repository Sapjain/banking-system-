// transfer.js – Transfer funds page logic
document.addEventListener('DOMContentLoaded', async () => {
    const user = await requireAuth();
    if (!user) return;
    renderNav('transfer', user);

    let myBalance = 0;
    try {
        const { account } = await API.get('/api/account');
        myBalance = account.balance;
        document.getElementById('current-balance').textContent = formatCurrency(account.balance);
        document.getElementById('my-account-number').textContent = String(account.account_id).padStart(8, '0');
    } catch (err) {
        showToast(err.message, 'error');
    }

    const toInput = document.getElementById('to-account');
    const amtInput = document.getElementById('amount');
    const preview = document.getElementById('preview');

    function updatePreview() {
        const acc = toInput.value.trim();
        const amt = parseFloat(amtInput.value);
        if (acc && amt > 0) {
            document.getElementById('preview-account').textContent = acc.padStart(8, '0');
            document.getElementById('preview-amount').textContent = '-' + formatCurrency(amt);
            preview.classList.remove('hidden');
        } else {
            preview.classList.add('hidden');
        }
    }
    toInput.addEventListener('input', updatePreview);
    amtInput.addEventListener('input', updatePreview);

    document.getElementById('transfer-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAlert('alert-box');
        const btn = document.getElementById('transfer-btn');
        const toAccountId = parseInt(toInput.value);
        const amount = parseFloat(amtInput.value);
        const description = document.getElementById('description').value.trim();

        if (!toAccountId || isNaN(toAccountId)) return showAlert('alert-box', 'Enter a valid account number.');
        if (!amount || amount <= 0) return showAlert('alert-box', 'Enter a valid amount greater than 0.');
        if (amount > myBalance) return showAlert('alert-box', `Insufficient funds. Your balance is ${formatCurrency(myBalance)}.`);

        setLoading(btn, true);
        try {
            const result = await API.post('/api/transaction', { toAccountId, amount, description });
            showToast(result.message, 'success');
            myBalance = result.newBalance;
            document.getElementById('current-balance').textContent = formatCurrency(myBalance);
            document.getElementById('transfer-form').reset();
            preview.classList.add('hidden');
        } catch (err) {
            showAlert('alert-box', err.message);
        } finally {
            setLoading(btn, false);
        }
    });
});
