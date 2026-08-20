async function guardAdmin() {
  const user = getCachedUser();
  if (!user || user.role !== 'admin') {
    window.location.href = 'login.html?redirect=admin.html';
    return false;
  }
  return true;
}

async function loadSummary() {
  const box = document.getElementById('adminStats');
  if (!box) return;
  const s = await api('/admin/summary');
  box.innerHTML = `
    <div class="stat-card"><div class="num">${s.totalOrders}</div><div class="label">Total Orders</div></div>
    <div class="stat-card"><div class="num">$${money(s.totalRevenue)}</div><div class="label">Revenue</div></div>
    <div class="stat-card"><div class="num">${s.pendingOrders}</div><div class="label">In Progress</div></div>
    <div class="stat-card"><div class="num">${s.totalUsers}</div><div class="label">Customers</div></div>
    <div class="stat-card"><div class="num">${s.totalDishes}</div><div class="label">Dishes Listed</div></div>
  `;

  const recentBox = document.getElementById('recentOrdersTable');
  if (recentBox) {
    recentBox.innerHTML = `
      <table>
        <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Placed</th></tr></thead>
        <tbody>
          ${s.recentOrders.map((o) => `
            <tr>
              <td class="mono">${o.order_code}</td>
              <td>${escapeHtml(o.customer_name)}</td>
              <td class="mono">$${money(o.total)}</td>
              <td><span class="stamp stamp-${o.status}">${formatStatus(o.status)}</span></td>
              <td>${formatDate(o.created_at)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  const topBox = document.getElementById('topDishesList');
  if (topBox) {
    topBox.innerHTML = s.topDishes.map((d) => `
      <div class="receipt-row"><span>${escapeHtml(d.name)}</span><span class="mono">${d.total_qty} sold</span></div>
    `).join('') || '<p>No orders yet.</p>';
  }
}

const STATUS_OPTIONS = ['placed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];

async function loadAdminOrders() {
  const box = document.getElementById('allOrdersTable');
  if (!box) return;
  const { orders } = await api('/orders/admin/all');

  box.innerHTML = `
    <table>
      <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Update</th></tr></thead>
      <tbody>
        ${orders.map((o) => `
          <tr>
            <td class="mono">${o.order_code}</td>
            <td>${escapeHtml(o.customer_name)}<br><span style="color:var(--ink-soft); font-size:0.8rem;">${escapeHtml(o.customer_email)}</span></td>
            <td>${o.items.map((i) => `${i.quantity}× ${escapeHtml(i.name)}`).join(', ')}</td>
            <td class="mono">$${money(o.total)}</td>
            <td><span class="stamp stamp-${o.status}">${formatStatus(o.status)}</span></td>
            <td>
              <select data-id="${o.id}" class="status-select">
                ${STATUS_OPTIONS.map((s) => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${formatStatus(s)}</option>`).join('')}
              </select>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  box.querySelectorAll('.status-select').forEach((sel) => {
    sel.addEventListener('change', async () => {
      try {
        await api(`/orders/${sel.dataset.id}/status`, { method: 'PUT', body: { status: sel.value } });
        showToast('Order status updated');
        loadAdminOrders();
        loadSummary();
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

async function loadAdminMenu() {
  const box = document.getElementById('menuTable');
  if (!box) return;
  const { items } = await api('/menu', { auth: false });

  box.innerHTML = `
    <table>
      <thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Rating</th><th></th></tr></thead>
      <tbody>
        ${items.map((i) => `
          <tr>
            <td>${i.emoji} ${escapeHtml(i.name)}</td>
            <td>${escapeHtml(i.category_name)}</td>
            <td class="mono">$${money(i.price)}</td>
            <td>${i.rating.toFixed(1)}</td>
            <td><button class="btn btn-outline btn-sm delete-dish-btn" data-id="${i.id}">Remove</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  box.querySelectorAll('.delete-dish-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Remove this dish from the menu?')) return;
      await api(`/menu/${btn.dataset.id}`, { method: 'DELETE' });
      showToast('Dish removed');
      loadAdminMenu();
    });
  });
}

async function populateCategorySelect() {
  const select = document.getElementById('newDishCategory');
  if (!select) return;
  const { categories } = await api('/menu/categories', { auth: false });
  select.innerHTML = categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
}

function initAddDishForm() {
  const form = document.getElementById('addDishForm');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/menu', {
        method: 'POST',
        body: {
          name: form.name.value.trim(),
          description: form.description.value.trim(),
          category_id: Number(form.category_id.value),
          price: Number(form.price.value),
          is_veg: form.is_veg.checked,
          emoji: form.emoji.value.trim() || '🍽️',
        },
      });
      form.reset();
      showToast('Dish added to menu');
      loadAdminMenu();
      loadSummary();
    } catch (err) {
      showToast(err.message);
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!document.getElementById('adminStats')) return;
  if (!(await guardAdmin())) return;
  loadSummary();
  loadAdminOrders();
  loadAdminMenu();
  populateCategorySelect();
  initAddDishForm();
});
