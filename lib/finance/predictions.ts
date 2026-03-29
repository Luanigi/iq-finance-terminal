import { fetchAssetHistoryByDays } from "@/lib/finance/history";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function average(values: number[]) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values: number[]) {
  if (values.length < 2) {
    return 0;
  }

  const mean = average(values);
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);

  return Math.sqrt(variance);
}

function linearRegressionSlope(values: number[]) {
  if (values.length < 2) {
    return 0;
  }

  const xMean = (values.length - 1) / 2;
  const yMean = average(values);

  let numerator = 0;
  let denominator = 0;

  for (let index = 0; index < values.length; index += 1) {
    numerator += (index - xMean) * (values[index] - yMean);
    denominator += (index - xMean) ** 2;
  }

  return denominator === 0 ? 0 : numerator / denominator;
}

function formatCurrency(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: value < 1 ? 6 : 2,
  }).format(value);
}

function formatPercent(value: number) {
  return `${value >= 0 ? "+" : ""}${(value * 100).toFixed(2)}%`;
}

export async function predictAssetPrice(asset: string, horizonInDays: number) {
  const requestedDays = clamp(Math.max(horizonInDays * 4, 90), 90, 365);
  const { history, source, currency, resolved } = await fetchAssetHistoryByDays(
    asset,
    requestedDays
  );

  if (history.length < 30) {
    throw new Error(`Not enough historical data found for ${resolved.requestedSymbol}.`);
  }

  const closes = history.map((point) => point.close);
  const currentPrice = closes[closes.length - 1];

  const logPrices = closes.map((price) => Math.log(price));
  const shortWindow = closes.slice(-Math.min(14, closes.length));
  const longWindow = closes.slice(-Math.min(60, closes.length));
  const shortAverage = average(shortWindow);
  const longAverage = average(longWindow);

  const dailyLogReturns = closes
    .slice(1)
    .map((price, index) => Math.log(price / closes[index]))
    .filter((value) => Number.isFinite(value));

  const recentLogWindow = logPrices.slice(-Math.min(90, logPrices.length));
  const trendPerDay = linearRegressionSlope(recentLogWindow);
  const momentumRatio = longAverage === 0 ? 0 : (shortAverage - longAverage) / longAverage;
  const momentumPerDay = clamp(momentumRatio / 20, -0.015, 0.015);
  const volatilityPerDay = standardDeviation(dailyLogReturns);
  const meanReturnPerDay = average(dailyLogReturns);
  const expectedLogReturnPerDay = clamp(
    trendPerDay * 0.55 + meanReturnPerDay * 0.25 + momentumPerDay * 0.2,
    -0.03,
    0.03
  );

  const expectedLogReturn = expectedLogReturnPerDay * horizonInDays;
  const projectedMid = currentPrice * Math.exp(expectedLogReturn);
  const forecastStdDev = volatilityPerDay * Math.sqrt(horizonInDays);
  const bandMultiplier = 1.28;
  const projectedLow = projectedMid * Math.exp(-forecastStdDev * bandMultiplier);
  const projectedHigh = projectedMid * Math.exp(forecastStdDev * bandMultiplier);

  const confidence = clamp(
    0.84 -
      forecastStdDev * 1.8 -
      Math.max(horizonInDays - 30, 0) / 240 -
      Math.max(30 - history.length, 0) / 100,
    0.18,
    0.86
  );

  return {
    asset: resolved.requestedSymbol,
    providerSymbol: resolved.historySymbol,
    currentPrice,
    currentPriceLabel: formatCurrency(currentPrice, currency),
    projectedMid,
    projectedMidLabel: formatCurrency(projectedMid, currency),
    projectedLow,
    projectedLowLabel: formatCurrency(projectedLow, currency),
    projectedHigh,
    projectedHighLabel: formatCurrency(projectedHigh, currency),
    confidence,
    confidenceLabel: `${Math.round(confidence * 100)}%`,
    source,
    currency,
    samples: history.length,
    historyRangeDays: Math.round(
      (history[history.length - 1].timestamp - history[0].timestamp) / 86_400_000
    ),
    trendPerDay,
    trendPerDayLabel: formatPercent(trendPerDay),
    meanReturnPerDay,
    meanReturnPerDayLabel: formatPercent(meanReturnPerDay),
    volatilityPerDay,
    volatilityPerDayLabel: formatPercent(volatilityPerDay),
    momentumRatio,
    momentumRatioLabel: formatPercent(momentumRatio),
    lastHistoryDate: new Date(history[history.length - 1].timestamp).toISOString(),
  };
}
