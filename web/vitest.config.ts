import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      // Fora do Next, o pacote lança erro ao ser importado.
      'server-only': path.resolve(import.meta.dirname, 'src/server/test/empty.ts'),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    // Os testes de integração dividem um banco só, então os arquivos rodam um de cada vez.
    fileParallelism: false,
    testTimeout: 15_000,
  },
});
