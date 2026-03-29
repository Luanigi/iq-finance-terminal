import type { ParsedCommand } from "@/lib/terminal/types";

const SYMBOL_PATTERN = /^[A-Z0-9._=^-]{1,20}$/;

function normalizeWhitespace(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function rangeToDays(range: "1W" | "1M" | "3M" | "6M" | "1Y") {
  switch (range) {
    case "1W":
      return 7;
    case "1M":
      return 30;
    case "3M":
      return 90;
    case "6M":
      return 180;
    case "1Y":
      return 365;
  }
}

function horizonUnitToDays(
  unit: "DAY" | "DAYS" | "WEEK" | "WEEKS" | "MONTH" | "MONTHS",
  value: number
) {
  switch (unit) {
    case "DAY":
    case "DAYS":
      return value;
    case "WEEK":
    case "WEEKS":
      return value * 7;
    case "MONTH":
    case "MONTHS":
      return value * 30;
  }
}

export function parseTerminalCommand(rawInput: string): ParsedCommand {
  const raw = rawInput.trim();
  const normalizedInput = normalizeWhitespace(raw);

  if (!normalizedInput) {
    return {
      action: "INVALID",
      raw,
      error: "Please enter a command first.",
    };
  }

  const upperInput = normalizedInput.toUpperCase();

  if (upperInput === "HELP") {
    return { action: "HELP", raw };
  }

  if (upperInput.startsWith("HELP ")) {
    return {
      action: "HELP",
      raw,
      command: upperInput.slice(5).trim(),
    };
  }

  if (upperInput === "CLEAR") {
    return { action: "CLEAR", raw };
  }

  if (upperInput === "HOME") {
    return { action: "HOME", raw };
  }

  if (upperInput === "MARKETS") {
    return { action: "MARKETS", raw };
  }

  if (upperInput.startsWith("GET ")) {
    const symbol = upperInput.slice(4).trim();

    if (!SYMBOL_PATTERN.test(symbol)) {
      return {
        action: "INVALID",
        raw,
        error: 'Syntax: GET <SYMBOL>   Example: "GET AAPL"',
      };
    }

    return { action: "GET", raw, symbol };
  }

  if (upperInput.startsWith("INFO ")) {
    const symbol = upperInput.slice(5).trim();

    if (!SYMBOL_PATTERN.test(symbol)) {
      return {
        action: "INVALID",
        raw,
        error: 'Syntax: INFO <SYMBOL>   Example: "INFO AAPL"',
      };
    }

    return { action: "INFO", raw, symbol };
  }

  if (upperInput.startsWith("NEWS ")) {
    const symbol = upperInput.slice(5).trim();

    if (!SYMBOL_PATTERN.test(symbol)) {
      return {
        action: "INVALID",
        raw,
        error: 'Syntax: NEWS <SYMBOL>   Example: "NEWS BTC"',
      };
    }

    return { action: "NEWS", raw, symbol };
  }

  const historyMatch = upperInput.match(/^HISTORY\s+([A-Z0-9._=-]+)\s+(1W|1M|3M|6M|1Y)$/);

  if (historyMatch) {
    const symbol = historyMatch[1];
    const range = historyMatch[2] as "1W" | "1M" | "3M" | "6M" | "1Y";

    return {
      action: "HISTORY",
      raw,
      symbol,
      range,
      rangeDays: rangeToDays(range),
    };
  }

  if (upperInput.startsWith("HISTORY ")) {
    return {
      action: "INVALID",
      raw,
      error: 'Syntax: HISTORY <SYMBOL> <1W|1M|3M|6M|1Y>   Example: "HISTORY AAPL 6M"',
    };
  }

  const chartMatch = upperInput.match(/^CHART\s+([A-Z0-9._=-]+)\s+(1W|1M|3M|6M|1Y)$/);

  if (chartMatch) {
    const symbol = chartMatch[1];
    const range = chartMatch[2] as "1W" | "1M" | "3M" | "6M" | "1Y";

    return {
      action: "CHART",
      raw,
      symbol,
      range,
      rangeDays: rangeToDays(range),
    };
  }

  if (upperInput.startsWith("CHART ")) {
    return {
      action: "INVALID",
      raw,
      error: 'Syntax: CHART <SYMBOL> <1W|1M|3M|6M|1Y>   Example: "CHART BTC 3M"',
    };
  }

  const forecastMatch = upperInput.match(
    /^FORECAST\s+(.+?)(?:\s+(\d+)\s+(DAY|DAYS|WEEK|WEEKS|MONTH|MONTHS))?$/
  );

  if (forecastMatch) {
    const asset = forecastMatch[1].trim();
    const horizonValue = forecastMatch[2] ? Number(forecastMatch[2]) : 30;
    const horizonUnit = (forecastMatch[3] ?? "DAYS") as
      | "DAY"
      | "DAYS"
      | "WEEK"
      | "WEEKS"
      | "MONTH"
      | "MONTHS";

    if (!asset || Number.isNaN(horizonValue) || horizonValue <= 0) {
      return {
        action: "INVALID",
        raw,
        error:
          'Syntax: FORECAST <SYMBOL> [<TIMEFRAME> <UNIT>]   Example: "FORECAST AAPL 30 DAYS"',
      };
    }

    return {
      action: "FORECAST",
      raw,
      asset,
      horizonValue,
      horizonUnit,
      horizonInDays: horizonUnitToDays(horizonUnit, horizonValue),
    };
  }

  const predictMatch = upperInput.match(
    /^PREDICT\s+(.+?)\s+(\d+)\s+(DAY|DAYS|WEEK|WEEKS|MONTH|MONTHS)$/
  );

  if (predictMatch) {
    const asset = predictMatch[1].trim();
    const horizonValue = Number(predictMatch[2]);
    const horizonUnit = predictMatch[3] as
      | "DAY"
      | "DAYS"
      | "WEEK"
      | "WEEKS"
      | "MONTH"
      | "MONTHS";

    if (!asset || Number.isNaN(horizonValue) || horizonValue <= 0) {
      return {
        action: "INVALID",
        raw,
        error:
          'Syntax: PREDICT <ASSET> <TIMEFRAME> <UNIT>   Example: "PREDICT BITCOIN 100 DAYS"',
      };
    }

    return {
      action: "PREDICT",
      raw,
      asset,
      horizonValue,
      horizonUnit,
      horizonInDays: horizonUnitToDays(horizonUnit, horizonValue),
    };
  }

  const compareMatch = upperInput.match(/^COMPARE\s+(.+?)\s+VS\s+(.+)$/);

  if (compareMatch) {
    const leftAsset = compareMatch[1].trim();
    const rightAsset = compareMatch[2].trim();

    if (!leftAsset || !rightAsset) {
      return {
        action: "INVALID",
        raw,
        error: 'Syntax: COMPARE <ASSET A> VS <ASSET B>   Example: "COMPARE GOLD VS BTC"',
      };
    }

    return { action: "COMPARE", raw, leftAsset, rightAsset };
  }

  if (
    upperInput.startsWith("FORECAST ") ||
    upperInput.startsWith("INFO ") ||
    upperInput.startsWith("HISTORY ") ||
    upperInput.startsWith("CHART ")
  ) {
    return {
      action: "INVALID",
      raw,
      error: `Invalid syntax: ${upperInput}`,
    };
  }

  const commandName = upperInput.split(" ")[0];

  return {
    action: "UNKNOWN",
    raw,
    error: `command not found: ${commandName}`,
  };
}
