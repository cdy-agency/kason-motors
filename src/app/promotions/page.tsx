import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BadgePercent, CalendarDays, Check, Clock3, Sparkles } from "lucide-react";
import { connection } from "next/server";

import Footer from "@/components/landingPage/Footer";
import Navbar from "@/components/landingPage/Navbar";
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

  return (
    <main className="min-h-screen bg-bg text-font">
      <Navbar />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5 border-b border-line/25 pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-light">
              Kason Motors offers
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-font sm:text-4xl">
              Current promotions
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-font/65 sm:text-base">
              Explore current offers and benefits available from Kason Motors.
            </p>
          </div>
          {promotions && promotions.length > 0 ? (
            <span className="border border-line/25 bg-gray-dark px-3 py-2 text-xs font-semibold text-font/70">
              {promotions.length}{" "}
              {promotions.length === 1 ? "offer" : "offers"}
            </span>
          ) : null}
        </div>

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
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {promotions.map((promotion) => (
              <article
                key={promotion.id}
                className="group border border-line/25 bg-gray-dark shadow-sm transition-colors hover:border-primary/40 hover:shadow-lg"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-font/55">
                        <span className="inline-flex items-center gap-1.5 text-primary-light">
                          <BadgePercent size={15} /> Special offer
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={14} />
                          {formatDate(promotion.start_date)} –{" "}
                          {formatDate(promotion.end_date)}
                        </span>
                      </div>
                      <h2 className="mt-3 text-xl font-bold leading-tight tracking-tight text-font sm:text-2xl">
                        {promotion.title}
                      </h2>
                      {promotion.description ? (
                        <p className="mt-2 text-sm leading-6 text-font/70">
                          {promotion.description}
                        </p>
                      ) : null}
                    </div>
                    {promotion.image_url ? (
                      <div className="relative aspect-square w-20 shrink-0 border border-line/25 bg-ink shadow-sm sm:w-28">
                        <Image
                          src={promotion.image_url}
                          alt={promotion.title}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 80px, 112px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-5 grid gap-5 border-t border-line/20 pt-5 sm:grid-cols-2">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-font/50">
                      <span>
                        Who can benefit
                        <span className="mt-2 block text-sm font-normal normal-case leading-6 tracking-normal text-font/80">
                          {promotion.eligibility}
                        </span>
                      </span>
                    </p>
                    <div>
                      <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-font/50">
                        <Sparkles size={15} className="text-primary-light" />
                        Promotion benefits
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {promotion.benefits.map((benefit, index) => (
                          <li
                            key={`${promotion.id}-${index}`}
                            className="flex items-start gap-2.5 text-sm leading-6 text-font/85"
                          >
                            <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center bg-primary/15 text-primary-light">
                              <Check size={11} strokeWidth={3} />
                            </span>
                            {benefit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="mt-5 flex items-center gap-2 border-t border-line/20 pt-4 text-xs text-font/45">
                    <Clock3 size={14} />
                    Offer valid through {formatDate(promotion.end_date)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}
