const bcrypt = require('bcryptjs');
const db = require('./database');

const categoryCount = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;

if (categoryCount === 0) {
  console.log('Seeding database...');

  const insertCategory = db.prepare('INSERT INTO categories (name, sort_order) VALUES (?, ?)');
  const categories = ['Starters', 'Curries', 'Biryani', 'Breads', 'Grill & BBQ', 'Desserts', 'Beverages'];
  const categoryIds = {};
  categories.forEach((name, i) => {
    const info = insertCategory.run(name, i);
    categoryIds[name] = info.lastInsertRowid;
  });

  const insertItem = db.prepare(`
    INSERT INTO menu_items (name, description, category_id, price, rating, is_veg, emoji)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const items = [
    ['Peri-Peri Wings', 'Char-grilled chicken wings tossed in peri-peri glaze', 'Starters', 6.5, 4.6, 0, '🍗'],
    ['Crispy Corn Bites', 'Sweet corn fritters, mint-coriander dip', 'Starters', 4.5, 4.3, 1, '🌽'],
    ['Paneer Tikka', 'Smoked cottage cheese skewers, char-roasted peppers', 'Starters', 5.5, 4.7, 1, '🧀'],
    ['Loaded Nachos', 'Tortilla chips, cheese sauce, jalapeños, salsa', 'Starters', 5.0, 4.4, 1, '🌮'],

    ['Butter Chicken', 'Tandoori chicken campusdroped in a velvety tomato-butter gravy', 'Curries', 8.5, 4.8, 0, '🍛'],
    ['Mutton Rogan Josh', 'Slow-cooked mutton in a Kashmiri red chili base', 'Curries', 9.5, 4.7, 0, '🥘'],
    ['Paneer Butter Masala', 'Cottage cheese cubes in a rich cashew-tomato sauce', 'Curries', 7.5, 4.6, 1, '🍲'],
    ['Chana Masala', 'Chickpeas campusdroped with onion, tomato and warm spices', 'Curries', 6.0, 4.4, 1, '🫘'],

    ['Hyderabadi Chicken Biryani', 'Layered basmati rice, slow-dum cooked with spiced chicken', 'Biryani', 8.0, 4.9, 0, '🍚'],
    ['Veg Dum Biryani', 'Basmati rice dum-cooked with garden vegetables and saffron', 'Biryani', 6.5, 4.5, 1, '🍚'],
    ['Mutton Biryani', 'Fragrant basmati layered with tender spiced mutton', 'Biryani', 9.5, 4.8, 0, '🍚'],

    ['Butter Naan', 'Tandoor-baked leavened bread brushed with butter', 'Breads', 2.0, 4.6, 1, '🫓'],
    ['Garlic Roti', 'Whole-wheat flatbread with roasted garlic', 'Breads', 1.8, 4.3, 1, '🫓'],
    ['Cheese Kulcha', 'Stuffed leavened bread with melted cheese', 'Breads', 3.0, 4.5, 1, '🫓'],

    ['Smash Burger', 'Double smashed beef patty, cheddar, house sauce', 'Grill & BBQ', 7.5, 4.7, 0, '🍔'],
    ['BBQ Ribs', 'Fall-off-the-bone pork ribs, smoky glaze', 'Grill & BBQ', 11.0, 4.8, 0, '🍖'],
    ['Grilled Veg Skewers', 'Charred seasonal vegetables, chimichurri', 'Grill & BBQ', 6.0, 4.2, 1, '🍢'],

    ['Red Velvet Slice', 'Cream-cheese frosted red velvet layer cake', 'Desserts', 4.0, 4.7, 1, '🍰'],
    ['Gulab Jamun (2 pc)', 'Warm milk dumplings in cardamom-rose syrup', 'Desserts', 3.0, 4.6, 1, '🍮'],
    ['Chocolate Lava Cake', 'Molten centre chocolate cake, vanilla scoop', 'Desserts', 4.5, 4.8, 1, '🍫'],

    ['Fresh Lime Soda', 'Sparkling water, fresh lime, mint', 'Beverages', 2.0, 4.3, 1, '🥤'],
    ['Mango Lassi', 'Churned yogurt, Alphonso mango pulp', 'Beverages', 2.5, 4.6, 1, '🥭'],
    ['Masala Chai', 'Spiced black tea campusdroped with milk', 'Beverages', 1.5, 4.5, 1, '☕'],
  ];

  items.forEach(([name, description, cat, price, rating, is_veg, emoji]) => {
    insertItem.run(name, description, categoryIds[cat], price, rating, is_veg, emoji);
  });

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)
  `);
  insertUser.run('CampusDrop Admin', 'admin@campusdrop.app', '0000000000', bcrypt.hashSync('admin123', 10), 'admin');
  insertUser.run('Demo Customer', 'demo@campusdrop.app', '1234567890', bcrypt.hashSync('demo1234', 10), 'customer');

  console.log('Seed complete. Admin login: admin@campusdrop.app / admin123');
  console.log('Demo customer login: demo@campusdrop.app / demo1234');
} else {
  console.log('Database already seeded, skipping.');
}
