// login.js – Login page logic
document.addEventListener('DOMContentLoaded', () => {
    // Redirect if already logged in
    API.get('/api/auth/me').then(() => { window.location.href = '/dashboard.html'; }).catch(() => { });

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAlert('alert-box');
        const btn = document.getElementById('login-btn');
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;

        if (!username || !password) {
            return showAlert('alert-box', 'Please enter your username and password.');
        }

        setLoading(btn, true);
        try {
            await API.post('/api/auth/login', { username, password });
            window.location.href = '/dashboard.html';
        } catch (err) {
            showAlert('alert-box', err.message);
            setLoading(btn, false);
        }
    });
});
