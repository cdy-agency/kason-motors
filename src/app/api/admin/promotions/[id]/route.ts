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

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json(
      { message: "Invalid promotion ID." },
      { status: 400 },
    );
  }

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
      .update({
        ...parsed.data,
        image_url: parsed.data.image_urls[0] ?? null,
        status: getPromotionStatus(
          parsed.data.start_date,
          parsed.data.end_date,
        ),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Failed to update promotion", error);
      return NextResponse.json(
        { message: "Failed to update promotion." },
        { status: 500 },
      );
    }
    if (!data) {
      return NextResponse.json(
        { message: "Promotion not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ promotion: data });
  } catch (error) {
    console.error("Unexpected error updating promotion", error);
    return NextResponse.json(
      { message: "Failed to update promotion." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json(
      { message: "Invalid promotion ID." },
      { status: 400 },
    );
  }

  try {
    const { data, error } = await getSupabaseServiceRoleClient()
      .from("promotions")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Failed to delete promotion", error);
      return NextResponse.json(
        { message: "Failed to delete promotion." },
        { status: 500 },
      );
    }
    if (!data) {
      return NextResponse.json(
        { message: "Promotion not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unexpected error deleting promotion", error);
    return NextResponse.json(
      { message: "Failed to delete promotion." },
      { status: 500 },
    );
  }
}
