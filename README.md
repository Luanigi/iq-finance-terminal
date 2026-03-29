# IQ Finance Terminal

IQ Finance Terminal is a terminal-style financial dashboard built with Next.js, React, TypeScript, and Tailwind CSS.

It opens with a welcome hero where the user can:

- choose a color theme
- set a custom terminal prompt name
- start the terminal with an animated transition

After startup, the app behaves like a finance terminal with live market data, news, historical price data, charts, forecasts, and command-based navigation.

## Features

- Full-screen terminal UI
- Welcome hero with theme and prompt customization
- Animated boot sequence before input unlocks
- Command history with `ArrowUp` and `ArrowDown`
- Interactive inline chart rendering inside the terminal
- Clickable finance news headlines
- `HOME` command to return to the welcome screen
- Theme-aware scrollbar and terminal styling

## Commands

### General

- `HELP`
- `HELP <COMMAND>`
- `CLEAR`
- `HOME`

### Market Data

- `GET <SYMBOL>`
- `INFO <SYMBOL>`
- `MARKETS`
- `COMPARE <ASSET A> VS <ASSET B>`

### News

- `NEWS <SYMBOL>`

### History and Charts

- `HISTORY <SYMBOL> <1W|1M|3M|6M|1Y>`
- `CHART <SYMBOL> <1W|1M|3M|6M|1Y>`

### Forecasting

- `FORECAST <SYMBOL>`
- `FORECAST <SYMBOL> <TIMEFRAME> <DAY|WEEK|MONTH>`
- `PREDICT <ASSET> <TIMEFRAME> <DAY|WEEK|MONTH>`

## Data Sources

The app currently uses free public data sources:

- `CoinGecko` for crypto quotes, crypto metadata, and crypto history
- `Stooq` for many quote lookups across equities, ETFs, forex, and commodities
- `Yahoo Finance chart/search endpoints` for price history, metadata, and yield data
- `Google News RSS` for finance news headlines

These are used through server-side API routes under `app/api`.

## Project Structure

```text
app/
  api/
    compare/
    history/
    info/
    markets/
    news/
    predict/
    quote/
  favicon.ico
  globals.css
  layout.tsx
  page.tsx

components/
  TerminalPriceChart.tsx

lib/
  finance/
    history.ts
    info.ts
    market-data.ts
    markets.ts
    news.ts
    predictions.ts
    symbol-resolver.ts
  terminal/
    parser.ts
    types.ts

public/
  icon.png
```

## Tech Stack

- `Next.js 16`
- `React 19`
- `TypeScript`
- `Tailwind CSS 4`

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Then open:

```text
http://localhost:3000
```

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Notes

- `FORECAST` and `PREDICT` are statistical projections based on historical prices, not investment advice.
- Some market endpoints are unofficial/free public sources and may change over time.
- The terminal is designed around a dark neon interface and command-first workflow.

## Future Ideas

- Persistent watchlists
- Price alerts
- Asset search/discovery command
- More advanced chart controls
- Macro overview commands
- Better symbol suggestions for typos
