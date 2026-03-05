// register.js – Register page logic
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAlert('alert-box');
        const btn = document.getElementById('register-btn');
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const confirm = document.getElementById('confirm-password').value;

        if (!username || !password || !confirm) {
            return showAlert('alert-box', 'All fields are required.');
        }
        if (password !== confirm) {
            return showAlert('alert-box', 'Passwords do not match.');
        }

        setLoading(btn, true);
        try {
            await API.post('/api/auth/register', { username, password });
            showAlert('alert-box', 'Account created! Redirecting to login…', 'success');
            setTimeout(() => { window.location.href = '/login.html'; }, 1500);
        } catch (err) {
            showAlert('alert-box', err.message);
            setLoading(btn, false);
        }
    });
});
