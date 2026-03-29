export type NewsHeadline = {
  title: string;
  source: string;
  publishedAt: string;
  sentiment: "bullish" | "neutral" | "bearish";
  link: string;
};

function decodeXmlEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function extractTag(block: string, tagName: string) {
  const match = block.match(new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`, "i"));
  return match?.[1]?.trim() ?? "";
}

function extractSource(block: string) {
  const match = block.match(/<source\b[^>]*>([\s\S]*?)<\/source>/i);
  return decodeXmlEntities(match?.[1]?.trim() ?? "Google News");
}

function inferSentiment(headline: string): NewsHeadline["sentiment"] {
  const normalized = headline.toLowerCase();

  if (/(surge|beat|rally|gain|rise|jump|record|bullish|upgrade)/.test(normalized)) {
    return "bullish";
  }

  if (/(drop|fall|miss|plunge|cuts|bearish|downgrade|lawsuit|risk)/.test(normalized)) {
    return "bearish";
  }

  return "neutral";
}

function buildGoogleNewsUrl(symbol: string) {
  const query = `"${symbol}" finance OR stock OR crypto OR etf`;
  const url = new URL("https://news.google.com/rss/search");
  url.searchParams.set("q", query);
  url.searchParams.set("hl", "en-US");
  url.searchParams.set("gl", "US");
  url.searchParams.set("ceid", "US:en");
  return url.toString();
}

export async function getAssetNews(symbol: string): Promise<NewsHeadline[]> {
  const normalized = symbol.trim().toUpperCase();
  const response = await fetch(buildGoogleNewsUrl(normalized), {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
    },
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error(`News provider returned ${response.status}`);
  }

  const xml = await response.text();
  const itemBlocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 5);

  return itemBlocks
    .map((match) => match[1])
    .map((block) => {
      const title = decodeXmlEntities(extractTag(block, "title"));
      const link = decodeXmlEntities(extractTag(block, "link"));
      const publishedAt = decodeXmlEntities(extractTag(block, "pubDate"));
      const source = extractSource(block);

      return {
        title,
        link,
        publishedAt,
        source,
        sentiment: inferSentiment(title),
      };
    })
    .filter((item) => item.title && item.link);
}
