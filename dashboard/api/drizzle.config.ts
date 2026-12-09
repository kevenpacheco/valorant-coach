import { defineConfig } from 'drizzle-kit';
import { config } from './src/env.ts';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: config.databaseUrl },
});
