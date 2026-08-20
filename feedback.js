const express = require('express');
const db = require('../db/database');
const { optionalAuth, requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/', optionalAuth, (req, res) => {
  const { name, email, message, rating = 5 } = req.body;
  if (!name || !message) {
    return res.status(400).json({ error: 'Name and message are required' });
  }
  const info = db.prepare(`
    INSERT INTO feedback (user_id, name, email, message, rating) VALUES (?, ?, ?, ?, ?)
  `).run(req.user?.id || null, name, email || null, message, rating);
  const entry = db.prepare('SELECT * FROM feedback WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ feedback: entry });
});

router.get('/', (req, res) => {
  const entries = db.prepare('SELECT id, name, message, rating, created_at FROM feedback ORDER BY created_at DESC LIMIT 20').all();
  res.json({ feedback: entries });
});

router.get('/admin/all', requireAuth, requireAdmin, (req, res) => {
  const entries = db.prepare('SELECT * FROM feedback ORDER BY created_at DESC').all();
  res.json({ feedback: entries });
});

module.exports = router;
