const express = require('express');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function getCart(userId) {
  return db.prepare(`
    SELECT ci.id, ci.quantity, m.id AS menu_item_id, m.name, m.price, m.emoji, m.is_veg
    FROM cart_items ci
    JOIN menu_items m ON m.id = ci.menu_item_id
    WHERE ci.user_id = ?
    ORDER BY ci.created_at
  `).all(userId);
}

router.get('/', (req, res) => {
  const items = getCart(req.user.id);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  res.json({ items, subtotal: Number(subtotal.toFixed(2)) });
});

router.post('/', (req, res) => {
  const { menu_item_id, quantity = 1 } = req.body;
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(menu_item_id);
  if (!item) return res.status(404).json({ error: 'Dish not found' });

  const existing = db.prepare('SELECT * FROM cart_items WHERE user_id = ? AND menu_item_id = ?')
    .get(req.user.id, menu_item_id);

  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?').run(quantity, existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (user_id, menu_item_id, quantity) VALUES (?, ?, ?)')
      .run(req.user.id, menu_item_id, quantity);
  }

  res.status(201).json({ items: getCart(req.user.id) });
});

router.put('/:id', (req, res) => {
  const { quantity } = req.body;
  const row = db.prepare('SELECT * FROM cart_items WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ error: 'Cart item not found' });

  if (quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE id = ?').run(req.params.id);
  } else {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(quantity, req.params.id);
  }
  res.json({ items: getCart(req.user.id) });
});

router.delete('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM cart_items WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ error: 'Cart item not found' });
  db.prepare('DELETE FROM cart_items WHERE id = ?').run(req.params.id);
  res.json({ items: getCart(req.user.id) });
});

router.delete('/', (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
  res.json({ items: [] });
});

module.exports = router;
