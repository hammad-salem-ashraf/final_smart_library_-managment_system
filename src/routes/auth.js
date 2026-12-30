const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { audit } = require('../services/auditService');
const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const [rows] = await pool.query(`SELECT u.*,r.name role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.email=?`, [email]);
    const user = rows[0];
    const valid = user ? await bcrypt.compare(password, user.password_hash) : false;
    await pool.execute('INSERT INTO login_history(user_id,success,ip_address,user_agent) VALUES(?,?,?,?)', [user?.id || null, valid, req.ip, req.get('user-agent') || '']);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });
    if (user.status !== 'active') return res.status(403).json({ error: `Account is ${user.status}` });
    await pool.execute('UPDATE users SET last_login=CURRENT_TIMESTAMP WHERE id=?', [user.id]);
    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role, identifier: user.identifier, profile_image: user.profile_image || null };
    await audit(req, 'LOGIN','user',user.id,'Successful login');
    res.json({ user: req.session.user });
  } catch (error) { next(error); }
});

router.post('/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
router.get('/session', (req, res) => res.json({ authenticated: Boolean(req.session.user), user: req.session.user || null }));

module.exports = router;
