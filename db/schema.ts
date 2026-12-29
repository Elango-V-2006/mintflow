import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const ledgers = sqliteTable("ledgers", {
  owner: text().primaryKey(),
  revision: integer().notNull(),
  payload: text().notNull(),
});
