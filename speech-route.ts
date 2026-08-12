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
  if (!speechKey) {
    return Response.json({ error: "在线朗读尚未完成安全配置" }, { status: 503 });
  }

  const cache = caches.default;
  const digest = await sha256Hex(`${language}\n${voices[language]}\n${normalized}`);
  const cacheKey = new Request(`https://language-city.invalid/azure-tts/${digest}.mp3`);
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const endpoint = `https://${speechRegion}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const ssml = `<speak version="1.0" xml:lang="${language === "en" ? "en-US" : "ja-JP"}"><voice name="${voices[language]}">${escapeXml(normalized)}</voice></speak>`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": speechKey,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "LanguageCity",
    },
    body: ssml,
  });

  if (!response.ok) {
    const details = await response.text();
    console.error("Azure Speech failed", response.status, details.slice(0, 300));
    const message = response.status === 429
      ? "本月免费朗读额度可能已经用完，请下个月再试"
      : "在线朗读生成失败，请稍后重试";
    return Response.json({ error: message, code: `AzureSpeech${response.status}` }, { status: 502 });
  }

  const audio = new Response(response.body, {
    headers: {
      "content-type": "audio/mpeg",
      "cache-control": "private, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
  await cache.put(cacheKey, audio.clone());
  return audio;
}

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hasAccess(request: Request) {
  const secret = env.LANGUAGE_CITY_ACCESS_CODE;
  if (!secret) return false;
  const cookie = request.headers.get("cookie") || "";
  const token = cookie.split(";").map((item) => item.trim()).find((item) => item.startsWith("lc_access="))?.slice(10);
  return token === encodeURIComponent(secret);
}
