function specialCardHtml(item) {
  return `
    <div class="ticket" data-id="${item.id}">
      <div class="ticket-top">
        <div class="ticket-emoji">${item.emoji}</div>
        <div class="ticket-veg ${item.is_veg ? '' : 'non-veg'}"></div>
      </div>
      <div class="ticket-body">
        <h4>${escapeHtml(item.name)}</h4>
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

async function loadSpecials() {
  const grid = document.getElementById('specialsGrid');
  if (!grid) return;
  try {
    const { items } = await api('/menu', { auth: false });
    const specials = [...items].sort((a, b) => b.rating - a.rating).slice(0, 4);
    grid.innerHTML = specials.map(specialCardHtml).join('');

    grid.querySelectorAll('.add-cart-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!getToken()) {
          showToast('Log in to add items to your cart');
          setTimeout(() => (window.location.href = 'login.html?redirect=index.html'), 700);
          return;
        }
        try {
          await api('/cart', { method: 'POST', body: { menu_item_id: Number(btn.dataset.id), quantity: 1 } });
          showToast('Added to cart');
          refreshBadges();
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  } catch (err) {
    grid.innerHTML = '';
  }
}

document.addEventListener('DOMContentLoaded', loadSpecials);
