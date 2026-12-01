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
        <section aria-labelledby="home-hero-heading" className="relative isolate flex md:min-h-[calc(100svh-7rem)] flex-col justify-end">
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
            <div className="absolute inset-0 md:hidden bg-[rgba(var(--photo-navy),0.38)]" />
          </div>

          <div className="mx-auto max-w-[1280px] w-full px-4 sm:px-6 pt-10 pb-10 sm:pt-16 md:pb-12 lg:pt-20 lg:pb-14">
            <div className="max-w-[1080px] text-left" style={{ color: "var(--on-photo)" }}>
              <p className="text-[11px] sm:text-[13px] lg:text-[15px] font-semibold tracking-[0.28em]" style={{ color: "var(--on-photo)" }}>
                {t("marketHome.hero.eyebrow", "MARKETPLACE PROPERTI INDONESIA")}
              </p>
              <span aria-hidden="true" className="mt-3 block h-[3px] w-14 rounded-full bg-primary" />
              <h1 id="home-hero-heading" className="mt-4 font-sans font-bold text-[34px] min-[390px]:text-[38px] sm:text-[52px] lg:text-[60px] xl:text-[66px] leading-[1.05] tracking-[-0.02em] text-balance [text-shadow:0_2px_18px_rgba(0,0,0,0.35)]">
                {t("marketHome.hero.title", "Temukan Properti Impian Anda")}
              </h1>
              <p className="mt-4 max-w-[620px] text-[15px] sm:text-[18px] lg:text-[20px] leading-[1.55]" style={{ color: "var(--on-photo-2)" }}>
                {t("marketHome.hero.subtitle", "Jelajahi rumah, villa, apartemen, tanah, dan properti komersial di seluruh Indonesia.")}
              </p>
            </div>

            <div className="mt-8 sm:mt-10">
              <h2 className="sr-only">{t("marketHome.search.label", "Cari properti")}</h2>
              <HomeSearchPanel />
            </div>

            <nav aria-label={t("marketHome.hero.services.label", "Jelajahi layanan ASTRA")} className="mt-8 sm:mt-10">
              <ul className="grid grid-cols-4 lg:grid-cols-8 gap-x-2 gap-y-6 sm:gap-x-4">
                {SERVICES.map(({ key, to, icon: Icon }) => (
                  <li key={key} className="min-w-0">
                    <Link
                      to={to}
                      className="group flex h-full min-h-[44px] min-w-0 flex-col items-center gap-2.5 rounded-xl p-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="flex h-14 w-14 sm:h-16 sm:w-[72px] shrink-0 items-center justify-center rounded-2xl border border-[rgba(245,243,238,0.16)] bg-[rgba(var(--photo-navy),0.72)] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.6)] backdrop-blur-md transition-colors group-hover:border-primary/70">
                        <Icon className="h-6 w-6 sm:h-7 sm:w-7 text-primary" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span className="max-w-full text-[11px] min-[400px]:text-[12px] sm:text-[14px] font-semibold leading-tight text-balance [text-shadow:0_1px_8px_rgba(0,0,0,0.55)]" style={{ color: "var(--on-photo)" }}>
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
