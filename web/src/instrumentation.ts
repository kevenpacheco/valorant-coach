export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { getContext } = await import('./server/context.ts');
  const { runMigrations } = await import('./server/db/migrate.ts');
  await runMigrations(getContext().db);
}
