import { NextResponse } from "next/server";

import { getAssetHistory, isHistoryRange } from "@/lib/finance/history";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol")?.trim().toUpperCase();
  const range = searchParams.get("range")?.trim().toUpperCase();

  if (!symbol || !range || !isHistoryRange(range)) {
    return NextResponse.json(
      { error: 'Missing params. Use /api/history?symbol=AAPL&range=3M' },
      { status: 400 }
    );
  }

  try {
    return NextResponse.json(await getAssetHistory(symbol, range));
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : `Unable to fetch history for ${symbol}.`,
      },
      { status: 502 }
    );
  }
}
