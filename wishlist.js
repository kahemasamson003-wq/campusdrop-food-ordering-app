const express = require('express');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function getWishlist(userId) {
  return db.prepare(`
    SELECT w.id, m.id AS menu_item_id, m.name, m.price, m.emoji, m.rating
    FROM wishlist_items w
    JOIN menu_items m ON m.id = w.menu_item_id
    WHERE w.user_id = ?
    ORDER BY w.created_at DESC
  `).all(userId);
}

router.get('/', (req, res) => {
  res.json({ items: getWishlist(req.user.id) });
});

router.post('/', (req, res) => {
  const { menu_item_id } = req.body;
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(menu_item_id);
  if (!item) return res.status(404).json({ error: 'Dish not found' });

  try {
    db.prepare('INSERT INTO wishlist_items (user_id, menu_item_id) VALUES (?, ?)').run(req.user.id, menu_item_id);
  } catch (err) {
    // already wishlisted - ignore unique constraint error
  }
  res.status(201).json({ items: getWishlist(req.user.id) });
});

router.delete('/:menuItemId', (req, res) => {
  db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND menu_item_id = ?')
    .run(req.user.id, req.params.menuItemId);
  res.json({ items: getWishlist(req.user.id) });
});

module.exports = router;
