const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const DEMO_USERS = [
  { username: 'admin', password: 'admin123', role: 'Admin' },
  { username: 'manager', password: 'manager123', role: 'Inventory Manager' },
  { username: 'analyst', password: 'analyst123', role: 'Analyst' }
];

function login(req, res) {
  const { username, password } = req.body || {};
  const user = DEMO_USERS.find((candidate) => candidate.username === username);
  const supplied = crypto.createHash('sha256').update(String(password || '')).digest();
  const expected = crypto.createHash('sha256').update(user ? user.password : 'invalid-password').digest();
  if (!user || !crypto.timingSafeEqual(supplied, expected)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  const token = jwt.sign(
    { sub: user.username, role: user.role },
    process.env.JWT_SECRET || 'local-development-secret-change-me',
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
  return res.json({ token, user: { username: user.username, role: user.role } });
}

module.exports = { login };
