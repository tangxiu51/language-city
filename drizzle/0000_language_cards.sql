CREATE TABLE IF NOT EXISTS language_cards (
  user_id TEXT NOT NULL,
  id TEXT NOT NULL,
  category TEXT NOT NULL,
  chinese TEXT NOT NULL,
  english TEXT NOT NULL,
  japanese TEXT NOT NULL,
  tags_json TEXT NOT NULL,
  status TEXT NOT NULL,
  notes TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX IF NOT EXISTS idx_language_cards_user_status ON language_cards(user_id, status);
