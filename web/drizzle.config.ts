import { defineConfig } from 'drizzle-kit';
import { config } from './src/server/env.ts';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: config.databaseUrl },
});
