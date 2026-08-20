// Self-contained smoke test: boots the app in-process on an ephemeral
// port and exercises the main user + admin flows via fetch.
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '..', 'db', 'campusdrop.db');
['', '-wal', '-shm'].forEach((suffix) => {
  const p = dbPath + suffix;
  if (fs.existsSync(p)) fs.unlinkSync(p);
});

const app = require('../app');

let failures = 0;
function check(label, cond) {
  if (cond) {
    console.log(`  OK   ${label}`);
  } else {
    console.log(`  FAIL ${label}`);
    failures++;
  }
}

(async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const base = `http://localhost:${port}`;

  try {
    console.log('== health ==');
    let r = await fetch(`${base}/health`);
    check('health 200', r.status === 200);

    console.log('== signup ==');
    r = await fetch(`${base}/api/auth/signup`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email: 'testuser@example.com', phone: '5551234', password: 'testpass1' }),
    });
    let signup = await r.json();
    check('signup 201', r.status === 201);
    check('signup returns token', !!signup.token);

    console.log('== duplicate signup rejected ==');
    r = await fetch(`${base}/api/auth/signup`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email: 'testuser@example.com', phone: '5551234', password: 'testpass1' }),
    });
    check('duplicate signup 409', r.status === 409);

    console.log('== login demo ==');
    r = await fetch(`${base}/api/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo@campusdrop.app', password: 'demo1234' }),
    });
    let login = await r.json();
    check('login 200', r.status === 200);
    const demoToken = login.token;

    console.log('== login wrong password rejected ==');
    r = await fetch(`${base}/api/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo@campusdrop.app', password: 'wrong' }),
    });
    check('bad login 401', r.status === 401);

    console.log('== menu list ==');
    r = await fetch(`${base}/api/menu`);
    let menu = await r.json();
    check('menu 200', r.status === 200);
    check('menu has items', menu.items.length > 0);
    const dishId = menu.items[0].id;

    console.log('== menu category filter ==');
    r = await fetch(`${base}/api/menu?category=Biryani`);
    let biryani = await r.json();
    check('biryani filter returns only biryani', biryani.items.every((i) => i.category_name === 'Biryani'));

    console.log('== menu search ==');
    r = await fetch(`${base}/api/menu?search=chicken`);
    let searchRes = await r.json();
    check('search returns matches', searchRes.items.length > 0);

    console.log('== cart requires auth ==');
    r = await fetch(`${base}/api/cart`);
    check('cart 401 without token', r.status === 401);

    console.log('== add to cart ==');
    r = await fetch(`${base}/api/cart`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${demoToken}` },
      body: JSON.stringify({ menu_item_id: dishId, quantity: 2 }),
    });
    check('add to cart 201', r.status === 201);

    console.log('== get cart ==');
    r = await fetch(`${base}/api/cart`, { headers: { Authorization: `Bearer ${demoToken}` } });
    let cart = await r.json();
    check('cart has 1 line item', cart.items.length === 1);
    check('cart quantity is 2', cart.items[0].quantity === 2);

    console.log('== update cart quantity ==');
    const cartItemId = cart.items[0].id;
    r = await fetch(`${base}/api/cart/${cartItemId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${demoToken}` },
      body: JSON.stringify({ quantity: 3 }),
    });
    let updatedCart = await r.json();
    check('quantity updated to 3', updatedCart.items[0].quantity === 3);

    console.log('== wishlist add ==');
    r = await fetch(`${base}/api/wishlist`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${demoToken}` },
      body: JSON.stringify({ menu_item_id: menu.items[1].id }),
    });
    check('wishlist add 201', r.status === 201);

    console.log('== checkout ==');
    r = await fetch(`${base}/api/orders`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${demoToken}` },
      body: JSON.stringify({ delivery_address: '123 Test St', payment_method: 'cash', notes: 'test order' }),
    });
    let orderResult = await r.json();
    check('checkout 201', r.status === 201);
    check('order has code', !!orderResult.order?.order_code);
    const orderId = orderResult.order?.id;

    console.log('== cart emptied after checkout ==');
    r = await fetch(`${base}/api/cart`, { headers: { Authorization: `Bearer ${demoToken}` } });
    let cartAfter = await r.json();
    check('cart empty post-checkout', cartAfter.items.length === 0);

    console.log('== checkout with empty cart rejected ==');
    r = await fetch(`${base}/api/orders`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${demoToken}` },
      body: JSON.stringify({ delivery_address: '123 Test St' }),
    });
    check('empty cart checkout 400', r.status === 400);

    console.log('== my orders ==');
    r = await fetch(`${base}/api/orders`, { headers: { Authorization: `Bearer ${demoToken}` } });
    let myOrders = await r.json();
    check('order history has 1 order', myOrders.orders.length === 1);

    console.log('== admin login ==');
    r = await fetch(`${base}/api/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@campusdrop.app', password: 'admin123' }),
    });
    let adminLogin = await r.json();
    const adminToken = adminLogin.token;
    check('admin login 200', r.status === 200);

    console.log('== non-admin blocked from admin summary ==');
    r = await fetch(`${base}/api/admin/summary`, { headers: { Authorization: `Bearer ${demoToken}` } });
    check('customer blocked 403', r.status === 403);

    console.log('== admin summary ==');
    r = await fetch(`${base}/api/admin/summary`, { headers: { Authorization: `Bearer ${adminToken}` } });
    let summary = await r.json();
    check('admin summary 200', r.status === 200);
    check('summary totalOrders >= 1', summary.totalOrders >= 1);

    console.log('== admin update order status ==');
    r = await fetch(`${base}/api/orders/${orderId}/status`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'preparing' }),
    });
    let statusUpdate = await r.json();
    check('status update 200', r.status === 200);
    check('status now preparing', statusUpdate.order.status === 'preparing');

    console.log('== admin add dish ==');
    r = await fetch(`${base}/api/menu`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: 'Test Dish', description: 'A test dish', category_id: 1, price: 5.5, is_veg: true, emoji: '🧪' }),
    });
    let newDish = await r.json();
    check('add dish 201', r.status === 201);

    console.log('== admin delete dish ==');
    r = await fetch(`${base}/api/menu/${newDish.item.id}`, {
      method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` },
    });
    check('delete dish 200', r.status === 200);

    console.log('== feedback submit (no auth) ==');
    r = await fetch(`${base}/api/feedback`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alex', message: 'Great food, fast delivery!', rating: 5 }),
    });
    check('feedback 201', r.status === 201);

    console.log('== feedback list ==');
    r = await fetch(`${base}/api/feedback`);
    let feedbackList = await r.json();
    check('feedback list has entry', feedbackList.feedback.length > 0);

    console.log('== static index.html served ==');
    r = await fetch(`${base}/index.html`);
    check('index.html 200', r.status === 200);

    console.log('== unknown API route 404 ==');
    r = await fetch(`${base}/api/nope`);
    check('unknown api 404', r.status === 404);

  } catch (err) {
    console.error('Smoke test crashed:', err);
    failures++;
  } finally {
    server.close();
  }

  console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED'}`);
  process.exit(failures === 0 ? 0 : 1);
})();
