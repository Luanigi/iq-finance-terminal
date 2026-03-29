export const TERMINAL_PROMPT = "iq_finance@home:~$";

export type TerminalTone =
  | "default"
  | "system"
  | "error"
  | "success"
  | "muted"
  | "prompt";

export type TerminalChartPoint = {
  timestamp: number;
  value: number;
  label: string;
  date: string;
};

export type TerminalChartData = {
  title: string;
  subtitle?: string;
  minLabel: string;
  maxLabel: string;
  startLabel: string;
  endLabel: string;
  changeLabel: string;
  points: TerminalChartPoint[];
};

export type TerminalLine = {
  id: string;
  text: string;
  tone?: TerminalTone;
  href?: string;
  chart?: TerminalChartData;
};

export type ParsedCommand =
  | { action: "HELP"; raw: string; command?: string }
  | { action: "CLEAR"; raw: string }
  | { action: "HOME"; raw: string }
  | { action: "MARKETS"; raw: string }
  | { action: "GET"; raw: string; symbol: string }
  | { action: "INFO"; raw: string; symbol: string }
  | { action: "NEWS"; raw: string; symbol: string }
  | {
      action: "HISTORY";
      raw: string;
      symbol: string;
      range: "1W" | "1M" | "3M" | "6M" | "1Y";
      rangeDays: number;
    }
  | {
      action: "CHART";
      raw: string;
      symbol: string;
      range: "1W" | "1M" | "3M" | "6M" | "1Y";
      rangeDays: number;
    }
  | {
      action: "FORECAST";
      raw: string;
      asset: string;
      horizonValue: number;
      horizonUnit: "DAY" | "DAYS" | "WEEK" | "WEEKS" | "MONTH" | "MONTHS";
      horizonInDays: number;
    }
  | {
      action: "PREDICT";
      raw: string;
      asset: string;
      horizonValue: number;
      horizonUnit: "DAY" | "DAYS" | "WEEK" | "WEEKS" | "MONTH" | "MONTHS";
      horizonInDays: number;
    }
  | { action: "COMPARE"; raw: string; leftAsset: string; rightAsset: string }
  | { action: "INVALID"; raw: string; error: string }
  | { action: "UNKNOWN"; raw: string; error: string };
