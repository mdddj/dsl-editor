import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

declare const process: {
  env: Record<string, string | undefined>;
};

const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'dsl-editor';
const base = process.env.GITHUB_ACTIONS === 'true' ? `/${repoName}/` : '/';

export default defineConfig({
  base,
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
  },
});
