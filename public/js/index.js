// index.js – Landing page redirect logic
document.addEventListener('DOMContentLoaded', () => {
    API.get('/api/auth/me')
        .then(() => { window.location.href = '/dashboard.html'; })
        .catch(() => { window.location.href = '/login.html'; });
});
