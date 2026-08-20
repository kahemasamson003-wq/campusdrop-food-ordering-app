const TRACK_STEPS = ['placed', 'preparing', 'out_for_delivery', 'delivered'];

function trackHtml(status) {
  if (status === 'cancelled') {
    return `<div class="stamp stamp-cancelled">Cancelled</div>`;
  }
  const currentIdx = TRACK_STEPS.indexOf(status);
  return `
    <div class="order-track">
      ${TRACK_STEPS.map((step, i) => `
        <div class="track-step ${i <= currentIdx ? 'done' : ''}">
          <div class="track-dot"></div>
          <div class="track-label">${formatStatus(step)}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function orderCardHtml(order) {
  return `
    <div class="order-card" id="order-${order.id}">
      <div class="order-card-head">
        <div>
          <div class="mono" style="font-weight:700;">${order.order_code}</div>
          <div style="font-size:0.82rem; color:var(--ink-soft);">${formatDate(order.created_at)}</div>
        </div>
        <span class="stamp stamp-${order.status}">${formatStatus(order.status)}</span>
      </div>
      <div class="tag-row">
        ${order.items.map((i) => `<span class="tag">${i.quantity} × ${escapeHtml(i.name)}</span>`).join('')}
      </div>
      ${trackHtml(order.status)}
      <div style="display:flex; justify-content:space-between; margin-top:16px; padding-top:14px; border-top:1px dashed var(--line);">
        <span style="font-size:0.85rem; color:var(--ink-soft);">${escapeHtml(order.delivery_address)}</span>
        <span class="mono" style="font-weight:700;">$${money(order.total)}</span>
      </div>
    </div>
  `;
}

async function loadOrders() {
  const list = document.getElementById('ordersList');
  const emptyState = document.getElementById('ordersEmpty');
  if (!list) return;

  try {
    const { orders } = await api('/orders');
    if (orders.length === 0) {
      list.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }
    emptyState.classList.add('hidden');
    list.innerHTML = orders.map(orderCardHtml).join('');

    const highlight = new URLSearchParams(window.location.search).get('highlight');
    if (highlight) {
      document.getElementById(`order-${highlight}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  } catch (err) {
    if (err.message.includes('authenticated')) {
      window.location.href = 'login.html?redirect=orders.html';
      return;
    }
    list.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('ordersList')) loadOrders();
});
