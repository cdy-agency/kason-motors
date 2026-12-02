import { NextResponse } from "next/server";

import { getKigaliDate } from "@/lib/promotions";
import { getSupabaseServiceRoleClient } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error("CRON_SECRET is not configured.");
    return NextResponse.json(
      { message: "Scheduled promotion updates are not configured." },
      { status: 503 },
    );
  }
  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const today = getKigaliDate();

  try {
    const supabase = getSupabaseServiceRoleClient();
    const { data: ended, error: endError } = await supabase
      .from("promotions")
      .update({ status: "ended", updated_at: new Date().toISOString() })
      .in("status", ["scheduled", "active"])
      .lt("end_date", today)
      .select("id");

    if (endError) {
      console.error("Failed to end expired promotions", endError);
      return NextResponse.json(
        { message: "Failed to update expired promotions." },
        { status: 500 },
      );
    }

    const { data: started, error: startError } = await supabase
      .from("promotions")
      .update({ status: "active", updated_at: new Date().toISOString() })
      .eq("status", "scheduled")
      .lte("start_date", today)
      .gte("end_date", today)
      .select("id");

    if (startError) {
      console.error("Failed to start scheduled promotions", startError);
      return NextResponse.json(
        { message: "Failed to update scheduled promotions." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      date: today,
      ended: ended.length,
      started: started.length,
    });
  } catch (error) {
    console.error("Unexpected error updating promotion statuses", error);
    return NextResponse.json(
      { message: "Failed to update promotion statuses." },
      { status: 500 },
    );
  }
}
