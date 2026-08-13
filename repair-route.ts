import { env } from "cloudflare:workers";

type Card = { id:string; category:string; chinese:string; english:string; japanese:string; tags:string[]; status:"mastered"|"learning"|"focus"; notes:string; createdAt:string; updatedAt:string };
const allowedCategories = ["🏠 生活 / 居所","🏠 生活 / 日常","🏠 生活 / 身体","🏠 生活 / 饮食","🏠 生活 / 移动","🤝 社交 / 家庭","🤝 社交 / 朋友","🤝 社交 / 沟通","🤝 社交 / 情感","🤝 社交 / 人群与社会","💼 工作 / 职场","💼 工作 / 专业技能","💼 工作 / 项目","💼 工作 / 商业与行业","💼 工作 / 职业成长","🎨 兴趣 / 艺术表达","🎨 兴趣 / 音乐","🎨 兴趣 / 阅读","🎨 兴趣 / 语言","🎨 兴趣 / 影视作品","🌏 世界 / 地方","🌏 世界 / 旅行","🌏 世界 / 自然","🌏 世界 / 城市","🌏 世界 / 历史与文化"];

export async function POST(request:Request) {
  if (!hasAccess(request)) return Response.json({error:"请先输入访问口令"},{status:401});
  const body = await request.json() as {cards?:Card[]};
  const source = (body.cards || []).slice(0,50).filter((card) => card.id && card.english && card.japanese);
  if (!source.length) return Response.json({error:"没有找到需要完善的旧卡片"},{status:400});
  if (!env.DEEPSEEK_API_KEY) return Response.json({error:"AI 服务尚未配置"},{status:503});
  const prompt = `你是三语学习卡片整理助手。根据每条英文和日文，生成自然准确简洁的中文释义，从分类列表中严格选择一个分类，并生成1到4个有检索价值的简短中文标签。分类：${allowedCategories.join("、")}。具体生活场景优先于抽象情绪。只输出JSON：{"cards":[{"id":"原id","chinese":"...","category":"...","tags":["..."]}]}。不得遗漏或修改id。`;
  try {
    const response = await fetch("https://api.deepseek.com/chat/completions",{method:"POST",headers:{"content-type":"application/json",authorization:`Bearer ${env.DEEPSEEK_API_KEY}`},body:JSON.stringify({model:"deepseek-v4-flash",messages:[{role:"system",content:prompt},{role:"user",content:JSON.stringify(source.map(({id,english,japanese})=>({id,english,japanese})))}],response_format:{type:"json_object"},thinking:{type:"disabled"},max_tokens:4000,stream:false})});
    const result = await response.json() as {choices?:Array<{message?:{content?:string}}>};
    if (!response.ok) return Response.json({error:"AI 完善旧卡片失败，请稍后重试"},{status:502});
    const parsed = JSON.parse(result.choices?.[0]?.message?.content || "") as {cards?:Array<{id:string;chinese:string;category:string;tags:string[]}>};
    const byId = new Map((parsed.cards || []).map((card)=>[card.id,card]));
    const now = new Date().toISOString();
    const cards = source.map((old) => { const fresh=byId.get(old.id); if (!fresh?.chinese || !allowedCategories.includes(fresh.category)) throw new Error("invalid-result"); return {...old,chinese:fresh.chinese.trim(),category:fresh.category,tags:[...new Set((fresh.tags||[]).map((tag)=>String(tag).replace(/^#/,"").trim()).filter(Boolean))].slice(0,4),notes:"",updatedAt:now}; });
    return Response.json({cards});
  } catch (error) { console.error("Repair failed",error); return Response.json({error:"AI 返回的完善结果不完整，请重新尝试"},{status:502}); }
}
function hasAccess(request:Request){const secret=env.LANGUAGE_CITY_ACCESS_CODE;if(!secret)return false;const cookie=request.headers.get("cookie")||"";const token=cookie.split(";").map((item)=>item.trim()).find((item)=>item.startsWith("lc_access="))?.slice(10);return token===encodeURIComponent(secret);}
