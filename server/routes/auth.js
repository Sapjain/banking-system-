const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { get, run } = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Strict',
    maxAge: 60 * 60 * 1000, // 1 hour
};

// POST /api/auth/register
router.post(
    '/register',
    [
        body('username')
            .trim()
            .isLength({ min: 3, max: 30 })
            .withMessage('Username must be 3–30 characters')
            .matches(/^[a-zA-Z0-9_]+$/)
            .withMessage('Username may only contain letters, numbers, underscores'),
        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters')
            .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter')
            .matches(/[0-9]/).withMessage('Password must contain a number'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: errors.array()[0].msg });
        }

        const { username, password } = req.body;
        try {
            const existing = await get('SELECT id FROM users WHERE username = ?', [username]);
            if (existing) {
                return res.status(409).json({ error: 'Username already taken.' });
            }

            const password_hash = await bcrypt.hash(password, 10);
            const result = await run(
                'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
                [username, password_hash, 'user']
            );

            // Create account with initial balance of $1000
            await run(
                'INSERT INTO accounts (user_id, balance) VALUES (?, ?)',
                [result.lastID, 1000]
            );

            return res.status(201).json({ message: 'Registration successful. You can now log in.' });
        } catch (err) {
            console.error('[Auth] Register error:', err);
            return res.status(500).json({ error: 'Internal server error.' });
        }
    }
);

// POST /api/auth/login
router.post(
    '/login',
    [
        body('username').trim().notEmpty().withMessage('Username is required'),
        body('password').notEmpty().withMessage('Password is required'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: errors.array()[0].msg });
        }

        const { username, password } = req.body;
        try {
            const user = await get(
                'SELECT id, username, password_hash, role FROM users WHERE username = ?',
                [username]
            );

            if (!user) {
                return res.status(401).json({ error: 'Invalid credentials.' });
            }

            const match = await bcrypt.compare(password, user.password_hash);
            if (!match) {
                return res.status(401).json({ error: 'Invalid credentials.' });
            }

            const token = jwt.sign(
                { username: user.username, role: user.role },
                JWT_SECRET,
                { algorithm: 'HS256', expiresIn: JWT_EXPIRES_IN, subject: String(user.id) }
            );

            res.cookie('token', token, COOKIE_OPTIONS);
            return res.json({
                message: 'Login successful.',
                user: { id: user.id, username: user.username, role: user.role },
            });
        } catch (err) {
            console.error('[Auth] Login error:', err);
            return res.status(500).json({ error: 'Internal server error.' });
        }
    }
);

// POST /api/auth/logout
router.post('/logout', (req, res) => {
    res.clearCookie('token', { httpOnly: true, sameSite: 'Strict' });
    return res.json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me – returns current user info if authenticated
router.get('/me', async (req, res) => {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ error: 'Not authenticated.' });

    try {
        const payload = require('jsonwebtoken').verify(token, JWT_SECRET, { algorithms: ['HS256'] });
        const user = await get('SELECT id, username, role FROM users WHERE id = ?', [payload.sub]);
        if (!user) return res.status(401).json({ error: 'User not found.' });
        return res.json({ user });
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token.' });
    }
});

module.exports = router;
