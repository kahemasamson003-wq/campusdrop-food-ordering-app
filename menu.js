const express = require('express');
const db = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/categories', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order').all();
  res.json({ categories });
});

router.get('/', (req, res) => {
  const { category, search } = req.query;
  let query = `
    SELECT m.*, c.name AS category_name
    FROM menu_items m
    JOIN categories c ON c.id = m.category_id
    WHERE m.is_available = 1
  `;
  const params = [];

  if (category) {
    query += ' AND c.name = ?';
    params.push(category);
  }
  if (search) {
    query += ' AND (m.name LIKE ? OR m.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY c.sort_order, m.name';

  const items = db.prepare(query).all(...params);
  res.json({ items });
});

router.get('/:id', (req, res) => {
  const item = db.prepare(`
    SELECT m.*, c.name AS category_name FROM menu_items m
    JOIN categories c ON c.id = m.category_id
    WHERE m.id = ?
  `).get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Dish not found' });
  res.json({ item });
});

// --- Admin management ---

router.post('/', requireAuth, requireAdmin, (req, res) => {
  const { name, description, category_id, price, is_veg, emoji } = req.body;
  if (!name || !category_id || price == null) {
    return res.status(400).json({ error: 'Name, category and price are required' });
  }
  const info = db.prepare(`
    INSERT INTO menu_items (name, description, category_id, price, is_veg, emoji)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(name, description || '', category_id, price, is_veg ? 1 : 0, emoji || '🍽️');
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ item });
});

router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Dish not found' });

  const fields = ['name', 'description', 'category_id', 'price', 'is_veg', 'is_available', 'emoji'];
  const updates = { ...existing };
  fields.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  db.prepare(`
    UPDATE menu_items SET name=?, description=?, category_id=?, price=?, is_veg=?, is_available=?, emoji=?
    WHERE id=?
  `).run(updates.name, updates.description, updates.category_id, updates.price, updates.is_veg ? 1 : 0, updates.is_available ? 1 : 0, updates.emoji, req.params.id);

  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
  res.json({ item });
});

router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Dish not found' });
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
