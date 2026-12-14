import { sql } from 'drizzle-orm';
import { check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['owner', 'member'] }).notNull().default('member'),
  createdAt: createdAt(),
});

export const sessions = pgTable('sessions', {
  /** SHA-256 of the cookie token: a database leak does not expose live sessions. */
  id: text('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

export const riotAccounts = pgTable('riot_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  tag: text('tag').notNull(),
  region: text('region').notNull().default('br'),
  platform: text('platform').notNull().default('pc'),
  puuid: text('puuid'),
  rankTier: integer('rank_tier'),
  rankName: text('rank_name'),
  rankRr: integer('rank_rr'),
  rankCheckedAt: timestamp('rank_checked_at', { withTimezone: true }),
  matchesSyncedAt: timestamp('matches_synced_at', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const matches = pgTable(
  'matches',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    riotMatchId: text('riot_match_id').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    /** The HenrikDev response as received: the source of truth. */
    raw: jsonb('raw').notNull(),
    /** What `resumirPartida` makes of `raw` from this user's point of view. */
    summary: jsonb('summary').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.riotMatchId] }), index('matches_user_started_idx').on(t.userId, t.startedAt.desc())],
);

export const apiKeyProviders = ['gemini', 'henrik'] as const;
export type ApiKeyProvider = (typeof apiKeyProviders)[number];

export const userApiKeys = pgTable(
  'user_api_keys',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider', { enum: apiKeyProviders }).notNull(),
    /** AES-256-GCM, "iv.tag.ciphertext" in base64url. */
    encryptedValue: text('encrypted_value').notNull(),
    last4: text('last4').notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.provider] })],
);

export const userSettings = pgTable(
  'user_settings',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Tried in order; the next one is used when a model is not in the user's plan. */
    geminiModels: text('gemini_models')
      .array()
      .notNull()
      .default(sql`ARRAY['gemini-3.6-flash','gemini-3.8-flash','gemini-3.5-flash-lite']::text[]`),
    updatedAt: updatedAt(),
  },
  (t) => [check('gemini_models_not_empty', sql`cardinality(${t.geminiModels}) > 0`)],
);
