import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Test files keep their original names, so match on the folder instead
    // of the usual `*.test.ts` suffix.
    include: ['__tests__/**/*.ts'],
    exclude: ['**/node_modules/**', '**/*.d.ts'],
  },
})
