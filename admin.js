const express = require('express');
const db = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/summary', (req, res) => {
  const totalOrders = db.prepare('SELECT COUNT(*) AS c FROM orders').get().c;
  const totalRevenue = db.prepare("SELECT COALESCE(SUM(total),0) AS s FROM orders WHERE status != 'cancelled'").get().s;
  const totalUsers = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'customer'").get().c;
  const totalDishes = db.prepare('SELECT COUNT(*) AS c FROM menu_items').get().c;
  const pendingOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status IN ('placed','preparing','out_for_delivery')").get().c;

  const topDishes = db.prepare(`
    SELECT oi.name, SUM(oi.quantity) AS total_qty
    FROM order_items oi
    GROUP BY oi.name
    ORDER BY total_qty DESC
    LIMIT 5
  `).all();

  const recentOrders = db.prepare(`
    SELECT o.id, o.order_code, o.total, o.status, o.created_at, u.name AS customer_name
    FROM orders o JOIN users u ON u.id = o.user_id
    ORDER BY o.created_at DESC LIMIT 8
  `).all();

  res.json({
    totalOrders,
    totalRevenue: Number(totalRevenue.toFixed(2)),
    totalUsers,
    totalDishes,
    pendingOrders,
    topDishes,
    recentOrders,
  });
});

module.exports = router;
