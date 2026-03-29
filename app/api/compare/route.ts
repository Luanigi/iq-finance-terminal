import { NextResponse } from "next/server";

import { compareAssets } from "@/lib/finance/market-data";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const left = searchParams.get("left")?.trim().toUpperCase();
  const right = searchParams.get("right")?.trim().toUpperCase();

  if (!left || !right) {
    return NextResponse.json(
      { error: 'Missing assets. Use /api/compare?left=GOLD&right=BTC' },
      { status: 400 }
    );
  }

  try {
    return NextResponse.json(await compareAssets(left, right));
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : `Unable to compare ${left} and ${right} right now.`,
      },
      { status: 502 }
    );
  }
}
