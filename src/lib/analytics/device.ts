/** Works out what kind of visitor a stored record came from. Shared by the server and the Control Center. */
export type VisitorKind = "person" | "ai" | "bot";

export type DeviceInfo = {
  kind: VisitorKind;
  type: "Phone" | "Tablet" | "Computer" | "Unknown";
  os: string;
  browser: string;
  model: string;
  screen: string;
  name: string; // AI or bot name
};

const AI: [RegExp, string][] = [
  [/GPTBot/i, "OpenAI GPTBot"], [/OAI-SearchBot/i, "OpenAI Search"], [/ChatGPT-User/i, "ChatGPT"],
  [/ClaudeBot|anthropic-ai/i, "Anthropic ClaudeBot"], [/Claude-User|Claude-SearchBot/i, "Claude"],
  [/Perplexity/i, "Perplexity"], [/CCBot/i, "Common Crawl"], [/Bytespider/i, "ByteDance"],
  [/meta-externalagent|meta-externalfetcher/i, "Meta AI"], [/Amazonbot/i, "Amazon"], [/MistralAI/i, "Mistral"],
  [/cohere-ai/i, "Cohere"], [/DuckAssistBot/i, "DuckAssist"],
];

const BOTS: [RegExp, string][] = [
  [/Googlebot|Google-InspectionTool|AdsBot-Google/i, "Google"], [/bingbot/i, "Bing"],
  [/facebookexternalhit|facebookcatalog/i, "Facebook link preview"], [/WhatsApp\/[\d.]+\s*[AIN]?$/i, "WhatsApp link preview"],
  [/TelegramBot/i, "Telegram link preview"], [/Twitterbot/i, "X link preview"], [/Applebot/i, "Apple"],
  [/vercel-screenshot|vercelbot/i, "Vercel"], [/Lighthouse|PageSpeed/i, "PageSpeed test"],
  [/HeadlessChrome|PhantomJS|Puppeteer|Playwright|Selenium/i, "Automated browser"],
  [/bot\b|crawler|spider|curl\/|wget\/|python-requests|axios\/|Go-http-client/i, "Other bot"],
];

export function crawlerName(ua: string): { kind: "ai" | "bot"; name: string } | null {
  for (const [re, name] of AI) if (re.test(ua)) return { kind: "ai", name };
  for (const [re, name] of BOTS) if (re.test(ua)) return { kind: "bot", name };
  return null;
}

/** `stored` is the user-agent, optionally followed by " ||key=value;key=value" details sent by the browser. */
export function readDevice(stored: string): DeviceInfo {
  const [ua = "", extra = ""] = stored.split(" ||");
  const x = new Map(extra.split(";").filter(Boolean).map((p) => p.split("=") as [string, string]));
  const touch = Number(x.get("touch") ?? 0);
  const screen = x.get("sw") ? `${x.get("sw")}×${x.get("sh")} @${x.get("dpr")}x` : "";

  const crawler = crawlerName(ua) ?? (x.get("auto") === "1" ? { kind: "bot" as const, name: "Automated browser" } : null);

  let os = "Unknown";
  let type: DeviceInfo["type"] = "Unknown";
  let model = x.get("model") ?? "";
  const ver = (re: RegExp) => (ua.match(re)?.[1] ?? "").replace(/_/g, ".");

  if (/iPhone/.test(ua)) { os = `iOS ${ver(/OS ([\d_]+)/)}`; type = "Phone"; model ||= "iPhone"; }
  else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) { os = "iPadOS"; type = "Tablet"; model ||= "iPad"; }
  else if (/Android/.test(ua)) {
    os = `Android ${x.get("pv")?.split(".")[0] || ver(/Android ([\d.]+)/)}`;
    type = /Mobile/.test(ua) ? "Phone" : "Tablet";
    const fromUa = ua.match(/Android [\d.]+; ([^;)]+?)(?: Build|\))/)?.[1] ?? "";
    if (!model && fromUa !== "K") model = fromUa;
  }
  else if (/Windows NT/.test(ua)) { os = "Windows"; type = "Computer"; }
  else if (/CrOS/.test(ua)) { os = "ChromeOS"; type = "Computer"; }
  else if (/Macintosh/.test(ua)) { os = "macOS"; type = "Computer"; }
  else if (/Linux/.test(ua)) { os = "Linux"; type = "Computer"; }

  const browsers: [RegExp, string][] = [
    [/Instagram/, "Instagram app"], [/FBAN|FBAV/, "Facebook app"], [/musical_ly|BytedanceWebview|TikTok/i, "TikTok app"],
    [/EdgA?\/|EdgiOS/, "Edge"], [/OPR\/|Opera|OPiOS/, "Opera"], [/SamsungBrowser/, "Samsung Internet"],
    [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"],
  ];
  const browser = browsers.find(([re]) => re.test(ua))?.[1] ?? "Unknown";

  return { kind: crawler?.kind ?? "person", type, os: os.trim(), browser, model, screen, name: crawler?.name ?? "" };
}
