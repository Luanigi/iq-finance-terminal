import { resolveAssetSymbol } from "@/lib/finance/symbol-resolver";

export const HISTORY_RANGES = {
  "1W": 7,
  "1M": 30,
  "3M": 90,
  "6M": 180,
  "1Y": 365,
} as const;

export type HistoryRange = keyof typeof HISTORY_RANGES;

export type HistoryPoint = {
  timestamp: number;
  close: number;
};

type CoinGeckoHistoryResponse = {
  prices?: [number, number][];
};

type YahooChartResponse = {
  chart?: {
    result?: Array<{
      meta?: {
        currency?: string;
        symbol?: string;
        regularMarketPrice?: number;
        previousClose?: number;
        exchangeName?: string;
        fullExchangeName?: string;
        instrumentType?: string;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          close?: Array<number | null>;
        }>;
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

function formatCurrency(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: value < 1 ? 6 : 2,
  }).format(value);
}

function formatPercent(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export function isHistoryRange(value: string): value is HistoryRange {
  return value in HISTORY_RANGES;
}

export function rangeToDays(range: HistoryRange) {
  return HISTORY_RANGES[range];
}

async function fetchCryptoHistory(historySymbol: string, days: number) {
  const url = new URL(
    `https://api.coingecko.com/api/v3/coins/${historySymbol}/market_chart`
  );
  url.searchParams.set("vs_currency", "usd");
  url.searchParams.set("days", String(days));
  url.searchParams.set("interval", "daily");

  const response = await fetch(url, {
    headers: buildHeaders(),
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(`CoinGecko history returned ${response.status}`);
  }

  const data = (await response.json()) as CoinGeckoHistoryResponse;
  const history =
    data.prices
      ?.map(([timestamp, close]) => ({ timestamp, close }))
      .filter((point) => Number.isFinite(point.close)) ?? [];

  return {
    history,
    source: "CoinGecko",
    currency: "USD",
  };
}

async function fetchYahooHistory(historySymbol: string, days: number) {
  const nowInSeconds = Math.floor(Date.now() / 1000);
  const period2 = nowInSeconds;
  const period1 = period2 - days * 24 * 60 * 60;
  const url = new URL(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(historySymbol)}`
  );
  url.searchParams.set("period1", String(period1));
  url.searchParams.set("period2", String(period2));
  url.searchParams.set("interval", "1d");
  url.searchParams.set("includePrePost", "false");

  const response = await fetch(url, {
    headers: buildHeaders(),
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(`Yahoo history returned ${response.status}`);
  }

  const data = (await response.json()) as YahooChartResponse;
  const result = data.chart?.result?.[0];
  const timestamps = result?.timestamp ?? [];
  const closes = result?.indicators?.quote?.[0]?.close ?? [];

  const history: HistoryPoint[] = timestamps
    .map((timestamp, index) => ({
      timestamp: timestamp * 1000,
      close: closes[index] ?? NaN,
    }))
    .filter((point) => Number.isFinite(point.close));

  return {
    history,
    source: "Yahoo Chart",
    currency: result?.meta?.currency ?? "USD",
  };
}

export async function fetchAssetHistoryByDays(asset: string, days: number) {
  const resolved = resolveAssetSymbol(asset);

  if (resolved.historyProvider === "coingecko") {
    return {
      ...(await fetchCryptoHistory(resolved.historySymbol, days)),
      resolved,
    };
  }

  return {
    ...(await fetchYahooHistory(resolved.historySymbol, days)),
    resolved,
  };
}

export async function getAssetHistory(asset: string, range: HistoryRange) {
  const days = rangeToDays(range);
  const { history, source, currency, resolved } = await fetchAssetHistoryByDays(
    asset,
    days
  );

  if (history.length < 2) {
    throw new Error(`Not enough historical data found for ${resolved.requestedSymbol}.`);
  }

  const sortedHistory = [...history].sort((left, right) => left.timestamp - right.timestamp);
  const firstPoint = sortedHistory[0];
  const lastPoint = sortedHistory[sortedHistory.length - 1];
  const closes = sortedHistory.map((point) => point.close);
  const high = Math.max(...closes);
  const low = Math.min(...closes);
  const changePct = ((lastPoint.close - firstPoint.close) / firstPoint.close) * 100;

  return {
    asset: resolved.requestedSymbol,
    providerSymbol: resolved.historySymbol,
    range,
    rangeDays: days,
    source,
    currency,
    samples: sortedHistory.length,
    startDate: new Date(firstPoint.timestamp).toISOString(),
    endDate: new Date(lastPoint.timestamp).toISOString(),
    startPrice: firstPoint.close,
    startPriceLabel: formatCurrency(firstPoint.close, currency),
    endPrice: lastPoint.close,
    endPriceLabel: formatCurrency(lastPoint.close, currency),
    high,
    highLabel: formatCurrency(high, currency),
    low,
    lowLabel: formatCurrency(low, currency),
    changePct,
    changePctLabel: formatPercent(changePct),
    sparkline: renderAsciiSparkline(closes),
    points: sortedHistory.map((point) => ({
      timestamp: point.timestamp,
      close: point.close,
      closeLabel: formatCurrency(point.close, currency),
      date: new Date(point.timestamp).toISOString().slice(0, 10),
    })),
  };
}

export function renderAsciiSparkline(values: number[], width = 42) {
  if (!values.length) {
    return "n/a";
  }

  const charset = "._-:=+*#%@";
  const sampledValues = Array.from({ length: Math.min(width, values.length) }, (_, index) => {
    const sourceIndex = Math.floor((index / Math.max(Math.min(width, values.length) - 1, 1)) * (values.length - 1));
    return values[sourceIndex];
  });

  const minValue = Math.min(...sampledValues);
  const maxValue = Math.max(...sampledValues);

  if (minValue === maxValue) {
    return "=".repeat(sampledValues.length);
  }

  return sampledValues
    .map((value) => {
      const normalized = (value - minValue) / (maxValue - minValue);
      const charIndex = Math.min(
        charset.length - 1,
        Math.floor(normalized * (charset.length - 1))
      );

      return charset[charIndex];
    })
    .join("");
}

export async function getYieldSnapshot() {
  const url = new URL(
    "https://query1.finance.yahoo.com/v8/finance/chart/%5ETNX"
  );
  url.searchParams.set("range", "5d");
  url.searchParams.set("interval", "1d");

  const response = await fetch(url, {
    headers: buildHeaders(),
    next: { revalidate: 600 },
  });

  if (!response.ok) {
    throw new Error(`Yahoo yield returned ${response.status}`);
  }

  const data = (await response.json()) as YahooChartResponse;
  const result = data.chart?.result?.[0];
  const closes =
    result?.indicators?.quote?.[0]?.close?.filter(
      (value): value is number => typeof value === "number" && Number.isFinite(value)
    ) ?? [];

  if (!closes.length) {
    throw new Error("No 10Y yield data found.");
  }

  const currentValue = closes[closes.length - 1];
  const previousValue = closes.length > 1 ? closes[closes.length - 2] : currentValue;
  const changePct = previousValue === 0 ? 0 : ((currentValue - previousValue) / previousValue) * 100;

  return {
    asset: "US10Y",
    displayName: "US 10Y Treasury",
    price: currentValue,
    priceLabel: `${currentValue.toFixed(2)}%`,
    dayChangeLabel: formatPercent(changePct),
    source: "Yahoo Chart",
  };
}
