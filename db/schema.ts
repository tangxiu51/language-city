import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const languageCards = sqliteTable("language_cards", {
  userId: text("user_id").notNull(),
  id: text("id").notNull(),
  category: text("category").notNull(),
  chinese: text("chinese").notNull(),
  english: text("english").notNull(),
  japanese: text("japanese").notNull(),
  tagsJson: text("tags_json").notNull(),
  status: text("status").notNull(),
  notes: text("notes").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
