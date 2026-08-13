"use client";

import { ChangeEvent, FormEvent, MouseEvent, TouchEvent, useEffect, useMemo, useRef, useState } from "react";

type Status = "mastered" | "learning" | "focus";
type Card = { id: string; category: string; chinese: string; english: string; japanese: string; tags: string[]; status: Status; notes: string; createdAt: string; updatedAt: string };

const categories = ["🏠 生活", "🤝 社交", "💼 工作", "🎨 兴趣", "🌏 世界"];
const subcategories: Record<string, string[]> = {
  "🏠 生活": ["居所", "日常", "身体", "饮食", "移动"],
  "🤝 社交": ["家庭", "朋友", "沟通", "情感", "人群与社会"],
  "💼 工作": ["职场", "专业技能", "项目", "商业与行业", "职业成长"],
  "🎨 兴趣": ["艺术表达", "音乐", "阅读", "语言", "影视作品"],
  "🌏 世界": ["地方", "旅行", "自然", "城市", "历史与文化"],
};
const statuses: { value: Status; label: string; dot: string }[] = [
  { value: "mastered", label: "已掌握", dot: "🟢" },
  { value: "learning", label: "不太熟", dot: "🟡" },
  { value: "focus", label: "想重点练习", dot: "🔴" },
];
const seedCards: Card[] = [
  { id: "hometown-road", category: "🌏 世界 / 地方", chinese: "我的家乡有一条我很喜欢的小路。", english: "There is a small road in my hometown that I really like.", japanese: "私の故郷には、とても好きな小さな道があります。", tags: ["小镇", "家乡", "道路", "记忆"], status: "learning", notes: "留意 there is 的自然用法。", createdAt: "2026-08-10", updatedAt: "2026-08-10" },
  { id: "river-places", category: "🌏 世界 / 自然", chinese: "我喜欢经过有河流的地方。", english: "I like passing by places with rivers.", japanese: "川のある場所を通るのが好きです。", tags: ["河流", "风景", "散步"], status: "focus", notes: "", createdAt: "2026-08-10", updatedAt: "2026-08-10" },
  { id: "morning-coffee", category: "🏠 生活 / 饮食", chinese: "早晨的一杯咖啡让我慢慢清醒。", english: "A cup of coffee in the morning helps me wake up slowly.", japanese: "朝の一杯のコーヒーで、ゆっくり目が覚めます。", tags: ["早晨", "咖啡", "日常"], status: "mastered", notes: "", createdAt: "2026-08-10", updatedAt: "2026-08-10" },
];

function guessCategory(text: string) {
  const value = text.toLocaleLowerCase();
  // 具体生活场景优先于抽象情绪。
  if (/room|bedroom|furniture|kitchen|balcony|sofa|chair|table|desk|window|door|部屋|寝室|家具|台所|キッチン|ベランダ|椅子|机|窓|ドア/.test(value)) return "🏠 生活 / 居所";
  if (/wake|brush|wash|shower|sleep|routine|habit|起床|洗う|歯磨き|シャワー|眠|日課|習慣/.test(value)) return "🏠 生活 / 日常";
  if (/body|health|healthy|tired|fatigue|pain|sick|comfortable|身体|健康|疲れ|痛|病気|快適|具合/.test(value)) return "🏠 生活 / 身体";
  if (/coffee|food|breakfast|lunch|dinner|cook|restaurant|eat|drink|コーヒー|食事|料理|朝食|昼食|夕食|レストラン|食べ|飲み/.test(value)) return "🏠 生活 / 饮食";
  if (/walk|bike|bicycle|train|station|bus|commute|ride|走路|骑车|通勤|歩|自転車|電車|駅|バス|乗/.test(value)) return "🏠 生活 / 移动";
  if (/family|mother|father|parent|sister|brother|家族|母|父|両親|姉|妹|兄|弟/.test(value)) return "🤝 社交 / 家庭";
  if (/friend|classmate|朋友|友達|親友|同級生/.test(value)) return "🤝 社交 / 朋友";
  if (/say|tell|ask|talk|speak|request|conversation|communicate|表达|请求|对话|言う|話す|聞く|お願い|会話/.test(value)) return "🤝 社交 / 沟通";
  if (/people|resident|community|society|group|人群|居民|社会|住民|人々|グループ/.test(value)) return "🤝 社交 / 人群与社会";
  if (/office|company|colleague|workplace|办公|公司|同事|職場|会社|同僚/.test(value)) return "💼 工作 / 职场";
  if (/project|项目|プロジェクト/.test(value)) return "💼 工作 / 项目";
  if (/business|brand|market|industry|商业|品牌|市场|行业|ビジネス|ブランド|市場|業界/.test(value)) return "💼 工作 / 商业与行业";
  if (/career|promotion|profession|职业|规划|成长|キャリア|昇進/.test(value)) return "💼 工作 / 职业成长";
  if (/design|writing|skill|tool|professional|设计|写作|技能|工具|デザイン|執筆|スキル|ツール/.test(value)) return "💼 工作 / 专业技能";
  if (/poem|poetry|paint|draw|create|website|诗|绘画|创作|网站|詩|絵|描く|制作/.test(value)) return "🎨 兴趣 / 艺术表达";
  if (/music|song|instrument|pipa|音乐|歌曲|琵琶|演奏|音楽|歌|楽器/.test(value)) return "🎨 兴趣 / 音乐";
  if (/read|book|novel|阅读|书籍|本|読む|読書|小説/.test(value)) return "🎨 兴趣 / 阅读";
  if (/english|japanese|language|grammar|vocabulary|英语|日语|语言|英文|日文|英語|日本語|文法|単語/.test(value)) return "🎨 兴趣 / 语言";
  if (/movie|film|anime|drama|literature|电影|动漫|影视|文学|映画|アニメ|ドラマ|文学/.test(value)) return "🎨 兴趣 / 影视作品";
  if (/travel|trip|hotel|airport|flight|旅行|酒店|机场|ホテル|空港|飛行機/.test(value)) return "🌏 世界 / 旅行";
  if (/river|mountain|sea|season|weather|rain|flower|plant|河流|季节|天气|植物|川|山|海|季節|天気|雨|花/.test(value)) return "🌏 世界 / 自然";
  if (/city|building|architecture|mall|street|城市|建筑|商业空间|都市|建築|商店街/.test(value)) return "🌏 世界 / 城市";
  if (/history|culture|tradition|historical|历史|文化|传统|歴史|文化|伝統/.test(value)) return "🌏 世界 / 历史与文化";
  if (/hometown|town|place|location|road|wuzhen|jiaxing|家乡|地方|地点|道路|乌镇|嘉兴|故郷|場所|道/.test(value)) return "🌏 世界 / 地方";
  if (/like|love|miss|happy|sad|lonely|emotion|喜欢|思念|情绪|好き|愛|恋しい|嬉しい|悲しい|寂しい/.test(value)) return "🤝 社交 / 情感";
  return "🏠 生活 / 日常";
}

const tagRules: Array<[RegExp, string]> = [
  [/room|部屋|房间/i, "房间"], [/home|house|家|居所/i, "居所"], [/furniture|家具/i, "家具"], [/kitchen|台所|キッチン|厨房/i, "厨房"],
  [/hometown|故郷|家乡/i, "家乡"], [/road|street|道路|道/i, "道路"], [/river|川|河流/i, "河流"], [/weather|天気|天气/i, "天气"],
  [/coffee|コーヒー|咖啡/i, "咖啡"], [/food|食事|料理|食物|饮食/i, "饮食"], [/walk|歩|走路|散步/i, "步行"], [/train|電車|列车/i, "电车"],
  [/station|駅|车站/i, "车站"], [/work|仕事|工作/i, "工作"], [/project|プロジェクト|项目/i, "项目"], [/family|家族|家庭/i, "家庭"],
  [/friend|友達|朋友/i, "朋友"], [/music|音楽|音乐/i, "音乐"], [/book|読書|阅读|书籍/i, "阅读"], [/movie|映画|电影/i, "电影"],
  [/travel|旅行|旅行/i, "旅行"], [/city|都市|城市/i, "城市"], [/history|歴史|历史/i, "历史"], [/culture|文化|文化/i, "文化"],
  [/like|好き|喜欢/i, "喜欢"], [/memory|思い出|记忆/i, "记忆"], [/morning|朝|早晨/i, "早晨"], [/language|英語|日本語|语言/i, "语言学习"],
];

function generateChineseTags(text: string, category: string) {
  const tags = tagRules.filter(([rule]) => rule.test(text)).map(([, label]) => label);
  const [, subcategory = "日常"] = category.split(" / ");
  if (!tags.includes(subcategory)) tags.push(subcategory);
  return [...new Set(tags)].slice(0, 4);
}

const oldCategoryMap: Record<string, string> = {
  "🏠 我的生活": "🏠 生活 / 日常", "🏡 家乡记忆": "🌏 世界 / 地方", "🌿 自然与天气": "🌏 世界 / 自然", "🍽 饮食生活": "🏠 生活 / 饮食", "🚲 日常出行": "🏠 生活 / 移动", "💼 工作": "💼 工作 / 职场", "🎨 兴趣爱好": "🎨 兴趣 / 艺术表达", "🌍 旅行": "🌏 世界 / 旅行", "💭 想法": "🏠 生活 / 日常",
};

function migrateCard(card: Card): Card {
  const category = card.category.includes(" / ") ? card.category : (oldCategoryMap[card.category] || guessCategory(`${card.chinese} ${card.english} ${card.japanese}`));
  const hasEnglishTag = card.tags.some((tag) => /[a-z]/i.test(tag));
  return { ...card, category, notes: card.notes === "由本地规则模拟整理" ? "" : card.notes, tags: hasEnglishTag ? generateChineseTags(`${card.chinese} ${card.english} ${card.japanese}`, category) : card.tags };
}

function simulatedCards(raw: string, status: Status): Card[] {
  const parts = raw.split(/\r?\n/).flatMap((line) => line.match(/[^.!?。！？]+[.!?。！？]?/g) || []).map((line) => line.trim()).filter(Boolean);
  const english = parts.filter((line) => !/[\u3040-\u30ff\u3400-\u9fff]/.test(line));
  const japanese = parts.filter((line) => /[\u3040-\u30ff\u3400-\u9fff]/.test(line));
  const total = Math.max(english.length, japanese.length, 1);
  return Array.from({ length: total }, (_, index) => {
    const en = english[index] || "（未识别到对应英文）";
    const ja = japanese[index] || "（未识别到对应日文）";
    const category = guessCategory(`${en} ${ja}`);
    const tags = generateChineseTags(`${en} ${ja}`, category);
    const now = new Date().toISOString();
    return { id: crypto.randomUUID(), category, chinese: "中文释义（模拟结果，待真实 AI 接入后生成）", english: en, japanese: ja, tags, status, notes: "由本地规则模拟整理", createdAt: now, updatedAt: now };
  });
}

export default function Home() {
  const [cards, setCards] = useState<Card[]>(seedCards);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("全部分类");
  const [status, setStatus] = useState<Status | "all">("all");
  const [adding, setAdding] = useState(false);
  const [rawDraft, setRawDraft] = useState("");
  const [addStatus, setAddStatus] = useState<Status>("learning");
  const [previewCards, setPreviewCards] = useState<Card[] | null>(null);
  const [repairPreviewCards, setRepairPreviewCards] = useState<Card[] | null>(null);
  const [repairing, setRepairing] = useState(false);
  const [duplicateCards, setDuplicateCards] = useState<Card[]>([]);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [notice, setNotice] = useState("");
  const [cloudReady, setCloudReady] = useState(false);
  const [saveState, setSaveState] = useState<"loading" | "saving" | "saved" | "error">("loading");
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [accessRequired, setAccessRequired] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [accessError, setAccessError] = useState("");
  const [organizing, setOrganizing] = useState(false);
  const [voiceRevision, setVoiceRevision] = useState(0);
  const swipeStartX = useRef<number | null>(null);
  const savedCardsRef = useRef<Card[]>([]);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function loadCards() {
      const response = await fetch("/api/cards", { cache: "no-store" });
      if (response.status === 401) {
        setAccessRequired(true);
        return;
      }
      if (!response.ok) throw new Error("cloud-load-failed");
      const cloudCards = (await response.json()) as Card[];
      if (cancelled) return;
      let loadedCards: Card[];
      if (cloudCards.length) {
        loadedCards = cloudCards.map(migrateCard);
      } else {
        const saved = localStorage.getItem("language-city-cards-v1");
        let firstCards = seedCards;
        if (saved) try { firstCards = (JSON.parse(saved) as Card[]).map(migrateCard); } catch {}
        loadedCards = firstCards;
        await fetch("/api/cards", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(firstCards) });
      }
      setCards(loadedCards);
      setReady(true);
      setCloudReady(true);
      savedCardsRef.current = loadedCards;
      setSaveState("saved");
    }
    loadCards().catch(() => setNotice("云端数据暂时无法读取，请刷新页面重试。"));
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!ready || !cloudReady) return;
    localStorage.setItem("language-city-cards-v1", JSON.stringify(cards));
    setSaveState("saving");
    const timer = window.setTimeout(async () => {
      const previous = new Map(savedCardsRef.current.map((card) => [card.id, card]));
      const changed = cards.filter((card) => JSON.stringify(previous.get(card.id)) !== JSON.stringify(card));
      const currentIds = new Set(cards.map((card) => card.id));
      const deletedIds = savedCardsRef.current.filter((card) => !currentIds.has(card.id)).map((card) => card.id);
      if (!changed.length && !deletedIds.length) { setSaveState("saved"); return; }
      const response = await fetch("/api/cards", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ cards: changed, deletedIds }) });
      if (response.ok) { savedCardsRef.current = cards; setSaveState("saved"); }
      else { setSaveState("error"); setNotice("云端保存失败，请检查网络后重试。 "); }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [cards, ready, cloudReady]);
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js"); }, []);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const loadVoices = () => { voicesRef.current = window.speechSynthesis.getVoices(); setVoiceRevision((value) => value + 1); };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, []);
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(""), 3600); return () => window.clearTimeout(timer); }, [notice]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const priority: Record<Status, number> = { focus: 0, learning: 1, mastered: 2 };
    return cards
      .filter((card) => (category === "全部分类" || card.category === category || card.category.startsWith(`${category} /`)) && (status === "all" || card.status === status) && (!needle || [card.chinese, card.english, card.japanese, card.notes, ...card.tags].join(" ").toLocaleLowerCase().includes(needle)))
      .sort((first, second) => priority[first.status] - priority[second.status]);
  }, [cards, query, category, status]);
  const counts = useMemo(() => Object.fromEntries(statuses.map((item) => [item.value, cards.filter((card) => card.status === item.value).length])), [cards]);
  const legacyCards = useMemo(() => cards.filter((card) => card.chinese.includes("待真实 AI 接入后生成") || card.chinese.includes("模拟结果")), [cards]);
  const activeMainCategory = categories.find((item) => category === item || category.startsWith(`${item} /`));
  const selectedIndex = selectedCard ? filtered.findIndex((card) => card.id === selectedCard.id) : -1;
  const detectedVoices = voiceRevision >= 0 ? voicesRef.current : [];
  const englishVoices = detectedVoices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  const japaneseVoices = detectedVoices.filter((voice) => voice.lang.toLowerCase().startsWith("ja"));

  async function speak(text: string, lang: string) {
    try {
      setNotice(lang === "ja-JP" ? "正在生成日语朗读……" : "正在生成英语朗读……");
      const response = await fetch("/api/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, language: lang === "ja-JP" ? "ja" : "en" }) });
      if (response.ok) {
        const audio = new Audio(URL.createObjectURL(await response.blob()));
        audio.onplay = () => setNotice(lang === "ja-JP" ? "正在朗读日语" : "正在朗读英语");
        audio.onended = () => URL.revokeObjectURL(audio.src);
        audio.onerror = () => setNotice("音频播放失败，请重新点击朗读。");
        await audio.play();
        return;
      }
      if (response.status !== 503) throw new Error("online-speech-failed");
    } catch {
      setNotice("在线朗读暂时不可用，正在尝试手机系统朗读。");
    }
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setNotice("在线朗读尚未完成配置，当前手机也不支持系统朗读。");
      return;
    }
    const engine = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.92;
    utterance.pitch = 1;
    utterance.volume = 1;
    const language = lang.toLowerCase().split("-")[0];
    const voices = voicesRef.current.length ? voicesRef.current : engine.getVoices();
    const voice = voices.find((item) => item.lang.toLowerCase() === lang.toLowerCase())
      ?? voices.find((item) => item.lang.toLowerCase().startsWith(language));
    if (voice) utterance.voice = voice;
    utteranceRef.current = utterance;
    let started = false;
    utterance.onstart = () => { started = true; setNotice(lang === "ja-JP" ? "正在朗读日语" : "正在朗读英语"); };
    utterance.onend = () => { utteranceRef.current = null; };
    utterance.onerror = (event) => {
      utteranceRef.current = null;
      setNotice(`朗读失败（${event.error || "系统未响应"}）。请检查小米“文字转语音输出”设置和对应语音包。`);
    };
    engine.cancel();
    engine.resume();
    engine.speak(utterance);
    window.setTimeout(() => engine.resume(), 120);
    window.setTimeout(() => {
      if (!started && !engine.speaking && !engine.pending) {
        setNotice(voices.length ? "手机语音引擎没有启动，请检查小米文字转语音设置。" : "手机没有向浏览器提供可用语音，请安装并启用文字转语音引擎及英语、日语语音包。");
      }
    }, 1600);
  }
  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAccessError("");
    const response = await fetch("/api/access", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: accessCode }) });
    if (!response.ok) {
      setAccessError("口令不正确，请重新输入。 ");
      return;
    }
    window.location.reload();
  }
  function cycleStatus(id: string) {
    setCards((items) => items.map((card) => {
      if (card.id !== id) return card;
      const index = statuses.findIndex((item) => item.value === card.status);
      return { ...card, status: statuses[(index + 1) % statuses.length].value, updatedAt: new Date().toISOString() };
    }));
  }
  function stop(event: MouseEvent) { event.stopPropagation(); }
  function changeSelectedStatus(nextStatus: Status) {
    if (!selectedCard) return;
    const updated = { ...selectedCard, status: nextStatus, updatedAt: new Date().toISOString() };
    setCards((items) => items.map((card) => card.id === updated.id ? updated : card));
    setSelectedCard(updated);
    setNotice("学习状态已更新");
  }
  function cycleSelectedStatus() {
    if (!selectedCard) return;
    const index = statuses.findIndex((item) => item.value === selectedCard.status);
    changeSelectedStatus(statuses[(index + 1) % statuses.length].value);
  }
  function saveCardEdits(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingCard) return;
    const tags = editingCard.tags.map((tag) => tag.trim().replace(/^#/, "")).filter(Boolean);
    const updated = { ...editingCard, tags: [...new Set(tags)], updatedAt: new Date().toISOString() };
    setCards((items) => items.map((card) => card.id === updated.id ? updated : card));
    setSelectedCard(updated);
    setEditingCard(null);
    setNotice("卡片修改已保存");
  }
  function deleteSelectedCard() {
    if (!selectedCard || !window.confirm("确定删除这张语言卡片吗？删除后无法恢复。")) return;
    setCards((items) => items.filter((card) => card.id !== selectedCard.id));
    setSelectedCard(null);
    setEditingCard(null);
    setNotice("卡片已删除");
  }
  function exportBackup() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), cards }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = `language-city-backup-${new Date().toISOString().slice(0, 10)}.json`; link.click();
    URL.revokeObjectURL(url);
    setNotice(`已导出 ${cards.length} 张卡片`);
  }
  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { cards?: Card[] } | Card[];
      const imported = (Array.isArray(parsed) ? parsed : parsed.cards)?.map(migrateCard);
      if (!imported?.length || imported.some((card) => !card.id || !card.english || !card.japanese)) throw new Error("invalid");
      if (!window.confirm(`备份中有 ${imported.length} 张卡片。确定用这份备份替换当前语言库吗？`)) return;
      setCards(imported);
      setNotice(`已导入 ${imported.length} 张卡片，正在保存到云端`);
    } catch { setNotice("导入失败：请选择 Language City 导出的 JSON 备份文件。"); }
  }
  function moveSelectedCard(direction: -1 | 1) {
    if (selectedIndex < 0 || filtered.length < 2) return;
    const nextIndex = (selectedIndex + direction + filtered.length) % filtered.length;
    window.speechSynthesis?.cancel();
    setSelectedCard(filtered[nextIndex]);
  }
  function beginSwipe(event: TouchEvent) { swipeStartX.current = event.touches[0]?.clientX ?? null; }
  function finishSwipe(event: TouchEvent) {
    if (swipeStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(distance) >= 48) moveSelectedCard(distance < 0 ? 1 : -1);
  }
  function clearFilters() {
    setQuery("");
    setCategory("全部分类");
    setStatus("all");
    setSelectedCard(null);
    window.setTimeout(() => document.getElementById("top")?.scrollIntoView({ behavior: "smooth" }), 0);
  }
  function filterByTag(tag: string) {
    setQuery(tag);
    setCategory("全部分类");
    setStatus("all");
    setSelectedCard(null);
    window.setTimeout(() => document.getElementById("library")?.scrollIntoView({ behavior: "smooth" }), 0);
  }
  async function organize(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = rawDraft.trim();
    if (!raw) return;
    setOrganizing(true);
    setNotice("AI 正在整理学习内容，请稍候…");
    let candidates: Card[];
    try {
      const response = await fetch("/api/organize", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ raw, status: addStatus }) });
      const result = await response.json() as { cards?: Card[]; warnings?: string[]; error?: string };
      if (!response.ok || !result.cards) throw new Error(result.error || "AI 整理失败");
      candidates = result.cards;
      setNotice(result.warnings?.length ? `AI 整理完成；另有 ${result.warnings.length} 条内容需要检查。` : `AI 已整理出 ${candidates.length} 张卡片。`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "AI 整理失败，请稍后重试");
      return;
    } finally {
      setOrganizing(false);
    }
    const normalize = (value: string) => value.toLocaleLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
    const known = new Set(cards.flatMap((card) => [normalize(card.english), normalize(card.japanese)]).filter(Boolean));
    const accepted: Card[] = [];
    const duplicates: Card[] = [];
    for (const card of candidates) {
      const keys = [normalize(card.english), normalize(card.japanese)].filter(Boolean);
      if (keys.some((key) => known.has(key))) duplicates.push(card);
      else { accepted.push(card); keys.forEach((key) => known.add(key)); }
    }
    setPreviewCards(accepted);
    setDuplicateCards(duplicates);
    setAdding(false);
  }
  function updatePreviewCard(id: string, changes: Partial<Card>) {
    setPreviewCards((items) => items?.map((card) => card.id === id ? { ...card, ...changes, updatedAt: new Date().toISOString() } : card) ?? null);
  }
  function cyclePreviewStatus(card: Card) {
    const index = statuses.findIndex((item) => item.value === card.status);
    updatePreviewCard(card.id, { status: statuses[(index + 1) % statuses.length].value });
  }
  function savePreview() {
    if (!previewCards?.length) return;
    setCards((items) => [...previewCards, ...items]);
    setPreviewCards(null);
    setDuplicateCards([]);
    setRawDraft("");
    setAddStatus("learning");
    setNotice(`已保存 ${previewCards.length} 张语言卡片。`);
    window.setTimeout(() => document.getElementById("library")?.scrollIntoView({ behavior: "smooth" }), 0);
  }
  async function repairLegacyCards() {
    if (!legacyCards.length) return;
    setRepairing(true);
    setNotice(`AI 正在完善 ${legacyCards.length} 张旧卡片…`);
    try {
      const response = await fetch("/api/repair", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cards: legacyCards }) });
      const result = await response.json() as { cards?: Card[]; error?: string };
      if (!response.ok || !result.cards) throw new Error(result.error || "旧卡片完善失败");
      setRepairPreviewCards(result.cards);
      setNotice(`已生成 ${result.cards.length} 张旧卡片的完善预览。`);
    } catch (error) { setNotice(error instanceof Error ? error.message : "旧卡片完善失败，请稍后重试"); }
    finally { setRepairing(false); }
  }
  function confirmRepair() {
    if (!repairPreviewCards?.length) return;
    const repaired = new Map(repairPreviewCards.map((card) => [card.id, card]));
    setCards((items) => items.map((card) => repaired.get(card.id) || card));
    setRepairPreviewCards(null);
    setNotice(`已完善 ${repairPreviewCards.length} 张旧卡片，并保存到云端。`);
  }

  if (accessRequired) return <main className="accessPage"><form className="accessCard" onSubmit={unlock}>
    <span className="accessMark">LC</span><p className="eyebrow">PRIVATE LANGUAGE LIBRARY</p><h1>Language City</h1>
    <p>请输入 Language City 访问口令。手机验证一次后会自动记住，不需要登录 ChatGPT。</p>
    <label>访问口令<input type="password" value={accessCode} onChange={(event) => setAccessCode(event.target.value)} autoFocus autoComplete="current-password" required /></label>
    {accessError && <small role="alert">{accessError}</small>}<button type="submit">进入语言城市</button>
  </form></main>;

  return <main>
    <header className="topbar"><div className="topbarPrimary"><a className="brand" href="#top" onClick={(event) => { if (query || category !== "全部分类" || status !== "all") { event.preventDefault(); clearFilters(); } }}>LC</a><span className="brandName">Language City</span><span className={`cloudState ${saveState}`}>{saveState === "loading" ? "正在读取云端…" : saveState === "saving" ? "正在保存…" : saveState === "saved" ? "✓ 已保存到云端" : "保存失败"}</span><button className="addButton compact" onClick={() => setAdding(true)}>＋ 添加学习内容</button></div><div className="topbarSecondary"><div className="backupActions"><button onClick={exportBackup}>导出备份</button><button onClick={() => importInputRef.current?.click()}>导入恢复</button><input ref={importInputRef} type="file" accept="application/json,.json" onChange={importBackup} /></div>{(query || category !== "全部分类" || status !== "all") && <button className="topbarHome" onClick={clearFilters}>← 返回首页</button>}</div></header>
    <section className="hero" id="top">
      <p className="eyebrow">MY TRILINGUAL DICTIONARY</p><h1>Language City</h1><p className="subtitle">收藏语言，也收藏生活的片段。</p>
      <label className="search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索中文、English、日本語或标签" aria-label="搜索语言卡片" />{query && <button onClick={() => setQuery("")} aria-label="清空搜索">×</button>}</label>
    </section>
    {legacyCards.length > 0 && <aside className="repairBanner repairBannerTop"><div><strong>发现 {legacyCards.length} 张旧卡片需要完善中文释义</strong><span>AI 会补充中文、分类和标签；确认预览后才会覆盖旧内容。</span></div><button onClick={repairLegacyCards} disabled={repairing}>{repairing ? "AI 正在完善…" : "立即完善旧卡片"}</button></aside>}
    <section className="overview" aria-label="学习状态">
      <div className="sectionTitle"><div><p className="eyebrow">LEARNING STATUS</p><h2>学习状态</h2></div><span>{cards.length} 张卡片</span></div>
      <div className="statusGrid"><button className={status === "all" ? "active" : ""} onClick={() => setStatus("all")}><strong>{cards.length}</strong><span>全部表达</span></button>{statuses.map((item) => <button key={item.value} className={status === item.value ? "active" : ""} onClick={() => setStatus(status === item.value ? "all" : item.value)}><strong>{counts[item.value]}</strong><span>{item.dot} {item.label}</span></button>)}</div>
    </section>
    <section className="categories" aria-label="生活分类"><div className="sectionTitle"><div><p className="eyebrow">LIFE SCENES</p><h2>分类浏览</h2></div></div><div className="categoryRow"><button className={category === "全部分类" ? "selected" : ""} onClick={() => setCategory("全部分类")}>全部</button>{categories.map((item) => <button key={item} className={activeMainCategory === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>{activeMainCategory && <div className="subcategoryPanel"><span>子分类</span><div className="subcategoryRow"><button className={category === activeMainCategory ? "selected" : ""} onClick={() => setCategory(activeMainCategory)}>全部{activeMainCategory.replace(/^\S+\s*/, "")}</button>{subcategories[activeMainCategory].map((item) => { const full = `${activeMainCategory} / ${item}`; return <button key={item} className={category === full ? "selected" : ""} onClick={() => setCategory(full)}>{item}</button>; })}</div></div>}</section>
    <section className="library" id="library">
      <div className="sectionTitle"><div><p className="eyebrow">YOUR COLLECTION</p><h2>{category === "全部分类" ? "语言卡片" : category}</h2></div><div className="resultActions"><span>{filtered.length} 个结果</span>{(query || category !== "全部分类" || status !== "all") && <button onClick={clearFilters}>← 返回全部卡片</button>}</div></div>
      <div className="cardList">{filtered.map((card) => { const state = statuses.find((item) => item.value === card.status)!; return <article className="languageCard clickable" key={card.id} tabIndex={0} role="button" onClick={() => setSelectedCard(card)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setSelectedCard(card); }}>
        <div className="cardMeta"><span className="categoryLabel">{card.category}</span><button className="statusPill" onClick={(event) => { stop(event); cycleStatus(card.id); }} title="点击切换学习状态">{state.dot} {state.label}</button></div>
        <div className="languageBlock"><span>ENGLISH</span><p lang="en">{card.english}</p><button className="speak" onClick={(event) => { stop(event); speak(card.english, "en-US"); }}>🔊 English</button></div><div className="languageBlock"><span>日本語</span><p lang="ja">{card.japanese}</p><button className="speak" onClick={(event) => { stop(event); speak(card.japanese, "ja-JP"); }}>🔊 日本語</button></div><div className="languageBlock"><span>中文</span><p>{card.chinese}</p></div>
        {card.tags.length > 0 && <div className="tags">{card.tags.map((tag) => <button key={tag} onClick={(event) => { stop(event); filterByTag(tag); }}>#{tag}</button>)}</div>}
        <span className="detailHint">查看详情 →</span>
      </article>; })}</div>
      {filtered.length === 0 && <div className="empty"><strong>没有找到相关表达</strong><p>换一个关键词或清除筛选试试。</p><button onClick={() => { setQuery(""); setCategory("全部分类"); setStatus("all"); }}>清除筛选</button></div>}
    </section>
    <button className="floatingAdd" onClick={() => setAdding(true)} aria-label="添加学习内容">＋</button>

    {adding && <div className="modalBackdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAdding(false); }}><form className="cardForm learningForm" onSubmit={organize}>
      <div className="formHeader"><div><p className="eyebrow">ADD LEARNING CONTENT</p><h2>添加学习内容</h2></div><button type="button" onClick={() => setAdding(false)} aria-label="关闭">×</button></div>
      <p className="formIntro">粘贴每天收集的英文和日文内容。后续 AI 会自动拆分句子、补充中文、分类并生成标签。</p>
      <fieldset className="statusChooser"><legend>学习状态</legend>{statuses.map((item) => <label key={item.value}><input type="radio" name="status" value={item.value} checked={addStatus === item.value} onChange={() => setAddStatus(item.value)} /><span>{item.dot} {item.label}</span></label>)}</fieldset>
      <label className="rawInputLabel">原始学习内容<textarea name="raw" rows={12} required autoFocus value={rawDraft} onChange={(event) => setRawDraft(event.target.value)} placeholder={"English sentence.\n日本語 sentence.\n\n可以一次粘贴多组内容。"} /></label>
      <div className="formActions"><button type="button" onClick={() => setAdding(false)} disabled={organizing}>取消</button><button className="primary" type="submit" disabled={organizing}>{organizing ? "AI 正在整理…" : "开始整理"}</button></div>
    </form></div>}

    {previewCards && <div className="organizePage" role="dialog" aria-modal="true" aria-label="整理结果预览">
      <header className="organizeNav"><button onClick={() => { setPreviewCards(null); setDuplicateCards([]); setAdding(true); }}>← 返回修改原文</button><span>整理结果预览</span><button className="savePreviewTop" onClick={savePreview} disabled={!previewCards.length}>确认并保存</button></header>
      <div className="organizeContent"><div className="organizeHeading"><div><p className="eyebrow">ORGANIZE PREVIEW</p><h2>整理结果预览</h2><p>保存前可以调整每张卡片的分类和学习状态。</p></div><strong>{previewCards.length} 张待保存</strong></div>
        {duplicateCards.length > 0 && <section className="duplicateNotice"><strong>发现 {duplicateCards.length} 条已经存在的内容</strong><p>这些句子的英文或日文已经在语言库中，本次不会重复保存。</p>{duplicateCards.map((card) => <div key={card.id}><span>已存在</span><p>{card.english}</p><p>{card.japanese}</p></div>)}</section>}
        <div className="previewList">{previewCards.map((card, index) => <article className="previewCard" key={card.id}>
          <div className="previewIndex"><span>{String(index + 1).padStart(2, "0")}</span><div className="previewControls"><label>分类<select value={card.category} onChange={(event) => updatePreviewCard(card.id, { category: event.target.value })}>{categories.flatMap((main) => subcategories[main].map((sub) => `${main} / ${sub}`)).map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label>学习状态<button type="button" className="statusPill" onClick={() => cyclePreviewStatus(card)}>{statuses.find((item) => item.value === card.status)?.dot} {statuses.find((item) => item.value === card.status)?.label}</button></label></div></div>
          <div className="previewLanguages"><div><span>ENGLISH</span><p lang="en">{card.english}</p></div><div><span>日本語</span><p lang="ja">{card.japanese}</p></div><div><span>中文</span><p className="simulatedChinese">{card.chinese}</p></div></div>
          <div className="previewTags">{card.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
        </article>)}</div>
        <div className="previewActions"><button onClick={() => { setPreviewCards(null); setDuplicateCards([]); setAdding(true); }}>返回修改</button><button className="primary" onClick={savePreview} disabled={!previewCards.length}>确认并保存 {previewCards.length} 张卡片</button></div>
      </div>
    </div>}

    {repairPreviewCards && <div className="organizePage" role="dialog" aria-modal="true" aria-label="旧卡片完善预览"><header className="organizeNav"><button onClick={() => setRepairPreviewCards(null)}>← 暂不修改</button><span>旧卡片完善预览</span><button className="savePreviewTop" onClick={confirmRepair}>确认并保存</button></header><div className="organizeContent"><div className="organizeHeading"><div><p className="eyebrow">REPAIR PREVIEW</p><h2>旧卡片完善预览</h2><p>原有学习状态和创建时间会保留，确认后才替换旧释义。</p></div><strong>{repairPreviewCards.length} 张待确认</strong></div><div className="previewList">{repairPreviewCards.map((card, index) => <article className="previewCard" key={card.id}><div className="previewIndex"><span>{String(index + 1).padStart(2, "0")}</span><div><b>{card.category}</b><small>{statuses.find((item) => item.value === card.status)?.dot} {statuses.find((item) => item.value === card.status)?.label}</small></div></div><div className="previewLanguages"><div><span>ENGLISH</span><p>{card.english}</p></div><div><span>日本語</span><p>{card.japanese}</p></div><div><span>新中文释义</span><p>{card.chinese}</p></div></div><div className="previewTags">{card.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div></article>)}</div><div className="previewActions"><button onClick={() => setRepairPreviewCards(null)}>暂不修改</button><button className="primary" onClick={confirmRepair}>确认完善 {repairPreviewCards.length} 张卡片</button></div></div></div>}

    {selectedCard && <div className="studyOverlay" onMouseDown={() => setSelectedCard(null)}>
      <article className="studyCard" role="dialog" aria-modal="true" aria-label="语言卡片学习" tabIndex={0} onMouseDown={(event) => event.stopPropagation()} onTouchStart={beginSwipe} onTouchEnd={finishSwipe} onKeyDown={(event) => { if (event.key === "ArrowLeft") moveSelectedCard(-1); if (event.key === "ArrowRight") moveSelectedCard(1); if (event.key === "Escape") setSelectedCard(null); }}>
        <div className="studyToolbar"><span>{selectedIndex + 1} / {filtered.length}</span><div><button className="editCardButton" onClick={() => setEditingCard({ ...selectedCard, tags: [...selectedCard.tags] })}>编辑</button><button onClick={() => setSelectedCard(null)} aria-label="关闭卡片">×</button></div></div>
        <div className="cardMeta"><span className="categoryLabel">{selectedCard.category}</span><button className="statusPill detailStatusButton" onClick={cycleSelectedStatus} title="点击切换学习状态">{statuses.find((item) => item.value === selectedCard.status)?.dot} {statuses.find((item) => item.value === selectedCard.status)?.label}</button></div>
        <p className="eyebrow detailEyebrow">LANGUAGE CARD</p><div className="detailLanguage"><span>ENGLISH</span><p lang="en">{selectedCard.english}</p><button className="speak" onClick={() => speak(selectedCard.english, "en-US")}>🔊 朗读 English</button></div><div className="detailLanguage"><span>日本語</span><p lang="ja">{selectedCard.japanese}</p><button className="speak" onClick={() => speak(selectedCard.japanese, "ja-JP")}>🔊 朗读 日本語</button></div><div className="detailLanguage"><span>中文</span><p>{selectedCard.chinese}</p></div>
        {selectedCard.tags.length > 0 && <div className="tags detailTags">{selectedCard.tags.map((tag) => <button key={tag} onClick={() => filterByTag(tag)}>#{tag}</button>)}</div>}{selectedCard.notes && selectedCard.notes !== "由本地规则模拟整理" && <p className="notes">笔记 · {selectedCard.notes}</p>}
        <div className="studyPager"><button onClick={() => moveSelectedCard(-1)} disabled={filtered.length < 2}>← 上一张</button><span>在卡片上左右滑动切换</span><button onClick={() => moveSelectedCard(1)} disabled={filtered.length < 2}>下一张 →</button></div>
      </article>
    </div>}
    {editingCard && <div className="modalBackdrop"><form className="cardForm editCardForm" onSubmit={saveCardEdits}>
      <div className="formHeader"><div><p className="eyebrow">EDIT LANGUAGE CARD</p><h2>编辑语言卡片</h2></div><button type="button" onClick={() => setEditingCard(null)} aria-label="关闭">×</button></div>
      <label>English<textarea rows={3} value={editingCard.english} onChange={(event) => setEditingCard({ ...editingCard, english: event.target.value })} required /></label>
      <label>日本語<textarea rows={3} value={editingCard.japanese} onChange={(event) => setEditingCard({ ...editingCard, japanese: event.target.value })} required /></label>
      <label>中文<textarea rows={3} value={editingCard.chinese} onChange={(event) => setEditingCard({ ...editingCard, chinese: event.target.value })} required /></label>
      <label>分类<select value={editingCard.category} onChange={(event) => setEditingCard({ ...editingCard, category: event.target.value })}>{categories.flatMap((main) => subcategories[main].map((sub) => `${main} / ${sub}`)).map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>标签（用逗号分隔）<input value={editingCard.tags.join("，")} onChange={(event) => setEditingCard({ ...editingCard, tags: event.target.value.split(/[，,]/) })} /></label>
      <label>笔记<textarea rows={3} value={editingCard.notes} onChange={(event) => setEditingCard({ ...editingCard, notes: event.target.value })} /></label>
      <div className="formActions"><button type="button" className="delete" onClick={deleteSelectedCard}>删除卡片</button><button type="button" onClick={() => setEditingCard(null)}>取消</button><button type="submit" className="primary">保存修改</button></div>
    </form></div>}
    {notice && <div className="toast" role="status">✓ {notice}</div>}
    <footer><span>Language City</span><p>中 · 英 · 日，慢慢积累，长久使用。</p></footer>
  </main>;
}
