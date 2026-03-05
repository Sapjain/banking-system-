const express = require('express');
const { body, validationResult } = require('express-validator');
const { get, run, all } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// POST /api/transaction – transfer funds
router.post(
    '/',
    [
        body('toAccountId').isInt({ min: 1 }).withMessage('Invalid destination account.'),
        body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0.'),
        body('description').optional().trim().isLength({ max: 100 }).withMessage('Description too long.'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: errors.array()[0].msg });
        }

        const { toAccountId, amount, description } = req.body;

        try {
            // Get sender's account
            const senderAccount = await get(
                'SELECT account_id, balance FROM accounts WHERE user_id = ?',
                [req.user.id]
            );
            if (!senderAccount) {
                return res.status(404).json({ error: 'Your account was not found.' });
            }
            if (senderAccount.account_id === parseInt(toAccountId)) {
                return res.status(400).json({ error: 'Cannot transfer to your own account.' });
            }

            // Get receiver's account
            const receiverAccount = await get(
                'SELECT account_id, balance FROM accounts WHERE account_id = ?',
                [toAccountId]
            );
            if (!receiverAccount) {
                return res.status(404).json({ error: 'Destination account not found.' });
            }

            if (senderAccount.balance < amount) {
                return res.status(400).json({ error: 'Insufficient funds.' });
            }

            // Atomic transfer
            await run(
                'UPDATE accounts SET balance = balance - ? WHERE account_id = ?',
                [amount, senderAccount.account_id]
            );
            await run(
                'UPDATE accounts SET balance = balance + ? WHERE account_id = ?',
                [amount, receiverAccount.account_id]
            );
            await run(
                'INSERT INTO transactions (sender_id, receiver_id, amount, description) VALUES (?, ?, ?, ?)',
                [senderAccount.account_id, receiverAccount.account_id, amount, description || null]
            );

            const updatedAccount = await get(
                'SELECT balance FROM accounts WHERE account_id = ?',
                [senderAccount.account_id]
            );

            return res.json({
                message: `Successfully transferred $${parseFloat(amount).toFixed(2)}.`,
                newBalance: updatedAccount.balance,
            });
        } catch (err) {
            console.error('[Transaction] POST error:', err);
            return res.status(500).json({ error: 'Internal server error.' });
        }
    }
);

// GET /api/transaction/history – paginated transaction list
router.get('/history', async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = 10;
    const offset = (page - 1) * limit;

    try {
        const account = await get(
            'SELECT account_id FROM accounts WHERE user_id = ?',
            [req.user.id]
        );
        if (!account) {
            return res.status(404).json({ error: 'Account not found.' });
        }

        const accountId = account.account_id;

        const transactions = await all(
            `SELECT
         t.transaction_id,
         t.amount,
         t.description,
         t.timestamp,
         t.sender_id,
         t.receiver_id,
         CASE WHEN t.sender_id = ? THEN 'debit' ELSE 'credit' END AS type,
         CASE WHEN t.sender_id = ? THEN u_recv.username ELSE u_send.username END AS counterparty
       FROM transactions t
       LEFT JOIN accounts a_send ON a_send.account_id = t.sender_id
       LEFT JOIN accounts a_recv ON a_recv.account_id = t.receiver_id
       LEFT JOIN users u_send ON u_send.id = a_send.user_id
       LEFT JOIN users u_recv ON u_recv.id = a_recv.user_id
       WHERE t.sender_id = ? OR t.receiver_id = ?
       ORDER BY t.timestamp DESC
       LIMIT ? OFFSET ?`,
            [accountId, accountId, accountId, accountId, limit, offset]
        );

        const countRow = await get(
            `SELECT COUNT(*) AS total FROM transactions WHERE sender_id = ? OR receiver_id = ?`,
            [accountId, accountId]
        );

        return res.json({
            transactions,
            pagination: {
                page,
                limit,
                total: countRow.total,
                pages: Math.ceil(countRow.total / limit),
            },
        });
    } catch (err) {
        console.error('[Transaction] History error:', err);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

module.exports = router;
