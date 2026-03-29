import { NextResponse } from "next/server";

import { getAssetNews } from "@/lib/finance/news";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol")?.trim().toUpperCase();

  if (!symbol) {
    return NextResponse.json(
      { error: 'Missing symbol. Use /api/news?symbol=BTC' },
      { status: 400 }
    );
  }

  try {
    return NextResponse.json({
      symbol,
      items: await getAssetNews(symbol),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch live news right now." },
      { status: 502 }
    );
  }
}
