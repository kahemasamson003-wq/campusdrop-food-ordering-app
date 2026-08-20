# 📦 CampusDrop — Full-Stack Food Ordering App

CampusDrop is a full-stack food ordering platform: browse a menu, add dishes to a
cart or wishlist, check out, and watch your order move through a live
kitchen-ticket tracker (Placed → Preparing → Out for Delivery → Delivered).
Admins get a dashboard to manage the menu and update order status.

## Stack

- **Backend:** Node.js + Express 5, SQLite (via `better-sqlite3`), JWT auth (`jsonwebtoken`), password hashing (`bcryptjs`)
- **Frontend:** Vanilla HTML / CSS / JS (no build step), served statically by Express
- **Data:** Single-file SQLite database, auto-created and seeded on first run

## Project structure

```
campusdrop/
├── app.js                # Express app (routes, middleware) — no listen()
├── server.js             # Entry point — loads env, calls app.listen()
├── db/
│   ├── database.js       # SQLite connection + schema
│   ├── seed.js           # Seeds categories, dishes, demo/admin users
│   └── campusdrop.db         # Created automatically on first run (gitignored)
├── middleware/
│   └── auth.js           # JWT verification, admin guard
├── routes/
│   ├── auth.js            # signup / login / logout / me
│   ├── menu.js             # browse + admin CRUD for dishes
│   ├── cart.js              # per-user cart
│   ├── wishlist.js           # per-user wishlist
│   ├── orders.js               # checkout, history, admin status updates
│   ├── feedback.js               # public reviews
│   └── admin.js                    # dashboard summary stats
├── public/                # Static frontend (11 pages)
│   ├── index.html, dishes.html, cart.html, checkout.html, orders.html,
│   │   wishlist.html, login.html, signup.html, about.html, contact.html,
│   │   feedback.html, admin.html, 404.html
│   ├── css/style.css      # Design system (ticket/receipt aesthetic)
│   └── js/                # api.js, layout.js + one file per page
├── scripts/
│   └── smoke-test.js      # End-to-end API test (30 checks, no server needed)
├── .env.example
└── package.json
```

## Getting started

```bash
npm install
npm start          # http://localhost:3000
```

The database is created and seeded automatically the first time the server
boots (23 dishes across 7 categories, plus two accounts):

| Role     | Email              | Password  |
|----------|--------------------|-----------|
| Admin    | admin@campusdrop.app   | admin123  |
| Customer | demo@campusdrop.app    | demo1234  |

To reset the database, delete `db/campusdrop.db*` and restart the server.

Copy `.env.example` to `.env` if you want to override the port or set a real
`JWT_SECRET` (recommended before deploying anywhere public).

## Running the test suite

```bash
npm test
```

This boots the Express app in-process on an ephemeral port and runs 30
checks covering signup/login, menu browsing & search, cart, wishlist,
checkout, order tracking, and the admin dashboard (auth guard, status
updates, menu CRUD). No separate server process needed.

## API overview

All endpoints are prefixed with `/api`.

| Area      | Endpoint                          | Auth        |
|-----------|------------------------------------|-------------|
| Auth      | `POST /auth/signup`                | —           |
| Auth      | `POST /auth/login`                 | —           |
| Auth      | `GET /auth/me`                     | user        |
| Menu      | `GET /menu?category=&search=`      | —           |
| Menu      | `POST /menu`, `PUT /menu/:id`, `DELETE /menu/:id` | admin |
| Cart      | `GET/POST /cart`, `PUT/DELETE /cart/:id` | user  |
| Wishlist  | `GET/POST /wishlist`, `DELETE /wishlist/:menuItemId` | user |
| Orders    | `POST /orders` (checkout), `GET /orders` (history) | user |
| Orders    | `GET /orders/admin/all`, `PUT /orders/:id/status` | admin |
| Feedback  | `POST /feedback`, `GET /feedback`  | optional    |
| Admin     | `GET /admin/summary`               | admin       |

Pricing rules: delivery is free over $30, and a 10% discount applies over $50 — enforced server-side in `routes/orders.js`.

## Notes & next steps

- Menu images are represented with emoji + a soft card background rather
  than photos, since this build has no image hosting configured — swap in
  real photo URLs in `db/seed.js` (or the admin "Add a Dish" form) if you
  wire up storage.
- There's no live payment gateway — `payment_method` is stored as a string
  (`cash`, `card`, `mobile_money`) for the kitchen/admin to see.
- Auth uses a JWT stored in `localStorage` (sent as `Authorization: Bearer`)
  and mirrored into an httpOnly cookie for convenience — for production,
  move fully to the httpOnly cookie and add CSRF protection.
