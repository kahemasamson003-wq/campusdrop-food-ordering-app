async function loadCheckoutSummary() {
  const summaryBox = document.getElementById('checkoutSummary');
  if (!summaryBox) return;

  try {
    const { items, subtotal } = await api('/cart');
    if (items.length === 0) {
      window.location.href = 'cart.html';
      return;
    }
    const deliveryFee = subtotal >= 30 ? 0 : 2.99;
    const discount = subtotal >= 50 ? subtotal * 0.1 : 0;
    const total = subtotal + deliveryFee - discount;

    summaryBox.innerHTML = `
      ${items.map((i) => `
        <div class="receipt-row"><span>${i.quantity} × ${escapeHtml(i.name)}</span><span>$${money(i.price * i.quantity)}</span></div>
      `).join('')}
      <div class="receipt-row"><span>Subtotal</span><span>$${money(subtotal)}</span></div>
      <div class="receipt-row"><span>Delivery</span><span>${deliveryFee === 0 ? 'Free' : '$' + money(deliveryFee)}</span></div>
      ${discount > 0 ? `<div class="receipt-row"><span>Discount (10%)</span><span>−$${money(discount)}</span></div>` : ''}
      <div class="receipt-row receipt-total"><span>Total</span><span>$${money(total)}</span></div>
    `;
  } catch (err) {
    if (err.message.includes('authenticated')) {
      window.location.href = 'login.html?redirect=checkout.html';
    }
  }
}

function initCheckoutForm() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;
  const errorBox = document.getElementById('checkoutError');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Placing order...';

    try {
      const body = {
        delivery_address: form.address.value.trim(),
        payment_method: form.payment_method.value,
        notes: form.notes.value.trim(),
      };
      const { order } = await api('/orders', { method: 'POST', body });
      showToast('Order placed!');
      setTimeout(() => (window.location.href = `orders.html?highlight=${order.id}`), 500);
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Place Order';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadCheckoutSummary();
  initCheckoutForm();
});
