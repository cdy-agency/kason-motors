"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BadgePercent, ArrowRight, X } from "lucide-react";
import { usePathname } from "next/navigation";

import PromotionFlyerGallery from "@/components/promotions/PromotionFlyerGallery";
import type { Promotion } from "@/lib/promotions";

const SESSION_KEY = "kason-promotion-popup-shown";

export default function PromotionAnnouncementPopup() {
  const pathname = usePathname();
  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [visible, setVisible] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const requestedRef = useRef(false);

  useEffect(() => {
    if (
      requestedRef.current ||
      pathname === "/promotions" ||
      pathname.startsWith("/admin")
    ) {
      return;
    }

    try {
      if (window.sessionStorage.getItem(SESSION_KEY)) {
        requestedRef.current = true;
        return;
      }
    } catch (error) {
      console.error("Could not read promotion popup session state", error);
    }

    requestedRef.current = true;
    const loadActivePromotion = async () => {
      try {
        const response = await fetch("/api/promotions/active");
        if (!response.ok) return;

        const result: unknown = await response.json();
        if (!result || typeof result !== "object" || !("promotion" in result)) {
          throw new Error("The promotions service returned an invalid response.");
        }

        const activePromotion = result.promotion as Promotion | null;
        if (!activePromotion) return;

        setPromotion(activePromotion);
        setVisible(true);
        try {
          window.sessionStorage.setItem(SESSION_KEY, "true");
        } catch (error) {
          console.error("Could not save promotion popup session state", error);
        }
      } catch (error) {
        console.error("Failed to load the promotion announcement", error);
      }
    };

    void loadActivePromotion();
  }, [pathname]);

  useEffect(() => {
    if (!visible) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVisible(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [visible]);

  if (!visible || !promotion) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promotion-announcement-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setVisible(false);
      }}
    >
      <div className="relative max-h-[90vh] w-full max-w-md overflow-hidden border border-white/15 bg-gray-dark shadow-2xl shadow-black/50">
        <h2 id="promotion-announcement-title" className="sr-only">
          {promotion.title}
        </h2>
        <div className="flex items-center justify-between border-b border-line/20 px-4 py-3">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary-light">
            <BadgePercent size={15} />
            Special offer
          </p>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setVisible(false)}
            aria-label="Close promotion announcement"
            className="flex h-9 w-9 items-center justify-center border border-line/30 text-font/70 transition hover:border-primary-light hover:bg-primary hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {promotion.image_urls.length > 0 ? (
          <div className="bg-[#080a08]">
            <PromotionFlyerGallery
              title={promotion.title}
              images={promotion.image_urls}
              compact
            />
          </div>
        ) : (
          <div className="flex min-h-48 items-center justify-center border-b border-line/20 bg-ink px-6 text-center">
            <div>
              <BadgePercent size={30} className="mx-auto text-primary-light" />
              <p className="mt-3 text-xl font-bold text-font">
                {promotion.title}
              </p>
              {promotion.description ? (
                <p className="mt-2 text-sm leading-6 text-font/65">
                  {promotion.description}
                </p>
              ) : null}
            </div>
          </div>
        )}

        <div className="px-4 py-4 sm:px-5">
          <Link
            href="/promotions"
            onClick={() => setVisible(false)}
            className="inline-flex w-full items-center justify-center gap-2 border border-primary/50 bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary-dark"
          >
            Explore promotion
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
