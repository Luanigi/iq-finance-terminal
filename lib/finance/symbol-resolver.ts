export type AssetResolution = {
  requestedSymbol: string;
  quoteProvider: "coingecko" | "stooq";
  quoteSymbol: string;
  historyProvider: "coingecko" | "yahooChart";
  historySymbol: string;
};

const CRYPTO_ALIASES: Record<string, string> = {
  BITCOIN: "bitcoin",
  BTC: "bitcoin",
  ETH: "ethereum",
  ETHEREUM: "ethereum",
  SOL: "solana",
  SOLANA: "solana",
  DOGE: "dogecoin",
  DOGECOIN: "dogecoin",
  XRP: "ripple",
  RIPPLE: "ripple",
  ADA: "cardano",
  CARDANO: "cardano",
  BNB: "binancecoin",
  TON: "the-open-network",
};

const MARKET_ALIASES: Record<
  string,
  { quoteSymbol: string; historySymbol: string }
> = {
  APPL: { quoteSymbol: "aapl.us", historySymbol: "AAPL" },
  AAPL: { quoteSymbol: "aapl.us", historySymbol: "AAPL" },
  MSFT: { quoteSymbol: "msft.us", historySymbol: "MSFT" },
  NVDA: { quoteSymbol: "nvda.us", historySymbol: "NVDA" },
  AMZN: { quoteSymbol: "amzn.us", historySymbol: "AMZN" },
  GOOGL: { quoteSymbol: "googl.us", historySymbol: "GOOGL" },
  META: { quoteSymbol: "meta.us", historySymbol: "META" },
  TSLA: { quoteSymbol: "tsla.us", historySymbol: "TSLA" },
  SPY: { quoteSymbol: "spy.us", historySymbol: "SPY" },
  QQQ: { quoteSymbol: "qqq.us", historySymbol: "QQQ" },
  VOO: { quoteSymbol: "voo.us", historySymbol: "VOO" },
  VT: { quoteSymbol: "vt.us", historySymbol: "VT" },
  GOLD: { quoteSymbol: "xauusd", historySymbol: "GC=F" },
  SILVER: { quoteSymbol: "xagusd", historySymbol: "SI=F" },
  OIL: { quoteSymbol: "cl.f", historySymbol: "CL=F" },
  BRENT: { quoteSymbol: "cb.f", historySymbol: "BZ=F" },
  NATGAS: { quoteSymbol: "ng.f", historySymbol: "NG=F" },
  SP500: { quoteSymbol: "^spx", historySymbol: "^GSPC" },
  NASDAQ: { quoteSymbol: "^ndq", historySymbol: "^IXIC" },
  DAX: { quoteSymbol: "^dax", historySymbol: "^GDAXI" },
  EURUSD: { quoteSymbol: "eurusd", historySymbol: "EURUSD=X" },
  GBPUSD: { quoteSymbol: "gbpusd", historySymbol: "GBPUSD=X" },
  USDJPY: { quoteSymbol: "usdjpy", historySymbol: "JPY=X" },
};

export function resolveAssetSymbol(symbol: string): AssetResolution {
  const normalized = symbol.trim().toUpperCase();

  if (CRYPTO_ALIASES[normalized]) {
    return {
      requestedSymbol: normalized,
      quoteProvider: "coingecko",
      quoteSymbol: CRYPTO_ALIASES[normalized],
      historyProvider: "coingecko",
      historySymbol: CRYPTO_ALIASES[normalized],
    };
  }

  if (MARKET_ALIASES[normalized]) {
    return {
      requestedSymbol: normalized,
      quoteProvider: "stooq",
      quoteSymbol: MARKET_ALIASES[normalized].quoteSymbol,
      historyProvider: "yahooChart",
      historySymbol: MARKET_ALIASES[normalized].historySymbol,
    };
  }

  if (/^[A-Z]{1,5}$/.test(normalized)) {
    return {
      requestedSymbol: normalized,
      quoteProvider: "stooq",
      quoteSymbol: `${normalized.toLowerCase()}.us`,
      historyProvider: "yahooChart",
      historySymbol: normalized,
    };
  }

  return {
    requestedSymbol: normalized,
    quoteProvider: "stooq",
    quoteSymbol: normalized.toLowerCase(),
    historyProvider: "yahooChart",
    historySymbol: normalized,
  };
}
