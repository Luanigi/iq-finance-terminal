import { NextResponse } from "next/server";

import { getMarketsOverview } from "@/lib/finance/markets";

export async function GET() {
  try {
    return NextResponse.json(await getMarketsOverview());
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to fetch market overview.",
      },
      { status: 502 }
    );
  }
}
