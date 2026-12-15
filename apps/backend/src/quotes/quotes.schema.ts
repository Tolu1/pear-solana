import { pgTable, varchar, decimal, timestamp } from 'drizzle-orm/pg-core';

export const quotes = pgTable('quotes', {
  id: varchar({ length: 50 }).primaryKey(),
  amount: decimal({ precision: 18, scale: 4 }).notNull(),
  currencyCode: varchar({ length: 3 }).notNull(),
  cardFee: decimal({ precision: 18, scale: 4 }).notNull(),
  cryptoAmount: decimal({ precision: 30, scale: 18 }).notNull(),
  rate: decimal({ precision: 30, scale: 18 }).notNull(),
  tokenId: varchar({ length: 64 }).notNull(),
  priceImpact: decimal({ precision: 10, scale: 8 }),
  settlementAmount: decimal({ precision: 30, scale: 6 }),
  expiresAt: timestamp().notNull(),
  consumedAt: timestamp(),
  createdAt: timestamp().defaultNow().notNull(),
});
