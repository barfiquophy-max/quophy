/* ============================================================================
   KWANT ENTERPRISES — INTERACTIVE E-COMMERCE APPLICATION
   Zero online payment: full cart, wishlist, compare, quick-view, currency,
   custom sourcing, and offline payment arrangement workflow.
   ============================================================================ */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    cart: "kauto_cart_v1",
    wishlist: "kauto_wishlist_v1",
    compare: "kauto_compare_v1",
    currency: "kauto_currency_v1",
    orders: "kauto_orders_v1",
    theme: "kauto_theme_v1"
  };

  const state = {
    category: "all",
    brand: "all",
    condition: "all",
    sort: "featured",
    search: "",
    view: "grid",
    currency: loadJSON(STORAGE_KEYS.currency, SITE_CONFIG.defaultCurrency),
    cart: loadJSON(STORAGE_KEYS.cart, []),
    wishlist: loadJSON(STORAGE_KEYS.wishlist, []),
    compare: loadJSON(STORAGE_KEYS.compare, []),
    selectedPayment: SITE_CONFIG.paymentMethods[0].id
  };

  const CATEGORY_ICONS = {
    grid: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
    car: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`,
    bus: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>`,
    engine: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    door: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V6a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14"/><path d="M2 20h20"/><path d="M14 12v.01"/></svg>`,
    bumper: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="10" rx="3"/><path d="M6 12h12"/><path d="M6 7v10"/><path d="M18 7v10"/></svg>`,
    spark: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6"/><path d="M12 15v6"/><path d="M3 12h6"/><path d="M15 12h6"/></svg>`
  };

  /* -------------------- HELPERS -------------------- */
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatPrice(usdAmount) {
    const cur = SITE_CONFIG.currencies[state.currency] || SITE_CONFIG.currencies.USD;
    const converted = Math.round(usdAmount * cur.rate);
    return `${cur.symbol}${converted.toLocaleString()}`;
  }

  function getProduct(id) {
    return PRODUCTS.find((p) => p.id === id);
  }

  function showToast(message) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      toast.style.transition = "all 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 2600);
  }

  function bumpBadge(elId) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  function openWhatsApp(text) {
    const url = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  /* -------------------- BUTTON RIPPLE ANIMATION -------------------- */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn");
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement("span");
    const size = Math.max(rect.width, rect.height) * 0.65;
    ripple.className = "btn-ripple";
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 620);
  });

  /* -------------------- CONFIG HYDRATION -------------------- */
  function hydrateSiteConfig() {
    document.getElementById("brandNameText").textContent = SITE_CONFIG.brandName;
    document.getElementById("brandSubText").textContent = SITE_CONFIG.brandSub;
    document.getElementById("footerBrandName").textContent = SITE_CONFIG.brandName;
    document.getElementById("footerBrandSub").textContent = SITE_CONFIG.brandSub;
    document.getElementById("footerCopyBrand").textContent = `${SITE_CONFIG.brandName} ${SITE_CONFIG.brandSub}`;
    document.getElementById("footerYear").textContent = new Date().getFullYear();

    document.getElementById("topHours").textContent = SITE_CONFIG.hours;
    document.getElementById("footerHours").textContent = SITE_CONFIG.hours;
    document.getElementById("footerAddress").textContent = SITE_CONFIG.address;

    ["topPhoneLink", "footerCallBtn", "footerPhone"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.href = `tel:${SITE_CONFIG.phoneHref}`;
    });
    document.getElementById("topPhoneText").textContent = SITE_CONFIG.phoneDisplay;
    document.getElementById("footerPhone").textContent = SITE_CONFIG.phoneDisplay;

    const emailEl = document.getElementById("footerEmail");
    emailEl.href = `mailto:${SITE_CONFIG.email}`;
    emailEl.textContent = SITE_CONFIG.email;

    const currencySelect = document.getElementById("currencySelect");
    currencySelect.value = state.currency;
    updateHeroPrice();
  }

  function updateHeroPrice() {
    const el = document.getElementById("heroFeaturedPrice");
    const featured = getProduct("kc-01");
    if (el && featured) {
      el.textContent = `${formatPrice(featured.price)} • Direct Korea Import`;
    }
  }

  /* -------------------- FILTER & RENDER -------------------- */
  function populateFilterDropdowns() {
    const brandSel = document.getElementById("brandFilter");
    const condSel = document.getElementById("conditionFilter");
    if (!brandSel || !condSel) return;
    const brands = [...new Set(PRODUCTS.map((p) => p.brand))].sort();
    const conds = [...new Set(PRODUCTS.map((p) => p.condition))].sort();

    brands.forEach((b) => {
      const opt = document.createElement("option");
      opt.value = b;
      opt.textContent = `Brand: ${b}`;
      brandSel.appendChild(opt);
    });

    conds.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = `Condition: ${c}`;
      condSel.appendChild(opt);
    });
  }

  function getFilteredProducts() {
    let list = PRODUCTS.slice();

    if (state.category !== "all") {
      list = list.filter((p) => p.category === state.category);
    }
    if (state.brand !== "all") {
      list = list.filter((p) => p.brand === state.brand);
    }
    if (state.condition !== "all") {
      list = list.filter((p) => p.condition === state.condition);
    }
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.shortDesc.toLowerCase().includes(q) ||
          p.compatibleModels.toLowerCase().includes(q)
      );
    }

    if (state.sort === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (state.sort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (state.sort === "year-desc") {
      list.sort((a, b) => b.year - a.year);
    } else {
      list.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return list;
  }

  function renderNavigationAndCategories() {
    // Top sub-nav links (index.html dynamic category tabs)
    const navWrap = document.getElementById("topNavLinks");
    if (navWrap) {
      navWrap.innerHTML = CATEGORIES.map(
        (cat) => `
        <button type="button" class="nav-link-btn ${state.category === cat.id ? "active" : ""}" data-cat="${cat.id}">
          ${escapeHTML(cat.short)}
        </button>`
      ).join("");
    }

    // Department Cards (exclude "all")
    const catGrid = document.getElementById("categoryGrid");
    if (catGrid) {
      catGrid.innerHTML = CATEGORIES.filter((c) => c.id !== "all")
        .map((cat) => {
          const count = PRODUCTS.filter((p) => p.category === cat.id).length;
          return `
            <button type="button" class="category-card ${state.category === cat.id ? "active" : ""}" data-cat="${cat.id}">
              <div class="category-card-icon">${CATEGORY_ICONS[cat.icon] || CATEGORY_ICONS.grid}</div>
              <strong>${escapeHTML(cat.name)}</strong>
              <span>${count} ${count === 1 ? "item" : "items"} ready</span>
            </button>`;
        })
        .join("");
    }

    // Toolbar Pills
    const pillWrap = document.getElementById("categoryPills");
    if (pillWrap) {
      pillWrap.innerHTML = CATEGORIES.map((cat) => {
        const count = cat.id === "all" ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === cat.id).length;
        return `
          <button type="button" class="cat-pill ${state.category === cat.id ? "active" : ""}" data-cat="${cat.id}">
            <span>${escapeHTML(cat.short)}</span>
            <span class="pill-count">${count}</span>
          </button>`;
      }).join("");
    }
  }

  function renderProducts() {
    const grid = document.getElementById("productGrid");
    if (!grid) return;
    const items = getFilteredProducts();
    const resCount = document.getElementById("resultsCount");
    if (resCount) {
      resCount.textContent = `Showing ${items.length} of ${PRODUCTS.length} items`;
    }

    grid.classList.toggle("list-view", state.view === "list");

    if (!items.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <h3 style="font-family:var(--font-display);margin:0 0 0.5rem;">No matching vehicles or parts found</h3>
          <p style="color:var(--text-muted);margin:0 0 1.2rem;">Try clearing your filters or send us a custom part request below.</p>
          <div style="display:flex;gap:0.75rem;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="emptyResetBtn">Reset All Filters</button>
            <button type="button" class="btn btn-outline btn-sm" data-scroll="#custom-sourcing">Request Custom Part</button>
          </div>
        </div>`;
      const resetBtn = document.getElementById("emptyResetBtn");
      if (resetBtn) resetBtn.addEventListener("click", resetFilters);
      return;
    }

    grid.innerHTML = items
      .map((p) => {
        const isSaved = state.wishlist.includes(p.id);
        const isCompared = state.compare.includes(p.id);
        return `
        <article class="product-card" data-id="${p.id}">
          <div class="product-media">
            <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" loading="lazy" data-quick-view="${p.id}" style="cursor:pointer;" />
            <div class="product-badges">
              <span class="badge badge-accent">${escapeHTML(p.badge)}</span>
              <span class="badge badge-dark">${escapeHTML(p.condition)}</span>
            </div>
            <div class="card-quick-actions">
              <button type="button" class="btn-icon ${isSaved ? "is-active" : ""}" data-wishlist="${p.id}" title="${isSaved ? "Remove from saved" : "Save item"}" aria-label="Save item">
                <svg viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
              </button>
              <button type="button" class="btn-icon ${isCompared ? "is-active" : ""}" data-compare="${p.id}" title="Compare item" aria-label="Compare item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 3h5v5"/><path d="M8 21H3v-5"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
              </button>
              <button type="button" class="btn-icon" data-quick-view="${p.id}" title="Quick inspect" aria-label="Quick inspect">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>

          <div class="product-body">
            <div class="product-meta-row">
              <span class="sku-tag">${escapeHTML(p.sku)}</span>
              <span class="stock-pill">&#9679; ${p.stock} In Stock</span>
            </div>
            <h3 class="product-title"><a href="product.html?id=${encodeURIComponent(p.id)}">${escapeHTML(p.name)}</a></h3>
            <p class="product-desc">${escapeHTML(p.shortDesc)}</p>
            <div class="product-price-row">
              <div>
                <span class="price-now">${formatPrice(p.price)}</span>
                ${p.oldPrice ? `<span class="price-old">${formatPrice(p.oldPrice)}</span>` : ""}
              </div>
              <span class="pay-note">Pay Offline</span>
            </div>
            <div class="product-cta-row">
              <button type="button" class="btn btn-dark btn-sm" data-add-cart="${p.id}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                <span>Add to Order</span>
              </button>
              <button type="button" class="btn btn-whatsapp btn-sm" data-direct-order="${p.id}" title="Arrange offline payment for this item">
                <span>Order Now</span>
              </button>
            </div>
          </div>
        </article>`;
      })
      .join("");
  }

  /* -------------------- CART, WISHLIST, COMPARE STATE -------------------- */
  function updateHeaderCounts() {
    const cartQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
    document.getElementById("cartCount").textContent = cartQty;
    document.getElementById("drawerCartCount").textContent = cartQty;
    document.getElementById("wishlistCount").textContent = state.wishlist.length;
    document.getElementById("drawerWishlistCount").textContent = state.wishlist.length;
    document.getElementById("compareCount").textContent = state.compare.length;
  }

  function addToCart(productId, triggerBtn) {
    const product = getProduct(productId);
    if (!product) return;
    const existing = state.cart.find((i) => i.id === productId);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ id: productId, qty: 1 });
    }
    saveJSON(STORAGE_KEYS.cart, state.cart);
    updateHeaderCounts();
    bumpBadge("cartCount");
    renderCartDrawer();
    showToast(`Added "${product.name}" to your Order Bag`);

    if (triggerBtn) {
      if (!triggerBtn.dataset.origHtml) {
        triggerBtn.dataset.origHtml = triggerBtn.innerHTML;
      }
      if (triggerBtn._addedTimer) {
        clearTimeout(triggerBtn._addedTimer);
      }
      triggerBtn.classList.add("btn-added");
      triggerBtn.innerHTML = `<span>Added &#10003;</span>`;
      triggerBtn._addedTimer = setTimeout(() => {
        triggerBtn.classList.remove("btn-added");
        triggerBtn.innerHTML = triggerBtn.dataset.origHtml;
        triggerBtn._addedTimer = null;
      }, 950);
    }
  }

  function updateCartQty(productId, delta) {
    const item = state.cart.find((i) => i.id === productId);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((i) => i.id !== productId);
    }
    saveJSON(STORAGE_KEYS.cart, state.cart);
    updateHeaderCounts();
    renderCartDrawer();
  }

  function removeFromCart(productId) {
    state.cart = state.cart.filter((i) => i.id !== productId);
    saveJSON(STORAGE_KEYS.cart, state.cart);
    updateHeaderCounts();
    renderCartDrawer();
  }

  function getCartTotalUSD() {
    return state.cart.reduce((sum, item) => {
      const p = getProduct(item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
  }

  function toggleWishlist(productId) {
    const p = getProduct(productId);
    if (!p) return;
    if (state.wishlist.includes(productId)) {
      state.wishlist = state.wishlist.filter((id) => id !== productId);
      showToast(`Removed "${p.name}" from Saved`);
    } else {
      state.wishlist.push(productId);
      showToast(`Saved "${p.name}" for later`);
    }
    saveJSON(STORAGE_KEYS.wishlist, state.wishlist);
    updateHeaderCounts();
    bumpBadge("wishlistCount");
    renderProducts();
    renderWishlistDrawer();
  }

  function toggleCompare(productId) {
    const p = getProduct(productId);
    if (!p) return;
    if (state.compare.includes(productId)) {
      state.compare = state.compare.filter((id) => id !== productId);
      showToast(`Removed "${p.name}" from Compare`);
    } else {
      if (state.compare.length >= 3) {
        showToast("Compare up to 3 items at a time — remove one first");
        return;
      }
      state.compare.push(productId);
      showToast(`Added "${p.name}" to Compare (${state.compare.length}/3)`);
    }
    saveJSON(STORAGE_KEYS.compare, state.compare);
    updateHeaderCounts();
    bumpBadge("compareCount");
    renderProducts();
  }

  /* -------------------- DRAWERS & MODALS -------------------- */
  function closeAllOverlays() {
    document.getElementById("backdrop").classList.remove("open");
    document.querySelectorAll(".drawer.open, .modal.open").forEach((el) => el.classList.remove("open"));
    document.body.style.overflow = "";
  }

  function openOverlay(elId) {
    closeAllOverlays();
    document.getElementById("backdrop").classList.add("open");
    document.getElementById(elId).classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function renderCartDrawer() {
    const body = document.getElementById("cartDrawerBody");
    const subtotalEl = document.getElementById("cartSubtotal");
    subtotalEl.textContent = formatPrice(getCartTotalUSD());

    if (!state.cart.length) {
      body.innerHTML = `
        <div class="empty-state" style="border:none;padding:2rem 0.5rem;">
          <p style="font-weight:700;margin:0 0 0.4rem;">Your Order Bag is empty</p>
          <p style="color:var(--text-muted);font-size:0.86rem;margin:0 0 1rem;">Add Korean cars, buses, engines, doors, bumpers, or accessories to reserve them.</p>
          <button type="button" class="btn btn-primary btn-sm" data-close-all>Browse Inventory</button>
        </div>`;
      return;
    }

    body.innerHTML = state.cart
      .map((item) => {
        const p = getProduct(item.id);
        if (!p) return "";
        return `
          <div class="cart-item">
            <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" />
            <div>
              <h4 class="cart-item-title">${escapeHTML(p.name)}</h4>
              <div class="cart-item-price">${formatPrice(p.price * item.qty)} <span style="color:var(--text-light);font-weight:500;font-size:0.75rem;">(${escapeHTML(p.sku)})</span></div>
              <div class="qty-row">
                <div class="qty-control">
                  <button type="button" class="qty-btn" data-qty-dec="${p.id}" aria-label="Decrease quantity">&minus;</button>
                  <span class="qty-val">${item.qty}</span>
                  <button type="button" class="qty-btn" data-qty-inc="${p.id}" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="remove-link" data-remove-cart="${p.id}">Remove</button>
              </div>
            </div>
          </div>`;
      })
      .join("");
  }

  function renderWishlistDrawer() {
    const body = document.getElementById("wishlistDrawerBody");
    if (!state.wishlist.length) {
      body.innerHTML = `
        <div class="empty-state" style="border:none;padding:2rem 0.5rem;">
          <p style="font-weight:700;margin:0 0 0.4rem;">No saved items yet</p>
          <p style="color:var(--text-muted);font-size:0.86rem;margin:0;">Tap the heart button on any vehicle or auto part to save it here.</p>
        </div>`;
      return;
    }

    body.innerHTML = state.wishlist
      .map((id) => {
        const p = getProduct(id);
        if (!p) return "";
        return `
          <div class="cart-item">
            <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" />
            <div>
              <h4 class="cart-item-title">${escapeHTML(p.name)}</h4>
              <div class="cart-item-price">${formatPrice(p.price)}</div>
              <div class="qty-row">
                <button type="button" class="btn btn-dark btn-sm" data-add-cart="${p.id}">Add to Bag</button>
                <button type="button" class="remove-link" data-wishlist="${p.id}">Remove</button>
              </div>
            </div>
          </div>`;
      })
      .join("");
  }

  function openQuickView(productId) {
    const p = getProduct(productId);
    if (!p) return;
    document.getElementById("qvTitle").textContent = p.name;
    const specsHTML = Object.entries(p.specs)
      .map(([k, v]) => `<div class="spec-chip"><span>${escapeHTML(k)}</span><strong>${escapeHTML(v)}</strong></div>`)
      .join("");

    document.getElementById("quickViewBody").innerHTML = `
      <div class="qv-grid">
        <div>
          <div class="zoom-trigger-wrap" data-zoom-src="${escapeHTML(p.image)}" data-zoom-title="${escapeHTML(p.name)}">
            <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" class="qv-img" />
            <span class="zoom-hint-badge">&#128269; Click to Zoom</span>
          </div>
          <div style="margin-top:0.85rem;padding:0.75rem;background:#f8fafc;border:1px solid var(--border);border-radius:10px;font-size:0.82rem;">
            <strong>Fitment / Usage:</strong> ${escapeHTML(p.compatibleModels)}
          </div>
        </div>
        <div>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.6rem;">
            <span class="badge badge-accent">${escapeHTML(p.badge)}</span>
            <span class="badge badge-dark">${escapeHTML(p.condition)}</span>
            <span class="sku-tag">${escapeHTML(p.sku)}</span>
          </div>
          <div style="margin:0.4rem 0 0.7rem;">
            <span class="price-now" style="font-size:1.6rem;">${formatPrice(p.price)}</span>
            ${p.oldPrice ? `<span class="price-old">${formatPrice(p.oldPrice)}</span>` : ""}
          </div>
          <p style="font-size:0.9rem;color:var(--text-muted);margin:0 0 0.85rem;">${escapeHTML(p.description)}</p>
          <div class="specs-table">${specsHTML}</div>
          <div class="no-online-pill" style="margin-bottom:0.9rem;">
            No online payment required — reserve this item and pay directly via WhatsApp, showroom, bank transfer, or delivery.
          </div>
          <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" style="flex:1;" data-add-cart="${p.id}">Add to Order Bag</button>
            <button type="button" class="btn btn-whatsapp" data-direct-order="${p.id}">Arrange Payment Now</button>
          </div>
        </div>
      </div>`;
    openOverlay("quickViewModal");
  }

  function openCompareModal() {
    const body = document.getElementById("compareBody");
    const items = state.compare.map(getProduct).filter(Boolean);
    if (!items.length) {
      body.innerHTML = `
        <div class="empty-state" style="border:none;">
          <p style="font-weight:700;margin:0 0 0.4rem;">No items selected for comparison</p>
          <p style="color:var(--text-muted);font-size:0.88rem;margin:0;">Click the compare arrows button on up to 3 vehicles or parts to inspect specs side by side.</p>
        </div>`;
      openOverlay("compareModal");
      return;
    }

    body.innerHTML = `
      <div class="compare-table-wrap">
        <table class="compare-table">
          <tr>
            <th>Item</th>
            ${items
              .map(
                (p) => `
              <td>
                <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" class="compare-thumb" />
                <strong style="display:block;font-family:var(--font-display);margin-bottom:0.3rem;">${escapeHTML(p.name)}</strong>
                <button type="button" class="remove-link" data-compare-remove="${p.id}">Remove</button>
              </td>`
              )
              .join("")}
          </tr>
          <tr><th>Price</th>${items.map((p) => `<td><strong>${formatPrice(p.price)}</strong></td>`).join("")}</tr>
          <tr><th>SKU / OEM</th>${items.map((p) => `<td><code>${escapeHTML(p.sku)}</code></td>`).join("")}</tr>
          <tr><th>Brand &amp; Year</th>${items.map((p) => `<td>${escapeHTML(p.brand)} (${p.year})</td>`).join("")}</tr>
          <tr><th>Condition</th>${items.map((p) => `<td>${escapeHTML(p.condition)}</td>`).join("")}</tr>
          <tr><th>Fitment</th>${items.map((p) => `<td>${escapeHTML(p.compatibleModels)}</td>`).join("")}</tr>
          <tr>
            <th>Action</th>
            ${items
              .map(
                (p) =>
                  `<td><button type="button" class="btn btn-dark btn-sm btn-block" data-add-cart="${p.id}">Add to Order Bag</button></td>`
              )
              .join("")}
          </tr>
        </table>
      </div>`;
    openOverlay("compareModal");
  }

  /* -------------------- OFFLINE PAYMENT ARRANGEMENT FLOW -------------------- */
  function buildOrderText(refCode, items, customer, paymentTitle) {
    const lines = [
      `*NEW ORDER RESERVATION — ${SITE_CONFIG.brandName} ${SITE_CONFIG.brandSub}*`,
      refCode ? `Order Ref: ${refCode}` : "Inquiry / Draft Order",
      `Payment Preference: ${paymentTitle}`,
      ""
    ];
    if (customer) {
      lines.push(`Customer: ${customer.name}`);
      lines.push(`Phone: ${customer.phone}`);
      if (customer.city) lines.push(`Location: ${customer.city}`);
      if (customer.notes) lines.push(`Notes: ${customer.notes}`);
      lines.push("");
    }
    lines.push("*Items:*");
    let total = 0;
    items.forEach((it, idx) => {
      const p = getProduct(it.id);
      if (!p) return;
      total += p.price * it.qty;
      lines.push(`${idx + 1}. ${p.name} (${p.sku}) x${it.qty} — ${formatPrice(p.price * it.qty)}`);
    });
    lines.push("");
    lines.push(`*Estimated Total:* ${formatPrice(total)} (${state.currency})`);
    lines.push("Payment will be arranged directly offline (no online payment).");
    return lines.join("\n");
  }

  function renderPrintableProforma(refCode, items, customer, paymentTitle) {
    const el = document.getElementById("printableProforma");
    if (!el) return;
    let total = 0;
    const rows = items
      .map((it, idx) => {
        const p = getProduct(it.id);
        if (!p) return "";
        const lineTotal = p.price * it.qty;
        total += lineTotal;
        return `
          <tr>
            <td>${idx + 1}</td>
            <td>${escapeHTML(p.name)}</td>
            <td>${escapeHTML(p.sku)}</td>
            <td>${it.qty}</td>
            <td>${formatPrice(p.price)}</td>
            <td><strong>${formatPrice(lineTotal)}</strong></td>
          </tr>`;
      })
      .join("");

    el.innerHTML = `
      <div class="pf-header">
        <div>
          <h1>${escapeHTML(SITE_CONFIG.brandName)} ${escapeHTML(SITE_CONFIG.brandSub)}</h1>
          <div>${escapeHTML(SITE_CONFIG.address)}</div>
          <div>Tel: ${escapeHTML(SITE_CONFIG.phoneDisplay)} | ${escapeHTML(SITE_CONFIG.email)}</div>
        </div>
        <div style="text-align:right;">
          <strong style="font-size:1.1rem;">PROFORMA ORDER SLIP</strong><br/>
          <span>Ref: <strong>${escapeHTML(refCode)}</strong></span><br/>
          <span>Date: ${new Date().toLocaleDateString()}</span>
        </div>
      </div>
      <div class="pf-meta">
        <div>
          <strong>Customer:</strong> ${escapeHTML(customer.name)}<br/>
          <strong>Phone / WhatsApp:</strong> ${escapeHTML(customer.phone)}<br/>
          <strong>Location:</strong> ${escapeHTML(customer.city || "N/A")}
        </div>
        <div>
          <strong>Payment Arrangement:</strong> ${escapeHTML(paymentTitle)}<br/>
          <strong>Currency:</strong> ${escapeHTML(state.currency)}<br/>
          ${customer.notes ? `<strong>Notes:</strong> ${escapeHTML(customer.notes)}` : ""}
        </div>
      </div>
      <table class="pf-table">
        <thead>
          <tr><th>#</th><th>Item</th><th>SKU / OEM</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="pf-total">Estimated Total: ${formatPrice(total)} (${escapeHTML(state.currency)})</div>
      <div class="pf-note">
        <strong>Offline Payment Notice:</strong> No online payment was charged for this reservation. Present this reference code (${escapeHTML(refCode)}) at our showroom or via WhatsApp (${escapeHTML(SITE_CONFIG.phoneDisplay)}) to inspect and finalize payment.
      </div>`;
  }

  function openCheckoutModal(directProductId) {
    document.getElementById("checkoutTitle").textContent = "Arrange Your Order & Payment";
    if (directProductId) {
      const exists = state.cart.find((i) => i.id === directProductId);
      if (!exists) {
        state.cart.push({ id: directProductId, qty: 1 });
        saveJSON(STORAGE_KEYS.cart, state.cart);
        updateHeaderCounts();
        renderCartDrawer();
      }
    }

    if (!state.cart.length) {
      showToast("Add at least one item to your Order Bag first");
      return;
    }

    const totalStr = formatPrice(getCartTotalUSD());
    const itemCount = state.cart.reduce((s, i) => s + i.qty, 0);

    const optionsHTML = SITE_CONFIG.paymentMethods
      .map(
        (m) => `
      <label class="pay-option ${state.selectedPayment === m.id ? "selected" : ""}" data-pay-card="${m.id}">
        <input type="radio" name="paymentMethod" value="${m.id}" ${state.selectedPayment === m.id ? "checked" : ""} />
        <div>
          <div class="pay-option-title">
            <span>${escapeHTML(m.title)}</span>
            <span class="badge badge-dark" style="font-size:0.68rem;">${escapeHTML(m.badge)}</span>
          </div>
          <p>${escapeHTML(m.desc)}</p>
        </div>
      </label>`
      )
      .join("");

    document.getElementById("checkoutBody").innerHTML = `
      <div class="no-online-pill" style="margin-bottom:1.1rem;">
        <strong>No Online Payment Accepted:</strong> You will not be charged on this website. Pick your preferred offline payment method below and we will finalize directly with you.
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;background:#f8fafc;border:1px solid var(--border);border-radius:12px;padding:0.85rem 1rem;margin-bottom:1.1rem;">
        <div><strong>${itemCount} ${itemCount === 1 ? "Item" : "Items"} in Reservation</strong></div>
        <strong style="font-family:var(--font-display);font-size:1.25rem;color:var(--accent);">${totalStr}</strong>
      </div>

      <form id="offlineOrderForm">
        <h4 style="font-family:var(--font-display);margin:0 0 0.65rem;">1. Choose How You Want to Pay</h4>
        <div class="pay-option-grid">${optionsHTML}</div>

        <h4 style="font-family:var(--font-display);margin:0 0 0.65rem;">2. Your Contact &amp; Delivery Details</h4>
        <div class="checkout-form-grid">
          <div class="form-field">
            <label for="coName">Full Name *</label>
            <input type="text" id="coName" required placeholder="Your full name" />
          </div>
          <div class="form-field">
            <label for="coPhone">Phone / WhatsApp Number *</label>
            <input type="tel" id="coPhone" required placeholder="+233 24 000 0000" />
          </div>
          <div class="form-field">
            <label for="coCity">City / Delivery Location *</label>
            <input type="text" id="coCity" required placeholder="e.g. Accra, Kumasi, Tema" />
          </div>
          <div class="form-field">
            <label for="coDate">Preferred Inspection / Delivery Day</label>
            <input type="text" id="coDate" placeholder="e.g. Tomorrow afternoon" />
          </div>
          <div class="form-field full">
            <label for="coNotes">Extra Notes (VIN, Color, Bulk Discount Request)</label>
            <textarea id="coNotes" rows="2" placeholder="Optional details for our sales desk..."></textarea>
          </div>
        </div>

        <button type="submit" class="btn btn-primary btn-lg btn-block">
          <span>Confirm Order Reservation (No Online Charge)</span>
          <svg class="arrow-glide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </form>`;

    openOverlay("checkoutModal");

    document.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        state.selectedPayment = radio.value;
        document.querySelectorAll(".pay-option").forEach((c) => c.classList.remove("selected"));
        radio.closest(".pay-option").classList.add("selected");
      });
    });

    document.getElementById("offlineOrderForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const customer = {
        name: document.getElementById("coName").value.trim(),
        phone: document.getElementById("coPhone").value.trim(),
        city: document.getElementById("coCity").value.trim(),
        notes: [document.getElementById("coDate").value.trim(), document.getElementById("coNotes").value.trim()]
          .filter(Boolean)
          .join(" | ")
      };
      const methodObj =
        SITE_CONFIG.paymentMethods.find((m) => m.id === state.selectedPayment) || SITE_CONFIG.paymentMethods[0];
      const refCode = "KW-" + Math.random().toString(36).substring(2, 8).toUpperCase();
      const snapshotItems = state.cart.slice();
      const summaryText = buildOrderText(refCode, snapshotItems, customer, methodObj.title);

      const history = loadJSON(STORAGE_KEYS.orders, []);
      history.unshift({ refCode, date: new Date().toISOString(), customer, method: methodObj.title, items: snapshotItems });
      saveJSON(STORAGE_KEYS.orders, history.slice(0, 20));

      renderPrintableProforma(refCode, snapshotItems, customer, methodObj.title);

      state.cart = [];
      saveJSON(STORAGE_KEYS.cart, state.cart);
      updateHeaderCounts();
      renderCartDrawer();

      document.getElementById("checkoutBody").innerHTML = `
        <div class="order-confirm-box">
          <div style="width:62px;height:62px;border-radius:50%;background:rgba(22,163,74,0.14);color:var(--emerald);display:grid;place-items:center;margin:0 auto 0.85rem;font-size:1.8rem;font-weight:800;">&#10003;</div>
          <h3 style="font-family:var(--font-display);margin:0 0 0.35rem;font-size:1.4rem;">Order Reserved — Ready for Offline Payment</h3>
          <p style="color:var(--text-muted);margin:0 0 0.4rem;">Selected arrangement: <strong>${escapeHTML(methodObj.title)}</strong></p>
          <div class="order-ref-code">${refCode}</div>
          <p style="font-size:0.86rem;color:var(--text-muted);max-width:540px;margin:0 auto 1.3rem;">
            Your reservation is saved on this device with zero online payment taken. Send it to our sales desk via WhatsApp, email, or phone below to lock in stock and finalize payment.
          </p>
          <div style="display:flex;gap:0.65rem;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-whatsapp" id="confirmSendWhatsapp">Send on WhatsApp Now</button>
            <button type="button" class="btn btn-dark" id="confirmCopySummary">Copy Order Summary</button>
            <button type="button" class="btn btn-outline" id="confirmPrintSlip">Print Proforma</button>
            <a href="tel:${SITE_CONFIG.phoneHref}" class="btn btn-soft">Call ${SITE_CONFIG.phoneDisplay}</a>
          </div>
        </div>`;

      document.getElementById("confirmSendWhatsapp").addEventListener("click", () => openWhatsApp(summaryText));
      document.getElementById("confirmCopySummary").addEventListener("click", () => {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(summaryText).then(() => showToast("Order summary copied to clipboard"));
        } else {
          showToast(`Reference: ${refCode}`);
        }
      });
      document.getElementById("confirmPrintSlip").addEventListener("click", () => window.print());
      showToast(`Order ${refCode} reserved!`);
    });
  }

  function renderProductDetailPage() {
    const mount = document.getElementById("pdpMount");
    if (!mount) return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || "kc-01";
    const p = getProduct(id) || PRODUCTS[0];
    const catObj = CATEGORIES.find((c) => c.id === p.category) || { name: "Inventory", id: "all" };
    const isSaved = state.wishlist.includes(p.id);
    const isCompared = state.compare.includes(p.id);
    document.title = `${p.name} | ${SITE_CONFIG.brandName} ${SITE_CONFIG.brandSub}`;

    const crumb = document.getElementById("pdpBreadcrumb");
    if (crumb) {
      crumb.innerHTML = `<a href="index.html">Home</a> <span>/</span> <a href="inventory.html?cat=${encodeURIComponent(catObj.id)}">${escapeHTML(catObj.name)}</a> <span>/</span> <span>${escapeHTML(p.sku)}</span>`;
    }

    const specsHTML = Object.entries(p.specs)
      .map(([k, v]) => `<div class="spec-chip"><span>${escapeHTML(k)}</span><strong>${escapeHTML(v)}</strong></div>`)
      .join("");

    mount.innerHTML = `
      <div class="pdp-grid">
        <div class="pdp-gallery">
          <div class="zoom-trigger-wrap" data-zoom-src="${escapeHTML(p.image)}" data-zoom-title="${escapeHTML(p.name)}">
            <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" class="pdp-main-img" />
            <span class="zoom-hint-badge">&#128269; Click to Zoom</span>
          </div>
          <div class="pdp-fitment-bar">
            <strong>Fitment &amp; Compatibility:</strong> ${escapeHTML(p.compatibleModels)}
          </div>
        </div>

        <div class="pdp-panel">
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.65rem;">
            <span class="badge badge-accent">${escapeHTML(p.badge)}</span>
            <span class="badge badge-dark">${escapeHTML(p.condition)}</span>
            <span class="sku-tag">${escapeHTML(p.sku)}</span>
            <span class="stock-pill">&#9679; ${p.stock} In Stock</span>
          </div>
          <h1 style="font-family:var(--font-display);font-size:1.85rem;margin:0 0 0.55rem;line-height:1.15;">${escapeHTML(p.name)}</h1>
          <div style="margin:0.4rem 0 0.9rem;">
            <span class="price-now" style="font-size:1.9rem;">${formatPrice(p.price)}</span>
            ${p.oldPrice ? `<span class="price-old" style="font-size:1rem;">${formatPrice(p.oldPrice)}</span>` : ""}
          </div>
          <p style="color:var(--text-muted);margin:0 0 1rem;">${escapeHTML(p.description)}</p>
          <div class="specs-table">${specsHTML}</div>

          <div class="no-online-pill" style="margin:1rem 0;">
            &#128274; Zero online payment required — reserve this item and pay directly via WhatsApp, showroom inspection, bank transfer, or delivery.
          </div>

          <div class="pdp-qty-row">
            <div class="qty-control" style="height:44px;">
              <button type="button" class="qty-btn" id="pdpQtyDec" style="width:40px;height:44px;">&minus;</button>
              <span class="qty-val" id="pdpQtyVal" style="min-width:42px;font-size:0.95rem;">1</span>
              <button type="button" class="qty-btn" id="pdpQtyInc" style="width:40px;height:44px;">+</button>
            </div>
            <button type="button" class="btn btn-primary btn-lg" id="pdpAddBtn" style="flex:1;">
              <span>Add to Order Bag</span>
              <svg class="arrow-glide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </button>
          </div>

          <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
            <button type="button" class="btn btn-whatsapp" style="flex:1;" data-direct-order="${p.id}">Arrange Offline Payment</button>
            <button type="button" class="btn btn-outline ${isSaved ? "btn-added" : ""}" data-wishlist="${p.id}">${isSaved ? "Saved ✓" : "Save Item"}</button>
            <button type="button" class="btn btn-soft" data-compare="${p.id}">${isCompared ? "In Compare" : "Compare"}</button>
          </div>
        </div>
      </div>`;

    let pdpQty = 1;
    document.getElementById("pdpQtyDec").addEventListener("click", () => {
      if (pdpQty > 1) {
        pdpQty -= 1;
        document.getElementById("pdpQtyVal").textContent = pdpQty;
      }
    });
    document.getElementById("pdpQtyInc").addEventListener("click", () => {
      pdpQty += 1;
      document.getElementById("pdpQtyVal").textContent = pdpQty;
    });
    document.getElementById("pdpAddBtn").addEventListener("click", (e) => {
      for (let i = 0; i < pdpQty; i++) {
        addToCart(p.id, i === pdpQty - 1 ? e.currentTarget : null);
      }
    });

    const relatedMount = document.getElementById("pdpRelatedGrid");
    if (relatedMount) {
      const related = PRODUCTS.filter((item) => item.id !== p.id && item.category === p.category).slice(0, 3);
      const fallback = related.length < 3 ? PRODUCTS.filter((item) => item.id !== p.id && !related.includes(item)).slice(0, 3 - related.length) : [];
      const list = [...related, ...fallback];
      relatedMount.innerHTML = list
        .map(
          (rp) => `
          <article class="product-card">
            <div class="product-media">
              <a href="product.html?id=${encodeURIComponent(rp.id)}"><img src="${escapeHTML(rp.image)}" alt="${escapeHTML(rp.name)}" loading="lazy" /></a>
              <div class="product-badges"><span class="badge badge-accent">${escapeHTML(rp.badge)}</span></div>
            </div>
            <div class="product-body">
              <div class="product-meta-row"><span class="sku-tag">${escapeHTML(rp.sku)}</span><span class="stock-pill">&#9679; ${rp.stock} In Stock</span></div>
              <h3 class="product-title"><a href="product.html?id=${encodeURIComponent(rp.id)}">${escapeHTML(rp.name)}</a></h3>
              <div class="product-price-row"><span class="price-now">${formatPrice(rp.price)}</span><span class="pay-note">Pay Offline</span></div>
              <div class="product-cta-row">
                <button type="button" class="btn btn-dark btn-sm" data-add-cart="${rp.id}">Add to Order</button>
                <a href="product.html?id=${encodeURIComponent(rp.id)}" class="btn btn-outline btn-sm">Details</a>
              </div>
            </div>
          </article>`
        )
        .join("");
    }
  }

  /* -------------------- ACTIONS & EVENT WIRING -------------------- */
  function selectCategory(catId, shouldScroll) {
    state.category = catId;
    renderNavigationAndCategories();
    renderProducts();
    const catEl = document.getElementById("catalog");
    if (shouldScroll && catEl) {
      catEl.scrollIntoView({ behavior: "smooth" });
    }
  }

  function resetFilters() {
    state.category = "all";
    state.brand = "all";
    state.condition = "all";
    state.sort = "featured";
    state.search = "";
    const bf = document.getElementById("brandFilter");
    const cf = document.getElementById("conditionFilter");
    const sf = document.getElementById("sortSelect");
    const si = document.getElementById("searchInput");
    const sc = document.getElementById("searchClearBtn");
    if (bf) bf.value = "all";
    if (cf) cf.value = "all";
    if (sf) sf.value = "featured";
    if (si) si.value = "";
    if (sc) sc.classList.remove("visible");
    renderNavigationAndCategories();
    renderProducts();
    showToast("Filters reset");
  }

  function bindEvents() {
    const on = (id, ev, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(ev, fn);
    };

    // Currency switcher
    on("currencySelect", "change", (e) => {
      state.currency = e.target.value;
      saveJSON(STORAGE_KEYS.currency, state.currency);
      updateHeroPrice();
      renderProducts();
      renderProductDetailPage();
      renderCartDrawer();
      renderWishlistDrawer();
      showToast(`Prices updated to ${state.currency}`);
    });

    // Search (live filter on catalog pages, routes to inventory.html?q=... on other pages)
    const searchInput = document.getElementById("searchInput");
    const searchClear = document.getElementById("searchClearBtn");
    if (searchInput && searchClear) {
      searchInput.addEventListener("input", (e) => {
        state.search = e.target.value;
        searchClear.classList.toggle("visible", Boolean(state.search.trim()));
        renderProducts();
      });
      searchClear.addEventListener("click", () => {
        state.search = "";
        searchInput.value = "";
        searchClear.classList.remove("visible");
        renderProducts();
        searchInput.focus();
      });
    }
    on("headerSearchForm", "submit", (e) => {
      e.preventDefault();
      if (!document.getElementById("productGrid") && searchInput && searchInput.value.trim()) {
        window.location.href = `inventory.html?q=${encodeURIComponent(searchInput.value.trim())}`;
      }
    });

    // Brand, Condition, Sort, Reset
    on("brandFilter", "change", (e) => {
      state.brand = e.target.value;
      renderProducts();
    });
    on("conditionFilter", "change", (e) => {
      state.condition = e.target.value;
      renderProducts();
    });
    on("sortSelect", "change", (e) => {
      state.sort = e.target.value;
      renderProducts();
    });
    on("resetFiltersBtn", "click", resetFilters);
    on("showAllCatBtn", "click", () => selectCategory("all", true));

    // Grid / List view toggle
    on("gridViewBtn", "click", () => {
      state.view = "grid";
      document.getElementById("gridViewBtn").classList.add("active");
      document.getElementById("listViewBtn").classList.remove("active");
      renderProducts();
    });
    on("listViewBtn", "click", () => {
      state.view = "list";
      document.getElementById("listViewBtn").classList.add("active");
      document.getElementById("gridViewBtn").classList.remove("active");
      renderProducts();
    });

    // Hero buttons
    on("heroBrowseBtn", "click", () => {
      const catEl = document.getElementById("catalog");
      if (catEl) catEl.scrollIntoView({ behavior: "smooth" });
    });
    on("heroCarsBtn", "click", () => selectCategory("korean-cars", true));
    on("heroInspectBtn", "click", () => openQuickView("kc-01"));

    const openGeneralWhatsapp = () =>
      openWhatsApp(`Hello ${SITE_CONFIG.brandName} ${SITE_CONFIG.brandSub}, I would like to inquire about Korean cars, buses, and auto parts.`);
    on("heroWhatsappBtn", "click", openGeneralWhatsapp);
    on("footerWhatsappBtn", "click", openGeneralWhatsapp);
    on("fabWhatsappBtn", "click", openGeneralWhatsapp);
    on("contactWhatsappCardBtn", "click", openGeneralWhatsapp);

    // Header & Footer overlay triggers
    const openCart = () => {
      renderCartDrawer();
      openOverlay("cartDrawer");
    };
    const openWish = () => {
      renderWishlistDrawer();
      openOverlay("wishlistDrawer");
    };
    on("openCartBtn", "click", openCart);
    on("howOpenCartBtn", "click", openCart);
    on("footerCartBtn", "click", openCart);
    on("openWishlistBtn", "click", openWish);
    on("footerWishlistBtn", "click", openWish);
    on("openCompareBtn", "click", openCompareModal);
    on("footerCompareBtn", "click", openCompareModal);

    // Cart Drawer footer buttons
    on("proceedArrangementBtn", "click", () => openCheckoutModal());
    on("cartQuickWhatsappBtn", "click", () => {
      if (!state.cart.length) {
        showToast("Your Order Bag is empty");
        return;
      }
      openWhatsApp(buildOrderText(null, state.cart, null, "WhatsApp Direct Deal"));
    });
    on("clearCartBtn", "click", () => {
      state.cart = [];
      saveJSON(STORAGE_KEYS.cart, state.cart);
      updateHeaderCounts();
      renderCartDrawer();
      showToast("Order Bag cleared");
    });

    // Wishlist Drawer footer buttons
    on("moveAllWishlistBtn", "click", () => {
      if (!state.wishlist.length) {
        showToast("No saved items to move");
        return;
      }
      state.wishlist.forEach((id) => addToCart(id));
      state.wishlist = [];
      saveJSON(STORAGE_KEYS.wishlist, state.wishlist);
      updateHeaderCounts();
      renderProducts();
      renderProductDetailPage();
      renderWishlistDrawer();
      openOverlay("cartDrawer");
    });
    on("clearWishlistBtn", "click", () => {
      state.wishlist = [];
      saveJSON(STORAGE_KEYS.wishlist, state.wishlist);
      updateHeaderCounts();
      renderProducts();
      renderProductDetailPage();
      renderWishlistDrawer();
      showToast("Saved list cleared");
    });

    // Compare clear
    on("clearCompareBtn", "click", () => {
      state.compare = [];
      saveJSON(STORAGE_KEYS.compare, state.compare);
      updateHeaderCounts();
      renderProducts();
      renderProductDetailPage();
      openCompareModal();
      showToast("Compare list cleared");
    });

    // Custom Sourcing Form
    const sourcingForm = document.getElementById("sourcingForm");
    if (sourcingForm) {
      sourcingForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const ref = "REQ-" + Math.random().toString(36).substring(2, 7).toUpperCase();
        const name = document.getElementById("reqName").value.trim();
        const phone = document.getElementById("reqPhone").value.trim();
        const cat = document.getElementById("reqCategory").value;
        const veh = document.getElementById("reqVehicle").value.trim();
        const details = document.getElementById("reqDetails").value.trim();
        const reqText = [
          `*CUSTOM PART / VEHICLE REQUEST (${ref})*`,
          `Name: ${name}`,
          `Phone: ${phone}`,
          `Department: ${cat}`,
          `Vehicle: ${veh}`,
          `Details: ${details}`
        ].join("\n");

        document.getElementById("checkoutTitle").textContent = "Send Your Part Request";
        document.getElementById("checkoutBody").innerHTML = `
          <div class="order-confirm-box">
            <div style="width:58px;height:58px;border-radius:50%;background:rgba(22,163,74,0.14);color:var(--emerald);display:grid;place-items:center;margin:0 auto 0.8rem;font-size:1.6rem;font-weight:800;">&#10003;</div>
            <h3 style="font-family:var(--font-display);margin:0 0 0.35rem;">Part Request Prepared</h3>
            <div class="order-ref-code">${ref}</div>
            <p style="font-size:0.86rem;color:var(--text-muted);max-width:520px;margin:0 auto 1.2rem;">
              Choose how you want to send this request to our parts desk (WhatsApp, Email, or Copy to send manually):
            </p>
            <div style="display:flex;gap:0.65rem;justify-content:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-whatsapp" id="reqSendWa">Send on WhatsApp</button>
              <a class="btn btn-dark" href="mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent("Part Request " + ref)}&body=${encodeURIComponent(reqText)}">Send via Email</a>
              <button type="button" class="btn btn-outline" id="reqCopyBtn">Copy Request</button>
            </div>
          </div>`;
        openOverlay("checkoutModal");
        document.getElementById("reqSendWa").addEventListener("click", () => openWhatsApp(reqText));
        document.getElementById("reqCopyBtn").addEventListener("click", () => {
          if (navigator.clipboard) {
            navigator.clipboard.writeText(reqText).then(() => showToast(`Request ${ref} copied to clipboard`));
          } else {
            showToast(`Reference: ${ref}`);
          }
        });
        sourcingForm.reset();
      });
    }
    on("sourcingWhatsappBtn", "click", () => {
      const name = document.getElementById("reqName").value.trim() || "Customer";
      const cat = document.getElementById("reqCategory").value;
      const veh = document.getElementById("reqVehicle").value.trim() || "Not specified";
      const details = document.getElementById("reqDetails").value.trim() || "Need quote & availability";
      openWhatsApp(
        `*CUSTOM PART / VEHICLE REQUEST*\nName: ${name}\nDepartment: ${cat}\nVehicle: ${veh}\nDetails: ${details}`
      );
    });

    // Showroom Inspection Booking Form (contact.html)
    const visitForm = document.getElementById("visitForm");
    if (visitForm) {
      visitForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const ref = "VIS-" + Math.random().toString(36).substring(2, 7).toUpperCase();
        const name = document.getElementById("visName").value.trim();
        const phone = document.getElementById("visPhone").value.trim();
        const date = document.getElementById("visDate").value.trim();
        const interest = document.getElementById("visInterest").value;
        const notes = document.getElementById("visNotes").value.trim();
        const msg = [
          `*SHOWROOM INSPECTION BOOKING (${ref})*`,
          `Name: ${name}`,
          `Phone: ${phone}`,
          `Preferred Day/Time: ${date}`,
          `Interested In: ${interest}`,
          notes ? `Notes: ${notes}` : ""
        ].filter(Boolean).join("\n");

        document.getElementById("checkoutTitle").textContent = "Confirm Showroom Visit";
        document.getElementById("checkoutBody").innerHTML = `
          <div class="order-confirm-box">
            <div style="width:58px;height:58px;border-radius:50%;background:rgba(22,163,74,0.14);color:var(--emerald);display:grid;place-items:center;margin:0 auto 0.8rem;font-size:1.6rem;font-weight:800;">&#10003;</div>
            <h3 style="font-family:var(--font-display);margin:0 0 0.35rem;">Showroom Visit Prepared</h3>
            <div class="order-ref-code">${ref}</div>
            <p style="font-size:0.86rem;color:var(--text-muted);max-width:520px;margin:0 auto 1.2rem;">
              Send your visit time to our yard manager via WhatsApp or Email so we have the vehicle or parts ready for your inspection.
            </p>
            <div style="display:flex;gap:0.65rem;justify-content:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-whatsapp" id="visSendWa">Confirm on WhatsApp</button>
              <a class="btn btn-dark" href="mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent("Showroom Visit " + ref)}&body=${encodeURIComponent(msg)}">Send via Email</a>
              <button type="button" class="btn btn-outline" id="visCopyBtn">Copy Details</button>
            </div>
          </div>`;
        openOverlay("checkoutModal");
        document.getElementById("visSendWa").addEventListener("click", () => openWhatsApp(msg));
        document.getElementById("visCopyBtn").addEventListener("click", () => {
          if (navigator.clipboard) navigator.clipboard.writeText(msg).then(() => showToast("Visit details copied"));
        });
        visitForm.reset();
      });
    }

    // FAQ Accordion (services.html)
    document.querySelectorAll(".faq-trigger").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const item = trigger.closest(".faq-item");
        const isOpen = item.classList.contains("open");
        document.querySelectorAll(".faq-item.open").forEach((el) => el.classList.remove("open"));
        if (!isOpen) item.classList.add("open");
      });
    });

    // Dark / Light Mode Toggle
    on("themeToggleBtn", "click", () => {
      const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });

    // My Saved Reservations (KW-) Modal
    on("openOrdersBtn", "click", () => openOrdersModal(""));
    on("footerOrdersBtn", "click", () => openOrdersModal(""));

    // Image Zoom Lightbox close controls
    on("lightboxCloseBtn", "click", closeLightbox);
    const lb = document.getElementById("imageLightbox");
    if (lb) {
      lb.addEventListener("click", (e) => {
        if (e.target === lb) closeLightbox();
      });
    }

    // Vehicle Fitment Finder Form (index.html)
    const fitForm = document.getElementById("fitmentForm");
    if (fitForm) {
      fitForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const make = document.getElementById("fitMake").value;
        const model = document.getElementById("fitModel").value;
        const year = document.getElementById("fitYear").value;
        const cat = document.getElementById("fitCategory").value;

        state.brand = make;
        state.category = cat;
        state.search = [model, year].filter(Boolean).join(" ");

        const bf = document.getElementById("brandFilter");
        if (bf) bf.value = make;
        const si = document.getElementById("searchInput");
        const sc = document.getElementById("searchClearBtn");
        if (si) si.value = state.search;
        if (sc) sc.classList.toggle("visible", Boolean(state.search));

        renderNavigationAndCategories();
        renderProducts();
        const catEl = document.getElementById("catalog");
        if (catEl) catEl.scrollIntoView({ behavior: "smooth" });
        showToast("Showing matching vehicles & parts");
      });
    }

    // Brand Logos Strip jump
    document.querySelectorAll("[data-brand-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const b = btn.getAttribute("data-brand-jump");
        state.brand = b;
        state.category = "all";
        const bf = document.getElementById("brandFilter");
        if (bf) bf.value = b;
        renderNavigationAndCategories();
        renderProducts();
        const catEl = document.getElementById("catalog");
        if (catEl) catEl.scrollIntoView({ behavior: "smooth" });
      });
    });

    // Brand logo smooth scroll only on home page
    const brandBtn = document.getElementById("brandLogoBtn");
    if (brandBtn && brandBtn.getAttribute("href") === "#top") {
      brandBtn.addEventListener("click", (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // Back to top, mobile WhatsApp FAB visibility & Sticky header shadow
    const backToTop = document.getElementById("backToTopBtn");
    const fabWa = document.getElementById("fabWhatsappBtn");
    const header = document.getElementById("siteHeader");
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      header.classList.toggle("scrolled", y > 16);
      backToTop.classList.toggle("visible", y > 380);
      fabWa.classList.toggle("visible", y > 260);
    });
    backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    // Backdrop & Escape key
    document.getElementById("backdrop").addEventListener("click", closeAllOverlays);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeLightbox();
        closeAllOverlays();
      }
    });

    // Global delegated clicks
    document.addEventListener("click", (e) => {
      const closeBtn = e.target.closest("[data-close-all]");
      if (closeBtn) {
        closeAllOverlays();
        return;
      }

      const scrollBtn = e.target.closest("[data-scroll]");
      if (scrollBtn) {
        const target = document.querySelector(scrollBtn.getAttribute("data-scroll"));
        if (target) target.scrollIntoView({ behavior: "smooth" });
        return;
      }

      const catBtn = e.target.closest("[data-cat]");
      if (catBtn) {
        selectCategory(catBtn.getAttribute("data-cat"), catBtn.classList.contains("category-card") || catBtn.classList.contains("nav-link-btn"));
        return;
      }

      const footerCatBtn = e.target.closest("[data-footer-cat]");
      if (footerCatBtn) {
        selectCategory(footerCatBtn.getAttribute("data-footer-cat"), true);
        return;
      }

      const addBtn = e.target.closest("[data-add-cart]");
      if (addBtn) {
        addToCart(addBtn.getAttribute("data-add-cart"), addBtn);
        return;
      }

      const directBtn = e.target.closest("[data-direct-order]");
      if (directBtn) {
        openCheckoutModal(directBtn.getAttribute("data-direct-order"));
        return;
      }

      const wishBtn = e.target.closest("[data-wishlist]");
      if (wishBtn) {
        toggleWishlist(wishBtn.getAttribute("data-wishlist"));
        return;
      }

      const cmpBtn = e.target.closest("[data-compare]");
      if (cmpBtn) {
        toggleCompare(cmpBtn.getAttribute("data-compare"));
        return;
      }

      const cmpRemove = e.target.closest("[data-compare-remove]");
      if (cmpRemove) {
        toggleCompare(cmpRemove.getAttribute("data-compare-remove"));
        openCompareModal();
        return;
      }

      const qvBtn = e.target.closest("[data-quick-view]");
      if (qvBtn) {
        openQuickView(qvBtn.getAttribute("data-quick-view"));
        return;
      }

      const decBtn = e.target.closest("[data-qty-dec]");
      if (decBtn) {
        updateCartQty(decBtn.getAttribute("data-qty-dec"), -1);
        return;
      }

      const incBtn = e.target.closest("[data-qty-inc]");
      if (incBtn) {
        updateCartQty(incBtn.getAttribute("data-qty-inc"), 1);
        return;
      }

      const zoomWrap = e.target.closest("[data-zoom-src]");
      if (zoomWrap) {
        openLightbox(zoomWrap.getAttribute("data-zoom-src"), zoomWrap.getAttribute("data-zoom-title") || "");
        return;
      }

      const remBtn = e.target.closest("[data-remove-cart]");
      if (remBtn) {
        removeFromCart(remBtn.getAttribute("data-remove-cart"));
      }
    });
  }

  /* -------------------- UPGRADE FEATURES -------------------- */
  function applyTheme(theme) {
    const t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    saveJSON(STORAGE_KEYS.theme, t);
    const btn = document.getElementById("themeToggleBtn");
    if (btn) {
      btn.innerHTML = t === "dark" ? "&#9728; Light" : "&#9790; Dark";
    }
  }

  function openLightbox(src, title) {
    const lb = document.getElementById("imageLightbox");
    const img = document.getElementById("lightboxImg");
    const cap = document.getElementById("lightboxCaption");
    if (!lb || !img) return;
    img.src = src;
    img.alt = title;
    if (cap) cap.textContent = title;
    lb.classList.add("open");
  }

  function closeLightbox() {
    const lb = document.getElementById("imageLightbox");
    if (lb) lb.classList.remove("open");
  }

  function openOrdersModal(filterQuery) {
    const body = document.getElementById("ordersBody");
    if (!body) return;
    const allOrders = loadJSON(STORAGE_KEYS.orders, []);
    const q = (filterQuery || "").trim().toLowerCase();
    const filtered = q
      ? allOrders.filter(
          (o) =>
            (o.refCode || "").toLowerCase().includes(q) ||
            (o.customer && (o.customer.name || "").toLowerCase().includes(q)) ||
            (o.customer && (o.customer.phone || "").toLowerCase().includes(q))
        )
      : allOrders;

    const listHTML = filtered.length
      ? filtered
          .map((o, idx) => {
            const itemsDesc = (o.items || [])
              .map((it) => {
                const p = getProduct(it.id);
                return p ? `${escapeHTML(p.name)} ×${it.qty}` : `${escapeHTML(it.id)} ×${it.qty}`;
              })
              .join(", ");
            const dateStr = o.createdAt ? new Date(o.createdAt).toLocaleString() : "";
            return `
              <div class="order-history-card">
                <div class="order-history-top">
                  <span class="order-history-ref">${escapeHTML(o.refCode)}</span>
                  <span class="badge badge-dark">${escapeHTML(o.paymentMethod || "Offline Arrangement")}</span>
                </div>
                <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:0.45rem;">
                  <strong>${escapeHTML((o.customer && o.customer.name) || "Customer")}</strong> • ${escapeHTML((o.customer && o.customer.phone) || "")} • ${escapeHTML(dateStr)}
                </div>
                <div style="font-size:0.84rem;margin-bottom:0.7rem;">${itemsDesc}</div>
                <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-sm" data-reprint-order="${idx}">Reprint Proforma</button>
                  <button type="button" class="btn btn-whatsapp btn-sm" data-wa-order="${idx}">Send on WhatsApp</button>
                </div>
              </div>`;
          })
          .join("")
      : `<div class="empty-state" style="border:none;">
           <p style="font-weight:700;margin:0 0 0.35rem;">${q ? "No matching reservations found" : "No saved reservations yet"}</p>
           <p style="color:var(--text-muted);font-size:0.86rem;margin:0;">Once you reserve items through your Order Bag, your KW- reference slips appear here for instant reprinting or WhatsApp follow-up.</p>
         </div>`;

    body.innerHTML = `
      <div class="order-lookup-row">
        <input type="search" id="orderLookupInput" placeholder="Search by KW- reference, name, or phone..." value="${escapeHTML(filterQuery || "")}" />
        <button type="button" class="btn btn-dark btn-sm" id="orderLookupBtn">Lookup</button>
      </div>
      <div class="orders-list">${listHTML}</div>`;

    openOverlay("ordersModal");

    const lookupInput = document.getElementById("orderLookupInput");
    const runLookup = () => openOrdersModal(lookupInput ? lookupInput.value : "");
    const lookupBtn = document.getElementById("orderLookupBtn");
    if (lookupBtn) lookupBtn.addEventListener("click", runLookup);
    if (lookupInput) {
      lookupInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          runLookup();
        }
      });
    }

    body.querySelectorAll("[data-reprint-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = filtered[Number(btn.getAttribute("data-reprint-order"))];
        if (!order) return;
        renderPrintableProforma(order.refCode, order.items || [], order.customer || { name: "Customer", phone: "" }, order.paymentMethod || "Offline Arrangement");
        window.print();
      });
    });

    body.querySelectorAll("[data-wa-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = filtered[Number(btn.getAttribute("data-wa-order"))];
        if (!order) return;
        const txt = buildOrderText(order.refCode, order.items || [], order.customer || null, order.paymentMethod || "Offline Arrangement");
        openWhatsApp(txt);
      });
    });
  }

  function initPromoCountdown() {
    const dEl = document.getElementById("cdDays");
    if (!dEl) return;
    const hEl = document.getElementById("cdHours");
    const mEl = document.getElementById("cdMins");
    const sEl = document.getElementById("cdSecs");
    let remaining = 3 * 86400 + 14 * 3600 + 42 * 60 + 19;
    const tick = () => {
      const d = Math.floor(remaining / 86400);
      const h = Math.floor((remaining % 86400) / 3600);
      const m = Math.floor((remaining % 3600) / 60);
      const s = remaining % 60;
      dEl.textContent = `${String(d).padStart(2, "0")}d`;
      hEl.textContent = `${String(h).padStart(2, "0")}h`;
      mEl.textContent = `${String(m).padStart(2, "0")}m`;
      sEl.textContent = `${String(s).padStart(2, "0")}s`;
      if (remaining > 0) remaining -= 1;
    };
    tick();
    setInterval(tick, 1000);
  }

  function initScrollReveal() {
    const targets = document.querySelectorAll(".reveal, .step-card, .info-card");
    if (!targets.length || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("in-view"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    targets.forEach((el) => {
      el.classList.add("reveal");
      io.observe(el);
    });
  }

  /* -------------------- INIT -------------------- */
  function init() {
    const savedTheme = loadJSON(STORAGE_KEYS.theme, "light");
    applyTheme(savedTheme);

    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get("cat");
    const urlQ = params.get("q");
    if (urlCat && CATEGORIES.some((c) => c.id === urlCat)) {
      state.category = urlCat;
    }
    if (urlQ) {
      state.search = urlQ;
      const si = document.getElementById("searchInput");
      const sc = document.getElementById("searchClearBtn");
      if (si) si.value = urlQ;
      if (sc) sc.classList.add("visible");
    }

    hydrateSiteConfig();
    populateFilterDropdowns();
    renderNavigationAndCategories();
    renderProducts();
    renderProductDetailPage();
    updateHeaderCounts();
    bindEvents();
    initPromoCountdown();
    initScrollReveal();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
