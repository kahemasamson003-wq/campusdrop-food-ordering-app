// CampusDrop — renders the shared nav + footer into every page and keeps
// the cart badge / auth links in sync with local state.

function renderNav(activePage) {
  const mount = document.getElementById('site-nav');
  if (!mount) return;

  const user = getCachedUser();

  const links = [
    ['index.html', 'Home'],
    ['dishes.html', 'Dishes'],
    ['about.html', 'About'],
    ['contact.html', 'Contact'],
    ['feedback.html', 'Feedback'],
    ['orders.html', 'Orders'],
  ];

  mount.innerHTML = `
    <div class="nav-inner">
      <a href="index.html" class="brand">
        <span class="brand-mark">📦</span> CampusDrop
      </a>
      <button class="nav-toggle" id="navToggle" aria-label="Toggle menu">☰</button>
      <ul class="nav-links" id="navLinks">
        ${links.map(([href, label]) => `<a href="${href}" class="${activePage === href ? 'active' : ''}">${label}</a>`).join('')}
        ${user?.role === 'admin' ? `<a href="admin.html" class="${activePage === 'admin.html' ? 'active' : ''}">Admin</a>` : ''}
      </ul>
      <div class="nav-actions">
        <button class="icon-btn" id="searchToggle" title="Search" aria-label="Search">🔍</button>
        <a href="wishlist.html" class="icon-btn" title="Wishlist" aria-label="Wishlist">
          ♥ <span class="badge hidden" id="wishBadge">0</span>
        </a>
        <a href="cart.html" class="icon-btn" title="Cart" aria-label="Cart">
          🛒 <span class="badge hidden" id="cartBadge">0</span>
        </a>
        ${user
          ? `<button class="icon-btn" id="logoutBtn" title="Log out (${escapeHtml(user.name)})" aria-label="Log out">👤</button>`
          : `<a href="login.html" class="icon-btn" title="Log in" aria-label="Log in">🔑</a>`}
      </div>
    </div>
    <div class="container" id="searchBar" style="display:none; padding-bottom:14px;">
      <input type="search" id="navSearchInput" placeholder="Search dishes..." style="width:100%; padding:12px 16px; border-radius:999px; border:1.5px solid var(--line); font-family:inherit;">
    </div>
  `;

  document.getElementById('navToggle')?.addEventListener('click', () => {
    document.getElementById('navLinks').classList.toggle('open');
  });

  document.getElementById('searchToggle')?.addEventListener('click', () => {
    const bar = document.getElementById('searchBar');
    bar.style.display = bar.style.display === 'none' ? 'block' : 'none';
    document.getElementById('navSearchInput')?.focus();
  });

  document.getElementById('navSearchInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      window.location.href = `dishes.html?search=${encodeURIComponent(e.target.value.trim())}`;
    }
  });

  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    try { await api('/auth/logout', { method: 'POST', auth: false }); } catch (e) { /* ignore */ }
    setToken(null);
    setCachedUser(null);
    showToast('Logged out');
    setTimeout(() => (window.location.href = 'index.html'), 600);
  });

  refreshBadges();
}

async function refreshBadges() {
  if (!getToken()) return;
  try {
    const [cart, wishlist] = await Promise.all([
      api('/cart'),
      api('/wishlist'),
    ]);
    const cartBadge = document.getElementById('cartBadge');
    const wishBadge = document.getElementById('wishBadge');
    const cartCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
    if (cartBadge) {
      cartBadge.textContent = cartCount;
      cartBadge.classList.toggle('hidden', cartCount === 0);
    }
    if (wishBadge) {
      wishBadge.textContent = wishlist.items.length;
      wishBadge.classList.toggle('hidden', wishlist.items.length === 0);
    }
  } catch (e) {
    // silently ignore (e.g. expired session)
  }
}

function renderFooter() {
  const mount = document.getElementById('site-footer');
  if (!mount) return;
  mount.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <h4 style="font-family:var(--font-display); font-size:1.2rem;">📦 CampusDrop</h4>
          <p style="color:rgba(251,243,231,0.6); font-size:0.88rem;">Kitchen-ticket ordering for the food you actually crave — cooked fresh, tracked live, delivered warm.</p>
        </div>
        <div>
          <h4>Explore</h4>
          <a href="dishes.html">Dishes</a>
          <a href="about.html">About</a>
          <a href="feedback.html">Feedback</a>
        </div>
        <div>
          <h4>Account</h4>
          <a href="orders.html">My Orders</a>
          <a href="cart.html">Cart</a>
          <a href="login.html">Log In</a>
        </div>
        <div>
          <h4>Get in touch</h4>
          <a href="contact.html">Contact Us</a>
          <a href="mailto:hello@campusdrop.app">hello@campusdrop.app</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} CampusDrop. All rights reserved.</span>
        <span>Made for people who order with their stomachs.</span>
      </div>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page || '';
  renderNav(page);
  renderFooter();
});
