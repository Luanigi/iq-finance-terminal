import { NextResponse } from "next/server";

import { predictAssetPrice } from "@/lib/finance/predictions";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol")?.trim().toUpperCase();
  const horizon = Number(searchParams.get("days"));

  if (!symbol || Number.isNaN(horizon) || horizon <= 0) {
    return NextResponse.json(
      { error: 'Missing params. Use /api/predict?symbol=BTC&days=100' },
      { status: 400 }
    );
  }

  try {
    return NextResponse.json(await predictAssetPrice(symbol, horizon));
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : `Unable to calculate prediction for ${symbol}.`,
      },
      { status: 502 }
    );
  }
}
