import { NextResponse } from "next/server";

import { getAssetQuote } from "@/lib/finance/market-data";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol")?.trim().toUpperCase();

  if (!symbol) {
    return NextResponse.json(
      { error: 'Missing symbol. Use /api/quote?symbol=AAPL' },
      { status: 400 }
    );
  }

  try {
    return NextResponse.json(await getAssetQuote(symbol));
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : `Unable to fetch live quote for ${symbol}.`,
      },
      { status: 502 }
    );
  }
}
