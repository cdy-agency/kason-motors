import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  Clock3,
  Sparkles,
} from "lucide-react";
import { connection } from "next/server";

import Footer from "@/components/landingPage/Footer";
import Navbar from "@/components/landingPage/Navbar";
import PromotionFlyerGallery from "@/components/promotions/PromotionFlyerGallery";
import { getActivePromotions } from "@/lib/promotions-public";

export const metadata: Metadata = {
  title: "Current Promotions | Kason Motors",
  description:
    "Explore current offers and benefits available from Kason Motors in Rwanda.",
  openGraph: {
    title: "Current Promotions | Kason Motors",
    description:
      "Explore current offers and benefits available from Kason Motors in Rwanda.",
    type: "website",
  },
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-RW", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));

export default async function PromotionsPage() {
  await connection();
  const promotions = await getActivePromotions();
  const promotion = promotions?.[0];

  return (
    <main className="min-h-screen bg-bg text-font">
      <Navbar />

      <section className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-6 sm:pb-14 sm:pt-6 lg:px-8">
        {promotions === null ? (
          <div
            role="alert"
            className="border border-line/25 bg-gray-dark p-8 text-center"
          >
            <p className="text-lg font-semibold text-font">
              Promotions are temporarily unavailable.
            </p>
            <p className="mt-2 text-sm text-font/65">
              Please contact our team and we&apos;ll be happy to help.
            </p>
            <Link
              href="/contact"
              className="mt-5 inline-flex border border-primary/50 px-4 py-2 text-sm font-semibold text-primary-light transition hover:bg-primary/10"
            >
              Contact Kason Motors
            </Link>
          </div>
        ) : promotions.length === 0 ? (
          <div className="border border-dashed border-line/30 bg-gray-dark/60 px-6 py-14 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center border border-primary/20 bg-primary/10 text-primary-light">
              <Sparkles size={22} />
            </span>
            <h3 className="mt-4 text-lg font-semibold text-font">
              No current promotions
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-font/65">
              Check back soon for new offers from Kason Motors.
            </p>
          </div>
        ) : promotion ? (
          <article className="overflow-hidden border border-line/25 bg-gray-dark shadow-xl shadow-black/20">
            {promotion.image_urls.length > 0 ? (
              <div className="border-b border-line/20 bg-ink p-3 sm:p-5 lg:p-6">
                <PromotionFlyerGallery
                  title={promotion.title}
                  images={promotion.image_urls}
                  layout="grid"
                />
              </div>
            ) : null}

            <div className="p-5 sm:p-8 lg:p-10">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-font/55">
                <span className="inline-flex items-center gap-2 text-primary-light">
                  <CalendarDays size={14} />
                  {formatDate(promotion.start_date)} –{" "}
                  {formatDate(promotion.end_date)}
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-font sm:text-3xl lg:text-4xl">
                {promotion.title}
              </h1>
              {promotion.description ? (
                <p className="mt-4 max-w-4xl text-base leading-7 text-font/80 sm:text-lg sm:leading-8">
                  {promotion.description}
                </p>
              ) : null}

              <div
                className={`grid gap-8 ${
                  promotion.description ? "mt-7" : ""
                } border-t border-line/20 pt-7 md:grid-cols-2`}
              >
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-font/50">
                    Who can benefit
                  </h3>
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-font/85 sm:text-base">
                    {promotion.eligibility}
                  </p>
                </div>

                <div>
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-font/50">
                    <Sparkles size={16} className="text-primary-light" />
                    Promotion benefits
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {promotion.benefits.map((benefit, index) => (
                      <li
                        key={`${promotion.id}-${index}`}
                        className="flex items-start gap-3 text-sm leading-6 text-font/90 sm:text-base"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border border-primary/30 bg-primary/10 text-primary-light">
                          <Check size={12} strokeWidth={3} />
                        </span>
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line/20 pt-6">
                <p className="flex items-center gap-2 text-xs text-font/50">
                  <Clock3 size={14} />
                  Offer valid through {formatDate(promotion.end_date)}
                </p>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 border border-primary/50 bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-dark"
                >
                  Ask us about this offer
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </article>
        ) : null}
      </section>

      <Footer />
    </main>
  );
}
