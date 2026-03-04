/**
 * PWA Starter Dark — App Framework
 *
 * Lightweight, zero-dependency utilities for building PWAs:
 *   - Theme toggle with localStorage persistence
 *   - IndexedDB wrapper
 *   - Toast notification system
 *   - Modal / confirm dialog system
 *   - Service worker registration with update prompt
 *   - Hash-based router for SPAs
 */

/* ==========================================================================
   1. Theme Toggle
   ========================================================================== */

const Theme = (() => {
  const STORAGE_KEY = 'pwa-theme';

  /** Determine the active theme, respecting: saved pref > OS pref > 'dark' */
  function current() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return saved;
    if (window.matchMedia('(prefers-color-scheme: light)').matches) return 'light';
    return 'dark';
  }

  /** Apply theme to <html> and persist */
  function set(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }

  /** Toggle between dark and light */
  function toggle() {
    const next = current() === 'dark' ? 'light' : 'dark';
    set(next);
    return next;
  }

  /** Initialize on page load */
  function init() {
    // Only set the attribute if the user has a saved preference.
    // Otherwise, let CSS prefers-color-scheme handle it.
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      document.documentElement.setAttribute('data-theme', saved);
    }

    // Wire up any .theme-toggle buttons
    document.querySelectorAll('.theme-toggle').forEach(btn => {
      btn.addEventListener('click', () => toggle());
    });
  }

  return { current, set, toggle, init };
})();


/* ==========================================================================
   2. IndexedDB Helper
   ========================================================================== */

class IDB {
  /**
   * @param {string} dbName    - Database name
   * @param {string} storeName - Object store name
   * @param {number} version   - Schema version (increment when changing stores)
   */
  constructor(dbName = 'pwa-app', storeName = 'data', version = 1) {
    this.dbName = dbName;
    this.storeName = storeName;
    this.version = version;
    this._db = null;
  }

  /** Open the database (creates store on first run) */
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };
      request.onsuccess = () => {
        this._db = request.result;
        resolve(this._db);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /** Internal: get a transaction and object store */
  async _store(mode = 'readonly') {
    const db = await this.open();
    const tx = db.transaction(this.storeName, mode);
    return tx.objectStore(this.storeName);
  }

  /** Store a value by key */
  async put(key, value) {
    const store = await this._store('readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  /** Retrieve a value by key */
  async get(key) {
    const store = await this._store('readonly');
    return new Promise((resolve, reject) => {
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  /** Get all values in the store */
  async getAll() {
    const store = await this._store('readonly');
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  /** Delete a value by key */
  async delete(key) {
    const store = await this._store('readwrite');
    return new Promise((resolve, reject) => {
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  /** Clear the entire store */
  async clear() {
    const store = await this._store('readwrite');
    return new Promise((resolve, reject) => {
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }
}


/* ==========================================================================
   3. Toast Notifications
   ========================================================================== */

const Toast = (() => {
  let container = null;

  /** Ensure the container element exists */
  function _ensureContainer() {
    if (container) return container;
    container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    return container;
  }

  /**
   * Show a toast notification.
   * @param {string} message    - Text to display
   * @param {Object} [options]
   * @param {'info'|'success'|'warning'|'danger'} [options.type='info']
   * @param {number} [options.duration=4000] - Auto-dismiss delay in ms (0 = sticky)
   * @returns {HTMLElement} The toast element
   */
  function show(message, { type = 'info', duration = 4000 } = {}) {
    const wrap = _ensureContainer();

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <span>${message}</span>
      <button class="toast__close" aria-label="Dismiss">&times;</button>
    `;

    // Dismiss on click
    toast.querySelector('.toast__close').addEventListener('click', () => dismiss(toast));

    wrap.appendChild(toast);

    // Auto-dismiss
    if (duration > 0) {
      setTimeout(() => dismiss(toast), duration);
    }

    return toast;
  }

  /** Dismiss a toast with exit animation */
  function dismiss(toast) {
    if (!toast || !toast.parentNode) return;
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }

  return { show, dismiss };
})();


/* ==========================================================================
   4. Modal System
   ========================================================================== */

const Modal = (() => {
  /**
   * Open a modal.
   * @param {string|HTMLElement} backdropOrSelector - CSS selector or element
   */
  function open(backdropOrSelector) {
    const el = typeof backdropOrSelector === 'string'
      ? document.querySelector(backdropOrSelector)
      : backdropOrSelector;
    if (!el) return;
    el.classList.add('open');
    document.body.style.overflow = 'hidden';

    // Close on backdrop click
    el.addEventListener('click', _onBackdropClick);
    // Close on Escape
    document.addEventListener('keydown', _onEscape);
  }

  /** Close a modal */
  function close(backdropOrSelector) {
    const el = typeof backdropOrSelector === 'string'
      ? document.querySelector(backdropOrSelector)
      : backdropOrSelector;
    if (!el) return;
    el.classList.remove('open');
    document.body.style.overflow = '';
    el.removeEventListener('click', _onBackdropClick);
    document.removeEventListener('keydown', _onEscape);
  }

  /** Close when clicking the backdrop (not the modal body) */
  function _onBackdropClick(e) {
    if (e.target.classList.contains('modal-backdrop')) {
      close(e.target);
    }
  }

  /** Close on Escape key */
  function _onEscape(e) {
    if (e.key === 'Escape') {
      const openModal = document.querySelector('.modal-backdrop.open');
      if (openModal) close(openModal);
    }
  }

  /**
   * Show a confirm dialog. Returns a Promise<boolean>.
   * @param {string} message - Confirmation message
   * @param {Object} [options]
   * @param {string} [options.title='Confirm']
   * @param {string} [options.confirmText='Confirm']
   * @param {string} [options.cancelText='Cancel']
   * @param {boolean} [options.danger=false] - Use danger button style
   */
  function confirm(message, {
    title = 'Confirm',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    danger = false,
  } = {}) {
    return new Promise(resolve => {
      // Build a temporary modal
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
          <div class="modal__header">
            <h3 class="modal__title">${title}</h3>
          </div>
          <div class="modal__body"><p>${message}</p></div>
          <div class="modal__footer">
            <button class="btn btn-secondary" data-action="cancel">${cancelText}</button>
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">${confirmText}</button>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);

      // Small delay so the CSS transition triggers
      requestAnimationFrame(() => open(backdrop));

      backdrop.addEventListener('click', e => {
        const action = e.target.dataset.action;
        if (action === 'confirm' || action === 'cancel') {
          close(backdrop);
          backdrop.addEventListener('transitionend', () => backdrop.remove(), { once: true });
          // Fallback if no transition fires
          setTimeout(() => backdrop.remove(), 300);
          resolve(action === 'confirm');
        }
      });
    });
  }

  return { open, close, confirm };
})();


/* ==========================================================================
   5. Service Worker Registration
   ========================================================================== */

const SW = (() => {
  async function register(swPath = '/sw.js') {
    if (!('serviceWorker' in navigator)) return null;

    try {
      const reg = await navigator.serviceWorker.register(swPath);

      // Listen for updates
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // A new version is available
            _promptUpdate(reg);
          }
        });
      });

      return reg;
    } catch (err) {
      console.warn('Service worker registration failed:', err);
      return null;
    }
  }

  /** Show an update prompt via the Toast system */
  function _promptUpdate(registration) {
    const toast = Toast.show('A new version is available.', {
      type: 'info',
      duration: 0, // Sticky until user acts
    });

    // Add a refresh button to the toast
    const refreshBtn = document.createElement('button');
    refreshBtn.className = 'btn btn-primary btn-sm';
    refreshBtn.textContent = 'Update';
    refreshBtn.style.marginLeft = 'auto';
    refreshBtn.addEventListener('click', () => {
      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      window.location.reload();
    });

    // Insert before the close button
    const closeBtn = toast.querySelector('.toast__close');
    toast.insertBefore(refreshBtn, closeBtn);
  }

  return { register };
})();


/* ==========================================================================
   6. Hash-Based Router
   ========================================================================== */

class Router {
  constructor() {
    this._routes = new Map();
    this._notFound = null;
    this._outlet = null;
  }

  /**
   * Set the element where page content will be rendered.
   * @param {string|HTMLElement} el - Selector or element
   */
  outlet(el) {
    this._outlet = typeof el === 'string' ? document.querySelector(el) : el;
    return this;
  }

  /**
   * Register a route.
   * @param {string} path     - Hash path, e.g. '/' or '/about'
   * @param {Function} handler - fn(params) that returns an HTML string or DOM element
   */
  on(path, handler) {
    this._routes.set(path, handler);
    return this;
  }

  /** Register a 404 handler */
  notFound(handler) {
    this._notFound = handler;
    return this;
  }

  /** Start listening for hash changes */
  start() {
    window.addEventListener('hashchange', () => this._resolve());
    // Resolve the initial route
    this._resolve();
    return this;
  }

  /** Get the current hash path */
  _currentPath() {
    const hash = window.location.hash.slice(1) || '/';
    return hash;
  }

  /** Find and execute the matching route */
  _resolve() {
    const path = this._currentPath();
    const handler = this._routes.get(path) || this._notFound;

    if (!handler || !this._outlet) return;

    const result = handler({ path });
    if (typeof result === 'string') {
      this._outlet.innerHTML = result;
    } else if (result instanceof HTMLElement) {
      this._outlet.innerHTML = '';
      this._outlet.appendChild(result);
    }

    // Update active nav links
    document.querySelectorAll('.header__nav a').forEach(a => {
      const href = a.getAttribute('href');
      a.classList.toggle('active', href === `#${path}`);
    });
  }
}


/* ==========================================================================
   7. Mobile Nav Toggle
   ========================================================================== */

function initMobileNav() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.header__nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    nav.classList.toggle('open');
    const isOpen = nav.classList.contains('open');
    toggle.setAttribute('aria-expanded', isOpen);
  });

  // Close nav when a link is clicked
  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => nav.classList.remove('open'));
  });
}


/* ==========================================================================
   8. Initialize Everything
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  Theme.init();
  initMobileNav();
  SW.register();

  // ---- Demo: set up hash router for sample app ----
  const router = new Router();
  router
    .outlet('#page-content')
    .on('/', () => document.getElementById('page-home')?.innerHTML || '')
    .on('/components', () => document.getElementById('page-components')?.innerHTML || '')
    .on('/about', () => document.getElementById('page-about')?.innerHTML || '')
    .notFound(() => `
      <div class="section text-center">
        <h2>404</h2>
        <p class="text-muted mt-md">Page not found.</p>
        <a href="#/" class="btn btn-primary mt-lg">Go Home</a>
      </div>
    `)
    .start();

  // Wire up demo buttons
  document.addEventListener('click', e => {
    const action = e.target.dataset.action;
    if (!action) return;

    if (action === 'toast-success') Toast.show('Changes saved successfully!', { type: 'success' });
    if (action === 'toast-warning') Toast.show('Storage is almost full.', { type: 'warning' });
    if (action === 'toast-danger')  Toast.show('Failed to connect.', { type: 'danger' });
    if (action === 'toast-info')    Toast.show('New update available.', { type: 'info' });

    if (action === 'open-modal') Modal.open('#demo-modal');
    if (action === 'close-modal') Modal.close('#demo-modal');

    if (action === 'confirm-dialog') {
      Modal.confirm('Are you sure you want to delete this item? This action cannot be undone.', {
        title: 'Delete Item',
        confirmText: 'Delete',
        danger: true,
      }).then(confirmed => {
        if (confirmed) {
          Toast.show('Item deleted.', { type: 'danger' });
        }
      });
    }
  });
});
