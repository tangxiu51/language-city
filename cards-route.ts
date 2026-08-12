import { env } from "cloudflare:workers";

type Status = "mastered" | "learning" | "focus";
type Card = {
  id: string;
  category: string;
  chinese: string;
  english: string;
  japanese: string;
  tags: string[];
  status: Status;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

async function initializeDatabase() {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS language_cards (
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
    )`),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_language_cards_user_status ON language_cards(user_id, status)"),
  ]);
}

export async function GET(request: Request) {
  if (!hasAccess(request)) return Response.json({ error: "请先输入访问口令" }, { status: 401 });
  const userId = "private-language-city";
  await initializeDatabase();
  const result = await env.DB.prepare(`SELECT id, category, chinese, english, japanese,
    tags_json, status, notes, created_at, updated_at
    FROM language_cards WHERE user_id = ? ORDER BY updated_at DESC`).bind(userId).all();
  const cards = result.results.map((row) => ({
    id: String(row.id),
    category: String(row.category),
    chinese: String(row.chinese),
    english: String(row.english),
    japanese: String(row.japanese),
    tags: JSON.parse(String(row.tags_json)) as string[],
    status: String(row.status) as Status,
    notes: String(row.notes),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
  return Response.json(cards);
}

export async function PUT(request: Request) {
  if (!hasAccess(request)) return Response.json({ error: "请先输入访问口令" }, { status: 401 });
  const userId = "private-language-city";
  await initializeDatabase();
  const payload = await request.json() as Card[] | { cards: Card[]; deletedIds: string[] };
  const replaceAll = Array.isArray(payload);
  const cards = replaceAll ? payload : payload.cards;
  const deletedIds = replaceAll ? [] : payload.deletedIds;
  if (!Array.isArray(cards) || !Array.isArray(deletedIds) || cards.length > 5000 || deletedIds.length > 5000) return Response.json({ error: "卡片数据无效" }, { status: 400 });
  const allowedStatuses = new Set(["mastered", "learning", "focus"]);
  if (cards.some((card) => !card?.id || !allowedStatuses.has(card.status) || !Array.isArray(card.tags))) {
    return Response.json({ error: "卡片数据无效" }, { status: 400 });
  }
  const statements = replaceAll ? [env.DB.prepare("DELETE FROM language_cards WHERE user_id = ?").bind(userId)] : [];
  for (const id of deletedIds) statements.push(env.DB.prepare("DELETE FROM language_cards WHERE user_id = ? AND id = ?").bind(userId, id));
  for (const card of cards) {
    statements.push(env.DB.prepare(`INSERT INTO language_cards
      (user_id, id, category, chinese, english, japanese, tags_json, status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, id) DO UPDATE SET category=excluded.category, chinese=excluded.chinese,
      english=excluded.english, japanese=excluded.japanese, tags_json=excluded.tags_json,
      status=excluded.status, notes=excluded.notes, updated_at=excluded.updated_at`)
      .bind(userId, card.id, card.category, card.chinese, card.english, card.japanese,
        JSON.stringify(card.tags), card.status, card.notes || "", card.createdAt, card.updatedAt));
  }
  if (statements.length) await env.DB.batch(statements);
  return Response.json({ saved: cards.length, deleted: deletedIds.length });
}

function hasAccess(request: Request) {
  const secret = env.LANGUAGE_CITY_ACCESS_CODE;
  if (!secret) return false;
  const cookie = request.headers.get("cookie") || "";
  const token = cookie.split(";").map((item) => item.trim()).find((item) => item.startsWith("lc_access="))?.slice(10);
  return token === encodeURIComponent(secret);
}
