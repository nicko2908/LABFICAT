/**
 * Setup global para pruebas unitarias.
 * Configuración inicial para Vitest con Happy DOM.
 */

// Mock de window.matchMedia (necesario para Quasar)
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {}, // deprecated
    removeListener: () => {}, // deprecated
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// Mock de ResizeObserver (necesario para componentes de Quasar)
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnectedCallback() {}
};

// Mock de IntersectionObserver (para componentes que usan scroll)
global.IntersectionObserver = class IntersectionObserver {
  constructor(callback) {
    this.callback = callback;
  }
  observe() {}
  unobserve() {}
  disconnectedCallback() {}
};

// Mock de localStorage con un almacenamiento simple
let store = {};
Object.defineProperty(window, "localStorage", {
  value: {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => {
      store[key] = value.toString();
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  },
  writable: true,
});

// Mock de sessionStorage con un almacenamiento simple
let sessionStore = {};
Object.defineProperty(window, "sessionStorage", {
  value: {
    getItem: (key) => (key in sessionStore ? sessionStore[key] : null),
    setItem: (key, value) => {
      sessionStore[key] = value.toString();
    },
    removeItem: (key) => {
      delete sessionStore[key];
    },
    clear: () => {
      sessionStore = {};
    },
  },
  writable: true,
});