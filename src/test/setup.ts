import '@testing-library/jest-dom';

// Browser shims; tests that run in the node environment (Pages Functions, Workers) skip them.
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
    }),
  });

  // Most UI fixtures assert Portuguese copy; individual language tests can override this.
  Object.defineProperty(navigator, 'language', { configurable: true, value: 'pt-BR' });
}
