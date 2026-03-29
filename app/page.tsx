"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import TerminalPriceChart from "@/components/TerminalPriceChart";
import { parseTerminalCommand } from "@/lib/terminal/parser";
import {
  type TerminalChartData,
  type TerminalLine,
  type TerminalTone,
} from "@/lib/terminal/types";

type NewsApiResponse = {
  symbol?: string;
  error?: string;
  items?: Array<{
    title: string;
    source: string;
    publishedAt: string;
    sentiment: "bullish" | "neutral" | "bearish";
    link: string;
  }>;
};

type QuoteApiResponse = {
  error?: string;
  requestedSymbol?: string;
  providerSymbol?: string;
  symbol?: string;
  displayName?: string;
  exchange?: string;
  currency?: string;
  priceLabel?: string;
  dayChangeLabel?: string;
  marketCapLabel?: string;
  volumeLabel?: string;
  source?: string;
  lastTradeAt?: string;
};

type CompareApiResponse = {
  error?: string;
  leader?: string;
  momentumDeltaLabel?: string;
  left?: {
    requestedSymbol: string;
    displayName: string;
    priceLabel: string;
    dayChangeLabel: string;
    source?: string;
  };
  right?: {
    requestedSymbol: string;
    displayName: string;
    priceLabel: string;
    dayChangeLabel: string;
    source?: string;
  };
};

type PredictApiResponse = {
  error?: string;
  asset?: string;
  providerSymbol?: string;
  currentPriceLabel?: string;
  projectedLowLabel?: string;
  projectedMidLabel?: string;
  projectedHighLabel?: string;
  confidenceLabel?: string;
  source?: string;
  samples?: number;
  historyRangeDays?: number;
  trendPerDayLabel?: string;
  meanReturnPerDayLabel?: string;
  volatilityPerDayLabel?: string;
  momentumRatioLabel?: string;
  lastHistoryDate?: string;
};

type InfoApiResponse = {
  error?: string;
  requestedSymbol?: string;
  providerSymbol?: string;
  name?: string;
  symbol?: string;
  exchange?: string;
  assetType?: string;
  currency?: string;
  sector?: string;
  industry?: string;
  source?: string;
};

type HistoryApiResponse = {
  error?: string;
  asset?: string;
  providerSymbol?: string;
  range?: string;
  rangeDays?: number;
  source?: string;
  currency?: string;
  samples?: number;
  startDate?: string;
  endDate?: string;
  startPriceLabel?: string;
  endPriceLabel?: string;
  highLabel?: string;
  lowLabel?: string;
  changePctLabel?: string;
  sparkline?: string;
  points?: Array<{
    timestamp: number;
    close: number;
    closeLabel: string;
    date: string;
  }>;
};

type MarketsApiResponse = {
  error?: string;
  asOf?: string;
  items?: Array<{
    asset?: string;
    symbol?: string;
    requestedSymbol?: string;
    displayName?: string;
    priceLabel?: string;
    dayChangeLabel?: string;
    source?: string;
  }>;
};

const TERMINAL_THEMES = {
  blue: {
    label: "Neon Blue",
    background: "#020617",
    shell: "#020817",
    panel: "#03111f",
    accent: "#38bdf8",
    accentStrong: "#0ea5e9",
    text: "#7dd3fc",
    bright: "#e0f2fe",
    muted: "rgba(125, 211, 252, 0.65)",
    border: "rgba(14, 165, 233, 0.22)",
    glow: "rgba(14, 165, 233, 0.28)",
    error: "#f87171",
    scrollbarTrack: "#020817",
    scrollbarThumb: "#0c4a6e",
    scrollbarThumbHover: "#0ea5e9",
  },
  green: {
    label: "Matrix Green",
    background: "#020a05",
    shell: "#03130a",
    panel: "#04170d",
    accent: "#4ade80",
    accentStrong: "#22c55e",
    text: "#86efac",
    bright: "#dcfce7",
    muted: "rgba(134, 239, 172, 0.65)",
    border: "rgba(34, 197, 94, 0.24)",
    glow: "rgba(34, 197, 94, 0.24)",
    error: "#fb7185",
    scrollbarTrack: "#03130a",
    scrollbarThumb: "#166534",
    scrollbarThumbHover: "#22c55e",
  },
  violet: {
    label: "Cyber Violet",
    background: "#0b0820",
    shell: "#120d2f",
    panel: "#17113c",
    accent: "#a78bfa",
    accentStrong: "#8b5cf6",
    text: "#c4b5fd",
    bright: "#f3e8ff",
    muted: "rgba(196, 181, 253, 0.68)",
    border: "rgba(139, 92, 246, 0.24)",
    glow: "rgba(139, 92, 246, 0.24)",
    error: "#fb7185",
    scrollbarTrack: "#120d2f",
    scrollbarThumb: "#5b21b6",
    scrollbarThumbHover: "#8b5cf6",
  },
} as const;

type ThemeKey = keyof typeof TERMINAL_THEMES;

function normalizePromptName(value: string) {
  const sanitized = value.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
  return sanitized || "iq_finance";
}

function createLine(
  text: string,
  tone: TerminalTone = "default",
  href?: string,
  chart?: TerminalChartData
): TerminalLine {
  return {
    id: `${Date.now()}-${Math.random()}`,
    text,
    tone,
    href,
    chart,
  };
}

function createBootSequence(sessionName: string) {
  return [
    createLine("IQ FINANCE OS [Version Finance Terminal 1.0.0]", "system"),
    createLine("(c) IQ Finance Systems. All rights reserved.", "muted"),
    createLine("", "default"),
    createLine("[system] initializing market environment...", "system"),
    createLine(
      "[system] modules loaded: stocks, crypto, etfs, commodities, forex",
      "system"
    ),
    createLine(`[system] user authenticated: ${sessionName}@home`, "system"),
    createLine(
      '[system] write "HELP" to get a command list',
      "success"
    ),
    createLine("[system] input channel unlocked", "system"),
    createLine("", "default"),
  ];
}

function sleep(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export default function Home() {
  const [phase, setPhase] = useState<"welcome" | "transitioning" | "booting" | "ready">(
    "welcome"
  );
  const [selectedTheme, setSelectedTheme] = useState<ThemeKey>("blue");
  const [displayName, setDisplayName] = useState("iq_finance");
  const [sessionName, setSessionName] = useState("iq_finance");
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<TerminalLine[]>([]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [commandHistoryIndex, setCommandHistoryIndex] = useState<number | null>(
    null
  );
  const [historyDraft, setHistoryDraft] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeTheme = TERMINAL_THEMES[selectedTheme];
  const promptLabel = `${sessionName}@home:~$`;
  const terminalReady = phase === "ready";
  const toneClasses: Record<TerminalTone, string> = {
    default: "text-[var(--terminal-text)]",
    system: "text-[var(--terminal-accent)]",
    error: "text-[var(--terminal-error)]",
    success: "text-[var(--terminal-bright)]",
    muted: "text-[var(--terminal-muted)]",
    prompt: "text-[var(--terminal-bright)]",
  };
  const themeStyle = {
    "--background": activeTheme.background,
    "--foreground": activeTheme.bright,
    "--scrollbar-track": activeTheme.scrollbarTrack,
    "--scrollbar-thumb": activeTheme.scrollbarThumb,
    "--scrollbar-thumb-hover": activeTheme.scrollbarThumbHover,
    "--terminal-bg": activeTheme.background,
    "--terminal-shell": activeTheme.shell,
    "--terminal-panel": activeTheme.panel,
    "--terminal-accent": activeTheme.accent,
    "--terminal-accent-strong": activeTheme.accentStrong,
    "--terminal-text": activeTheme.text,
    "--terminal-bright": activeTheme.bright,
    "--terminal-muted": activeTheme.muted,
    "--terminal-border": activeTheme.border,
    "--terminal-glow": activeTheme.glow,
    "--terminal-error": activeTheme.error,
  } as CSSProperties;

  const focusTerminalInput = () => {
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  useEffect(() => {
    if (terminalReady) {
      focusTerminalInput();
    }
  }, [terminalReady]);

  useEffect(() => {
    if (terminalReady && !isRunning) {
      focusTerminalInput();
    }
  }, [isRunning, terminalReady]);

  useEffect(() => {
    const root = document.documentElement;

    root.style.setProperty("--background", activeTheme.background);
    root.style.setProperty("--foreground", activeTheme.bright);
    root.style.setProperty("--scrollbar-track", activeTheme.scrollbarTrack);
    root.style.setProperty("--scrollbar-thumb", activeTheme.scrollbarThumb);
    root.style.setProperty("--scrollbar-thumb-hover", activeTheme.scrollbarThumbHover);
  }, [activeTheme]);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history, isRunning]);

  useEffect(() => {
    if (phase !== "transitioning") {
      return;
    }

    const timeout = window.setTimeout(() => {
      void (async () => {
        setPhase("booting");
        setHistory([]);
        await appendLinesAnimated(createBootSequence(sessionName), 180);
        setPhase("ready");
      })();
    }, 260);

    return () => window.clearTimeout(timeout);
  }, [phase, sessionName]);

  const appendLines = (lines: TerminalLine[]) => {
    setHistory((currentHistory) => [...currentHistory, ...lines]);
  };

  const appendLinesAnimated = async (lines: TerminalLine[], delayMs = 100) => {
    for (const line of lines) {
      appendLines([line]);
      await sleep(delayMs);
    }
  };

  const buildHelpLines = (command?: string) => {
    const normalizedCommand = command?.trim().toUpperCase();

    if (!normalizedCommand) {
      return [
        createLine("Available commands", "success"),
        createLine("HELP [COMMAND]", "default"),
        createLine("CLEAR", "default"),
        createLine("HOME", "default"),
        createLine("MARKETS", "default"),
        createLine("GET <SYMBOL>", "default"),
        createLine("INFO <SYMBOL>", "default"),
        createLine("NEWS <SYMBOL>", "default"),
        createLine("HISTORY <SYMBOL> <1W|1M|3M|6M|1Y>", "default"),
        createLine("CHART <SYMBOL> <1W|1M|3M|6M|1Y>", "default"),
        createLine(
          "FORECAST <SYMBOL> [<TIMEFRAME> <DAY|WEEK|MONTH>]",
          "default"
        ),
        createLine("PREDICT <ASSET> <TIMEFRAME> <DAY|WEEK|MONTH>", "default"),
        createLine("COMPARE <ASSET A> VS <ASSET B>", "default"),
        createLine("", "default"),
        createLine("Examples", "muted"),
        createLine("HELP HISTORY", "default"),
        createLine("MARKETS", "default"),
        createLine("INFO AAPL", "default"),
        createLine("HISTORY BTC 3M", "default"),
        createLine("CHART AAPL 6M", "default"),
        createLine("FORECAST ETH", "default"),
      ];
    }

    const helpEntries: Record<string, TerminalLine[]> = {
      HELP: [
        createLine("HELP [COMMAND]", "success"),
        createLine("Shows the full command overview or detailed help for one command."),
        createLine('Example: HELP CHART', "muted"),
      ],
      CLEAR: [
        createLine("CLEAR", "success"),
        createLine("Resets the terminal output to the boot sequence."),
      ],
      HOME: [
        createLine("HOME", "success"),
        createLine("Animates back to the welcome screen."),
      ],
      MARKETS: [
        createLine("MARKETS", "success"),
        createLine(
          "Shows a compact live market overview for major indices, crypto, commodities, FX, and yields."
        ),
      ],
      GET: [
        createLine("GET <SYMBOL>", "success"),
        createLine(
          "Fetches the latest quote, change, volume, market cap, and source for one asset."
        ),
        createLine('Example: GET AAPL', "muted"),
      ],
      INFO: [
        createLine("INFO <SYMBOL>", "success"),
        createLine(
          "Shows metadata such as name, exchange, asset type, currency, sector, and industry when available."
        ),
        createLine('Example: INFO BTC', "muted"),
      ],
      NEWS: [
        createLine("NEWS <SYMBOL>", "success"),
        createLine("Shows recent news headlines for the selected asset."),
        createLine('Example: NEWS TSLA', "muted"),
      ],
      HISTORY: [
        createLine("HISTORY <SYMBOL> <1W|1M|3M|6M|1Y>", "success"),
        createLine(
          "Fetches historical prices and returns summary statistics for the requested range."
        ),
        createLine('Example: HISTORY AAPL 6M', "muted"),
      ],
      CHART: [
        createLine("CHART <SYMBOL> <1W|1M|3M|6M|1Y>", "success"),
        createLine(
          "Renders an inline interactive price chart with hover data for the selected symbol and range."
        ),
        createLine('Example: CHART BTC 3M', "muted"),
      ],
      FORECAST: [
        createLine(
          "FORECAST <SYMBOL> [<TIMEFRAME> <DAY|WEEK|MONTH>]",
          "success"
        ),
        createLine(
          "Runs a statistical forecast based on fetched historical data. Defaults to 30 DAYS if no timeframe is provided."
        ),
        createLine('Examples: FORECAST AAPL | FORECAST BTC 90 DAYS', "muted"),
      ],
      PREDICT: [
        createLine("PREDICT <ASSET> <TIMEFRAME> <DAY|WEEK|MONTH>", "success"),
        createLine(
          "Runs the existing projection model with a more detailed diagnostic output."
        ),
        createLine('Example: PREDICT BITCOIN 100 DAYS', "muted"),
      ],
      COMPARE: [
        createLine("COMPARE <ASSET A> VS <ASSET B>", "success"),
        createLine(
          "Compares the latest quote and day performance between two assets."
        ),
        createLine('Example: COMPARE GOLD VS BTC', "muted"),
      ],
    };

    return (
      helpEntries[normalizedCommand] ?? [
        createLine(`No help entry found for ${normalizedCommand}.`, "error"),
        createLine('Try "HELP" for the full command list.', "muted"),
      ]
    );
  };

  const selectHistoryCommand = (nextIndex: number | null) => {
    if (nextIndex === null) {
      setCommandHistoryIndex(null);
      setInput(historyDraft);
      return;
    }

    setCommandHistoryIndex(nextIndex);
    setInput(commandHistory[nextIndex] ?? "");
  };

  const handleHistoryNavigation = (direction: "up" | "down") => {
    if (!commandHistory.length) {
      return;
    }

    if (direction === "up") {
      if (commandHistoryIndex === null) {
        setHistoryDraft(input);
        selectHistoryCommand(commandHistory.length - 1);
        return;
      }

      selectHistoryCommand(Math.max(commandHistoryIndex - 1, 0));
      return;
    }

    if (commandHistoryIndex === null) {
      return;
    }

    if (commandHistoryIndex >= commandHistory.length - 1) {
      selectHistoryCommand(null);
      return;
    }

    selectHistoryCommand(commandHistoryIndex + 1);
  };

  const handleStartTerminal = () => {
    const normalizedName = normalizePromptName(displayName);
    setSessionName(normalizedName);
    setDisplayName(normalizedName);
    setInput("");
    setHistory([]);
    setCommandHistory([]);
    setCommandHistoryIndex(null);
    setHistoryDraft("");
    setIsRunning(false);
    setPhase("transitioning");
  };

  const handleReturnHome = async () => {
    setIsRunning(true);
    await appendLinesAnimated(
      [
        createLine("[system] returning to welcome screen...", "system"),
        createLine("", "default"),
      ],
      110
    );
    await sleep(220);
    setInput("");
    setCommandHistoryIndex(null);
    setHistoryDraft("");
    setIsRunning(false);
    setPhase("welcome");
  };

  const runCommand = async (rawInput: string) => {
    const parsed = parseTerminalCommand(rawInput);

    if (parsed.action === "HELP") {
      return buildHelpLines(parsed.command);
    }

    if (parsed.action === "INVALID" || parsed.action === "UNKNOWN") {
      return [createLine(parsed.error, "error")];
    }

    if (parsed.action === "GET") {
      const response = await fetch(`/api/quote?symbol=${parsed.symbol}`, {
        cache: "no-store",
      });
      const quote = (await response.json()) as QuoteApiResponse;

      if (!response.ok || !quote.symbol) {
        return [
          createLine(
            quote.error ?? `live quote unavailable for ${parsed.symbol}.`,
            "error"
          ),
        ];
      }

      return [
        createLine(`asset: ${quote.requestedSymbol}`, "success"),
        createLine(`provider symbol: ${quote.symbol}`, "muted"),
        createLine(`name: ${quote.displayName ?? "n/a"}`, "default"),
        createLine(`exchange: ${quote.exchange ?? "n/a"}`, "default"),
        createLine(`price: ${quote.priceLabel ?? "n/a"}`, "default"),
        createLine(`day change: ${quote.dayChangeLabel ?? "n/a"}`, "default"),
        createLine(`market cap: ${quote.marketCapLabel ?? "n/a"}`, "default"),
        createLine(`volume: ${quote.volumeLabel ?? "n/a"}`, "default"),
        createLine(`last trade: ${quote.lastTradeAt ?? "live"}`, "default"),
        createLine(
          `source: ${quote.source ?? "live provider"}`,
          "muted"
        ),
      ];
    }

    if (parsed.action === "INFO") {
      const response = await fetch(`/api/info?symbol=${parsed.symbol}`, {
        cache: "no-store",
      });
      const info = (await response.json()) as InfoApiResponse;

      if (!response.ok || !info.name) {
        return [
          createLine(
            info.error ?? `asset info unavailable for ${parsed.symbol}.`,
            "error"
          ),
        ];
      }

      return [
        createLine(`asset info: ${info.requestedSymbol ?? parsed.symbol}`, "success"),
        createLine(`name: ${info.name}`, "default"),
        createLine(`provider symbol: ${info.symbol ?? info.providerSymbol ?? "n/a"}`, "muted"),
        createLine(`asset type: ${info.assetType ?? "n/a"}`, "default"),
        createLine(`exchange: ${info.exchange ?? "n/a"}`, "default"),
        createLine(`currency: ${info.currency ?? "n/a"}`, "default"),
        createLine(`sector/category: ${info.sector ?? "n/a"}`, "default"),
        createLine(`industry/detail: ${info.industry ?? "n/a"}`, "default"),
        createLine(`source: ${info.source ?? "provider"}`, "muted"),
      ];
    }

    if (parsed.action === "NEWS") {
      const response = await fetch(`/api/news?symbol=${parsed.symbol}`, {
        cache: "no-store",
      });

      const data = (await response.json()) as NewsApiResponse;

      if (!response.ok || !data.items) {
        return [
          createLine(
            data.error ?? "news service unavailable. try again later.",
            "error"
          ),
        ];
      }

      return [
        createLine(`latest news for ${parsed.symbol}`, "success"),
        ...data.items.flatMap((item) => [
          createLine(`- ${item.title}`, "default", item.link),
          createLine(
            `  source: ${item.source} | sentiment: ${item.sentiment} | published: ${item.publishedAt}`,
            "muted"
          ),
        ]),
        createLine(
          "source: Google News RSS search feed",
          "muted"
        ),
      ];
    }

    if (parsed.action === "HISTORY") {
      const response = await fetch(
        `/api/history?symbol=${parsed.symbol}&range=${parsed.range}`,
        {
          cache: "no-store",
        }
      );
      const data = (await response.json()) as HistoryApiResponse;

      if (!response.ok || !data.asset || !data.points?.length) {
        return [
          createLine(
            data.error ?? `history unavailable for ${parsed.symbol}.`,
            "error"
          ),
        ];
      }

      return [
        createLine(`history: ${data.asset} (${data.range})`, "success"),
        createLine(
          `period: ${data.startDate?.slice(0, 10) ?? "n/a"} -> ${data.endDate?.slice(0, 10) ?? "n/a"}`,
          "default"
        ),
        createLine(
          `start: ${data.startPriceLabel ?? "n/a"} | end: ${data.endPriceLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `high: ${data.highLabel ?? "n/a"} | low: ${data.lowLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `return: ${data.changePctLabel ?? "n/a"} | samples: ${data.samples ?? "n/a"}`,
          "default"
        ),
        createLine("recent closes", "muted"),
        ...data.points.slice(-5).map((point) =>
          createLine(`${point.date}: ${point.closeLabel}`, "default")
        ),
        createLine(`source: ${data.source ?? "provider"}`, "muted"),
      ];
    }

    if (parsed.action === "CHART") {
      const response = await fetch(
        `/api/history?symbol=${parsed.symbol}&range=${parsed.range}`,
        {
          cache: "no-store",
        }
      );
      const data = (await response.json()) as HistoryApiResponse;

      if (!response.ok || !data.asset || !data.points?.length) {
        return [
          createLine(
            data.error ?? `chart unavailable for ${parsed.symbol}.`,
            "error"
          ),
        ];
      }

      return [
        createLine(`chart: ${data.asset} (${data.range})`, "success"),
        createLine(
          "",
          "default",
          undefined,
          {
            title: `${data.asset} price chart`,
            subtitle: `${data.range} | ${data.source ?? "provider"}`,
            minLabel: data.lowLabel ?? "n/a",
            maxLabel: data.highLabel ?? "n/a",
            startLabel: data.startDate?.slice(0, 10) ?? "n/a",
            endLabel: data.endDate?.slice(0, 10) ?? "n/a",
            changeLabel: data.changePctLabel ?? "n/a",
            points: (data.points ?? []).map((point) => ({
              timestamp: point.timestamp,
              value: point.close,
              label: point.closeLabel,
              date: point.date,
            })),
          }
        ),
        createLine(
          `start: ${data.startPriceLabel ?? "n/a"} | end: ${data.endPriceLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `high: ${data.highLabel ?? "n/a"} | low: ${data.lowLabel ?? "n/a"} | return: ${data.changePctLabel ?? "n/a"}`,
          "default"
        ),
        createLine(`source: ${data.source ?? "provider"}`, "muted"),
      ];
    }

    if (parsed.action === "MARKETS") {
      const response = await fetch("/api/markets", {
        cache: "no-store",
      });
      const data = (await response.json()) as MarketsApiResponse;

      if (!response.ok || !data.items?.length) {
        return [
          createLine(data.error ?? "market overview unavailable.", "error"),
        ];
      }

      return [
        createLine("market overview", "success"),
        ...data.items.map((item) =>
          createLine(
            `${(item.asset ?? item.requestedSymbol ?? item.symbol ?? "asset").padEnd(7, " ")} ${item.priceLabel ?? "n/a"}  ${item.dayChangeLabel ?? "n/a"}`,
            "default"
          )
        ),
        createLine(
          `as of: ${data.asOf?.replace("T", " ").slice(0, 19) ?? "n/a"}`,
          "muted"
        ),
      ];
    }

    if (parsed.action === "FORECAST") {
      const response = await fetch(
        `/api/predict?symbol=${encodeURIComponent(parsed.asset)}&days=${parsed.horizonInDays}`,
        {
          cache: "no-store",
        }
      );
      const forecast = (await response.json()) as PredictApiResponse;

      if (!response.ok || !forecast.asset) {
        return [
          createLine(
            forecast.error ??
              `unable to calculate forecast for ${parsed.asset}.`,
            "error"
          ),
        ];
      }

      return [
        createLine(`forecast: ${forecast.asset}`, "success"),
        createLine(
          `horizon: ${parsed.horizonValue} ${parsed.horizonUnit}`,
          "default"
        ),
        createLine(
          `current: ${forecast.currentPriceLabel ?? "n/a"} | mid-case: ${forecast.projectedMidLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `range: ${forecast.projectedLowLabel ?? "n/a"} -> ${forecast.projectedHighLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `confidence: ${forecast.confidenceLabel ?? "n/a"} | samples: ${forecast.samples ?? "n/a"}`,
          "default"
        ),
        createLine(
          `trend/day: ${forecast.trendPerDayLabel ?? "n/a"} | volatility/day: ${forecast.volatilityPerDayLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `source: ${forecast.source ?? "historical provider"} | last point: ${forecast.lastHistoryDate?.slice(0, 10) ?? "n/a"}`,
          "muted"
        ),
        createLine(
          "note: statistical forecast based on historical prices, not a guarantee.",
          "muted"
        ),
      ];
    }

    if (parsed.action === "PREDICT") {
      const response = await fetch(
        `/api/predict?symbol=${encodeURIComponent(parsed.asset)}&days=${parsed.horizonInDays}`,
        {
          cache: "no-store",
        }
      );
      const prediction = (await response.json()) as PredictApiResponse;

      if (!response.ok || !prediction.asset) {
        return [
          createLine(
            prediction.error ??
              `unable to calculate prediction for ${parsed.asset}.`,
            "error"
          ),
        ];
      }

      return [
        createLine(`prediction asset: ${prediction.asset}`, "success"),
        createLine(
          `history source: ${prediction.source ?? "historical provider"}`,
          "muted"
        ),
        createLine(
          `history samples: ${prediction.samples ?? "n/a"} days over ${prediction.historyRangeDays ?? "n/a"} calendar days`,
          "default"
        ),
        createLine(
          `provider symbol: ${prediction.providerSymbol ?? prediction.asset}`,
          "muted"
        ),
        createLine(
          `current price: ${prediction.currentPriceLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `forecast horizon: ${parsed.horizonValue} ${parsed.horizonUnit}`,
          "default"
        ),
        createLine(
          `projected range: ${prediction.projectedLowLabel ?? "n/a"} - ${prediction.projectedHighLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `projected mid: ${prediction.projectedMidLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `trend/day: ${prediction.trendPerDayLabel ?? "n/a"} | mean return/day: ${prediction.meanReturnPerDayLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `volatility/day: ${prediction.volatilityPerDayLabel ?? "n/a"} | momentum bias: ${prediction.momentumRatioLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `confidence: ${prediction.confidenceLabel ?? "n/a"}`,
          "default"
        ),
        createLine(
          `last history point: ${prediction.lastHistoryDate ?? "n/a"}`,
          "muted"
        ),
        createLine(
          "warning: statistical estimate based on historical prices, not financial advice.",
          "muted"
        ),
      ];
    }

    if (parsed.action === "CLEAR") {
      return [];
    }

    if (parsed.action === "HOME") {
      return [];
    }

    const response = await fetch(
      `/api/compare?left=${encodeURIComponent(parsed.leftAsset)}&right=${encodeURIComponent(parsed.rightAsset)}`,
      {
        cache: "no-store",
      }
    );
    const comparison = (await response.json()) as CompareApiResponse;

    if (!response.ok || !comparison.left || !comparison.right) {
      return [
        createLine(
          comparison.error ??
            `unable to compare ${parsed.leftAsset} and ${parsed.rightAsset}.`,
          "error"
        ),
      ];
    }

    return [
      createLine(
        `comparison: ${comparison.left.requestedSymbol} vs ${comparison.right.requestedSymbol}`,
        "success"
      ),
      createLine(
        `${comparison.left.displayName}: ${comparison.left.priceLabel} | day change: ${comparison.left.dayChangeLabel}`,
        "default"
      ),
      createLine(
        `${comparison.right.displayName}: ${comparison.right.priceLabel} | day change: ${comparison.right.dayChangeLabel}`,
        "default"
      ),
      createLine(`momentum leader: ${comparison.leader ?? "n/a"}`, "default"),
      createLine(
        `momentum delta: ${comparison.momentumDeltaLabel ?? "n/a"}`,
        "default"
      ),
      createLine(
        `sources: ${comparison.left.source ?? "provider"} / ${comparison.right.source ?? "provider"}`,
        "muted"
      ),
    ];
  };

  const handleSubmit = async () => {
    const rawInput = input.trim();

    if (!rawInput || isRunning || !terminalReady) {
      return;
    }

    const parsed = parseTerminalCommand(rawInput);
    setCommandHistory((currentHistory) => {
      if (currentHistory[currentHistory.length - 1] === rawInput) {
        return currentHistory;
      }

      return [...currentHistory, rawInput];
    });
    setCommandHistoryIndex(null);
    setHistoryDraft("");
    setInput("");

    if (parsed.action === "CLEAR") {
      setHistory(createBootSequence(sessionName));
      focusTerminalInput();
      return;
    }

    appendLines([createLine(`${promptLabel} ${rawInput}`, "prompt")]);

    if (parsed.action === "HOME") {
      await handleReturnHome();
      return;
    }

    setIsRunning(true);

    try {
      const responseLines = await runCommand(rawInput);
      await appendLinesAnimated([...responseLines, createLine("", "default")], 70);
    } catch {
      await appendLinesAnimated([
        createLine("unexpected error while running command.", "error"),
        createLine("", "default"),
      ]);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <main
      className="relative min-h-screen overflow-hidden bg-[var(--terminal-bg)] text-[var(--terminal-text)]"
      style={themeStyle}
    >
      <section
        className={`absolute inset-0 flex items-center justify-center px-6 py-10 transition-all duration-700 ${
          phase === "welcome"
            ? "pointer-events-auto opacity-100 blur-0"
            : "pointer-events-none scale-[0.985] opacity-0 blur-md"
        }`}
        style={{
          background: `radial-gradient(circle at top, var(--terminal-glow) 0%, transparent 35%), linear-gradient(180deg, var(--terminal-bg) 0%, #000000 100%)`,
        }}
      >
        <div
          className="w-full max-w-4xl rounded-[2rem] border px-6 py-8 shadow-[0_0_60px_var(--terminal-glow)] backdrop-blur sm:px-10 sm:py-12"
          style={{
            borderColor: "var(--terminal-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--terminal-panel) 92%, transparent) 0%, color-mix(in srgb, var(--terminal-shell) 94%, transparent) 100%)",
          }}
        >
          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <Image
              src="/icon.png"
              alt="IQ Finance icon"
              width={168}
              height={168}
              priority
              className="mb-6 h-28 w-28 object-contain sm:h-36 sm:w-36"
            />
            <p className="mb-3 text-xs uppercase tracking-[0.35em] text-[var(--terminal-accent)]">
              Welcome
            </p>
            <h1 className="mb-4 text-4xl font-semibold tracking-tight text-[var(--terminal-bright)] sm:text-6xl">
              IQ Finance Terminal
            </h1>
            <p className="mb-10 max-w-xl text-sm leading-7 text-[var(--terminal-muted)] sm:text-base">
              Configure your terminal identity, pick a color theme, and launch
              straight into the finance console.
            </p>

            <div className="mb-8 grid w-full gap-6 sm:grid-cols-2">
              <label className="text-left">
                <span className="mb-3 block text-xs uppercase tracking-[0.3em] text-[var(--terminal-accent)]">
                  Name
                </span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="iq_finance"
                  className="w-full rounded-2xl border bg-transparent px-4 py-3 text-sm text-[var(--terminal-bright)] outline-none transition"
                  style={{
                    borderColor: "var(--terminal-border)",
                    backgroundColor: "color-mix(in srgb, var(--terminal-shell) 80%, transparent)",
                  }}
                />
              </label>

              <div className="text-left">
                <span className="mb-3 block text-xs uppercase tracking-[0.3em] text-[var(--terminal-accent)]">
                  Prompt Preview
                </span>
                <div
                  className="rounded-2xl border px-4 py-3 text-sm text-[var(--terminal-bright)]"
                  style={{
                    borderColor: "var(--terminal-border)",
                    backgroundColor: "color-mix(in srgb, var(--terminal-shell) 80%, transparent)",
                  }}
                >
                  {normalizePromptName(displayName)}@home:~$
                </div>
              </div>
            </div>

            <div className="mb-10 w-full">
              <span className="mb-3 block text-xs uppercase tracking-[0.3em] text-[var(--terminal-accent)]">
                Select Color Theme
              </span>
              <div className="grid gap-3 sm:grid-cols-3">
                {(Object.keys(TERMINAL_THEMES) as ThemeKey[]).map((themeKey) => {
                  const theme = TERMINAL_THEMES[themeKey];

                  return (
                    <button
                      key={themeKey}
                      type="button"
                      onClick={() => setSelectedTheme(themeKey)}
                      className={`rounded-lg cursor-pointer border px-4 py-4 text-left transition ${
                        selectedTheme === themeKey ? "scale-[1.02]" : "opacity-85"
                      }`}
                      style={{
                        borderColor:
                          selectedTheme === themeKey
                            ? theme.accentStrong
                            : "var(--terminal-border)",
                        backgroundColor:
                          selectedTheme === themeKey
                            ? "color-mix(in srgb, var(--terminal-shell) 70%, transparent)"
                            : "color-mix(in srgb, var(--terminal-shell) 82%, transparent)",
                        boxShadow:
                          selectedTheme === themeKey
                            ? `0 0 24px ${theme.glow}`
                            : "none",
                      }}
                    >
                      <span className="mb-3 flex items-center gap-3">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: theme.accentStrong }}
                        />
                        <span className="text-sm text-[var(--terminal-bright)]">
                          {theme.label}
                        </span>
                      </span>
                      <span
                        className="block h-10 rounded-xl border"
                        style={{
                          borderColor: theme.border,
                          background: `linear-gradient(135deg, ${theme.shell} 0%, ${theme.panel} 100%)`,
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartTerminal}
              className="rounded-lg cursor-pointer px-6 py-3 text-sm font-medium uppercase border border-white tracking-[0.22em] text-[var(--terminal-bright)] transition hover:scale-[1.01]"
            >
              Start Terminal
            </button>
          </div>
        </div>
      </section>

      <section
        className={`absolute inset-0 flex min-h-screen flex-col transition-all duration-700 ${
          phase === "welcome"
            ? "pointer-events-none scale-[1.01] opacity-0 blur-sm"
            : "pointer-events-auto scale-100 opacity-100 blur-0"
        }`}
        style={{
          background: `radial-gradient(circle at top, var(--terminal-glow) 0%, transparent 35%), linear-gradient(180deg, var(--terminal-bg) 0%, #000000 100%)`,
        }}
        onClick={() => {
          if (terminalReady) {
            inputRef.current?.focus();
          }
        }}
      >
        <div
          className="border-b px-4 py-3 text-xs sm:px-6"
          style={{ borderColor: "var(--terminal-border)", color: "var(--terminal-accent)" }}
        >
          <div className="flex items-center gap-3">
            <span
              className="h-3 w-3 rounded-full"
              style={{
                backgroundColor: "var(--terminal-accent-strong)",
                boxShadow: "0 0 14px var(--terminal-glow)",
              }}
            />
            <span>iq-finance-terminal.exe</span>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          <div className="h-full font-mono text-sm leading-7">
            {history.map((line) => (
              <div
                key={line.id}
                className={`animate-[terminalFadeUp_420ms_ease-out] whitespace-pre-wrap ${toneClasses[line.tone ?? "default"]}`}
              >
                {line.chart ? (
                  <TerminalPriceChart chart={line.chart} />
                ) : line.href ? (
                  <Link
                    href={line.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-current underline-offset-4 transition-opacity hover:opacity-80"
                  >
                    {line.text}
                  </Link>
                ) : (
                  line.text || "\u00A0"
                )}
              </div>
            ))}
            {isRunning ? (
              <p className="animate-[terminalFadeUp_420ms_ease-out] whitespace-pre-wrap text-[var(--terminal-accent)]">
                [system] running command...
              </p>
            ) : null}
            <div ref={scrollAnchorRef} />
          </div>
        </div>

        <div
          className="border-t px-4 py-4 sm:px-6"
          style={{ borderColor: "var(--terminal-border)" }}
        >
          <form
            className="flex items-center gap-3 font-mono text-sm"
            onSubmit={async (event) => {
              event.preventDefault();
              await handleSubmit();
            }}
          >
            <span className="shrink-0 text-[var(--terminal-bright)]">
              {promptLabel}
            </span>
            <input
              ref={inputRef}
              type="text"
              placeholder={
                terminalReady
                  ? "write your command here"
                  : "terminal boot sequence in progress..."
              }
              disabled={!terminalReady || isRunning}
              className="w-full bg-transparent text-[var(--terminal-bright)] outline-none placeholder:text-[color:var(--terminal-muted)] disabled:cursor-not-allowed disabled:opacity-60"
              onChange={(event) => {
                setInput(event.target.value);

                if (commandHistoryIndex !== null) {
                  setCommandHistoryIndex(null);
                  setHistoryDraft(event.target.value);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  handleHistoryNavigation("up");
                }

                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  handleHistoryNavigation("down");
                }
              }}
              value={input}
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </form>
        </div>
      </section>
    </main>
  );
}
