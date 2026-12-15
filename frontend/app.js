const state = { token: localStorage.getItem('inventoryToken'), user: null, products: [], dashboard: null };
const $ = (selector) => document.querySelector(selector);
const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value);

async function api(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(url, { ...options, headers });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 2600);
}

function showApp(user) {
  state.user = user;
  $('#login-view').hidden = true;
  $('#app-view').hidden = false;
  $('#user-name').textContent = user.username;
  $('#role-badge').textContent = user.role;
  const isAdmin = user.role === 'Admin';
  $('#add-product').hidden = !isAdmin;
  $('#prompt-form').hidden = !isAdmin;
  $('#upload-file').closest('.upload-button').hidden = !isAdmin;
  loadData().catch((error) => showToast(error.message));
}

async function loadData() {
  const [products, dashboard] = await Promise.all([api('/api/inventory'), api('/api/prompt/dashboard')]);
  state.products = products;
  state.dashboard = dashboard;
  render();
}

function render() {
  const dashboard = state.dashboard;
  $('#metric-products').textContent = dashboard.totalProducts.toLocaleString();
  $('#metric-units').textContent = dashboard.totalUnits.toLocaleString();
  $('#metric-value').textContent = money(dashboard.inventoryValue);
  $('#metric-low').textContent = dashboard.lowStockCount.toLocaleString();
  $('#catalog-count').textContent = `(${state.products.length})`;
  const categorySelect = $('#category-filter');
  const currentCategory = categorySelect.value;
  const categories = [...new Set(state.products.map((product) => product.category))].sort();
  categorySelect.innerHTML = '<option value="">All categories</option>' + categories
    .map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('');
  categorySelect.value = categories.includes(currentCategory) ? currentCategory : '';
  renderProducts();
  const lowStock = dashboard.lowStock;
  $('#alert-count').textContent = lowStock.length;
  $('#low-stock-list').innerHTML = lowStock.slice(0, 6).map((product) => `
    <div class="low-stock-row"><div><strong>${escapeHtml(product.name)}</strong><span>${escapeHtml(product.sku)} · reorder at ${product.reorder_level}</span></div>
    <span class="low-stock-qty">${product.stock === 0 ? 'Out of stock' : `${product.stock} left`}</span></div>`).join('')
    || '<p class="muted">Everything is above its reorder point.</p>';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function renderProducts() {
  const search = $('#search').value.toLowerCase();
  const category = $('#category-filter').value;
  const products = state.products.filter((product) =>
    (!category || product.category === category)
    && (!search || [product.sku, product.name, product.category].some((value) => value.toLowerCase().includes(search))));
  const canEdit = state.user.role !== 'Analyst';
  $('#inventory-body').innerHTML = products.map((product) => {
    const status = product.stock === 0 ? 'out' : product.stock <= product.reorder_level ? 'low' : '';
    const statusLabel = product.stock === 0 ? 'Out of stock' : status ? 'Low stock' : 'In stock';
    const actions = canEdit ? `<div class="row-actions"><button data-action="edit" data-id="${escapeHtml(product.id)}">Edit</button>${state.user.role === 'Admin' ? `<button data-action="delete" data-id="${escapeHtml(product.id)}">Delete</button>` : ''}</div>` : '';
    return `<tr><td><span class="product-name">${escapeHtml(product.name)}</span><span class="product-sku">${escapeHtml(product.sku)}</span></td>
      <td>${escapeHtml(product.category)}</td><td>${money(product.price)}</td><td><span class="stock-value">${product.stock}</span> <span class="muted">/ ${product.reorder_level} min</span></td>
      <td><span class="status ${status}">${statusLabel}</span></td><td>${actions}</td></tr>`;
  }).join('');
  $('#empty-state').hidden = products.length > 0;
}

function openProduct(product) {
  $('#product-error').textContent = '';
  $('#dialog-title').textContent = product ? 'Edit product' : 'Add product';
  $('#product-id').value = product?.id || '';
  $('#product-sku').value = product?.sku || '';
  $('#product-name').value = product?.name || '';
  $('#product-category').value = product?.category || '';
  $('#product-price').value = product?.price ?? '';
  $('#product-stock').value = product?.stock ?? 0;
  $('#product-reorder').value = product?.reorder_level ?? 0;
  $('#product-sku').disabled = Boolean(product) && state.user.role !== 'Admin';
  $('#product-name').disabled = Boolean(product) && state.user.role !== 'Admin';
  $('#product-category').disabled = Boolean(product) && state.user.role !== 'Admin';
  $('#product-price').disabled = Boolean(product) && state.user.role !== 'Admin';
  $('#product-reorder').disabled = Boolean(product) && state.user.role !== 'Admin';
  $('#product-dialog').showModal();
}

$('#login-role').addEventListener('change', (event) => {
  const credentials = { admin: ['admin', 'admin123'], manager: ['manager', 'manager123'], analyst: ['analyst', 'analyst123'] };
  [$('#username').value, $('#password').value] = credentials[event.target.value];
});

$('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('#login-error').textContent = '';
  try {
    const result = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: $('#username').value, password: $('#password').value })
    });
    state.token = result.token;
    localStorage.setItem('inventoryToken', result.token);
    showApp(result.user);
  } catch (error) {
    $('#login-error').textContent = error.message;
  }
});

$('#logout').addEventListener('click', () => {
  localStorage.removeItem('inventoryToken');
  state.token = null;
  state.user = null;
  $('#app-view').hidden = true;
  $('#login-view').hidden = false;
});
$('#search').addEventListener('input', renderProducts);
$('#category-filter').addEventListener('change', renderProducts);
$('#add-product').addEventListener('click', () => openProduct());
$('#close-dialog').addEventListener('click', () => $('#product-dialog').close());

$('#product-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = $('#product-id').value;
  const product = {
    sku: $('#product-sku').value.trim(), name: $('#product-name').value.trim(),
    category: $('#product-category').value.trim(), price: Number($('#product-price').value),
    stock: Number($('#product-stock').value), reorder_level: Number($('#product-reorder').value)
  };
  try {
    await api(id ? `/api/inventory/${encodeURIComponent(id)}` : '/api/inventory', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(id && state.user.role !== 'Admin' ? { stock: product.stock } : product)
    });
    $('#product-dialog').close();
    await loadData();
    showToast(id ? 'Product updated' : 'Product added');
  } catch (error) {
    $('#product-error').textContent = error.message;
  }
});

$('#inventory-body').addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const product = state.products.find((item) => item.id === button.dataset.id);
  if (!product) return;
  if (button.dataset.action === 'edit') return openProduct(product);
  if (button.dataset.action === 'delete' && window.confirm(`Delete ${product.name}?`)) {
    try {
      await api(`/api/inventory/${encodeURIComponent(product.id)}`, { method: 'DELETE' });
      await loadData();
      showToast('Product deleted');
    } catch (error) {
      showToast(error.message);
    }
  }
});

$('#export-button').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/inventory/export', { headers: { Authorization: `Bearer ${state.token}` } });
    if (!response.ok) throw new Error('Could not export inventory');
    const blob = await response.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'inventory.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (error) {
    showToast(error.message);
  }
});

$('#upload-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const form = new FormData();
  form.append('file', file);
  try {
    const result = await api('/api/inventory/upload', { method: 'POST', body: form });
    await loadData();
    showToast(`Imported ${result.imported} products`);
  } catch (error) {
    showToast(error.message);
  } finally {
    event.target.value = '';
  }
});

$('#prompt-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const prompt = $('#prompt-input').value.trim();
  const resultElement = $('#prompt-result');
  resultElement.classList.remove('error');
  try {
    if (/^show low stock products$/i.test(prompt)) {
      const result = await api('/api/prompt/query', { method: 'POST', body: JSON.stringify({ prompt }) });
      resultElement.textContent = `${result.count} products are at or below their reorder level.`;
      return;
    }
    if (/^(summarize|summary).*(inventory|stock).*(category|categories)$/i.test(prompt)) {
      const result = await api('/api/prompt/query', { method: 'POST', body: JSON.stringify({ prompt }) });
      resultElement.textContent = result.categories.map((row) => `${row.category}: ${row.products} products, ${row.stock} units`).join(' · ');
      return;
    }
    const result = await api('/api/prompt/execute', { method: 'POST', body: JSON.stringify({ prompt }) });
    resultElement.textContent = result.product ? `${result.action.replaceAll('_', ' ')}: ${result.product.name}` : `${result.deleted} out-of-stock products deleted.`;
    await loadData();
  } catch (error) {
    resultElement.textContent = error.message;
    resultElement.classList.add('error');
  }
});

document.querySelectorAll('[data-prompt]').forEach((button) => {
  button.addEventListener('click', () => {
    $('#prompt-input').value = button.dataset.prompt;
    $('#prompt-form').requestSubmit();
  });
});

async function restoreSession() {
  if (!state.token) return;
  try {
    const [products, dashboard] = await Promise.all([api('/api/inventory'), api('/api/prompt/dashboard')]);
    state.products = products;
    state.dashboard = dashboard;
    const payload = JSON.parse(atob(state.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    showApp({ username: payload.sub, role: payload.role });
  } catch {
    localStorage.removeItem('inventoryToken');
    state.token = null;
  }
}
restoreSession();
