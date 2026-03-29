import { resolveAssetSymbol } from "@/lib/finance/symbol-resolver";

const integerFormatter = new Intl.NumberFormat("en-US");

type CoinGeckoMarket = {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  market_cap?: number;
  total_volume?: number;
  price_change_percentage_24h?: number;
};

type StooqQuote = {
  symbol: string;
  date: string;
  time: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
};

function formatCurrency(value: number | undefined, currency = "USD") {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "n/a";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: value < 1 ? 6 : 2,
  }).format(value);
}

function formatCompactCurrency(value: number | undefined, currency = "USD") {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "n/a";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function signedPercent(value: number | undefined) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "n/a";
  }

  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function buildHeaders(accept = "application/json,text/plain,*/*") {
  return {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
    Accept: accept,
  };
}

function parseNullableNumber(value: string | undefined) {
  if (!value || value === "N/D") {
    return null;
  }

  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

async function getCryptoQuote(requestedSymbol: string, providerSymbol: string) {
  const quoteUrl = new URL("https://api.coingecko.com/api/v3/coins/markets");
  quoteUrl.searchParams.set("vs_currency", "usd");
  quoteUrl.searchParams.set("ids", providerSymbol);
  quoteUrl.searchParams.set("price_change_percentage", "24h");

  const response = await fetch(quoteUrl, {
    headers: buildHeaders(),
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    throw new Error(`CoinGecko returned ${response.status}`);
  }

  const data = (await response.json()) as CoinGeckoMarket[];
  const quote = data[0];

  if (!quote || typeof quote.current_price !== "number") {
    throw new Error(`No live quote found for ${requestedSymbol}`);
  }

  return {
    requestedSymbol,
    providerSymbol,
    symbol: quote.symbol.toUpperCase(),
    displayName: quote.name,
    exchange: "CoinGecko",
    currency: "USD",
    price: quote.current_price,
    priceLabel: formatCurrency(quote.current_price, "USD"),
    dayChangePct: quote.price_change_percentage_24h,
    dayChangeLabel: signedPercent(quote.price_change_percentage_24h),
    marketCap: quote.market_cap,
    marketCapLabel: formatCompactCurrency(quote.market_cap, "USD"),
    volume: quote.total_volume,
    volumeLabel:
      typeof quote.total_volume === "number"
        ? integerFormatter.format(quote.total_volume)
        : "n/a",
    source: "CoinGecko",
  };
}

async function getStooqQuote(requestedSymbol: string, providerSymbol: string) {
  const quoteUrl = new URL("https://stooq.com/q/l/");
  quoteUrl.searchParams.set("s", providerSymbol);
  quoteUrl.searchParams.set("i", "d");

  const response = await fetch(quoteUrl, {
    headers: buildHeaders("text/csv,text/plain,*/*"),
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    throw new Error(`Stooq returned ${response.status}`);
  }

  const csv = (await response.text()).trim();
  const [symbol, date, time, open, high, low, close, volume] = csv
    .split(",")
    .map((item) => item.trim());

  const quote: StooqQuote = {
    symbol,
    date,
    time,
    open: parseNullableNumber(open),
    high: parseNullableNumber(high),
    low: parseNullableNumber(low),
    close: parseNullableNumber(close),
    volume: parseNullableNumber(volume),
  };

  if (!quote.symbol || quote.close === null) {
    throw new Error(`No live quote found for ${requestedSymbol}`);
  }

  const dayChangePct =
    quote.open && quote.open !== 0
      ? ((quote.close - quote.open) / quote.open) * 100
      : undefined;

  return {
    requestedSymbol,
    providerSymbol,
    symbol: quote.symbol,
    displayName: quote.symbol,
    exchange: "Stooq",
    currency: "USD",
    price: quote.close,
    priceLabel: formatCurrency(quote.close, "USD"),
    dayChangePct,
    dayChangeLabel: signedPercent(dayChangePct),
    marketCap: undefined,
    marketCapLabel: "n/a",
    volume: quote.volume ?? undefined,
    volumeLabel:
      typeof quote.volume === "number" ? integerFormatter.format(quote.volume) : "n/a",
    source: "Stooq",
    lastTradeAt: `${quote.date} ${quote.time}`.trim(),
  };
}

export async function getAssetQuote(symbol: string) {
  const resolved = resolveAssetSymbol(symbol);

  if (resolved.quoteProvider === "coingecko") {
    return getCryptoQuote(resolved.requestedSymbol, resolved.quoteSymbol);
  }

  return getStooqQuote(resolved.requestedSymbol, resolved.quoteSymbol);
}

export async function compareAssets(leftAsset: string, rightAsset: string) {
  const [left, right] = await Promise.all([
    getAssetQuote(leftAsset),
    getAssetQuote(rightAsset),
  ]);

  const momentumDelta = (left.dayChangePct ?? 0) - (right.dayChangePct ?? 0);
  const leader =
    momentumDelta === 0
      ? "tie"
      : momentumDelta > 0
        ? left.requestedSymbol
        : right.requestedSymbol;

  return {
    left,
    right,
    leader,
    momentumDelta,
    momentumDeltaLabel: signedPercent(momentumDelta),
  };
}
