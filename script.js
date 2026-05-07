/* ===========================
   AHU LUXURY - SCRIPT.JS
   Converted from React + Tailwind
   =========================== */

'use strict';

// ========== STATE ==========
const State = {
  currentPage: 'home',
  currentUser: null,
  cart: [],
  products: [],
  categories: ['quần áo', 'phụ kiện', 'giày dép'],
  orders: [],
  users: [],
  isAdmin: false,
  // Products page
  currentCategoryFilter: 'all',
  currentSearchFilter: '',
  // Cart page
  isCheckout: false,
  cartLoading: false,
  // Quick view
  qvProduct: null,
  qvQty: 1,
  qvSelectedSize: '',
  qvSelectedColor: '',
  // Product detail
  pdProduct: null,
  pdQty: 1,
  // Admin
  adminTab: 'overview',
  adminTimeFilter: 'all',
  adminProductSearch: '',
  adminOrderSearch: '',
  adminUserSearch: '',
  editingProductId: null,
  editingUserId: null,
  deletingProductId: null,
  adminOrderDetailId: null,
  // Product modal
  pmSizes: [],
  pmColors: [],
  pmImageData: '',
  pmImageType: 'url',
  // Order history
  ohFilter: 'all',
  ohSearch: '',
  ohSelectedOrder: null,
};

// ========== COLOR OPTIONS ==========
const COLOR_OPTIONS = [
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Beige', hex: '#F5F5DC' },
  { name: 'Gold', hex: '#D4AF37' },
  { name: 'Navy', hex: '#000080' },
  { name: 'Red', hex: '#FF0000' },
  { name: 'Grey', hex: '#808080' },
  { name: 'Brown', hex: '#8B4513' },
  { name: 'Pink', hex: '#FFC0CB' },
];

// ========== UTILS ==========
function formatPrice(price) {
  const amount = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(amount)) return '0 VND';
  return Math.floor(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' VND';
}

function genId() {
  return Math.random().toString(36).substr(2, 9);
}

function isAdminUser(user) {
  if (!user) return false;
  return user.role === 'admin' || user.username === 'admin' || user.username === 'hauvo9898' || localStorage.getItem('isBypassAdmin') === 'true';
}

function getStatusLabel(status) {
  const map = { pending: 'Chờ xác nhận', processing: 'Đã duyệt', shipped: 'Đang giao', delivered: 'Hoàn tất', cancelled: 'Đã hủy' };
  return map[status] || status;
}

function getStatusBadgeClass(status) {
  const map = { pending: 'badge-pending', processing: 'badge-processing', shipped: 'badge-shipped', delivered: 'badge-delivered', cancelled: 'badge-cancelled' };
  return map[status] || 'badge-pending';
}

function getOrderDate(order) {
  if (order.createdAt && order.createdAt.seconds) return order.createdAt.seconds * 1000;
  if (order.createdAt) return new Date(order.createdAt).getTime();
  return Date.now();
}

function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ========== LOCALSTORAGE ==========
function loadState() {
  try {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) State.currentUser = JSON.parse(savedUser);
    const savedCart = localStorage.getItem('cart');
    if (savedCart) State.cart = JSON.parse(savedCart);
    const savedProducts = localStorage.getItem('ahu_products');
    if (savedProducts) State.products = JSON.parse(savedProducts);
    const savedOrders = localStorage.getItem('ahu_orders');
    if (savedOrders) State.orders = JSON.parse(savedOrders);
    const savedUsers = localStorage.getItem('ahu_managed_users');
    if (savedUsers) State.users = JSON.parse(savedUsers);
    State.isAdmin = isAdminUser(State.currentUser);
    // Seed demo user
    if (!State.users.length) {
      const demo = { id: 'user-demo-1', uid: 'user-demo-1', name: 'Hội viên Danh dự', username: 'luxury', email: 'member@luxury.com', role: 'user', createdAt: new Date().toISOString(), isBlocked: false, password: '123' };
      State.users = [demo];
      localStorage.setItem('ahu_managed_users', JSON.stringify(State.users));
    }
    // Seed sample products if empty
    if (!State.products.length) seedSampleProducts();
  } catch(e) { console.error('loadState error', e); }
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(State.cart));
}

function saveProducts() {
  localStorage.setItem('ahu_products', JSON.stringify(State.products));
}

function saveOrders() {
  localStorage.setItem('ahu_orders', JSON.stringify(State.orders));
}

function saveUsers() {
  localStorage.setItem('ahu_managed_users', JSON.stringify(State.users));
}



// ========== NAVIGATION ==========
const PAGES = ['home','auth','products','product-detail','cart','profile','order-history','admin','contact'];

function navigateTo(page, param) {
  // Auth guard
  if ((page === 'profile' || page === 'order-history') && !State.currentUser) {
    navigateTo('auth'); return;
  }
  if (page === 'admin' && !State.isAdmin) {
    navigateTo('auth'); return;
  }

  // Hide all pages
  PAGES.forEach(p => {
    const el = document.getElementById('page-' + p);
    if (el) el.style.display = 'none';
  });

  State.currentPage = page;

  // Show target
  const target = document.getElementById('page-' + page);
  if (target) target.style.display = 'block';

  // Update navbar style
  updateNavbarStyle();
  updateNavbarUser();
  updateCartBadge();

  // Page init
  if (page === 'home') initHomePage();
  else if (page === 'auth') initAuthPage();
  else if (page === 'products') initProductsPage(param);
  else if (page === 'cart') initCartPage();
  else if (page === 'profile') initProfilePage();
  else if (page === 'order-history') initOrderHistoryPage();
  else if (page === 'admin') initAdminPage();
  else if (page === 'contact') initContactPage();

  window.scrollTo(0, 0);
}

function updateNavbarStyle() {
  const navbar = document.getElementById('navbar');
  const isHome = State.currentPage === 'home';
  const isScrolled = window.scrollY > 50;

  const colorClass = (isScrolled || !isHome) ? 'nav-color-scrolled' : 'nav-color-top';
  const oppClass = (isScrolled || !isHome) ? 'nav-color-top' : 'nav-color-scrolled';

  ['nav-logo','nav-shop-link','nav-contact-link','nav-search-btn','nav-user-btn','nav-cart-btn','mobile-menu-btn'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('nav-color-top','nav-color-scrolled');
    el.classList.add(colorClass);
  });

  if (isScrolled || !isHome) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
}

function updateNavbarUser() {
  const label = document.getElementById('nav-user-label');
  const mobileLink = document.getElementById('mobile-auth-link');
  if (!label) return;
  if (State.currentUser) {
    label.textContent = State.currentUser.name || 'Hội viên';
    if (mobileLink) mobileLink.textContent = 'Hồ sơ của tôi';
  } else {
    label.textContent = 'Khách hàng';
    if (mobileLink) mobileLink.textContent = 'Đăng nhập Hội viên';
  }
  const cartLabel = document.getElementById('mobile-cart-label');
  if (cartLabel) cartLabel.textContent = `Giỏ hàng (${cartTotalItems()})`;
}

function handleUserNav() {
  if (State.currentUser) navigateTo('profile');
  else navigateTo('auth');
}

function handleMobileAuthNav() {
  closeMobileMenu();
  if (State.currentUser) navigateTo('profile');
  else navigateTo('auth');
}

function updateCartBadge() {
  const total = cartTotalItems();
  const badge = document.getElementById('cart-badge');
  const mobileLabel = document.getElementById('mobile-cart-label');
  if (badge) {
    badge.textContent = total;
    badge.style.display = total > 0 ? 'flex' : 'none';
  }
  if (mobileLabel) mobileLabel.textContent = `Giỏ hàng (${total})`;
}

// ========== NAVBAR EVENTS ==========
function openMobileMenu() { document.getElementById('mobile-menu').classList.add('open'); }
function closeMobileMenu() { document.getElementById('mobile-menu').classList.remove('open'); }

function openSearch() {
  document.getElementById('search-overlay').classList.add('open');
  setTimeout(() => { const inp = document.getElementById('search-input'); if (inp) inp.focus(); }, 100);
}
function closeSearch() {
  document.getElementById('search-overlay').classList.remove('open');
  document.getElementById('search-input').value = '';
  State.currentSearchFilter = '';
  document.getElementById('search-results-wrap').style.display = 'none';
  document.getElementById('search-no-results').style.display = 'none';
}

function handleSearchInput(val) {
  State.currentSearchFilter = val;
  if (val.trim().length < 2) {
    document.getElementById('search-results-wrap').style.display = 'none';
    document.getElementById('search-no-results').style.display = 'none';
    return;
  }
  const results = State.products.filter(p =>
    p.name.toLowerCase().includes(val.toLowerCase()) ||
    p.category.toLowerCase().includes(val.toLowerCase())
  ).slice(0, 5);

  const grid = document.getElementById('search-results-grid');
  const wrap = document.getElementById('search-results-wrap');
  const noRes = document.getElementById('search-no-results');

  if (results.length > 0) {
    grid.innerHTML = results.map(p => `
      <div class="search-result-item" onclick="closeSearch();navigateTo('product-detail');loadProductDetail('${p.id}')">
        <div class="search-result-img"><img src="${escHtml(p.image)}" alt="${escHtml(p.name)}" referrerpolicy="no-referrer" onerror="this.src='https://picsum.photos/seed/fashion/800/1000'" /></div>
        <div>
          <p class="search-result-name">${escHtml(p.name)}</p>
          <p class="search-result-cat">${escHtml(p.category)}</p>
          <p class="search-result-price">${formatPrice(p.price)}</p>
        </div>
      </div>
    `).join('');
    wrap.style.display = 'block';
    noRes.style.display = 'none';
  } else {
    wrap.style.display = 'none';
    noRes.style.display = 'block';
  }
}

function submitSearch() {
  const val = document.getElementById('search-input').value.trim();
  if (!val) return;
  closeSearch();
  State.currentSearchFilter = val;
  State.currentCategoryFilter = 'all';
  navigateTo('products');
}

// ========== HOME PAGE ==========
function initHomePage() {
  // Home page ready
}

// ========== AUTH PAGE ==========
let authIsLogin = true;
let authMode = 'customer'; // 'customer' | 'admin'

function initAuthPage() {
  authIsLogin = true;
  authMode = 'customer';

  // Reset tat ca input
  ['auth-username','auth-password','reg-name','admin-username','admin-password'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  // Reset nut submit - tranh bi ket disabled sau khi dang nhap thanh cong roi dang xuat
  const customerBtn = document.getElementById('customer-submit-btn');
  if (customerBtn) { customerBtn.disabled = false; customerBtn.textContent = 'Xac nhan Dang nhap'; }

  const adminBtn = document.getElementById('admin-submit-btn');
  if (adminBtn) { adminBtn.disabled = false; adminBtn.textContent = 'Xác minh truy cập'; }

  // An field ho ten (chi hien khi dang ky)
  const regField = document.getElementById('register-name-field');
  if (regField) regField.style.display = 'none';

  // Reset ve tab Khach hang
  document.getElementById('auth-form-customer')?.classList.add('active');
  document.getElementById('auth-form-admin')?.classList.remove('active');
  document.getElementById('tab-customer')?.classList.add('active');
  document.getElementById('tab-admin')?.classList.remove('active');

  // Xoa thong bao loi
  clearAuthErrors();

  updateAuthUI();
}

function switchAuthMode(mode) {
  authMode = mode;
  document.getElementById('auth-form-customer').classList.toggle('active', mode === 'customer');
  document.getElementById('auth-form-admin').classList.toggle('active', mode === 'admin');
  document.getElementById('tab-customer').classList.toggle('active', mode === 'customer');
  document.getElementById('tab-admin').classList.toggle('active', mode === 'admin');
  updateAuthUI();
  clearAuthErrors();
}

function updateAuthUI() {
  const title = document.getElementById('auth-title');
  const subtitle = document.getElementById('auth-subtitle');
  const noticeTitle = document.getElementById('notice-title');
  const noticeSub = document.getElementById('notice-sub');
  const regField = document.getElementById('register-name-field');
  const switchText = document.getElementById('auth-switch-text');
  const submitBtn = document.getElementById('customer-submit-btn');

  if (authMode === 'admin') {
    title.textContent = 'Đăng nhập Quản trị';
    subtitle.textContent = 'Vui lòng xác minh danh tính quản trị viên để tiếp tục';
  } else if (authIsLogin) {
    title.textContent = 'Đăng nhập Khách hàng';
    subtitle.textContent = 'Nhập thông tin của bạn để truy cập tài khoản';
    noticeTitle.textContent = 'Xác thực Hội viên';
    noticeSub.textContent = 'Truy cập vào không gian mua sắm riêng tư.';
    regField.style.display = 'none';
    switchText.textContent = 'Chưa có tài khoản? ';
    submitBtn.textContent = 'Xác nhận Đăng nhập';
  } else {
    title.textContent = 'Đăng ký tài khoản';
    subtitle.textContent = 'Cùng chúng tôi viết nên câu chuyện phong cách của bạn';
    noticeTitle.textContent = 'Đăng ký Hội viên mới';
    noticeSub.textContent = 'Bắt đầu hành trình phong cách của riêng bạn.';
    regField.style.display = 'block';
    switchText.textContent = 'Đã có tài khoản? ';
    submitBtn.textContent = 'Hoàn tất Đăng ký';
  }
}

function toggleAuthMode() {
  authIsLogin = !authIsLogin;
  updateAuthUI();
  clearAuthErrors();
}

function clearAuthErrors() {
  const ce = document.getElementById('customer-error');
  const ae = document.getElementById('admin-error');
  if (ce) { ce.style.display = 'none'; ce.textContent = ''; }
  if (ae) { ae.style.display = 'none'; ae.textContent = ''; }
}

function showAuthError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.style.display = 'block'; }
}

function handleCustomerAuth() {
  const username = document.getElementById('auth-username').value.trim();
  const password = document.getElementById('auth-password').value;
  const fullName = document.getElementById('reg-name').value.trim();
  clearAuthErrors();

  if (!username || !password) { showAuthError('customer-error','Vui lòng điền đầy đủ thông tin.'); return; }

  const btn = document.getElementById('customer-submit-btn');
  btn.disabled = true; btn.textContent = 'Đang xử lý...';

  setTimeout(() => {
    try {
      if (authIsLogin) {
        loginLocal(username, password);
      } else {
        registerLocal(username, password, fullName || username);
      }
      btn.disabled = false;
      btn.textContent = authIsLogin ? 'Xac nhan Dang nhap' : 'Hoan tat Dang ky';
      updateAuthUI();
    } catch(e) {
      showAuthError('customer-error', e.message);
      btn.disabled = false;
      updateAuthUI();
    }
  }, 300);
}

function handleAdminAuth() {
  const username = document.getElementById('admin-username').value.trim();
  const password = document.getElementById('admin-password').value;
  clearAuthErrors();
  const btn = document.getElementById('admin-submit-btn');
  btn.disabled = true; btn.textContent = 'Đang xác thực...';

  setTimeout(() => {
    if (username === 'hauvo9898' && password === '123') {
      const adminUser = { id: 'bypass-admin', username: 'hauvo9898', name: 'Hậu Võ (Admin)', role: 'admin', email: 'hauvo9898@luxury.com' };
      localStorage.setItem('currentUser', JSON.stringify(adminUser));
      localStorage.setItem('isBypassAdmin', 'true');
      State.currentUser = adminUser;
      State.isAdmin = true;
      updateNavbarUser();
      // Reset nut truoc khi chuyen trang de lan sau khong bi disabled
      const b = document.getElementById('admin-submit-btn');
      if (b) { b.disabled = false; b.textContent = 'Xac minh truy cap'; }
      navigateTo('admin');
    } else {
      showAuthError('admin-error', 'Thông tin đăng nhập quản trị không chính xác.');
      btn.disabled = false; btn.textContent = 'Xác minh truy cập';
    }
  }, 300);
}

function loginLocal(username, password) {
  const found = State.users.find(u =>
    u.username?.toLowerCase() === username.toLowerCase() ||
    u.email?.toLowerCase() === username.toLowerCase()
  );
  const genericErr = 'Tên đăng nhập hoặc mật khẩu không chính xác.';
  if (!found) throw new Error(genericErr);
  if (found.isBlocked) throw new Error('Tài khoản của bạn đã bị khóa bởi quản trị viên.');
  if (found.password !== password) throw new Error(genericErr);

  const userData = { id: found.id, username: found.username || '', name: found.name, role: found.role, email: found.email };
  localStorage.setItem('currentUser', JSON.stringify(userData));
  State.currentUser = userData;
  State.isAdmin = isAdminUser(userData);
  updateNavbarUser();
  if (State.isAdmin) navigateTo('admin');
  else navigateTo('profile');
}

function registerLocal(username, password, name) {
  const restricted = ['admin','hauvo9898'];
  if (restricted.includes(username.toLowerCase())) throw new Error('Tên tài khoản này được bảo mật cho hệ thống.');
  if (State.users.find(u => u.username?.toLowerCase() === username.toLowerCase())) throw new Error('Tên tài khoản này đã được sử dụng.');

  const newUser = { id: genId(), uid: genId(), name, username, email: username + '@luxury.com', role: 'user', createdAt: new Date().toISOString(), isBlocked: false, password };
  State.users = [newUser, ...State.users];
  saveUsers();

  const userData = { id: newUser.id, username: newUser.username, name: newUser.name, role: newUser.role, email: newUser.email };
  localStorage.setItem('currentUser', JSON.stringify(userData));
  State.currentUser = userData;
  State.isAdmin = false;
  updateNavbarUser();
  navigateTo('profile');
}

function handleLogout() {
  localStorage.removeItem('currentUser');
  localStorage.removeItem('isBypassAdmin');
  State.currentUser = null;
  State.isAdmin = false;
  updateNavbarUser();
  navigateTo('home');
}

// ========== CART ==========
function cartTotalItems() { return State.cart.reduce((s, i) => s + i.quantity, 0); }
function cartTotalPrice() { return State.cart.reduce((s, i) => s + i.price * i.quantity, 0); }

function addToCart(product, quantity) {
  quantity = quantity || 1;
  const idx = State.cart.findIndex(i => i.id === product.id);
  if (idx >= 0) State.cart[idx].quantity += quantity;
  else State.cart.push({ ...product, quantity });
  saveCart();
  updateCartBadge();
  showToast('Đã thêm vào giỏ hàng', 'success');
}

function removeFromCart(productId) {
  State.cart = State.cart.filter(i => i.id !== productId);
  saveCart();
  updateCartBadge();
  renderCartItems();
  renderCartSummary();
}

function updateCartQuantity(productId, qty) {
  if (qty < 1) return;
  const idx = State.cart.findIndex(i => i.id === productId);
  if (idx >= 0) State.cart[idx].quantity = qty;
  saveCart();
  updateCartBadge();
  renderCartItems();
  renderCartSummary();
}

function clearCart() {
  State.cart = [];
  saveCart();
  updateCartBadge();
}

// ========== CART PAGE ==========
function initCartPage() {
  State.isCheckout = false;
  renderCartPage();
}

function renderCartPage() {
  const emptyEl = document.getElementById('cart-empty-state');
  const successEl = document.getElementById('cart-success-state');
  const mainEl = document.getElementById('cart-main-state');

  emptyEl.style.display = 'none';
  successEl.style.display = 'none';
  mainEl.style.display = 'none';

  if (State.cart.length === 0) { emptyEl.style.display = 'block'; return; }
  mainEl.style.display = 'block';

  // Steps
  document.getElementById('step-cart').classList.toggle('active', !State.isCheckout);
  document.getElementById('step-checkout').classList.toggle('active', State.isCheckout);
  document.getElementById('cart-page-title').textContent = State.isCheckout ? 'Xác nhận thanh toán' : 'Giỏ hàng của bạn';

  const cartView = document.getElementById('cart-items-view');
  const checkoutView = document.getElementById('checkout-form-view');
  cartView.style.display = State.isCheckout ? 'none' : 'block';
  checkoutView.style.display = State.isCheckout ? 'block' : 'none';

  const actionBtn = document.getElementById('cart-main-action-btn');
  const actionText = document.getElementById('cart-action-text');
  if (State.isCheckout) {
    actionText.textContent = 'HOÀN TẤT ĐẶT HÀNG';
    actionBtn.innerHTML = '<span id="cart-action-text">HOÀN TẤT ĐẶT HÀNG</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>';
  } else {
    actionBtn.innerHTML = '<span id="cart-action-text">XÁC NHẬN ĐƠN HÀNG</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
  }

  // Pre-fill checkout form
  if (State.currentUser) {
    const nameEl = document.getElementById('co-name');
    if (nameEl && !nameEl.value) nameEl.value = State.currentUser.name || '';
  }

  renderCartItems();
  renderCartSummary();
}

function renderCartItems() {
  const list = document.getElementById('cart-items-list');
  if (!list) return;
  list.innerHTML = State.cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-img">
        <img src="${escHtml(item.image)}" alt="${escHtml(item.name)}" referrerpolicy="no-referrer" onerror="this.src='https://picsum.photos/seed/fashion/800/1000'" />
      </div>
      <div class="cart-item-info">
        <div>
          <div style="display:flex;justify-content:space-between;margin-bottom:8px">
            <h3 class="cart-item-name">${escHtml(item.name)}</h3>
            <p class="cart-item-price">${formatPrice(item.price * item.quantity)}</p>
          </div>
          <p class="cart-item-cat">${escHtml(item.category)}</p>
        </div>
        <div class="cart-item-bottom">
          <div class="cart-qty-control">
            <button class="cart-qty-btn" onclick="updateCartQuantity('${item.id}', ${item.quantity - 1})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </button>
            <span class="cart-qty-val">${item.quantity}</span>
            <button class="cart-qty-btn" onclick="updateCartQuantity('${item.id}', ${item.quantity + 1})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </button>
          </div>
          <button class="cart-remove-btn" onclick="removeFromCart('${item.id}')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function renderCartSummary() {
  const lines = document.getElementById('cart-summary-lines');
  const subtotal = document.getElementById('summary-subtotal');
  const total = document.getElementById('summary-total');
  if (!lines) return;
  lines.innerHTML = State.cart.map(item => `
    <div class="cart-summary-line">
      <span style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(item.name)} x${item.quantity}</span>
      <span>${formatPrice(item.price * item.quantity)}</span>
    </div>
  `).join('');
  const tp = cartTotalPrice();
  if (subtotal) subtotal.textContent = formatPrice(tp);
  if (total) total.textContent = formatPrice(tp);
}

function handleCartAction() {
  if (State.isCheckout) {
    placeOrder();
  } else {
    State.isCheckout = true;
    renderCartPage();
  }
}

function showCartItems() {
  State.isCheckout = false;
  renderCartPage();
}

async function placeOrder() {
  const name = document.getElementById('co-name').value.trim();
  const phone = document.getElementById('co-phone').value.trim();
  const address = document.getElementById('co-address').value.trim();

  if (!name || !phone || !address) {
    alert('Vui lòng điền đầy đủ thông tin giao hàng'); return;
  }

  const btn = document.getElementById('cart-main-action-btn');
  btn.disabled = true;
  btn.innerHTML = '<span style="animation:pulse 1s infinite">ĐANG XỬ LÝ...</span>';

  const orderId = genId().toUpperCase();
  const orderData = {
    id: orderId,
    userId: State.currentUser?.id || 'guest',
    customerName: name,
    customerPhone: phone,
    customerAddress: address,
    products: State.cart.map(item => ({ productId: item.id, name: item.name, image: item.image, quantity: item.quantity, price: item.price })),
    totalPrice: cartTotalPrice(),
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  State.orders = [orderData, ...State.orders];
  saveOrders();
  clearCart();

  document.getElementById('success-order-id').textContent = '#' + orderId.slice(-8);
  document.getElementById('cart-main-state').style.display = 'none';
  document.getElementById('cart-success-state').style.display = 'block';
  btn.disabled = false;
}

// ========== PRODUCTS PAGE ==========
function initProductsPage(categoryParam) {
  if (categoryParam) {
    State.currentCategoryFilter = categoryParam;
    State.currentSearchFilter = '';
  }

  const title = document.getElementById('products-title');
  if (State.currentSearchFilter) {
    title.textContent = `Kết quả cho "${State.currentSearchFilter}"`;
  } else {
    title.textContent = 'Bộ sưu tập';
  }

  // Update filter buttons
  document.querySelectorAll('.cat-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cat === State.currentCategoryFilter);
  });

  document.getElementById('products-loading').style.display = 'flex';
  document.getElementById('products-grid-container').style.display = 'none';
  document.getElementById('products-empty').style.display = 'none';

  setTimeout(() => renderProductsGrid(), 200);
}

function filterByCategory(cat, btnEl) {
  State.currentCategoryFilter = cat;
  State.currentSearchFilter = '';
  document.querySelectorAll('.cat-filter-btn').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  document.getElementById('products-title').textContent = 'Bộ sưu tập';
  renderProductsGrid();
}

function getFilteredProducts() {
  return State.products.filter(p => {
    if (p.status === 'inactive') return false;
    const matchCat = State.currentCategoryFilter === 'all' ||
      p.category.toLowerCase() === State.currentCategoryFilter.toLowerCase();
    const matchSearch = !State.currentSearchFilter ||
      p.name.toLowerCase().includes(State.currentSearchFilter.toLowerCase()) ||
      p.description.toLowerCase().includes(State.currentSearchFilter.toLowerCase()) ||
      p.category.toLowerCase().includes(State.currentSearchFilter.toLowerCase());
    return matchCat && matchSearch;
  });
}

function renderProductsGrid() {
  document.getElementById('products-loading').style.display = 'none';
  const container = document.getElementById('products-grid-container');
  const empty = document.getElementById('products-empty');
  const filtered = getFilteredProducts();

  if (filtered.length === 0) { container.style.display = 'none'; empty.style.display = 'block'; return; }
  empty.style.display = 'none';
  container.style.display = 'block';

  const categoryLabels = { 'quần áo': 'quần áo', 'phụ kiện': 'phụ kiện', 'giày dép': 'giày dép' };

  if (State.currentCategoryFilter !== 'all' || State.currentSearchFilter) {
    // Flat grid
    container.innerHTML = `<div class="products-grid">${filtered.map(p => renderProductCard(p, categoryLabels)).join('')}</div>`;
  } else {
    // Grouped by category
    const groups = {};
    State.categories.forEach(cat => { groups[cat] = []; });
    filtered.forEach(p => {
      const cat = p.category.toLowerCase();
      if (groups[cat]) groups[cat].push(p);
      else { if (!groups['khác']) groups['khác'] = []; groups['khác'].push(p); }
    });

    container.innerHTML = Object.entries(groups).filter(([,prods]) => prods.length > 0).map(([cat, prods]) => `
      <div class="category-group">
        <div class="category-group-header">
          <h2 class="category-group-title">${escHtml(cat)}</h2>
          <div class="category-group-line"></div>
          <span class="category-group-count">${prods.length} Sản phẩm</span>
        </div>
        <div class="products-grid">${prods.map(p => renderProductCard(p, categoryLabels)).join('')}</div>
      </div>
    `).join('');
  }
}

function renderProductCard(p, categoryLabels) {
  const catLabel = categoryLabels[p.category.toLowerCase()] || p.category;
  return `
    <div class="product-card" onclick="openQuickView('${p.id}')">
      <div class="product-img-wrap">
        <img src="${escHtml(p.image)}" alt="${escHtml(p.name)}" referrerpolicy="no-referrer" onerror="this.src='https://picsum.photos/seed/fashion/800/1000'" loading="lazy" />
        <div class="product-actions-overlay">
          <div class="product-actions-buttons">
            <button class="product-action-btn" title="Thêm nhanh vào giỏ" onclick="event.stopPropagation();quickAddToCart('${p.id}')">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
            </button>
            <button class="product-action-btn" title="Xem nhanh" onclick="event.stopPropagation();openQuickView('${p.id}')">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
            <button class="product-action-btn" title="Chi tiết sản phẩm" onclick="event.stopPropagation();viewProductDetail('${p.id}')">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </button>
          </div>
        </div>
      </div>
      <div class="product-info">
        <p class="product-category-label">${escHtml(catLabel)}</p>
        <h3 class="product-name">${escHtml(p.name)}</h3>
        <p class="product-price">${formatPrice(p.price)}</p>
      </div>
    </div>
  `;
}

function quickAddToCart(productId) {
  const p = State.products.find(x => x.id === productId);
  if (p) addToCart(p);
}

// ========== QUICK VIEW ==========
let currentQvProduct = null;

function openQuickView(productId) {
  const p = State.products.find(x => x.id === productId);
  if (!p) return;
  currentQvProduct = p;
  State.qvProduct = p;
  State.qvQty = 1;
  State.qvSelectedSize = p.sizes?.[0] || '';
  State.qvSelectedColor = p.colors?.[0] || '';

  const catLabels = { 'quần áo': 'Quần áo', 'phụ kiện': 'Phụ kiện', 'giày dép': 'Giày dép' };

  document.getElementById('qv-img').src = p.image;
  document.getElementById('qv-img').onerror = function() { this.src = 'https://picsum.photos/seed/fashion/800/1000'; };
  document.getElementById('qv-cat').textContent = catLabels[p.category.toLowerCase()] || p.category;
  document.getElementById('qv-name').textContent = p.name;
  document.getElementById('qv-price').textContent = formatPrice(p.price);
  document.getElementById('qv-desc').textContent = '"' + p.description + '"';
  document.getElementById('qv-qty').textContent = 1;

  // Sizes
  const sizesWrap = document.getElementById('qv-sizes-wrap');
  const sizesBtns = document.getElementById('qv-sizes');
  if (p.sizes && p.sizes.length > 0) {
    sizesWrap.style.display = 'block';
    sizesBtns.innerHTML = p.sizes.map(s => `
      <button class="size-btn${s === State.qvSelectedSize ? ' active' : ''}" onclick="qvSelectSize('${s}',this)">${escHtml(s)}</button>
    `).join('');
  } else { sizesWrap.style.display = 'none'; }

  // Colors
  const colorsWrap = document.getElementById('qv-colors-wrap');
  const colorsBtns = document.getElementById('qv-colors');
  if (p.colors && p.colors.length > 0) {
    colorsWrap.style.display = 'block';
    colorsBtns.innerHTML = p.colors.map(c => `
      <button class="color-btn${c === State.qvSelectedColor ? ' active' : ''}" onclick="qvSelectColor('${c}',this)">
        <div class="color-circle" style="background-color:${escHtml(c.toLowerCase())}"></div>
      </button>
    `).join('');
  } else { colorsWrap.style.display = 'none'; }

  document.getElementById('quick-view-modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeQuickView() {
  document.getElementById('quick-view-modal').classList.remove('open');
  document.body.style.overflow = '';
  currentQvProduct = null;
}

function qvSelectSize(size, btn) {
  State.qvSelectedSize = size;
  document.querySelectorAll('#qv-sizes .size-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function qvSelectColor(color, btn) {
  State.qvSelectedColor = color;
  document.querySelectorAll('#qv-colors .color-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function qvQtyChange(delta) {
  State.qvQty = Math.max(1, State.qvQty + delta);
  document.getElementById('qv-qty').textContent = State.qvQty;
}

function qvAddToCart() {
  if (!State.qvProduct) return;
  const nameParts = [State.qvProduct.name];
  if (State.qvSelectedSize) nameParts.push('Size ' + State.qvSelectedSize);
  if (State.qvSelectedColor) nameParts.push(State.qvSelectedColor);
  const product = { ...State.qvProduct, name: nameParts.join(' - ') };
  addToCart(product, State.qvQty);
  closeQuickView();
}

function viewProductDetail(productId) {
  closeQuickView();
  loadProductDetail(productId);
  navigateTo('product-detail');
}

// ========== PRODUCT DETAIL PAGE ==========
function loadProductDetail(productId) {
  const p = State.products.find(x => x.id === productId);
  State.pdProduct = p || null;
  State.pdQty = 1;

  if (!p) {
    document.getElementById('pd-name').textContent = 'Không tìm thấy sản phẩm.';
    return;
  }

  document.getElementById('pd-image').src = p.image;
  document.getElementById('pd-image').onerror = function() { this.src = 'https://picsum.photos/seed/fashion/800/1000'; };
  document.getElementById('pd-category').textContent = p.category;
  document.getElementById('pd-name').textContent = p.name;
  document.getElementById('pd-price').textContent = formatPrice(p.price);
  document.getElementById('pd-desc').textContent = '"' + p.description + '"';
  document.getElementById('pd-qty').textContent = 1;
}

function pdQtyChange(delta) {
  State.pdQty = Math.max(1, State.pdQty + delta);
  document.getElementById('pd-qty').textContent = State.pdQty;
}

function addPdToCart() {
  if (!State.pdProduct) return;
  addToCart(State.pdProduct, State.pdQty);
}

// ========== PROFILE PAGE ==========
function initProfilePage() {
  if (!State.currentUser) { navigateTo('auth'); return; }

  const user = State.currentUser;
  document.getElementById('profile-name-display').textContent = user.name || '—';
  document.getElementById('profile-member-id').textContent = 'Member ID: #' + (user.id || '').slice(-6).toUpperCase();
  document.getElementById('pi-name').textContent = user.name || '—';
  document.getElementById('pi-email').textContent = user.email || 'N/A';
  document.getElementById('pi-phone').textContent = 'Chưa cập nhật';
  document.getElementById('pi-address').textContent = 'Chưa thiết lập';

  // Show admin button if needed
  const adminBtn = document.getElementById('admin-nav-btn');
  if (adminBtn) adminBtn.style.display = State.isAdmin ? 'flex' : 'none';

  renderProfileOrders();
}

function renderProfileOrders() {
  const container = document.getElementById('profile-orders-container');
  const userOrders = State.orders.filter(o =>
    o.userId === State.currentUser?.id ||
    o.userId === State.currentUser?.uid ||
    o.customerName?.toLowerCase() === State.currentUser?.name?.toLowerCase()
  ).sort((a, b) => getOrderDate(b) - getOrderDate(a));

  if (userOrders.length === 0) {
    container.innerHTML = `
      <div class="profile-empty">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" stroke-width="1" style="margin:0 auto 24px;display:block"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
        <h3 class="profile-empty-title">Không tìm thấy giao dịch</h3>
        <p class="profile-empty-desc">Bạn chưa có bất kỳ giao dịch nào trong bộ sưu tập của mình.</p>
        <button class="luxury-button" onclick="navigateTo('products')">Bắt đầu mua sắm</button>
      </div>`;
    return;
  }

  container.innerHTML = userOrders.map((order, index) => {
    const badgeClass = getStatusBadgeClass(order.status);
    const items = order.products.map(item => {
      const img = resolveProductImage(item);
      return `
        <div class="order-item-row">
          <div class="order-item-left">
            <div class="order-item-img">
              ${img ? `<img src="${escHtml(img)}" alt="${escHtml(item.name)}" referrerpolicy="no-referrer" onerror="this.src='https://picsum.photos/seed/fashion/200/300'" />` : ''}
            </div>
            <div>
              <div class="order-item-name">${escHtml(item.name)}</div>
              <div class="order-item-qty">Số lượng: <strong>${item.quantity}</strong></div>
            </div>
          </div>
          <div class="order-item-price">${formatPrice(item.price * item.quantity)}</div>
        </div>`;
    }).join('');

    return `
      <div class="profile-order-card">
        <div class="profile-order-inner">
          <div class="profile-order-top">
            <div>
              <div class="order-ref">Transaction Reference</div>
              <div class="order-id">#${order.id.slice(-12).toUpperCase()}</div>
            </div>
            <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap">
              <div style="text-align:right">
                <div class="order-ref">Trạng thái</div>
                <span class="order-status-badge ${badgeClass}" style="margin-top:8px;display:inline-block">${getStatusLabel(order.status)}</span>
              </div>
              <div style="text-align:right">
                <div class="order-ref">Ngày đặt</div>
                <div style="font-size:11px;font-weight:700;letter-spacing:0.1em;margin-top:8px">${new Date(getOrderDate(order)).toLocaleDateString('vi-VN')}</div>
              </div>
            </div>
          </div>
          <div class="order-items-list">${items}</div>
          <div class="order-bottom">
            <div class="order-delivery">
              <div class="order-delivery-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
              </div>
              <span class="order-delivery-text">Vận chuyển cao cấp AhU Express</span>
            </div>
            <div class="order-total-wrap">
              <div class="order-total-label">Tổng thanh toán</div>
              <div class="order-total">${formatPrice(order.totalPrice)}</div>
            </div>
          </div>
        </div>
      </div>`;
  }).join('');
}

function resolveProductImage(item) {
  if (item.image) return item.image;
  const p = State.products.find(x => x.id === item.productId);
  return p?.image || null;
}

// ========== ORDER HISTORY PAGE ==========
function initOrderHistoryPage() {
  if (!State.currentUser) { navigateTo('auth'); return; }
  State.ohFilter = 'all';
  State.ohSearch = '';
  State.ohSelectedOrder = null;

  const userOrders = getUserOrders();
  document.getElementById('oh-total-count').textContent = userOrders.length;
  document.getElementById('oh-total-value').textContent = formatPrice(userOrders.reduce((s, o) => s + o.totalPrice, 0));

  renderOhOrders();
}

function getUserOrders() {
  return State.orders.filter(o =>
    o.userId === State.currentUser?.id ||
    o.userId === State.currentUser?.uid ||
    o.customerName?.toLowerCase() === State.currentUser?.name?.toLowerCase()
  ).sort((a, b) => getOrderDate(b) - getOrderDate(a));
}

function ohFilter(filter, btn) {
  State.ohFilter = filter;
  document.querySelectorAll('.oh-filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderOhOrders();
}

function ohSearch(val) {
  State.ohSearch = val;
  renderOhOrders();
}

function renderOhOrders() {
  const all = getUserOrders();
  const filtered = all.filter(o => {
    const matchFilter = State.ohFilter === 'all' || o.status === State.ohFilter;
    const matchSearch = !State.ohSearch ||
      o.id.toLowerCase().includes(State.ohSearch.toLowerCase()) ||
      o.products.some(p => p.name.toLowerCase().includes(State.ohSearch.toLowerCase()));
    return matchFilter && matchSearch;
  });

  const list = document.getElementById('oh-orders-list');
  const empty = document.getElementById('oh-empty');
  const emptyDesc = document.getElementById('oh-empty-desc');

  if (filtered.length === 0) {
    list.innerHTML = '';
    empty.style.display = 'block';
    emptyDesc.textContent = State.ohSearch ? 'Chúng tôi không tìm thấy kết quả nào trùng khớp.' : 'Bạn chưa có bất kỳ giao dịch nào được lưu lại.';
    return;
  }

  empty.style.display = 'none';
  list.innerHTML = filtered.map((order, idx) => {
    const previews = order.products.slice(0, 3).map(item => {
      const img = resolveProductImage(item);
      return `<div class="oh-product-preview">${img ? `<img src="${escHtml(img)}" alt="" referrerpolicy="no-referrer" onerror="this.src='https://picsum.photos/seed/fashion/200/300'" />` : ''}</div>`;
    }).join('');
    const extra = order.products.length > 3 ? `<div class="oh-product-preview more-count">+${order.products.length - 3}</div>` : '';
    const badgeClass = getStatusBadgeClass(order.status);

    return `
      <div class="oh-order-card">
        <div class="oh-card-inner">
          <div class="oh-card-left">
            <div>
              <span class="order-status-badge ${badgeClass}">${getStatusLabel(order.status)}</span>
              <div class="oh-card-order-id">#${order.id.slice(-8).toUpperCase()}</div>
              <div class="oh-product-previews" style="margin-top:16px">${previews}${extra}</div>
            </div>
            <div>
              <div class="oh-card-price-label">Giá trị giao dịch</div>
              <div class="oh-card-price">${formatPrice(order.totalPrice)}</div>
            </div>
          </div>
          <div class="oh-card-right">
            <div class="oh-card-details">
              <div>
                <div class="oh-card-detail-label">Điểm đến của bạn</div>
                <p class="oh-card-addr">"${escHtml(order.customerAddress)}"</p>
              </div>
              <div>
                <div class="oh-card-date-label" style="text-align:right">Thời gian ghi nhận</div>
                <div class="oh-card-date">${new Date(getOrderDate(order)).toLocaleDateString('vi-VN')}</div>
                <div class="oh-card-date-system">Hệ thống AHU Heritage Analytics</div>
              </div>
            </div>
            <div class="oh-card-actions">
              <div style="display:flex;align-items:center;gap:24px">
                <button class="oh-detail-btn" onclick="openOrderDetailModal('${order.id}')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  Chi tiết vận đơn
                </button>
              </div>
              <div style="display:flex;align-items:center;gap:12px">
                <button class="oh-repurchase-btn" title="Mua lại đơn hàng" onclick="rePurchaseOrder('${order.id}')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
                </button>
                <button class="oh-view-btn" onclick="openOrderDetailModal('${order.id}')">Xem lịch trình</button>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }).join('');
}

function openOrderDetailModal(orderId) {
  const order = State.orders.find(o => o.id === orderId);
  if (!order) return;
  State.ohSelectedOrder = order;

  document.getElementById('odm-id').textContent = '#' + order.id.toUpperCase();
  const badge = document.getElementById('odm-status-badge');
  badge.className = 'order-status-badge ' + getStatusBadgeClass(order.status);
  badge.textContent = getStatusLabel(order.status);

  const body = document.getElementById('odm-body');
  const items = order.products.map(item => {
    const img = resolveProductImage(item);
    return `
      <div class="odm-product-row">
        <div class="odm-product-img">
          ${img ? `<img src="${escHtml(img)}" alt="${escHtml(item.name)}" referrerpolicy="no-referrer" />` : ''}
        </div>
        <div class="odm-product-info">
          <div>
            <div class="odm-product-name">${escHtml(item.name)}</div>
            <div class="odm-product-id">UUID: ${item.productId.slice(0,8)}</div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:flex-end">
              <div>
                <div class="odm-product-qty">Số lượng: ${item.quantity}</div>
                <div class="odm-product-unit-price">${formatPrice(item.price)}</div>
              </div>
              <div class="odm-product-total">${formatPrice(item.price * item.quantity)}</div>
            </div>
          </div>
        </div>
      </div>`;
  }).join('');

  body.innerHTML = `
    <div class="odm-info-grid">
      <div>
        <div class="odm-info-label">Thông tin Nhận hàng</div>
        <div class="odm-info-row" style="margin-bottom:12px">
          <span class="odm-info-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
          <div><div class="odm-info-name">${escHtml(order.customerName)}</div><div class="odm-info-sub">Hội viên AHU Haute Couture</div></div>
        </div>
        <div class="odm-info-row">
          <span class="odm-info-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.08 6.08l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span>
          <div class="odm-info-name">${escHtml(order.customerPhone)}</div>
        </div>
      </div>
      <div>
        <div class="odm-info-label">Đường đi của phong cách</div>
        <div class="odm-info-row">
          <span class="odm-info-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></span>
          <div class="odm-info-name" style="font-style:italic">${escHtml(order.customerAddress)}</div>
        </div>
      </div>
    </div>
    <section>
      <div class="odm-products-label">Bản kê tác phẩm (${order.products.length})</div>
      ${items}
    </section>
    <section class="odm-totals">
      <div class="odm-total-line"><span>Giá trị hàng hóa</span><span>${formatPrice(order.totalPrice)}</span></div>
      <div class="odm-total-line"><span>Bảo hiểm &amp; Logistics</span><span class="odm-complimentary">COMPLIMENTARY</span></div>
      <div class="odm-grand-total">
        <div><div class="odm-grand-label">Tổng giá trị định danh</div><div class="odm-grand-sub">Thuế VAT đã được khấu trừ bởi AHU</div></div>
        <div class="odm-grand-price">${formatPrice(order.totalPrice)}</div>
      </div>
    </section>`;

  document.getElementById('order-detail-modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeOrderDetailModal() {
  document.getElementById('order-detail-modal').classList.remove('open');
  document.body.style.overflow = '';
}

function odmRePurchase() {
  if (!State.ohSelectedOrder) return;
  rePurchaseOrder(State.ohSelectedOrder.id);
  closeOrderDetailModal();
}

function rePurchaseOrder(orderId) {
  const order = State.orders.find(o => o.id === orderId);
  if (!order) return;
  order.products.forEach(item => {
    const product = { id: item.productId, name: item.name, price: item.price, image: item.image, category: '', description: '', stock: 99, status: 'active', createdAt: new Date() };
    addToCart(product, item.quantity);
  });
  navigateTo('cart');
}

// ========== ADMIN PAGE ==========
function initAdminPage() {
  if (!State.isAdmin) { navigateTo('auth'); return; }
  const user = State.currentUser;
  const displayEl = document.getElementById('admin-user-display');
  if (displayEl) displayEl.textContent = user?.username || 'hauvo9898';

  document.getElementById('admin-update-time').textContent = 'Cập nhật mới nhất: ' + new Date().toLocaleTimeString();

  updatePendingBadge();
  updateContactBadge();
  renderAdminTab('overview');
  renderColorSelector();
}

function updatePendingBadge() {
  const pending = State.orders.filter(o => o.status === 'pending').length;
  const badge = document.getElementById('pending-orders-badge');
  if (badge) { badge.textContent = pending; badge.style.display = pending > 0 ? 'inline' : 'none'; }
}

function switchAdminTab(tab, btn) {
  State.adminTab = tab;
  document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  else document.querySelector(`[data-tab="${tab}"]`)?.classList.add('active');
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
  const tabEl = document.getElementById('admin-tab-' + tab);
  if (tabEl) tabEl.classList.add('active');
  renderAdminTab(tab);
}

function renderAdminTab(tab) {
  if (tab === 'overview') renderAdminOverview();
  else if (tab === 'products') renderAdminProducts();
  else if (tab === 'orders') renderAdminOrders();
  else if (tab === 'users') renderAdminUsers();
  else if (tab === 'reports') renderAdminReports();
  else if (tab === 'contacts') renderAdminContacts();
}

// ===== ADMIN OVERVIEW =====
function setTimeFilter(filter, btn) {
  State.adminTimeFilter = filter;
  document.querySelectorAll('.time-filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderAdminOverview();
}

function getFilteredOrdersByTime() {
  const now = new Date();
  return State.orders.filter(o => {
    if (State.adminTimeFilter === 'all') return true;
    const orderDate = new Date(getOrderDate(o));
    const diffDays = Math.ceil(Math.abs(now - orderDate) / (1000*60*60*24));
    if (State.adminTimeFilter === 'day') return diffDays <= 1;
    if (State.adminTimeFilter === 'week') return diffDays <= 7;
    if (State.adminTimeFilter === 'month') return diffDays <= 30;
    return true;
  });
}

function renderAdminOverview() {
  const filteredOrders = getFilteredOrdersByTime();
  const totalRevenue = filteredOrders.filter(o => o.status !== 'cancelled').reduce((s,o) => s + o.totalPrice, 0);
  const totalSales = filteredOrders.filter(o => o.status !== 'cancelled').length;
  const pendingOrders = State.orders.filter(o => o.status === 'pending').length;

  // Stats
  const statsGrid = document.getElementById('admin-stats-grid');
  statsGrid.innerHTML = `
    <div class="stat-card">
      <div class="stat-card-header"><span class="stat-card-label">Doanh thu</span><span class="stat-icon gold"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg></span></div>
      <div class="stat-value">${formatPrice(totalRevenue)}</div>
    </div>
    <div class="stat-card">
      <div class="stat-card-header"><span class="stat-card-label">Giao dịch</span><span class="stat-icon green"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg></span></div>
      <div class="stat-value">${totalSales}</div>
    </div>
    <div class="stat-card">
      <div class="stat-card-header"><span class="stat-card-label">Hội viên</span><span class="stat-icon blue"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></span></div>
      <div class="stat-value">${State.users.length}</div>
      <div class="stat-sub">
        <span style="color:#D4AF37;font-size:9px;font-weight:700;text-transform:uppercase">${State.users.filter(u=>u.role==='admin').length} QTV</span>
        <span style="color:#9ca3af;font-size:9px">•</span>
        <span style="color:#9ca3af;font-size:9px;font-weight:700;text-transform:uppercase">${State.users.filter(u=>u.role!=='admin').length} Khách</span>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-card-header"><span class="stat-card-label">Tồn kho</span><span class="stat-icon orange"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg></span></div>
      <div class="stat-value">${State.products.length}</div>
    </div>`;

  // Latest orders table
  const tbody = document.getElementById('overview-orders-body');
  const recent = State.orders.slice(0, 5);
  if (recent.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:#9ca3af;font-style:italic">Chưa có đơn hàng nào.</td></tr>';
  } else {
    tbody.innerHTML = recent.map(o => {
      const statusCls = getAdminStatusPillClass(o.status);
      const nextStatus = { pending: 'processing', processing: 'shipped', shipped: 'delivered' }[o.status];
      return `<tr>
        <td class="mono gold-text">#${o.id.slice(-8).toUpperCase()}</td>
        <td><p style="font-weight:600;font-size:13px">${escHtml(o.customerName)}</p><p style="font-size:10px;color:#9ca3af">${escHtml(o.customerPhone)}</p></td>
        <td style="font-weight:700;font-size:13px">${formatPrice(o.totalPrice)}</td>
        <td><span class="status-pill ${statusCls}">${getStatusLabel(o.status)}</span></td>
        <td style="font-size:10px;color:#9ca3af">${new Date(getOrderDate(o)).toLocaleTimeString('vi-VN')}</td>
        <td style="text-align:right">
          <div class="admin-row-actions" style="opacity:1">
            ${nextStatus ? `<button class="admin-action-btn approve" style="color:${nextStatus==='processing'?'#16a34a':nextStatus==='shipped'?'#2563eb':'#7c3aed'};border-color:${nextStatus==='processing'?'#bbf7d0':nextStatus==='shipped'?'#bfdbfe':'#ddd6fe'}" onclick="adminUpdateOrderStatus('${o.id}','${nextStatus}')" title="Cập nhật trạng thái"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></button>` : ''}
            <button class="admin-action-btn view" onclick="openAdminOrderModal('${o.id}')" title="Xem chi tiết"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
          </div>
        </td>
      </tr>`;
    }).join('');
  }

  // Sales trend
  const salesByDate = {};
  State.orders.forEach(o => {
    if (o.status === 'cancelled') return;
    const d = new Date(getOrderDate(o)).toLocaleDateString('vi-VN');
    salesByDate[d] = (salesByDate[d] || 0) + o.totalPrice;
  });
  const trend = Object.entries(salesByDate).reverse().slice(-7);
  const maxVal = Math.max(...trend.map(([,v]) => v), 1);
  const chart = document.getElementById('sales-trend-chart');
  if (trend.length === 0) {
    chart.innerHTML = '<p style="color:#9ca3af;font-size:12px;font-style:italic;text-align:center;margin:auto">Chưa có dữ liệu doanh số.</p>';
  } else {
    chart.innerHTML = trend.map(([date, revenue]) => `
      <div class="trend-bar-item">
        <div class="trend-bar" style="height:${Math.max(4,(revenue/maxVal)*160)}px" title="${formatPrice(revenue)}"></div>
        <div class="trend-bar-label">${date.slice(0,5)}</div>
      </div>`).join('');
  }

  // Top products
  const productSales = {};
  State.orders.forEach(o => {
    if (o.status === 'cancelled') return;
    o.products.forEach(item => {
      if (!productSales[item.productId]) productSales[item.productId] = { name: item.name, sales: 0 };
      productSales[item.productId].sales += item.quantity;
    });
  });
  const topProducts = Object.values(productSales).sort((a,b) => b.sales - a.sales).slice(0,5);
  const topList = document.getElementById('top-products-list');
  if (topProducts.length === 0) {
    topList.innerHTML = '<p style="font-size:12px;color:#9ca3af;font-style:italic">Chưa có dữ liệu giao dịch.</p>';
  } else {
    topList.innerHTML = topProducts.map((p, i) => `
      <div class="top-product-item">
        <div style="display:flex;align-items:center;gap:12px">
          <span class="top-product-rank ${i < 3 ? 'gold' : 'gray'}">${i+1}</span>
          <span class="top-product-name">${escHtml(p.name)}</span>
        </div>
        <span class="top-product-sales">${p.sales} đã bán</span>
      </div>`).join('');
  }

  // Low stock
  const lowStock = State.products.filter(p => p.stock < 10).slice(0,3);
  const lowList = document.getElementById('low-stock-list');
  if (lowStock.length === 0) {
    lowList.innerHTML = '<p style="font-size:10px;color:#9ca3af;font-style:italic">Kho hàng đang ổn định.</p>';
  } else {
    lowList.innerHTML = lowStock.map(p => `
      <div class="low-stock-item">
        <span class="low-stock-name">${escHtml(p.name)}</span>
        <span class="low-stock-count">${p.stock} còn lại</span>
      </div>`).join('');
  }
}

function getAdminStatusPillClass(status) {
  const map = { pending: 'badge-pending', processing: 'badge-processing', shipped: 'badge-shipped', delivered: 'badge-delivered', cancelled: 'badge-cancelled' };
  return map[status] || 'badge-pending';
}

// ===== ADMIN PRODUCTS =====
function adminSearchProducts(val) { State.adminProductSearch = val; renderAdminProducts(); }

function renderAdminProducts() {
  const filtered = State.products.filter(p =>
    p.name.toLowerCase().includes(State.adminProductSearch.toLowerCase()) ||
    (p.id && p.id.toLowerCase().includes(State.adminProductSearch.toLowerCase()))
  );
  const tbody = document.getElementById('admin-products-body');
  const empty = document.getElementById('admin-products-empty');
  if (filtered.length === 0) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
  empty.style.display = 'none';

  tbody.innerHTML = filtered.map(p => {
    const discountBadge = (p.discount && p.discount > 0) ? `<div class="discount-badge">-${p.discount}%</div>` : '';
    const stockPct = Math.min(100, (p.stock / 50) * 100);
    const stockClass = p.stock < 10 ? 'stock-low' : 'stock-ok';
    const statusClass = p.status === 'active' ? 'status-active' : 'status-inactive';
    return `<tr>
      <td>
        <div style="display:flex;align-items:center;gap:16px">
          <div class="product-thumb-wrap">
            <img class="product-thumb" src="${escHtml(p.image)}" referrerpolicy="no-referrer" onerror="this.src='https://picsum.photos/seed/fashion/200/300'" />
            ${discountBadge}
          </div>
          <div>
            <p style="font-size:14px;font-weight:600;color:#1A1A1A;margin-bottom:2px">${escHtml(p.name)}</p>
            <p style="font-size:10px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.1em">${escHtml(p.category)}${p.sizes&&p.sizes.length?' • '+p.sizes.join(', '):''}</p>
          </div>
        </div>
      </td>
      <td>
        <div style="font-size:14px;font-weight:700;letter-spacing:0.1em">${formatPrice(p.price)}</div>
        ${p.originalPrice&&p.originalPrice>p.price?`<div style="font-size:10px;color:#9ca3af;text-decoration:line-through">${formatPrice(p.originalPrice)}</div>`:''}
      </td>
      <td>${p.discount?`<span style="font-size:10px;font-weight:700;color:#ef4444;background:#fef2f2;padding:2px 8px;border-radius:99px">Tiết kiệm ${p.discount}%</span>`:'<span style="color:#d1d5db;font-size:10px">—</span>'}</td>
      <td>
        <div style="font-size:14px;font-weight:500;color:${p.stock<10?'#ef4444':'#1A1A1A'}">${p.stock}</div>
        <div class="stock-bar-wrap"><div class="stock-bar ${stockClass}" style="width:${stockPct}%"></div></div>
      </td>
      <td>
        <button class="status-toggle-btn ${statusClass}" onclick="toggleProductStatus('${p.id}')">${p.status==='active'?'Đang hiển thị':'Đang ẩn'}</button>
      </td>
      <td style="text-align:right">
        <div class="admin-row-actions">
          <button class="admin-action-btn edit" onclick="openProductModal('${p.id}')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
          <button class="admin-action-btn del" onclick="promptDeleteProduct('${p.id}')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function toggleProductStatus(id) {
  const idx = State.products.findIndex(p => p.id === id);
  if (idx >= 0) {
    State.products[idx].status = State.products[idx].status === 'active' ? 'inactive' : 'active';
    saveProducts();
    renderAdminProducts();
  }
}

// ===== ADMIN ORDERS =====
function adminSearchOrders(val) { State.adminOrderSearch = val; renderAdminOrders(); }

function renderAdminOrders() {
  const filtered = State.orders.filter(o =>
    o.id.toLowerCase().includes(State.adminOrderSearch.toLowerCase()) ||
    (o.customerName && o.customerName.toLowerCase().includes(State.adminOrderSearch.toLowerCase())) ||
    (o.customerPhone && o.customerPhone.includes(State.adminOrderSearch))
  );
  const tbody = document.getElementById('admin-orders-body');
  const empty = document.getElementById('admin-orders-empty');
  if (filtered.length === 0) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
  empty.style.display = 'none';

  tbody.innerHTML = filtered.map(o => {
    const statusCls = getAdminStatusPillClass(o.status);
    const nextStatus = { pending: 'processing', processing: 'shipped', shipped: 'delivered' }[o.status];
    return `<tr>
      <td>
        <div class="mono gold-text" style="font-size:10px;font-weight:700">#${o.id.slice(-8).toUpperCase()}</div>
        <div style="font-size:8px;color:#9ca3af;text-transform:uppercase">Hóa đơn điện tử</div>
      </td>
      <td>
        <p style="font-weight:600">${escHtml(o.customerName||'Khách vãng lai')}</p>
        <p style="font-size:10px;color:#9ca3af;font-family:monospace">${escHtml(o.customerPhone||'—')}</p>
      </td>
      <td style="font-weight:700;letter-spacing:0.1em">${formatPrice(o.totalPrice)}</td>
      <td><span class="status-pill ${statusCls}">${getStatusLabel(o.status)}</span></td>
      <td style="font-size:12px;color:#9ca3af">${new Date(getOrderDate(o)).toLocaleDateString('vi-VN')}</td>
      <td style="text-align:right">
        <div class="admin-row-actions" style="opacity:1">
          ${nextStatus ? `<button class="admin-action-btn approve" style="color:${nextStatus==='processing'?'#16a34a':nextStatus==='shipped'?'#2563eb':'#7c3aed'};border-color:${nextStatus==='processing'?'#bbf7d0':nextStatus==='shipped'?'#bfdbfe':'#ddd6fe'}" onclick="adminUpdateOrderStatus('${o.id}','${nextStatus}')"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></button>` : ''}
          <button class="admin-action-btn view" onclick="openAdminOrderModal('${o.id}')"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function adminUpdateOrderStatus(orderId, newStatus) {
  const idx = State.orders.findIndex(o => o.id === orderId);
  if (idx < 0) return;
  State.orders[idx].status = newStatus;
  State.orders[idx].updatedAt = new Date().toISOString();
  saveOrders();
  updatePendingBadge();
  showToast('Cập nhật trạng thái thành công: ' + getStatusLabel(newStatus), 'success');
  renderAdminTab(State.adminTab);
}

function openAdminOrderModal(orderId) {
  const order = State.orders.find(o => o.id === orderId);
  if (!order) return;
  State.adminOrderDetailId = orderId;

  document.getElementById('aom-title').textContent = 'CHI TIẾT VẬN ĐƠN #' + order.id.slice(-8).toUpperCase();
  document.getElementById('aom-date').textContent = 'Ngày tạo: ' + new Date(getOrderDate(order)).toLocaleString('vi-VN');

  const items = order.products.map(item => `
    <div class="aom-item">
      <div>
        <div class="aom-item-name">${escHtml(item.name)}</div>
        <div class="aom-item-sub">Size: ${item.size||'N/A'} | Màu: ${item.color||'N/A'}</div>
      </div>
      <div style="text-align:right">
        <div class="aom-item-price">${formatPrice(item.price)} x ${item.quantity}</div>
        <div class="aom-item-sub-price">${formatPrice(item.price * item.quantity)}</div>
      </div>
    </div>`).join('');

  const body = document.getElementById('aom-body');
  body.innerHTML = `
    <div>
      <div class="admin-modal-inner-title" style="color:#D4AF37">Danh sách kiệt tác</div>
      ${items}
      <div class="aom-total-row">
        <span class="aom-total-label">Tổng giá trị thanh toán</span>
        <span class="aom-total-price">${formatPrice(order.totalPrice)}</span>
      </div>
    </div>
    <div>
      <div class="admin-modal-inner-title" style="color:#D4AF37">Ghi chú vận hành</div>
      ${order.status === 'cancelled' ? `<div style="padding:16px;background:#fef2f2;border:1px solid #fecaca;font-size:12px;color:#dc2626;font-style:italic">Lý do hủy: ${escHtml(order.cancelReason)||'Không có lý do cụ thể.'}</div>` :
        `<textarea class="cancel-reason-input" placeholder="Nhập lý do khi hủy đơn..." id="aom-cancel-reason"></textarea>`}
    </div>
    <div style="display:flex;flex-direction:column;gap:16px">
      <div class="admin-modal-inner-title">Thông tin khách hàng</div>
      <div class="aom-customer-info">
        <div class="aom-customer-field"><p>Họ và tên</p><p>${escHtml(order.customerName||'N/A')}</p></div>
        <div class="aom-customer-field"><p>Số điện thoại</p><p style="font-family:monospace">${escHtml(order.customerPhone||'N/A')}</p></div>
        <div class="aom-customer-field"><p>Địa chỉ giao hàng</p><p style="font-style:italic">${escHtml(order.customerAddress||'N/A')}</p></div>
      </div>
      <div style="margin-top:16px;display:flex;flex-direction:column;gap:12px">
        <button class="export-invoice-btn" onclick="exportInvoice('${order.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Xuất hóa đơn
        </button>
        <select class="aom-status-select" onchange="adminUpdateOrderStatus('${order.id}',this.value)">
          <option value="pending"${order.status==='pending'?' selected':''}>Chờ xác nhận (Pending)</option>
          <option value="processing"${order.status==='processing'?' selected':''}>Xác nhận duyệt (Approve)</option>
          <option value="shipped"${order.status==='shipped'?' selected':''}>Bắt đầu giao (Shipped)</option>
          <option value="delivered"${order.status==='delivered'?' selected':''}>Giao thành công (Delivered)</option>
          <option value="cancelled"${order.status==='cancelled'?' selected':''}>Hủy vận đơn (Cancel)</option>
        </select>
      </div>
    </div>`;

  document.getElementById('admin-order-modal').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeAdminOrderModal() {
  document.getElementById('admin-order-modal').style.display = 'none';
  document.body.style.overflow = '';
}

function exportInvoice(orderId) {
  const order = State.orders.find(o => o.id === orderId);
  if (!order) return;
  const content = `INVOICE - AHU\nOrder ID: #${order.id.toUpperCase()}\nDate: ${new Date(getOrderDate(order)).toLocaleString()}\n\nCustomer: ${order.customerName}\nPhone: ${order.customerPhone}\nAddress: ${order.customerAddress}\n\nItems:\n${order.products.map(p=>`- ${p.name} x${p.quantity}: ${formatPrice(p.price)}`).join('\n')}\n\nTotal: ${formatPrice(order.totalPrice)}\n\nThank you for choosing AHU.`;
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `invoice-${order.id.slice(-6)}.txt`; a.click();
  URL.revokeObjectURL(url);
}

// ===== ADMIN USERS =====
function adminSearchUsers(val) { State.adminUserSearch = val; renderAdminUsers(); }

function renderAdminUsers() {
  const filtered = State.users.filter(u =>
    u.name.toLowerCase().includes(State.adminUserSearch.toLowerCase()) ||
    (u.email && u.email.toLowerCase().includes(State.adminUserSearch.toLowerCase())) ||
    (u.username && u.username.toLowerCase().includes(State.adminUserSearch.toLowerCase()))
  );
  const tbody = document.getElementById('admin-users-body');
  const empty = document.getElementById('admin-users-empty');
  if (filtered.length === 0) { tbody.innerHTML = ''; empty.style.display = 'block'; return; }
  empty.style.display = 'none';

  tbody.innerHTML = filtered.map(u => `
    <tr>
      <td><span style="font-family:monospace;font-size:10px;color:#9ca3af">#${u.id.slice(0,6).toUpperCase()}</span></td>
      <td>
        <div style="display:flex;align-items:center;gap:12px">
          <div class="user-initial-avatar">${u.name.charAt(0)}</div>
          <span style="font-size:14px;font-weight:500">${escHtml(u.name)}</span>
        </div>
      </td>
      <td>
        <div style="font-size:12px;color:#4b5563">${escHtml(u.email||'—')}</div>
        <div style="font-size:9px;color:#9ca3af;text-transform:uppercase;letter-spacing:-0.025em">@${escHtml(u.username||'unset')}</div>
      </td>
      <td>
        ${u.role==='admin'
          ? `<span class="user-role-admin"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>Quản trị viên</span>`
          : `<span class="user-role-user"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>Khách hàng</span>`}
      </td>
      <td style="text-align:right">
        <div class="admin-row-actions">
          <button class="admin-action-btn edit" onclick="openUserModal('${u.id}')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
          <button class="admin-action-btn del" onclick="deleteUser('${u.id}')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></button>
        </div>
      </td>
    </tr>`).join('');
}

function deleteUser(id) {
  if (confirm('Bạn có chắc chắn muốn xóa người dùng này?')) {
    State.users = State.users.filter(u => u.id !== id);
    saveUsers();
    renderAdminUsers();
    showToast('Đã xóa người dùng', 'success');
  }
}

// ===== ADMIN REPORTS =====
function renderAdminReports() {
  const totalRevenue = State.orders.filter(o => o.status !== 'cancelled').reduce((s,o) => s + o.totalPrice, 0);
  const totalSales = State.orders.filter(o => o.status !== 'cancelled').length;
  document.getElementById('report-total-revenue').textContent = formatPrice(totalRevenue);
  document.getElementById('report-total-sales').textContent = totalSales + ' kiện hàng';
  document.getElementById('report-total-users').textContent = State.users.length + ' người dùng';

  const salesByDate = {};
  State.orders.forEach(o => {
    if (o.status === 'cancelled') return;
    const d = new Date(getOrderDate(o)).toLocaleDateString('vi-VN');
    salesByDate[d] = (salesByDate[d] || 0) + o.totalPrice;
  });
  const trend = Object.entries(salesByDate).reverse().slice(-7);
  const maxVal = Math.max(...trend.map(([,v]) => v), 1);
  const chart = document.getElementById('report-bar-chart');
  chart.innerHTML = trend.map(([date, revenue]) => `
    <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:8px">
      <div class="bar-chart-bar" style="height:${Math.max(4,(revenue/maxVal)*160)}px" title="${formatPrice(revenue)}"></div>
      <span style="font-size:8px;color:#9ca3af;text-align:center">${date.slice(0,5)}</span>
    </div>`).join('');
}

// ===== PRODUCT MODAL =====
function openProductModal(productId) {
  State.editingProductId = productId || null;
  State.pmSizes = [];
  State.pmColors = [];
  State.pmImageData = '';
  State.pmImageType = 'url';

  // Reset form
  ['pm-name','pm-price','pm-original-price','pm-discount','pm-desc','pm-image-url','pm-stock'].forEach(id => {
    const el = document.getElementById(id); if (el) el.value = '';
  });
  document.getElementById('pm-status').value = 'active';
  document.getElementById('pm-category').value = '';
  document.getElementById('pm-category-custom').style.display = 'none';
  clearProductImage();
  setImgType('url');
  resetSizeSelector();

  document.getElementById('product-modal-title').textContent = productId ? 'Cập nhật Thông tin' : 'Thông tin sản phẩm';
  document.getElementById('pm-submit-btn').textContent = productId ? 'CẬP NHẬT SẢN PHẨM' : 'THÊM SẢN PHẨM MỚI';

  if (productId) {
    const p = State.products.find(x => x.id === productId);
    if (p) {
      document.getElementById('pm-name').value = p.name || '';
      document.getElementById('pm-price').value = formatVND(p.price.toString());
      document.getElementById('pm-original-price').value = formatVND((p.originalPrice || p.price).toString());
      document.getElementById('pm-discount').value = p.discount || '';
      document.getElementById('pm-desc').value = p.description || '';
      document.getElementById('pm-stock').value = p.stock || '';
      document.getElementById('pm-status').value = p.status || 'active';
      document.getElementById('pm-category').value = p.category || '';
      State.pmSizes = [...(p.sizes || [])];
      State.pmColors = [...(p.colors || [])];
      updateSizeSelector();
      updateColorSelector();
      if (p.image) {
        if (p.image.startsWith('data:')) { State.pmImageType = 'file'; setImgType('file'); }
        else { State.pmImageType = 'url'; setImgType('url'); document.getElementById('pm-image-url').value = p.image; }
        State.pmImageData = p.image;
        updateImgPreview(p.image);
      }
    }
  }

  document.getElementById('admin-product-modal').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeProductModal() {
  document.getElementById('admin-product-modal').style.display = 'none';
  document.body.style.overflow = '';
}

function formatVND(val) {
  const n = val.replace(/\D/g, '');
  if (!n) return '';
  return n.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatPriceInput(input) {
  const cursor = input.selectionStart;
  const raw = input.value.replace(/\D/g,'');
  input.value = raw ? raw.replace(/\B(?=(\d{3})+(?!\d))/g,'.') : '';
}

function setImgType(type) {
  State.pmImageType = type;
  document.getElementById('img-url-input').style.display = type === 'url' ? 'block' : 'none';
  document.getElementById('img-file-input').style.display = type === 'file' ? 'block' : 'none';
  document.getElementById('img-type-url-btn').classList.toggle('active', type === 'url');
  document.getElementById('img-type-file-btn').classList.toggle('active', type === 'file');
}

function updateImgPreview(src) {
  State.pmImageData = src;
  const wrap = document.getElementById('img-preview-wrap');
  if (src) {
    document.getElementById('img-preview-img').src = src;
    document.getElementById('img-preview-path').textContent = src.length > 60 ? src.slice(0,60)+'...' : src;
    wrap.style.display = 'flex';
  } else {
    wrap.style.display = 'none';
  }
}

function clearProductImage() {
  State.pmImageData = '';
  document.getElementById('img-preview-wrap').style.display = 'none';
  const urlInput = document.getElementById('pm-image-url');
  if (urlInput) urlInput.value = '';
}

function handleImageUpload(input) {
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onloadend = () => { State.pmImageData = reader.result; updateImgPreview(reader.result); };
  reader.readAsDataURL(file);
}

// ===== SIZE TYPE SWITCHING =====
let currentSizeType = 'clothing'; // 'clothing' | 'shoes'

function switchSizeType(type, btn) {
  currentSizeType = type;

  // Update tab buttons
  document.querySelectorAll('.size-type-tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  // Show/hide size panels
  const clothingPanel = document.getElementById('pm-sizes-clothing');
  const shoesPanel = document.getElementById('pm-sizes-shoes');
  if (clothingPanel) clothingPanel.style.display = type === 'clothing' ? 'flex' : 'none';
  if (shoesPanel) shoesPanel.style.display = type === 'shoes' ? 'flex' : 'none';
}

function toggleSize(size, btn) {
  const idx = State.pmSizes.indexOf(size);
  if (idx >= 0) State.pmSizes.splice(idx, 1);
  else State.pmSizes.push(size);
  btn.classList.toggle('selected', State.pmSizes.includes(size));
  updateSizePreview();
}

function clearAllSizes() {
  State.pmSizes = [];
  document.querySelectorAll('.size-sel-btn').forEach(b => b.classList.remove('selected'));
  updateSizePreview();
}

function removeSingleSize(size) {
  State.pmSizes = State.pmSizes.filter(s => s !== size);
  document.querySelectorAll('.size-sel-btn').forEach(b => {
    if (b.dataset.size === size) b.classList.remove('selected');
  });
  updateSizePreview();
}

function updateSizePreview() {
  const preview = document.getElementById('size-selected-preview');
  const tagsEl = document.getElementById('size-preview-tags');
  if (!preview || !tagsEl) return;
  if (State.pmSizes.length === 0) {
    preview.style.display = 'none';
    return;
  }
  preview.style.display = 'flex';
  tagsEl.innerHTML = State.pmSizes.map(s =>
    `<span class="size-preview-tag">
      ${escHtml(s)}
      <button type="button" onclick="removeSingleSize('${s}')" title="Xóa size ${s}">×</button>
    </span>`
  ).join('');
}

function resetSizeSelector() {
  State.pmSizes = [];
  document.querySelectorAll('.size-sel-btn').forEach(b => b.classList.remove('selected'));
  updateSizePreview();
  // Reset về tab quần áo
  currentSizeType = 'clothing';
  const clothingTab = document.querySelector('.size-type-tab[data-type="clothing"]');
  if (clothingTab) switchSizeType('clothing', clothingTab);
}

function updateSizeSelector() {
  document.querySelectorAll('.size-sel-btn').forEach(b => {
    b.classList.toggle('selected', State.pmSizes.includes(b.dataset.size));
  });
  // Auto-switch tab nếu product có shoe sizes
  const shoeNums = ['35','36','37','38','39','40','41','42','43','44','45','46'];
  const hasShoeSize = State.pmSizes.some(s => shoeNums.some(n => s.startsWith(n)));
  if (hasShoeSize) {
    const shoesTab = document.querySelector('.size-type-tab[data-type="shoes"]');
    if (shoesTab) switchSizeType('shoes', shoesTab);
  }
  updateSizePreview();
}

function renderColorSelector() {
  const container = document.getElementById('pm-colors-selector');
  if (!container) return;
  container.innerHTML = COLOR_OPTIONS.map(c => `
    <button type="button" class="color-sel-btn${State.pmColors.includes(c.name)?' selected':''}" onclick="toggleColor('${c.name}',this)">
      <div class="color-dot-wrap${State.pmColors.includes(c.name)?' selected':''}" style="background-color:${c.hex}">
        ${State.pmColors.includes(c.name)?`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${c.name==='White'?'#000':'#fff'}" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>`:''}
      </div>
      <span class="color-dot-name">${c.name}</span>
    </button>`).join('');
}

function updateColorSelector() {
  document.querySelectorAll('.color-sel-btn').forEach(btn => {
    const name = btn.querySelector('.color-dot-name').textContent;
    btn.classList.toggle('selected', State.pmColors.includes(name));
    const dot = btn.querySelector('.color-dot-wrap');
    if (dot) dot.classList.toggle('selected', State.pmColors.includes(name));
  });
}

function toggleColor(colorName, btn) {
  const idx = State.pmColors.indexOf(colorName);
  if (idx >= 0) State.pmColors.splice(idx, 1);
  else State.pmColors.push(colorName);
  renderColorSelector();
}

function submitProductForm() {
  const name = document.getElementById('pm-name').value.trim();
  const priceRaw = document.getElementById('pm-price').value.replace(/\./g,'');
  const origRaw = document.getElementById('pm-original-price').value.replace(/\./g,'');
  const discount = parseFloat(document.getElementById('pm-discount').value) || 0;
  const desc = document.getElementById('pm-desc').value.trim();
  const stockVal = document.getElementById('pm-stock').value;
  const status = document.getElementById('pm-status').value;
  let category = document.getElementById('pm-category').value;
  if (category === 'CUSTOM') category = document.getElementById('pm-category-custom').value.trim();
  const image = State.pmImageData || document.getElementById('pm-image-url').value.trim();

  if (!name || !priceRaw || !image) { showToast('Vui lòng điền đầy đủ thông tin bắt buộc', 'error'); return; }

  const data = {
    name, price: parseFloat(priceRaw) || 0,
    originalPrice: parseFloat(origRaw) || parseFloat(priceRaw) || 0,
    discount, description: desc, image, category,
    stock: parseInt(stockVal) || 0, status,
    sizes: [...State.pmSizes], colors: [...State.pmColors],
  };

  if (State.editingProductId) {
    const idx = State.products.findIndex(p => p.id === State.editingProductId);
    if (idx >= 0) { State.products[idx] = { ...State.products[idx], ...data }; }
    showToast('Cập nhật sản phẩm thành công', 'success');
  } else {
    data.id = genId(); data.createdAt = new Date().toISOString(); data.sales = 0;
    State.products = [data, ...State.products];
    showToast('Thêm sản phẩm thành công', 'success');
  }

  saveProducts();
  closeProductModal();
  renderAdminProducts();
}

// ===== USER MODAL =====
function openUserModal(userId) {
  State.editingUserId = userId || null;
  document.getElementById('user-modal-title').textContent = userId ? 'Cập nhật Hội viên' : 'Thêm Hội viên mới';
  document.getElementById('um-submit-btn').textContent = userId ? 'LƯU THAY ĐỔI' : 'TẠO TÀI KHOẢN';

  if (userId) {
    const u = State.users.find(x => x.id === userId);
    if (u) {
      document.getElementById('um-name').value = u.name || '';
      document.getElementById('um-email').value = u.email || '';
      document.getElementById('um-username').value = u.username || '';
      document.getElementById('um-role').value = u.role || 'user';
    }
  } else {
    document.getElementById('um-name').value = '';
    document.getElementById('um-email').value = '';
    document.getElementById('um-username').value = '';
    document.getElementById('um-role').value = 'user';
  }
  document.getElementById('admin-user-modal').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeUserModal() {
  document.getElementById('admin-user-modal').style.display = 'none';
  document.body.style.overflow = '';
}

function submitUserForm() {
  const name = document.getElementById('um-name').value.trim();
  const email = document.getElementById('um-email').value.trim();
  const username = document.getElementById('um-username').value.trim();
  const role = document.getElementById('um-role').value;

  if (State.editingUserId) {
    const idx = State.users.findIndex(u => u.id === State.editingUserId);
    if (idx >= 0) { State.users[idx] = { ...State.users[idx], name, email, username, role }; }
    showToast('Cập nhật người dùng thành công', 'success');
  } else {
    const newUser = { id: genId(), uid: genId(), name, email, username, role, createdAt: new Date().toISOString(), isBlocked: false };
    State.users = [newUser, ...State.users];
    showToast('Thêm người dùng thành công', 'success');
  }
  saveUsers();
  closeUserModal();
  renderAdminUsers();
}

// ===== DELETE CONFIRM =====
function promptDeleteProduct(id) {
  State.deletingProductId = id;
  document.getElementById('delete-confirm-modal').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeDeleteConfirm() {
  document.getElementById('delete-confirm-modal').style.display = 'none';
  document.body.style.overflow = '';
  State.deletingProductId = null;
}

function confirmDelete() {
  if (!State.deletingProductId) return;
  State.products = State.products.filter(p => p.id !== State.deletingProductId);
  saveProducts();
  closeDeleteConfirm();
  renderAdminProducts();
  showToast('Đã xóa sản phẩm thành công', 'success');
}

// ===== Category custom input =====
document.addEventListener('change', function(e) {
  if (e.target.id === 'pm-category') {
    document.getElementById('pm-category-custom').style.display = e.target.value === 'CUSTOM' ? 'block' : 'none';
  }
});

// ========== TOAST ==========
let toastTimer;
function showToast(msg, type) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toast-msg');
  const toastIcon = document.getElementById('toast-icon');
  toast.className = 'show ' + (type || 'success');
  toastMsg.textContent = msg;
  toastIcon.innerHTML = type === 'error'
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = type || 'success'; }, 3000);
}

// ========== NAVBAR SCROLL ==========
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 50) navbar.classList.add('scrolled');
  else if (State.currentPage === 'home') navbar.classList.remove('scrolled');
  updateNavbarStyle();
});

// ========== FOOTER YEAR ==========
function setFooterYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = '© ' + new Date().getFullYear() + ' AHU Haute Couture. Bảo lưu mọi quyền.';
}

// ========== KEYBOARD SHORTCUTS ==========
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeQuickView();
    closeSearch();
    closeMobileMenu();
    closeDeleteConfirm();
    closeAdminOrderModal();
    closeUserModal();
    closeProductModal();
    closeOrderDetailModal();
  }
});

// ========== INIT ==========
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  setFooterYear();
  renderColorSelector();
  updateNavbarUser();
  updateCartBadge();

  // Check URL hash for deep linking
  const hash = window.location.hash.replace('#','');
  if (hash && PAGES.includes(hash)) navigateTo(hash);
  else navigateTo('home');

  // Listen for storage events
  window.addEventListener('storage', (e) => {
    if (e.key === 'ahu_products') { const s = localStorage.getItem('ahu_products'); if(s) State.products = JSON.parse(s); }
    if (e.key === 'ahu_orders') { const s = localStorage.getItem('ahu_orders'); if(s) State.orders = JSON.parse(s); }
    if (e.key === 'ahu_managed_users') { const s = localStorage.getItem('ahu_managed_users'); if(s) State.users = JSON.parse(s); }
  });
});

// ========== CONTACT PAGE ==========

let contactRating = 0;
let contactTopic = 'gop-y';

const TOPIC_LABELS = {
  'gop-y':   'Góp ý',
  'ho-tro':  'Hỗ trợ đơn hàng',
  'hop-tac': 'Hợp tác',
  'khac':    'Khác'
};

const RATING_LABELS = ['', 'Rất tệ', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Xuất sắc ★'];

function initContactPage() {
  // Reset form mỗi lần vào trang
  resetContactForm();

  // Pre-fill tên & email nếu đã đăng nhập
  if (State.currentUser) {
    const nameEl = document.getElementById('ct-name');
    const emailEl = document.getElementById('ct-email');
    if (nameEl && !nameEl.value) nameEl.value = State.currentUser.name || '';
    if (emailEl && !emailEl.value) emailEl.value = State.currentUser.email || '';
  }

  // Hiện bảng admin nếu là admin
  const adminSection = document.getElementById('contact-admin-section');
  if (adminSection) {
    adminSection.style.display = State.isAdmin ? 'block' : 'none';
    if (State.isAdmin) renderContactSubmissions();
  }

  updateContactStats();
}

function selectTopic(topic, btn) {
  contactTopic = topic;
  document.querySelectorAll('.contact-topic-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  // Hiện/ẩn field mã đơn hàng
  const orderField = document.getElementById('ct-order-field');
  if (orderField) orderField.style.display = topic === 'ho-tro' ? 'block' : 'none';
}

function setRating(val) {
  contactRating = val;
  document.querySelectorAll('.rating-star').forEach(s => {
    s.classList.toggle('active', parseInt(s.dataset.val) <= val);
  });
  const label = document.getElementById('rating-label');
  if (label) label.textContent = RATING_LABELS[val] || '';
}

function updateCharCount(textarea) {
  const count = document.getElementById('ct-char-count');
  if (count) count.textContent = textarea.value.length;
  if (textarea.value.length > 500) textarea.value = textarea.value.slice(0, 500);
}

function submitContact() {
  const name    = (document.getElementById('ct-name')?.value || '').trim();
  const email   = (document.getElementById('ct-email')?.value || '').trim();
  const phone   = (document.getElementById('ct-phone')?.value || '').trim();
  const message = (document.getElementById('ct-message')?.value || '').trim();
  const orderId = (document.getElementById('ct-order-id')?.value || '').trim();
  const errorEl = document.getElementById('contact-error');

  // Validate
  if (!name) { showContactError('Vui lòng nhập họ và tên.'); return; }
  if (!email || !email.includes('@')) { showContactError('Vui lòng nhập email hợp lệ.'); return; }
  if (!message) { showContactError('Vui lòng nhập nội dung tin nhắn.'); return; }
  if (message.length < 10) { showContactError('Nội dung quá ngắn, vui lòng viết ít nhất 10 ký tự.'); return; }

  if (errorEl) errorEl.style.display = 'none';

  const btn = document.getElementById('ct-submit-btn');
  const btnText = document.getElementById('ct-submit-text');
  if (btn) { btn.disabled = true; }
  if (btnText) btnText.textContent = 'Đang gửi...';

  setTimeout(() => {
    // Lưu vào localStorage
    const submission = {
      id: genId(),
      name, email, phone,
      topic: contactTopic,
      topicLabel: TOPIC_LABELS[contactTopic] || contactTopic,
      rating: contactRating,
      message,
      orderId: orderId || null,
      userId: State.currentUser?.id || null,
      createdAt: new Date().toISOString()
    };

    const saved = JSON.parse(localStorage.getItem('ahu_contact_submissions') || '[]');
    saved.unshift(submission);
    localStorage.setItem('ahu_contact_submissions', JSON.stringify(saved));

    // Hiện success
    const formBody = document.getElementById('contact-form-body');
    const successEl = document.getElementById('contact-success');
    const topicRow = document.getElementById('contact-topic-row');
    if (formBody) formBody.style.display = 'none';
    if (topicRow) topicRow.style.display = 'none';
    if (successEl) successEl.style.display = 'block';

    const refEl = document.getElementById('contact-success-ref');
    if (refEl) refEl.textContent = 'Mã tham chiếu: #' + submission.id.toUpperCase().slice(0,8);

    updateContactStats();
    if (State.isAdmin) renderContactSubmissions();

    if (btn) btn.disabled = false;
    if (btnText) btnText.textContent = 'Gửi tin nhắn';
  }, 600);
}

function showContactError(msg) {
  const el = document.getElementById('contact-error');
  if (el) { el.textContent = msg; el.style.display = 'block'; }
}

function resetContactForm() {
  contactRating = 0;
  contactTopic = 'gop-y';

  // Reset inputs
  ['ct-name','ct-email','ct-phone','ct-message','ct-order-id'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  // Reset rating
  document.querySelectorAll('.rating-star').forEach(s => s.classList.remove('active'));
  const rLabel = document.getElementById('rating-label');
  if (rLabel) rLabel.textContent = 'Chưa đánh giá';

  // Reset char count
  const charCount = document.getElementById('ct-char-count');
  if (charCount) charCount.textContent = '0';

  // Reset topic tabs
  document.querySelectorAll('.contact-topic-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.topic === 'gop-y');
  });

  // Ẩn order field
  const orderField = document.getElementById('ct-order-field');
  if (orderField) orderField.style.display = 'none';

  // Ẩn error
  const errorEl = document.getElementById('contact-error');
  if (errorEl) errorEl.style.display = 'none';

  // Hiện lại form, ẩn success
  const formBody = document.getElementById('contact-form-body');
  const successEl = document.getElementById('contact-success');
  const topicRow = document.getElementById('contact-topic-row');
  if (formBody) formBody.style.display = 'flex';
  if (topicRow) topicRow.style.display = 'flex';
  if (successEl) successEl.style.display = 'none';
}

function updateContactStats() {
  const submissions = JSON.parse(localStorage.getItem('ahu_contact_submissions') || '[]');
  const countEl = document.getElementById('contact-total-count');
  const avgEl = document.getElementById('contact-avg-rating');
  if (countEl) countEl.textContent = submissions.length;
  if (avgEl) {
    const rated = submissions.filter(s => s.rating > 0);
    if (rated.length > 0) {
      const avg = (rated.reduce((s, x) => s + x.rating, 0) / rated.length).toFixed(1);
      avgEl.textContent = avg + ' ★';
    } else {
      avgEl.textContent = '—';
    }
  }
}

function renderContactSubmissions() {
  const submissions = JSON.parse(localStorage.getItem('ahu_contact_submissions') || '[]');
  const tbody = document.getElementById('contact-submissions-body');
  const empty = document.getElementById('contact-submissions-empty');
  if (!tbody) return;

  if (submissions.length === 0) {
    tbody.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  const topicClass = { 'gop-y':'topic-gop-y','ho-tro':'topic-ho-tro','hop-tac':'topic-hop-tac','khac':'topic-khac' };

  tbody.innerHTML = submissions.map(s => {
    const stars = s.rating > 0
      ? '<span class="stars-display">' + '★'.repeat(s.rating) + '</span><span class="stars-empty">' + '★'.repeat(5 - s.rating) + '</span>'
      : '<span style="color:#d1d5db;font-size:11px">—</span>';
    const date = new Date(s.createdAt).toLocaleString('vi-VN', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
    return `<tr>
      <td style="font-size:11px;color:#9ca3af;white-space:nowrap">${escHtml(date)}</td>
      <td><p style="font-weight:600;font-size:13px">${escHtml(s.name)}</p></td>
      <td>
        <p style="font-size:12px">${escHtml(s.email)}</p>
        ${s.phone ? `<p style="font-size:10px;color:#9ca3af">${escHtml(s.phone)}</p>` : ''}
        ${s.orderId ? `<p style="font-size:10px;color:var(--luxury-gold);font-family:monospace">${escHtml(s.orderId)}</p>` : ''}
      </td>
      <td><span class="topic-badge ${topicClass[s.topic]||'topic-khac'}">${escHtml(s.topicLabel)}</span></td>
      <td>${stars}</td>
      <td><div class="msg-cell" title="${escHtml(s.message)}">${escHtml(s.message)}</div></td>
      <td style="text-align:right">
        <button class="admin-action-btn del" onclick="deleteContactSubmission('${s.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </button>
      </td>
    </tr>`;
  }).join('');
}

function deleteContactSubmission(id) {
  const saved = JSON.parse(localStorage.getItem('ahu_contact_submissions') || '[]');
  const updated = saved.filter(s => s.id !== id);
  localStorage.setItem('ahu_contact_submissions', JSON.stringify(updated));
  renderContactSubmissions();
  updateContactStats();
  showToast('Đã xóa tin nhắn', 'success');
}

function clearAllContacts() {
  if (!confirm('Xóa tất cả tin nhắn? Hành động này không thể hoàn tác.')) return;
  localStorage.removeItem('ahu_contact_submissions');
  renderContactSubmissions();
  updateContactStats();
  showToast('Đã xóa tất cả tin nhắn', 'success');
}

// ========== ADMIN CONTACTS TAB ==========

let acmFilterVal = 'all';
let acmSearchVal = '';

const TOPIC_ACCENT = {
  'gop-y':   'accent-gop-y',
  'ho-tro':  'accent-ho-tro',
  'hop-tac': 'accent-hop-tac',
  'khac':    'accent-khac'
};
const TOPIC_BADGE_CLASS = {
  'gop-y':   'topic-gop-y',
  'ho-tro':  'topic-ho-tro',
  'hop-tac': 'topic-hop-tac',
  'khac':    'topic-khac'
};
const RATING_TEXT = ['', 'Rất tệ', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Xuất sắc'];

function updateContactBadge() {
  const subs = JSON.parse(localStorage.getItem('ahu_contact_submissions') || '[]');
  const badge = document.getElementById('contact-count-badge');
  if (badge) {
    badge.textContent = subs.length;
    badge.style.display = subs.length > 0 ? 'inline' : 'none';
  }
}

function acmFilter(filter, btn) {
  acmFilterVal = filter;
  document.querySelectorAll('.acm-filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderAdminContacts();
}

function acmSearch(val) {
  acmSearchVal = val;
  renderAdminContacts();
}

function renderAdminContacts() {
  const all = JSON.parse(localStorage.getItem('ahu_contact_submissions') || '[]');

  // --- Stats ---
  const statsRow = document.getElementById('acm-stats-row');
  if (statsRow) {
    const total     = all.length;
    const rated     = all.filter(s => s.rating > 0);
    const avg       = rated.length ? (rated.reduce((s,x) => s+x.rating,0)/rated.length).toFixed(1) : '—';
    const todayStr  = new Date().toLocaleDateString('vi-VN');
    const todayCount = all.filter(s => new Date(s.createdAt).toLocaleDateString('vi-VN') === todayStr).length;
    const topics    = {};
    all.forEach(s => { topics[s.topicLabel] = (topics[s.topicLabel]||0)+1; });
    const topTopic  = Object.entries(topics).sort((a,b)=>b[1]-a[1])[0];

    statsRow.innerHTML = `
      <div class="acm-stat-card">
        <div class="acm-stat-label">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          Tổng tin nhắn
        </div>
        <div class="acm-stat-val">${total}</div>
      </div>
      <div class="acm-stat-card">
        <div class="acm-stat-label">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          Đánh giá TB
        </div>
        <div class="acm-stat-val gold">${avg}${avg !== '—' ? ' ★' : ''}</div>
      </div>
      <div class="acm-stat-card">
        <div class="acm-stat-label">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Hôm nay
        </div>
        <div class="acm-stat-val">${todayCount}</div>
      </div>
      <div class="acm-stat-card">
        <div class="acm-stat-label">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          Chủ đề phổ biến
        </div>
        <div class="acm-stat-val" style="font-size:1rem">${topTopic ? escHtml(topTopic[0]) : '—'}</div>
      </div>`;
  }

  // --- Filter + Search ---
  const filtered = all.filter(s => {
    const matchTopic  = acmFilterVal === 'all' || s.topic === acmFilterVal;
    const q = acmSearchVal.toLowerCase();
    const matchSearch = !q ||
      s.name.toLowerCase().includes(q) ||
      (s.email && s.email.toLowerCase().includes(q)) ||
      (s.phone && s.phone.includes(q)) ||
      s.message.toLowerCase().includes(q);
    return matchTopic && matchSearch;
  });

  const grid  = document.getElementById('acm-cards-grid');
  const empty = document.getElementById('acm-empty');
  const emptySub = document.getElementById('acm-empty-sub');

  if (!grid) return;

  if (filtered.length === 0) {
    grid.innerHTML = '';
    if (empty) empty.style.display = 'block';
    if (emptySub) emptySub.textContent = acmSearchVal
      ? 'Không tìm thấy tin nhắn nào phù hợp.'
      : 'Chưa có tin nhắn nào trong danh mục này.';
    return;
  }
  if (empty) empty.style.display = 'none';

  grid.innerHTML = filtered.map(s => {
    const accent     = TOPIC_ACCENT[s.topic] || 'accent-khac';
    const badgeCls   = TOPIC_BADGE_CLASS[s.topic] || 'topic-khac';
    const initial    = s.name.charAt(0).toUpperCase();
    const dateStr    = new Date(s.createdAt).toLocaleString('vi-VN', {
      day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'
    });

    // Stars
    const starsHtml = s.rating > 0
      ? Array.from({length:5}, (_,i) =>
          `<span class="acm-star ${i < s.rating ? 'on' : 'off'}">★</span>`
        ).join('') + `<span class="acm-rating-text">${RATING_TEXT[s.rating]||''}</span>`
      : '<span class="acm-rating-text" style="margin-left:0">Chưa đánh giá</span>';

    // Order ID
    const orderHtml = s.orderId
      ? `<div class="acm-info-row">
           <span class="acm-info-icon"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg></span>
           <span class="acm-order-tag">${escHtml(s.orderId)}</span>
         </div>` : '';

    return `
      <div class="acm-card" id="acm-card-${s.id}">
        <div class="acm-card-accent ${accent}"></div>
        <div class="acm-card-header">
          <div class="acm-card-user">
            <div class="acm-avatar">${escHtml(initial)}</div>
            <div>
              <div class="acm-user-name">${escHtml(s.name)}</div>
              <div class="acm-user-date">${escHtml(dateStr)}</div>
            </div>
          </div>
          <div class="acm-card-header-right">
            <button class="acm-delete-btn" onclick="acmDeleteOne('${s.id}')" title="Xóa tin nhắn này">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
            </button>
            <span class="topic-badge ${badgeCls}">${escHtml(s.topicLabel||s.topic)}</span>
          </div>
        </div>

        <div class="acm-card-body">
          <!-- Email -->
          <div class="acm-info-row">
            <span class="acm-info-icon"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></span>
            <span class="acm-info-val">${escHtml(s.email||'—')}</span>
          </div>

          <!-- Phone -->
          <div class="acm-info-row">
            <span class="acm-info-icon"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.08 6.08l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span>
            <span class="acm-info-val mono">${escHtml(s.phone||'—')}</span>
          </div>

          <!-- Order ID if any -->
          ${orderHtml}

          <!-- Rating -->
          <div class="acm-stars">${starsHtml}</div>

          <!-- Message -->
          <div class="acm-message-block">
            <div class="acm-message-label">Nội dung tin nhắn</div>
            <div class="acm-message-text" id="acm-msg-${s.id}">${escHtml(s.message)}</div>
            ${s.message.length > 120
              ? `<button class="acm-message-expand" onclick="acmToggleMsg('${s.id}',this)">Xem thêm ↓</button>`
              : ''}
          </div>
        </div>
      </div>`;
  }).join('');
}

function acmToggleMsg(id, btn) {
  const el = document.getElementById('acm-msg-' + id);
  if (!el) return;
  const expanded = el.classList.toggle('expanded');
  btn.textContent = expanded ? 'Thu gọn ↑' : 'Xem thêm ↓';
}

function acmDeleteOne(id) {
  const saved = JSON.parse(localStorage.getItem('ahu_contact_submissions') || '[]');
  localStorage.setItem('ahu_contact_submissions', JSON.stringify(saved.filter(s => s.id !== id)));
  updateContactBadge();
  renderAdminContacts();
  showToast('Đã xóa tin nhắn', 'success');
}

function clearAllContacts() {
  if (!confirm('Xóa tất cả tin nhắn? Hành động này không thể hoàn tác.')) return;
  localStorage.removeItem('ahu_contact_submissions');
  updateContactBadge();
  // Cập nhật cả trang contact nếu đang mở
  if (typeof updateContactStats === 'function') updateContactStats();
  renderAdminContacts();
  showToast('Đã xóa tất cả tin nhắn', 'success');
}
