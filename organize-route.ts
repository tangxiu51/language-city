import { env } from "cloudflare:workers";

type Status = "mastered" | "learning" | "focus";
const allowedCategories = ["🏠 生活 / 居所","🏠 生活 / 日常","🏠 生活 / 身体","🏠 生活 / 饮食","🏠 生活 / 移动","🤝 社交 / 家庭","🤝 社交 / 朋友","🤝 社交 / 沟通","🤝 社交 / 情感","🤝 社交 / 人群与社会","💼 工作 / 职场","💼 工作 / 专业技能","💼 工作 / 项目","💼 工作 / 商业与行业","💼 工作 / 职业成长","🎨 兴趣 / 艺术表达","🎨 兴趣 / 音乐","🎨 兴趣 / 阅读","🎨 兴趣 / 语言","🎨 兴趣 / 影视作品","🌏 世界 / 地方","🌏 世界 / 旅行","🌏 世界 / 自然","🌏 世界 / 城市","🌏 世界 / 历史与文化"] as const;

export async function POST(request: Request) {
  if (!hasAccess(request)) return Response.json({ error: "请先输入访问口令" }, { status: 401 });
  const { raw = "", status = "learning" } = await request.json() as { raw?: string; status?: Status };
  const input = raw.trim();
  if (!input || input.length > 8000 || !["mastered", "learning", "focus"].includes(status)) return Response.json({ error: "学习内容为空或过长" }, { status: 400 });
  const apiKey = env.DEEPSEEK_API_KEY;
  if (!apiKey) return Response.json({ error: "AI 整理尚未完成安全配置" }, { status: 503 });
  const system = `你是 Language City 的三语学习资料整理助手。用户会粘贴若干组英文和对应日文。逐句识别一一对应关系，每组生成一张卡片，并补充自然准确简洁的中文释义。分类必须且只能从以下列表选择一个：${allowedCategories.join("、")}。具体生活场景优先于抽象情绪。每张卡片生成1到4个简短中文标签，只保留有检索价值的名词或主题，不要英文标签。不得编造缺失的英文或日文；无法可靠配对的内容放入warnings，不生成卡片。保持原句与标点，不改写原文。只输出JSON，格式：{"cards":[{"english":"...","japanese":"...","chinese":"...","category":"🏠 生活 / 居所","tags":["房间"]}],"warnings":[]}。`;
  let response: Response;
  try {
    response = await fetch("https://api.deepseek.com/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ model: "deepseek-v4-flash", messages: [{ role: "system", content: system }, { role: "user", content: `请把以下学习资料整理为JSON：\n\n${input}` }], response_format: { type: "json_object" }, thinking: { type: "disabled" }, max_tokens: 4000, stream: false }) });
  } catch (error) { console.error("DeepSeek connection failed", error); return Response.json({ error: "暂时无法连接 AI 整理服务，请稍后重试" }, { status: 502 }); }
  const result = await response.json() as { choices?: Array<{ message?: { content?: string } }>; error?: { message?: string } };
  if (!response.ok) { console.error("DeepSeek failed", response.status, result.error?.message || "unknown"); return Response.json({ error: response.status === 402 ? "DeepSeek 余额不足，请充值后重试" : "AI 整理失败，请稍后重试" }, { status: 502 }); }
  try {
    const parsed = JSON.parse(result.choices?.[0]?.message?.content || "") as { cards?: unknown[]; warnings?: unknown[] };
    const now = new Date().toISOString();
    const cards = (parsed.cards || []).slice(0, 50).map((value) => {
      const card = value as Record<string, unknown>, category = String(card.category || "");
      if (!allowedCategories.includes(category as typeof allowedCategories[number])) throw new Error("invalid-category");
      const english = String(card.english || "").trim(), japanese = String(card.japanese || "").trim(), chinese = String(card.chinese || "").trim();
      if (!english || !japanese || !chinese) throw new Error("missing-language");
      const tags = Array.isArray(card.tags) ? [...new Set(card.tags.map(String).map((tag) => tag.replace(/^#/, "").trim()).filter(Boolean))].slice(0, 4) : [];
      return { id: crypto.randomUUID(), english, japanese, chinese, category, tags, status, notes: "由 AI 整理，保存前已预览", createdAt: now, updatedAt: now };
    });
    if (!cards.length) return Response.json({ error: "没有识别到可靠的英日对应句子", warnings: parsed.warnings || [] }, { status: 422 });
    return Response.json({ cards, warnings: (parsed.warnings || []).map(String).slice(0, 10) });
  } catch (error) { console.error("Invalid DeepSeek JSON", error); return Response.json({ error: "AI 返回的整理结果不完整，请重新点击一次" }, { status: 502 }); }
}
function hasAccess(request: Request) { const secret = env.LANGUAGE_CITY_ACCESS_CODE; if (!secret) return false; const cookie = request.headers.get("cookie") || ""; const token = cookie.split(";").map((item) => item.trim()).find((item) => item.startsWith("lc_access="))?.slice(10); return token === encodeURIComponent(secret); }
