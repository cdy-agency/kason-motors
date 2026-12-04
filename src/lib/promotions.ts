import { z } from "zod";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Enter a valid date.");

export const promotionInputSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().max(1000).default(""),
    eligibility: z.string().trim().min(2).max(2000),
    benefits: z.array(z.string().trim().min(2).max(300)).min(1).max(10),
    start_date: dateSchema,
    end_date: dateSchema,
    image_urls: z
      .array(
        z
          .string()
          .url()
          .refine((value) => value.startsWith("https://res.cloudinary.com/"), {
            message: "Upload an image using the promotion image uploader.",
          }),
      )
      .max(10, "A promotion can have up to 10 flyers.")
      .default([]),
    image_url: z
      .string()
      .url()
      .refine((value) => value.startsWith("https://res.cloudinary.com/"), {
        message: "Upload an image using the promotion image uploader.",
      })
      .nullable()
      .optional(),
  })
  .refine((promotion) => promotion.end_date >= promotion.start_date, {
    message: "The end date must be on or after the start date.",
    path: ["end_date"],
  })
  .transform(({ image_url, image_urls, ...promotion }) => ({
    ...promotion,
    image_urls:
      image_urls.length > 0 ? image_urls : image_url ? [image_url] : [],
  }));

export type PromotionInput = z.infer<typeof promotionInputSchema>;
export type PromotionStatus = "scheduled" | "active" | "ended";

export type Promotion = PromotionInput & {
  id: string;
  status: PromotionStatus;
  created_at: string;
  updated_at: string;
};

export const getKigaliDate = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Kigali",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  return `${values.year}-${values.month}-${values.day}`;
};

export const getPromotionStatus = (
  startDate: string,
  endDate: string,
  today = getKigaliDate(),
): PromotionStatus => {
  if (today < startDate) return "scheduled";
  if (today > endDate) return "ended";
  return "active";
};
