const express = require('express');
const { all, run, get } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes require auth + admin role
router.use(authenticate);
router.use(authorize('admin'));

// GET /api/admin/users – list all users with account info
router.get('/users', async (req, res) => {
    try {
        const users = await all(
            `SELECT u.id, u.username, u.role, u.created_at,
              a.account_id, a.balance
       FROM users u
       LEFT JOIN accounts a ON a.user_id = u.id
       ORDER BY u.created_at DESC`
        );
        return res.json({ users });
    } catch (err) {
        console.error('[Admin] GET users error:', err);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

// DELETE /api/admin/user/:id – delete user (cascades to account)
router.delete('/user/:id', async (req, res) => {
    const userId = parseInt(req.params.id);
    if (!userId || isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID.' });
    }

    // Prevent admin from deleting themselves
    if (userId === parseInt(req.user.id)) {
        return res.status(400).json({ error: 'Cannot delete your own account.' });
    }

    try {
        const user = await get('SELECT id, username FROM users WHERE id = ?', [userId]);
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        // Fetch the user's account to get account_id for transaction cleanup
        const account = await get('SELECT account_id FROM accounts WHERE user_id = ?', [userId]);

        if (account) {
            // Delete transactions referencing this account (no CASCADE on transactions table)
            await run(
                'DELETE FROM transactions WHERE sender_id = ? OR receiver_id = ?',
                [account.account_id, account.account_id]
            );
            // Delete the account itself
            await run('DELETE FROM accounts WHERE account_id = ?', [account.account_id]);
        }

        // Now safe to delete the user
        await run('DELETE FROM users WHERE id = ?', [userId]);

        return res.json({ message: `User "${user.username}" deleted successfully.` });
    } catch (err) {
        console.error('[Admin] DELETE user error:', err);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

// GET /api/admin/stats – platform statistics
router.get('/stats', async (req, res) => {
    try {
        const userCount = await get('SELECT COUNT(*) as count FROM users');
        const txCount = await get('SELECT COUNT(*) as count FROM transactions');
        const totalBalance = await get('SELECT SUM(balance) as total FROM accounts');
        return res.json({
            stats: {
                totalUsers: userCount.count,
                totalTransactions: txCount.count,
                totalDeposited: totalBalance.total || 0,
            },
        });
    } catch (err) {
        console.error('[Admin] Stats error:', err);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

module.exports = router;
