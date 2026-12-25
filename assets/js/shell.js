/* ============================================================================
   KWANT ENTERPRISES — SHARED MULTI-PAGE SHELL (HEADER, FOOTER, DRAWERS, MODALS)
   Injected on secondary pages so every page shares identical nav, cart, saved,
   compare, currency switcher, offline payment modal, and printable proforma.
   ============================================================================ */

(function () {
  "use strict";

  const activePage = document.body.getAttribute("data-page") || "home";

  const headerMount = document.getElementById("sharedHeader");
  if (headerMount) {
    headerMount.innerHTML = `
      <div class="top-bar">
        <div class="container top-bar-inner">
          <div class="top-bar-left">
            <span class="top-pill"><span class="status-dot"></span> Sales Desk Open — <span id="topHours">Mon – Sat: 8:00 AM – 6:30 PM</span></span>
            <a id="topPhoneLink" href="tel:+233240000000" class="top-pill">Call: <span id="topPhoneText">+233 24 000 0000</span></a>
          </div>
          <div class="top-bar-right">
            <button type="button" class="theme-toggle-btn" id="openOrdersBtn" title="Look up past KW- reservations">My Orders</button>
            <button type="button" class="theme-toggle-btn" id="themeToggleBtn" aria-label="Toggle dark or light mode">&#9790; Dark</button>
            <select id="currencySelect" class="currency-select" aria-label="Select display currency">
              <option value="USD">USD ($)</option>
              <option value="GHS">GHS (₵)</option>
              <option value="NGN">NGN (₦)</option>
              <option value="KRW">KRW (₩)</option>
            </select>
          </div>
        </div>
      </div>

      <header class="site-header" id="siteHeader">
        <div class="container header-inner">
          <a href="index.html" class="brand-logo" id="brandLogoBtn" aria-label="KWANT ENTERPRISES Home">
            <div class="brand-mark">KW</div>
            <div class="brand-text">
              <strong id="brandNameText">KWANT</strong>
              <span id="brandSubText">ENTERPRISES</span>
            </div>
          </a>

          <form class="header-search" id="headerSearchForm" role="search">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="search" id="searchInput" placeholder="Search Korean cars, Hyundai bus, G4FJ engine, door, bumper, SKU..." autocomplete="off" aria-label="Search inventory" />
            <button type="button" id="searchClearBtn" class="search-clear-btn" aria-label="Clear search">&times;</button>
          </form>

          <div class="header-actions">
            <button type="button" class="header-action-btn" id="openCompareBtn" title="Compare items">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 3h5v5"/><path d="M8 21H3v-5"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
              <span class="action-label">Compare</span>
              <span class="count-badge" id="compareCount">0</span>
            </button>

            <button type="button" class="header-action-btn" id="openWishlistBtn" title="Saved items">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
              <span class="action-label">Saved</span>
              <span class="count-badge" id="wishlistCount">0</span>
            </button>

            <button type="button" class="header-action-btn cart-trigger" id="openCartBtn" title="Open order bag">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
              <span class="action-label">Order Bag</span>
              <span class="count-badge" id="cartCount">0</span>
            </button>
          </div>
        </div>

        <nav class="sub-nav" aria-label="Primary navigation">
          <div class="container sub-nav-inner">
            <div class="nav-links">
              <a href="index.html" class="nav-link-btn ${activePage === "home" ? "active" : ""}">Home</a>
              <a href="inventory.html" class="nav-link-btn ${activePage === "inventory" ? "active" : ""}">Full Inventory</a>
              <a href="inventory.html?cat=korean-cars" class="nav-link-btn">Korean Cars</a>
              <a href="inventory.html?cat=buses" class="nav-link-btn">Buses</a>
              <a href="inventory.html?cat=engines" class="nav-link-btn">Engines</a>
              <a href="inventory.html?cat=doors" class="nav-link-btn">Doors</a>
              <a href="inventory.html?cat=bumpers" class="nav-link-btn">Bumpers</a>
              <a href="inventory.html?cat=accessories" class="nav-link-btn">Accessories</a>
            </div>
            <div class="nav-links">
              <a href="about.html" class="nav-link-btn ${activePage === "about" ? "active" : ""}">About</a>
              <a href="services.html" class="nav-link-btn ${activePage === "services" ? "active" : ""}">Services &amp; Payment</a>
              <a href="contact.html" class="nav-link-btn ${activePage === "contact" ? "active" : ""}">Contact</a>
            </div>
          </div>
        </nav>
      </header>
    `;
  }

  const footerMount = document.getElementById("sharedFooter");
  if (footerMount) {
    footerMount.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-col">
              <div class="brand-logo" style="margin-bottom:0.85rem;">
                <div class="brand-mark">KW</div>
                <div class="brand-text">
                  <strong id="footerBrandName">KWANT</strong>
                  <span id="footerBrandSub">ENTERPRISES</span>
                </div>
              </div>
              <p style="font-size:0.88rem;color:#94a3b8;margin:0 0 1rem;">
                Trusted supplier of direct Korean vehicles, commercial buses, compression-tested engines, genuine doors, bumpers, and automotive accessories.
              </p>
              <div style="display:flex;gap:0.55rem;flex-wrap:wrap;">
                <button type="button" class="btn btn-whatsapp btn-sm" id="footerWhatsappBtn">WhatsApp Us</button>
                <a id="footerCallBtn" href="tel:+233240000000" class="btn btn-glass btn-sm">Call Sales</a>
              </div>
            </div>

            <div class="footer-col">
              <h4>Inventory</h4>
              <ul class="footer-links">
                <li><a href="inventory.html?cat=korean-cars">Korean Cars</a></li>
                <li><a href="inventory.html?cat=buses">Buses &amp; Coaches</a></li>
                <li><a href="inventory.html?cat=engines">Car Engines</a></li>
                <li><a href="inventory.html?cat=doors">Car Doors &amp; Panels</a></li>
                <li><a href="inventory.html?cat=bumpers">Car Bumpers</a></li>
                <li><a href="inventory.html?cat=accessories">Car Accessories</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4>Company &amp; Tools</h4>
              <ul class="footer-links">
                <li><a href="about.html">About KWANT ENTERPRISES</a></li>
                <li><a href="services.html">Services &amp; Offline Payment</a></li>
                <li><a href="contact.html">Contact &amp; Book Inspection</a></li>
                <li><button type="button" id="footerCartBtn">Open Order Bag</button></li>
                <li><button type="button" id="footerWishlistBtn">Saved Items</button></li>
                <li><button type="button" id="footerCompareBtn">Compare Vehicles &amp; Parts</button></li>
                <li><button type="button" id="footerOrdersBtn">My Reservations (KW-)</button></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4>Showroom &amp; Parts Yard</h4>
              <ul class="footer-links">
                <li id="footerAddress">Plot 42 Motorway Industrial Hub, Auto District</li>
                <li id="footerHours">Mon – Sat: 8:00 AM – 6:30 PM</li>
                <li><a id="footerPhone" href="tel:+233240000000">+233 24 000 0000</a></li>
                <li><a id="footerEmail" href="mailto:sales@kwantenterprises.example">sales@kwantenterprises.example</a></li>
              </ul>
            </div>
          </div>

          <div class="footer-bottom">
            <span>&copy; <span id="footerYear"></span> <span id="footerCopyBrand">KWANT ENTERPRISES</span>. All rights reserved.</span>
            <span>Offline Order Reservation • Zero Online Card Charges</span>
          </div>
        </div>
      </footer>

      <div class="backdrop" id="backdrop"></div>

      <aside class="drawer" id="cartDrawer" aria-label="Order bag">
        <div class="drawer-header">
          <h3>Your Order Bag (<span id="drawerCartCount">0</span>)</h3>
          <button type="button" class="btn-icon" data-close-all aria-label="Close order bag">&times;</button>
        </div>
        <div class="drawer-body" id="cartDrawerBody"></div>
        <div class="drawer-footer">
          <div class="no-online-pill">
            &#128274; No online payment required. Submit your bag to arrange payment via WhatsApp, showroom visit, bank transfer, or delivery.
          </div>
          <div class="summary-line">
            <span>Estimated Subtotal</span>
            <strong id="cartSubtotal">$0</strong>
          </div>
          <button type="button" class="btn btn-primary btn-block" id="proceedArrangementBtn">
            <span>Arrange Payment &amp; Reserve</span>
            <svg class="arrow-glide" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </button>
          <div style="display:grid;grid-template-columns:1fr auto;gap:0.55rem;">
            <button type="button" class="btn btn-whatsapp btn-sm" id="cartQuickWhatsappBtn">Send Bag on WhatsApp</button>
            <button type="button" class="btn btn-soft btn-sm" id="clearCartBtn">Clear</button>
          </div>
        </div>
      </aside>

      <aside class="drawer" id="wishlistDrawer" aria-label="Saved items">
        <div class="drawer-header">
          <h3>Saved Items (<span id="drawerWishlistCount">0</span>)</h3>
          <button type="button" class="btn-icon" data-close-all aria-label="Close saved items">&times;</button>
        </div>
        <div class="drawer-body" id="wishlistDrawerBody"></div>
        <div class="drawer-footer">
          <button type="button" class="btn btn-dark btn-block" id="moveAllWishlistBtn">Move All to Order Bag</button>
          <button type="button" class="btn btn-soft btn-sm btn-block" id="clearWishlistBtn">Clear Saved List</button>
        </div>
      </aside>

      <div class="modal" id="quickViewModal" role="dialog" aria-modal="true" aria-labelledby="qvTitle">
        <div class="modal-card">
          <div class="modal-head">
            <h3 id="qvTitle">Product Details</h3>
            <button type="button" class="btn-icon" data-close-all aria-label="Close details">&times;</button>
          </div>
          <div class="modal-body" id="quickViewBody"></div>
        </div>
      </div>

      <div class="modal" id="compareModal" role="dialog" aria-modal="true" aria-labelledby="compareTitle">
        <div class="modal-card">
          <div class="modal-head">
            <h3 id="compareTitle">Compare Vehicles &amp; Parts</h3>
            <div style="display:flex;gap:0.5rem;align-items:center;">
              <button type="button" class="btn btn-soft btn-sm" id="clearCompareBtn">Clear All</button>
              <button type="button" class="btn-icon" data-close-all aria-label="Close compare">&times;</button>
            </div>
          </div>
          <div class="modal-body" id="compareBody"></div>
        </div>
      </div>

      <div class="modal" id="checkoutModal" role="dialog" aria-modal="true" aria-labelledby="checkoutTitle">
        <div class="modal-card">
          <div class="modal-head">
            <h3 id="checkoutTitle">Arrange Your Order &amp; Payment</h3>
            <button type="button" class="btn-icon" data-close-all aria-label="Close checkout">&times;</button>
          </div>
          <div class="modal-body" id="checkoutBody"></div>
        </div>
      </div>

      <div class="modal" id="ordersModal" role="dialog" aria-modal="true" aria-labelledby="ordersTitle">
        <div class="modal-card">
          <div class="modal-head">
            <h3 id="ordersTitle">My Saved Reservations (KW-)</h3>
            <button type="button" class="btn-icon" data-close-all aria-label="Close reservations">&times;</button>
          </div>
          <div class="modal-body" id="ordersBody"></div>
        </div>
      </div>

      <div class="lightbox" id="imageLightbox" role="dialog" aria-modal="true" aria-label="Zoomed product photo">
        <div class="lightbox-inner">
          <button type="button" class="lightbox-close" id="lightboxCloseBtn" aria-label="Close zoom">&times;</button>
          <img src="" alt="" class="lightbox-img" id="lightboxImg" />
          <div class="lightbox-caption" id="lightboxCaption"></div>
        </div>
      </div>

      <div class="floating-stack">
        <button type="button" class="fab-top" id="backToTopBtn" aria-label="Back to top" title="Back to top">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m18 15-6-6-6 6"/></svg>
        </button>
        <button type="button" class="fab-whatsapp" id="fabWhatsappBtn" aria-label="Chat on WhatsApp">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
          <span>WhatsApp Desk</span>
        </button>
      </div>

      <section id="printableProforma" class="printable-proforma" aria-hidden="true"></section>
      <div class="toast-container" id="toastContainer" aria-live="polite"></div>
    `;
  }
})();
