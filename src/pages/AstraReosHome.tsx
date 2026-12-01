import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Home, Box, BarChart3, Settings, Scale, Coins, Store, LineChart } from "lucide-react";
import heroImg from "@/assets/home/sunset-villa.webp";
import heroSmall from "@/assets/home/sunset-villa-small.webp";
import { reosTokens } from "@/components/reos/ReosShell";
import { useTranslation } from "@/i18n/useTranslation";
import { HomeSearchPanel } from "@/components/home/market/HomeSearchPanel";
import { CategoryShortcuts } from "@/components/home/market/CategoryShortcuts";
import { FeaturedListingsSection } from "@/components/home/market/FeaturedListingsSection";
import { PopularLocations } from "@/components/home/market/PopularLocations";
import { ListingCtaBand } from "@/components/home/market/ListingCtaBand";

/* ============================================================
   ASTRA Villa — Homepage (ASTRA Signature marketplace)
   Photo-led, search-first. Header and footer are the shared
   ReosHeader / ReosFooter rendered in App.tsx; title and meta
   description come from <LocalizedHead /> (seo.home).
   ============================================================ */

const SERVICES = [
  { key: "luxury", to: "/luxury", icon: Home },
  { key: "tours", to: "/vr-tour", icon: Box },
  { key: "invest", to: "/investment", icon: BarChart3 },
  { key: "management", to: "/services", icon: Settings },
  { key: "legal", to: "/legal-services", icon: Scale },
  { key: "financing", to: "/kpr-calculator", icon: Coins },
  { key: "vendors", to: "/marketplace", icon: Store },
  { key: "intelligence", to: "/market-intelligence", icon: LineChart },
] as const;

export default function AstraReosHome() {
  const { t } = useTranslation();

  useEffect(() => {
    document.documentElement.setAttribute("data-reos-theme", "on");
    return () => document.documentElement.removeAttribute("data-reos-theme");
  }, []);

  return (
    <>
      <style>{reosTokens}</style>
      <div className="reos min-h-screen">
        {/* ===== HERO ===== */}
        <section aria-labelledby="home-hero-heading" className="relative isolate flex md:min-h-[calc(100svh-7rem)] flex-col justify-center">
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <img
              src={heroImg}
              srcSet={`${heroSmall} 768w, ${heroImg} 1600w`}
              sizes="100vw"
              alt={t("marketHome.hero.photoAlt", "Rumah modern dengan kolam renang dan taman tropis saat matahari terbenam")}
              width={1600}
              height={899}
              decoding="async"
              {...({ fetchpriority: "high" } as Record<string, string>)}
              className="h-full w-full object-cover object-[62%_center]"
            />
            <div className="absolute inset-0" style={{ background: "var(--photo-scrim)" }} />
            <div className="absolute inset-0 hidden md:block" style={{ background: "var(--photo-scrim-side)" }} />
          </div>

          <div className="mx-auto max-w-[1280px] w-full px-4 sm:px-6 pt-10 pb-10 sm:pt-14 md:pb-14 lg:pt-16 lg:pb-16">
            <div className="max-w-[760px]" style={{ color: "var(--on-photo)" }}>
              <p className="text-[11px] sm:text-[12px] font-semibold tracking-[0.24em]" style={{ color: "var(--on-photo)" }}>
                {t("marketHome.hero.eyebrow", "MARKETPLACE PROPERTI INDONESIA")}
              </p>
              <h1 id="home-hero-heading" className="mk-display mt-3 text-[34px] min-[390px]:text-[40px] sm:text-[54px] lg:text-[68px] leading-[1.04] tracking-[-0.01em] text-balance">
                {t("marketHome.hero.title", "Temukan Properti Impian Anda")}
              </h1>
              <p className="mt-4 max-w-[560px] text-[15px] sm:text-[17px] leading-[1.6]" style={{ color: "var(--on-photo-2)" }}>
                {t("marketHome.hero.subtitle", "Jelajahi rumah, villa, apartemen, tanah, dan properti komersial di seluruh Indonesia.")}
              </p>
            </div>

            <div className="mt-8 sm:mt-10">
              <h2 className="sr-only">{t("marketHome.search.label", "Cari properti")}</h2>
              <HomeSearchPanel />
            </div>

            <nav aria-label={t("marketHome.hero.services.label", "Jelajahi layanan ASTRA")} className="mt-8 sm:mt-10 rounded-2xl border border-primary/30 bg-[rgba(var(--photo-navy),0.55)] px-2 py-4 backdrop-blur-md sm:px-4 sm:py-5">
              <ul className="grid grid-cols-4 lg:grid-cols-8 gap-x-1.5 gap-y-5 sm:gap-x-4 lg:gap-x-3">
                {SERVICES.map(({ key, to, icon: Icon }) => (
                  <li key={key}>
                    <Link
                      to={to}
                      className="group flex h-full min-h-[44px] min-w-0 flex-col items-center gap-2 rounded-xl p-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-full border border-primary/60 bg-transparent transition-colors group-hover:border-primary group-hover:bg-card/40">
                        <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" aria-hidden="true" />
                      </span>
                      <span className="max-w-full text-[10px] min-[400px]:text-[11px] sm:text-[13px] font-semibold leading-snug" style={{ color: "var(--on-photo)" }}>
                        {t(`marketHome.hero.services.${key}`)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </section>

        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-10 sm:py-14 space-y-12 sm:space-y-16">
          <CategoryShortcuts />
          <FeaturedListingsSection />
          <PopularLocations />
          <ListingCtaBand />
        </div>
      </div>
    </>
  );
}
