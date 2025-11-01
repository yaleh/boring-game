/**
 * Test setup configuration for Vitest
 * Automatically loaded before all tests
 */

import { vi, expect } from 'vitest';
import '@testing-library/jest-dom/vitest';

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock requestAnimationFrame
global.requestAnimationFrame = vi.fn((cb) => setTimeout(cb, 0));

// Mock cancelAnimationFrame
global.cancelAnimationFrame = vi.fn();

// Mock console in test environment to reduce noise
if (process.env.NODE_ENV === 'test') {
  global.console = {
    ...console,
    // Suppress console logs during tests (uncomment to enable)
    // log: vi.fn(),
    // info: vi.fn(),
    // warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  };
}

// Setup JSDOM environment
Object.defineProperty(window, 'crypto', {
  value: {
    randomUUID: () => '12345678-1234-1234-1234-123456789012',
    getRandomValues: (arr: any) => {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    },
  },
});

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
    get length() {
      return Object.keys(store).length;
    },
    key: (index: number) => Object.keys(store)[index] || null,
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock sessionStorage
const sessionStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
    get length() {
      return Object.keys(store).length;
    },
    key: (index: number) => Object.keys(store)[index] || null,
  };
})();

Object.defineProperty(window, 'sessionStorage', {
  value: sessionStorageMock,
});

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock window URL methods
Object.defineProperty(window, 'URL', {
  value: {
    createObjectURL: vi.fn().mockReturnValue('blob:mocked-url'),
    revokeObjectURL: vi.fn(),
  },
});

// Mock scrollTo
Object.defineProperty(window, 'scrollTo', {
  value: vi.fn(),
});

// Mock performance.now
global.performance = {
  ...global.performance,
  now: vi.fn().mockReturnValue(Date.now()),
};

// Mock fetch
global.fetch = vi.fn();

// Mock createImageBitmap
global.createImageBitmap = vi.fn().mockImplementation(async (image: any) => ({
  width: image.width || 100,
  height: image.height || 100,
  close: vi.fn(),
}));

// Mock Canvas 2D Context
const createCanvasContext = () => {
  const mockContext = {
    canvas: { width: 800, height: 600 },
    // Drawing operations
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    measureText: vi.fn().mockReturnValue({ width: 100 }),
    // Transformations
    transform: vi.fn(),
    setTransform: vi.fn(),
    scale: vi.fn(),
    rotate: vi.fn(),
    translate: vi.fn(),
    // Paths
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    rect: vi.fn(),
    // Styles
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '10px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    // Images
    drawImage: vi.fn(),
    createPattern: vi.fn(),
    createLinearGradient: vi.fn(),
    createRadialGradient: vi.fn(),
    // State management
    save: vi.fn(),
    restore: vi.fn(),
    // Clipping
    clip: vi.fn(),
    // Composite operations
    globalCompositeOperation: 'source-over',
    // Shadow
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    // Other
    clearRect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    // Mock properties
    getImageData: vi.fn().mockReturnValue({
      data: new Uint8ClampedArray(4),
      width: 100,
      height: 100,
    }),
    putImageData: vi.fn(),
  };
  return mockContext;
};

// Mock HTMLCanvasElement
const mockCanvas = {
  getContext: vi.fn().mockImplementation((contextType: string) => {
    if (contextType === '2d') {
      return createCanvasContext();
    }
    if (contextType === 'webgl' || contextType === 'webgl2') {
      return {
        createShader: vi.fn(),
        shaderSource: vi.fn(),
        compileShader: vi.fn(),
        getShaderParameter: vi.fn().mockReturnValue(true),
        createProgram: vi.fn(),
        linkProgram: vi.fn(),
        getProgramParameter: vi.fn().mockReturnValue(true),
        createBuffer: vi.fn(),
        bindBuffer: vi.fn(),
        bufferData: vi.fn(),
        createVertexArray: vi.fn(),
        bindVertexArray: vi.fn(),
        createVertexAttrib: vi.fn(),
        enableVertexAttribArray: vi.fn(),
        vertexAttribPointer: vi.fn(),
        drawElements: vi.fn(),
        drawArrays: vi.fn(),
        createTexture: vi.fn(),
        bindTexture: vi.fn(),
        texImage2D: vi.fn(),
        texParameteri: vi.fn(),
        viewport: vi.fn(),
        clear: vi.fn(),
        clearColor: vi.fn(),
        useProgram: vi.fn(),
        enable: vi.fn(),
        disable: vi.fn(),
        depthFunc: vi.fn(),
        cullFace: vi.fn(),
        canvas: { width: 800, height: 600 },
      };
    }
    return null;
  }),
  toDataURL: vi.fn().mockReturnValue('data:image/png;base64,mocked'),
  toBlob: vi.fn(),
  width: 800,
  height: 600,
};

// Override canvas in the global scope for tests
if (typeof window !== 'undefined') {
  // Mock document.createElement for canvas
  const originalCreateElement = document.createElement.bind(document);
  document.createElement = vi.fn().mockImplementation((tagName: string) => {
    if (tagName.toLowerCase() === 'canvas') {
      return mockCanvas;
    }
    return originalCreateElement(tagName);
  });
}

// Mock AudioContext
class MockAudioContext {
  sampleRate = 44100;
  currentTime = 0;
  state = 'running';
  destination = { connect: vi.fn() };
  listener = {
    positionX: { value: 0 },
    positionY: { value: 0 },
    positionZ: { value: 0 },
    forwardX: { value: 0 },
    forwardY: { value: 0 },
    forwardZ: { value: -1 },
    upX: { value: 0 },
    upY: { value: 1 },
    upZ: { value: 0 },
    setPosition: vi.fn(),
    setOrientation: vi.fn(),
  };

  createBuffer = vi.fn().mockReturnValue({
    length: 1000,
    duration: 1,
    numberOfChannels: 2,
    sampleRate: 44100,
    getChannelData: vi.fn().mockReturnValue(new Float32Array(1000)),
  });

  createBufferSource = vi.fn().mockReturnValue({
    buffer: null,
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null,
  });

  createGain = vi.fn().mockReturnValue({
    connect: vi.fn(),
    disconnect: vi.fn(),
    gain: { value: 1 },
  });

  createOscillator = vi.fn().mockReturnValue({
    type: 'sine',
    frequency: { value: 440 },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  });

  createMediaElementSource = vi.fn().mockReturnValue({
    connect: vi.fn(),
  });

  createStereoPanner = vi.fn().mockReturnValue({
    connect: vi.fn(),
    pan: { value: 0 },
  });

  decodeAudioData = vi.fn().mockImplementation((arrayBuffer: ArrayBuffer) => {
    return Promise.resolve({
      length: 1000,
      duration: 1,
      numberOfChannels: 2,
      sampleRate: 44100,
      getChannelData: vi.fn().mockReturnValue(new Float32Array(1000)),
    });
  });

  resume = vi.fn().mockResolvedValue(undefined);
  suspend = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);
}

// Mock Web Audio API
Object.defineProperty(window, 'AudioContext', {
  value: MockAudioContext,
  writable: true,
});

Object.defineProperty(window, 'webkitAudioContext', {
  value: MockAudioContext,
  writable: true,
});

// Mock IndexedDB
const mockIDBDatabase = {
  objectStoreNames: { contains: vi.fn().mockReturnValue(false) },
  createObjectStore: vi.fn().mockReturnValue({
    createIndex: vi.fn(),
    put: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
    get: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
    getAll: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
    delete: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
    clear: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
    count: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
    openCursor: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
  }),
  transaction: vi.fn().mockReturnValue({
    objectStore: vi.fn().mockReturnValue({
      createIndex: vi.fn(),
      put: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
      get: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
      getAll: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
      delete: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
      clear: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
      count: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
      openCursor: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
    }),
    onerror: null as any,
    oncomplete: null as any,
  }),
  close: vi.fn(),
};

const mockIDBOpenDBRequest = {
  onsuccess: null as ((value?: any) => void) | null,
  onerror: null as ((error?: any) => void) | null,
  result: mockIDBDatabase,
};

Object.defineProperty(window, 'indexedDB', {
  value: {
    open: vi.fn().mockImplementation(() => {
      // Auto-resolve after a microtask
      queueMicrotask(() => {
        if (mockIDBOpenDBRequest.onsuccess) {
          mockIDBOpenDBRequest.onsuccess(mockIDBDatabase);
        }
      });
      return mockIDBOpenDBRequest;
    }),
    deleteDatabase: vi.fn(),
  },
  writable: true,
});

// Mock broadcastChannel
Object.defineProperty(window, 'BroadcastChannel', {
  value: vi.fn().mockImplementation(() => ({
    postMessage: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    close: vi.fn(),
  })),
  writable: true,
});

// Suppress Vitest-related warnings
console.warn = (...args) => {
  const message = args[0];
  if (
    typeof message === 'string' &&
    (message.includes('Vue') || message.includes('experimental'))
  ) {
    return;
  }
  console.error(...args);
};
