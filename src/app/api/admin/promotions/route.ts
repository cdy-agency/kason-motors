import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUserFromRequest } from "@/lib/auth/session";
import {
  getPromotionStatus,
  promotionInputSchema,
} from "@/lib/promotions";
import { getSupabaseServiceRoleClient } from "@/lib/supabase-server";

const requireAdmin = async (request: NextRequest) => {
  const user = await getCurrentUserFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { message: "Authentication required." },
      { status: 401 },
    );
  }
  if (user.role !== "admin") {
    return NextResponse.json(
      { message: "Administrator access required." },
      { status: 403 },
    );
  }
  return null;
};

export async function GET(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const { data, error } = await getSupabaseServiceRoleClient()
      .from("promotions")
      .select("*")
      .order("start_date", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to load promotions", error);
      return NextResponse.json(
        { message: "Failed to load promotions." },
        { status: 500 },
      );
    }

    const promotions = data.map((promotion) => ({
      ...promotion,
      image_urls:
        promotion.image_urls.length > 0
          ? promotion.image_urls
          : promotion.image_url
            ? [promotion.image_url]
            : [],
    }));

    return NextResponse.json({ promotions });
  } catch (error) {
    console.error("Unexpected error loading promotions", error);
    return NextResponse.json(
      { message: "Failed to load promotions." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  const body: unknown = await request.json().catch(() => null);
  const parsed = promotionInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Enter valid promotion details.",
      },
      { status: 400 },
    );
  }

  try {
    const { data, error } = await getSupabaseServiceRoleClient()
      .from("promotions")
      .insert({
        ...parsed.data,
        image_url: parsed.data.image_urls[0] ?? null,
        status: getPromotionStatus(
          parsed.data.start_date,
          parsed.data.end_date,
        ),
      })
      .select("*")
      .single();

    if (error) {
      console.error("Failed to create promotion", error);
      return NextResponse.json(
        { message: "Failed to create promotion." },
        { status: 500 },
      );
    }

    return NextResponse.json({ promotion: data }, { status: 201 });
  } catch (error) {
    console.error("Unexpected error creating promotion", error);
    return NextResponse.json(
      { message: "Failed to create promotion." },
      { status: 500 },
    );
  }
}
