let allCategories = [];
let currentCategory = null;
let currentSearch = '';

function ticketCardHtml(item) {
  return `
    <div class="ticket" data-id="${item.id}">
      <div class="ticket-top">
        <div class="ticket-emoji">${item.emoji}</div>
        <div class="ticket-veg ${item.is_veg ? '' : 'non-veg'}" title="${item.is_veg ? 'Veg' : 'Non-veg'}"></div>
      </div>
      <div class="ticket-body">
        <h4>${escapeHtml(item.name)}</h4>
        <div class="ticket-desc">${escapeHtml(item.description || '')}</div>
        <div class="ticket-rating">${starString(item.rating)} <span>${item.rating.toFixed(1)}</span></div>
      </div>
      <div class="ticket-perf"></div>
      <div class="ticket-foot">
        <span class="ticket-price mono">${money(item.price)}</span>
        <button class="btn btn-primary btn-sm add-cart-btn" data-id="${item.id}">Add to Cart</button>
      </div>
    </div>
  `;
}

async function loadCategories() {
  const { categories } = await api('/menu/categories', { auth: false });
  allCategories = categories;
  const list = document.getElementById('categoryList');
  if (!list) return;
  list.innerHTML = `<button data-cat="" class="${!currentCategory ? 'active' : ''}">All Dishes</button>` +
    categories.map((c) => `<button data-cat="${escapeHtml(c.name)}" class="${currentCategory === c.name ? 'active' : ''}">${escapeHtml(c.name)}</button>`).join('');

  list.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentCategory = btn.dataset.cat || null;
      list.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      loadItems();
    });
  });
}

async function loadItems() {
  const grid = document.getElementById('dishGrid');
  const heading = document.getElementById('dishHeading');
  if (!grid) return;
  grid.innerHTML = Array.from({ length: 6 }).map(() => '<div class="skeleton" style="height:280px;"></div>').join('');

  const params = new URLSearchParams();
  if (currentCategory) params.set('category', currentCategory);
  if (currentSearch) params.set('search', currentSearch);

  try {
    const { items } = await api(`/menu?${params.toString()}`, { auth: false });
    heading.textContent = currentSearch ? `Results for "${currentSearch}"` : (currentCategory || 'All Dishes');

    if (items.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="glyph">🍽️</div><p>No dishes match here. Try another category or search term.</p></div>`;
      return;
    }
    grid.innerHTML = items.map(ticketCardHtml).join('');
    attachCardHandlers();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">${err.message}</div>`;
  }
}

function attachCardHandlers() {
  document.querySelectorAll('.add-cart-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!getToken()) {
        showToast('Log in to add items to your cart');
        setTimeout(() => (window.location.href = `login.html?redirect=dishes.html`), 700);
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Adding...';
      try {
        await api('/cart', { method: 'POST', body: { menu_item_id: Number(btn.dataset.id), quantity: 1 } });
        showToast('Added to cart');
        refreshBadges();
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Add to Cart';
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('dishGrid');
  if (!grid) return;

  const params = new URLSearchParams(window.location.search);
  currentSearch = params.get('search') || '';
  currentCategory = params.get('category') || null;
  const searchInput = document.getElementById('pageSearchInput');
  if (searchInput) searchInput.value = currentSearch;

  await loadCategories();
  await loadItems();

  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      currentSearch = e.target.value.trim();
      loadItems();
    }
  });
});
