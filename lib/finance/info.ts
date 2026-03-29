import { resolveAssetSymbol } from "@/lib/finance/symbol-resolver";

type CoinGeckoCoinResponse = {
  id?: string;
  symbol?: string;
  name?: string;
  hashing_algorithm?: string | null;
  categories?: string[];
};

type YahooSearchResponse = {
  quotes?: Array<{
    symbol?: string;
    shortname?: string;
    longname?: string;
    quoteType?: string;
    typeDisp?: string;
    exchDisp?: string;
    exchange?: string;
    sector?: string;
    sectorDisp?: string;
    industry?: string;
    industryDisp?: string;
  }>;
};

type YahooChartMetaResponse = {
  chart?: {
    result?: Array<{
      meta?: {
        symbol?: string;
        currency?: string;
        exchangeName?: string;
        fullExchangeName?: string;
        instrumentType?: string;
      };
    }>;
  };
};

function buildHeaders() {
  return {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
    Accept: "application/json,text/plain,*/*",
  };
}

async function getCryptoInfo(symbol: string, providerSymbol: string) {
  const url = new URL(`https://api.coingecko.com/api/v3/coins/${providerSymbol}`);
  url.searchParams.set("localization", "false");
  url.searchParams.set("tickers", "false");
  url.searchParams.set("market_data", "false");
  url.searchParams.set("community_data", "false");
  url.searchParams.set("developer_data", "false");
  url.searchParams.set("sparkline", "false");

  const response = await fetch(url, {
    headers: buildHeaders(),
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(`CoinGecko info returned ${response.status}`);
  }

  const data = (await response.json()) as CoinGeckoCoinResponse;

  return {
    requestedSymbol: symbol,
    providerSymbol,
    name: data.name ?? symbol,
    symbol: data.symbol?.toUpperCase() ?? symbol,
    exchange: "CoinGecko",
    assetType: "Crypto",
    currency: "USD",
    sector: data.categories?.[0] ?? "n/a",
    industry: data.hashing_algorithm ?? "n/a",
    source: "CoinGecko",
  };
}

async function getMarketInfo(symbol: string, historySymbol: string) {
  const [searchResponse, chartResponse] = await Promise.all([
    fetch(
      `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(historySymbol)}&quotesCount=1&newsCount=0`,
      {
        headers: buildHeaders(),
        next: { revalidate: 3600 },
      }
    ),
    fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(historySymbol)}?range=5d&interval=1d`,
      {
        headers: buildHeaders(),
        next: { revalidate: 3600 },
      }
    ),
  ]);

  if (!searchResponse.ok || !chartResponse.ok) {
    throw new Error("Unable to fetch market metadata.");
  }

  const searchData = (await searchResponse.json()) as YahooSearchResponse;
  const chartData = (await chartResponse.json()) as YahooChartMetaResponse;
  const quote = searchData.quotes?.[0];
  const meta = chartData.chart?.result?.[0]?.meta;

  return {
    requestedSymbol: symbol,
    providerSymbol: historySymbol,
    name: quote?.longname ?? quote?.shortname ?? historySymbol,
    symbol: quote?.symbol ?? meta?.symbol ?? historySymbol,
    exchange: quote?.exchDisp ?? meta?.fullExchangeName ?? meta?.exchangeName ?? "n/a",
    assetType: quote?.typeDisp ?? quote?.quoteType ?? meta?.instrumentType ?? "Asset",
    currency: meta?.currency ?? "USD",
    sector: quote?.sectorDisp ?? quote?.sector ?? "n/a",
    industry: quote?.industryDisp ?? quote?.industry ?? "n/a",
    source: "Yahoo Search / Yahoo Chart",
  };
}

export async function getAssetInfo(symbol: string) {
  const resolved = resolveAssetSymbol(symbol);

  if (resolved.quoteProvider === "coingecko") {
    return getCryptoInfo(resolved.requestedSymbol, resolved.quoteSymbol);
  }

  return getMarketInfo(resolved.requestedSymbol, resolved.historySymbol);
}
