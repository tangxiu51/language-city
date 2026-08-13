import { env } from "cloudflare:workers";

type SpeechRequest = { text?: string; language?: "en" | "ja" };

const voices = {
  en: "en-US-JennyNeural",
  ja: "ja-JP-NanamiNeural",
} as const;

export async function POST(request: Request) {
  if (!hasAccess(request)) {
    return Response.json({ error: "请先输入访问口令" }, { status: 401 });
  }

  const { text = "", language } = (await request.json()) as SpeechRequest;
  const normalized = text.trim();
  if (!language || !(language in voices) || !normalized || normalized.length > 500) {
    return Response.json({ error: "朗读内容无效或过长" }, { status: 400 });
  }

  const speechKey = env.AZURE_SPEECH_KEY;
  const speechRegion = env.AZURE_SPEECH_REGION || "japaneast";
  const audioStore = (env as typeof env & { AUDIO?: R2Bucket }).AUDIO;
  const cacheKey = audioStore ? await getCacheKey(language, voices[language], normalized) : "";
  if (audioStore) {
    const cached = await audioStore.get(cacheKey);
    if (cached) return audioResponse(cached.body, "HIT");
  }
  if (!speechKey) {
    return Response.json({ error: "在线朗读尚未完成安全配置" }, { status: 503 });
  }

  const endpoint = `https://${speechRegion}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const ssml = `<speak version="1.0" xml:lang="${language === "en" ? "en-US" : "ja-JP"}"><voice name="${voices[language]}">${escapeXml(normalized)}</voice></speak>`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": speechKey,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "LanguageCity",
      },
      body: ssml,
    });
  } catch (error) {
    console.error("Azure Speech connection failed", error);
    return Response.json({ error: "暂时无法连接在线朗读服务，请稍后重试" }, { status: 502 });
  }

  if (!response.ok) {
    const details = await response.text();
    console.error("Azure Speech failed", response.status, details.slice(0, 300));
    const message = response.status === 429
      ? "本月免费朗读额度可能已经用完，请下个月再试"
      : "在线朗读生成失败，请稍后重试";
    return Response.json({ error: message, code: `AzureSpeech${response.status}` }, { status: 502 });
  }

  const audio = await response.arrayBuffer();
  if (audioStore) await audioStore.put(cacheKey, audio, { httpMetadata: { contentType: "audio/mpeg", cacheControl: "private, max-age=31536000, immutable" } });
  return audioResponse(audio, "MISS");
}

function audioResponse(body: BodyInit, cache: "HIT" | "MISS") {
  return new Response(body, { headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff", "x-language-city-audio-cache": cache } });
}

async function getCacheKey(language: string, voice: string, text: string) {
  const input = new TextEncoder().encode(`${language}\n${voice}\n${text}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return `speech/${language}/${[...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}.mp3`;
}

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function hasAccess(request: Request) {
  const secret = env.LANGUAGE_CITY_ACCESS_CODE;
  if (!secret) return false;
  const cookie = request.headers.get("cookie") || "";
  const token = cookie.split(";").map((item) => item.trim()).find((item) => item.startsWith("lc_access="))?.slice(10);
  return token === encodeURIComponent(secret);
}
