import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'happy-dom',
    setupFiles: ['./src/__tests__/setup.ts'],
    globals: true,
    include: ['**/*.test.{ts,tsx}'],
    exclude: [
      '**/node_modules/**',
      '**/.next/**',
      '**/contracts/**',
      '**/hardhat/**',
      'mobile/**',
      '**/src/__tests__/setup.ts',
    ],
    coverage: {
      include: [
        'lib/**/*.{ts,tsx}',
        'components/**/*.{ts,tsx}',
        'app/**/*.{ts,tsx}',
      ],
      exclude: [
        '**/*.d.ts',
        '**/node_modules/**',
        '**/.next/**',
        '**/contracts/**',
        '**/hardhat/**',
        'mobile/**',
      ],
    },
  },
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(__dirname, './') },
      {
        find: /^react-map-gl(\/mapbox)?$/,
        replacement: path.resolve(
          __dirname,
          './src/__tests__/mocks/react-map-gl.ts'
        ),
      },
    ],
  },
});
