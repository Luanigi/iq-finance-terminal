import { NextResponse } from "next/server";

import { getAssetInfo } from "@/lib/finance/info";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol")?.trim().toUpperCase();

  if (!symbol) {
    return NextResponse.json(
      { error: 'Missing symbol. Use /api/info?symbol=AAPL' },
      { status: 400 }
    );
  }

  try {
    return NextResponse.json(await getAssetInfo(symbol));
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : `Unable to fetch info for ${symbol}.`,
      },
      { status: 502 }
    );
  }
}
