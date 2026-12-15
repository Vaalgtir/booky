import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: ['./src/test/global-setup.ts'],
    fileParallelism: false,
    testTimeout: 20_000,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgresql://booky:booky@localhost:54329/booky_test',
      ADMIN_EMAIL: '',
      ADMIN_PASSWORD: '',
      SESSION_SECRET: 'test',
    },
  },
});
