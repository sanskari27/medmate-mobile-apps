import { secureMemory } from './secure-store-state';

beforeEach(() => {
  jest.useRealTimers();
  secureMemory.clear();
});

afterEach(() => {
  jest.useRealTimers();
});
