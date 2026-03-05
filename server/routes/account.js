const express = require('express');
const { get, run } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Apply auth middleware to all account routes
router.use(authenticate);

// GET /api/account – get current user's account details
router.get('/', async (req, res) => {
    try {
        const account = await get(
            `SELECT a.account_id, a.balance, a.created_at, u.username, u.role
       FROM accounts a
       JOIN users u ON u.id = a.user_id
       WHERE a.user_id = ?`,
            [req.user.id]
        );

        if (!account) {
            return res.status(404).json({ error: 'Account not found.' });
        }

        return res.json({ account });
    } catch (err) {
        console.error('[Account] GET error:', err);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

// PUT /api/account/update – update username
router.put('/update', async (req, res) => {
    const { username } = req.body;
    if (!username || typeof username !== 'string' || username.trim().length < 3) {
        return res.status(400).json({ error: 'Username must be at least 3 characters.' });
    }
    const clean = username.trim().replace(/[^a-zA-Z0-9_]/g, '');
    if (clean.length < 3) {
        return res.status(400).json({ error: 'Username contains invalid characters.' });
    }

    try {
        const existing = await get('SELECT id FROM users WHERE username = ? AND id != ?', [clean, req.user.id]);
        if (existing) {
            return res.status(409).json({ error: 'Username already taken.' });
        }
        await run('UPDATE users SET username = ? WHERE id = ?', [clean, req.user.id]);
        return res.json({ message: 'Username updated successfully.' });
    } catch (err) {
        console.error('[Account] PUT error:', err);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

module.exports = router;
