import { getYieldSnapshot } from "@/lib/finance/history";
import { getAssetQuote } from "@/lib/finance/market-data";

const MARKET_SYMBOLS = [
  "SP500",
  "NASDAQ",
  "BTC",
  "ETH",
  "GOLD",
  "OIL",
  "EURUSD",
] as const;

export async function getMarketsOverview() {
  const quoteResults = await Promise.allSettled(
    MARKET_SYMBOLS.map(async (marketSymbol) => ({
      marketSymbol,
      ...(await getAssetQuote(marketSymbol)),
    }))
  );

  const items = [];

  for (const result of quoteResults) {
    if (result.status === "fulfilled") {
      items.push(result.value);
    }
  }

  try {
    items.push(await getYieldSnapshot());
  } catch {
    return 1;
  }

  return {
    items,
    asOf: new Date().toISOString(),
  };
}
