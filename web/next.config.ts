import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// O .env fica na raiz do repositório (os scripts do terminal também o leem).
loadEnvConfig(ROOT);

const nextConfig: NextConfig = {
  serverExternalPackages: ['pg', '@node-rs/argon2'],
  turbopack: { root: ROOT },
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: { position: 'bottom-right' },
  // O verificador de tipos do Next usa a API JS do TypeScript, que o TS 7 não tem: `npm run typecheck` cobre isso.
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
