import { getSupabaseServiceRoleClient } from "@/lib/supabase-server";
import { getKigaliDate } from "@/lib/promotions";

export async function getActivePromotions() {
  const today = getKigaliDate();
  const { data, error } = await getSupabaseServiceRoleClient()
    .from("promotions")
    .select(
      "id, title, description, eligibility, benefits, start_date, end_date, image_url",
    )
    .lte("start_date", today)
    .gte("end_date", today)
    .order("start_date", { ascending: true });

  if (error) {
    console.error("Failed to load public promotions", error);
    return null;
  }

  return data ?? [];
}
