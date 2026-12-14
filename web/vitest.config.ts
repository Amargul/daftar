import { defineConfig } from 'vitest/config';

// Unit tests for the small helpers in src/lib (no browser, no API).
export default defineConfig({
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
