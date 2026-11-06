import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const srcAlias = { '@': fileURLToPath(new URL('./src', import.meta.url)) };

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        resolve: { alias: srcAlias },
        test: {
          name: 'web',
          globals: false,
          environment: 'jsdom',
          setupFiles: ['./src/__tests__/setup.ts'],
          include: ['src/**/*.test.{ts,tsx}'],
          env: { VITE_GOOGLE_CLIENT_ID: 'test-client-id' },
        },
      },
      {
        test: {
          name: 'tooling',
          globals: false,
          environment: 'node',
          include: ['scripts/**/*.test.ts'],
          exclude: ['scripts/__fixtures__/**'],
          testTimeout: 30_000,
        },
      },
    ],
  },
});
