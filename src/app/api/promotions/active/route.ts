import { NextResponse } from "next/server";

import { getActivePromotions } from "@/lib/promotions-public";

export async function GET() {
  try {
    const promotions = await getActivePromotions();
    if (promotions === null) {
      return NextResponse.json(
        { message: "Promotions are temporarily unavailable." },
        { status: 503 },
      );
    }

    return NextResponse.json({ promotion: promotions[0] ?? null });
  } catch (error) {
    console.error("Unexpected error loading active promotion", error);
    return NextResponse.json(
      { message: "Promotions are temporarily unavailable." },
      { status: 500 },
    );
  }
}
