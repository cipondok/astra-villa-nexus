import { SEOHead } from "@/components/SEOHead";
import { AnalyticsDisclosure } from "@/components/cookies/AnalyticsDisclosure";
import { Link } from "react-router-dom";
import { Cookie, Mail } from "lucide-react";

const categories = [
  { h: "Essential storage", p: "The hosting cookie keeps pages on the same site version. Account sessions use browser storage to keep you signed in. These functions are not blocked by optional tracking preferences." },
  { h: "Preferences", p: "Browser local storage remembers language, currency, theme and your per-purpose tracking choices. You can change your choices in Cookie settings." },
];

export default function Cookies() {
  return (
    <div className="reos min-h-screen">
      <SEOHead title="Cookie Policy" description="How ASTRA Villa Property uses cookies and similar technologies." />
      <section className="relative overflow-hidden border-b border-[var(--line)]">
        <div className="absolute inset-0" style={{ background: "var(--hotspot-bg)" }} />
        <div className="relative max-w-4xl mx-auto px-6 py-16 md:py-20 text-center">
          <Cookie className="h-8 w-8 mx-auto mb-4 text-[var(--gold)]" />
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Cookie Policy</h1>
          <p className="mt-4 text-sm text-[var(--text-2)]">Last updated: 30 November 2026</p>
          <p className="mt-3 text-xs text-[var(--text-2)] max-w-2xl mx-auto">
            This page is maintained by ASTRA Villa Property and explains how cookies and similar technologies are used on the Platform.
          </p>
        </div>
      </section>
      <section className="max-w-3xl mx-auto px-6 py-14 space-y-6">
        <p className="text-sm text-[var(--text-2)] leading-relaxed">
          Cookies are small text files stored on your device that help the Platform remember information about your visit. Some preferences use browser local storage rather than cookies.
        </p>
        <div className="grid sm:grid-cols-2 gap-4 mt-6">
          {categories.map((c) => (
            <div key={c.h} className="reos-card p-5">
              <h2 className="font-medium text-[15px] mb-2">{c.h}</h2>
              <p className="text-xs text-[var(--text-2)] leading-relaxed">{c.p}</p>
            </div>
          ))}
        </div>
        <AnalyticsDisclosure />
        <article className="mt-8">
          <h2 className="text-lg font-semibold mb-2">Managing your preferences</h2>
          <p className="text-sm text-[var(--text-2)] leading-relaxed">
            Change optional tracking choices at any time in <Link to="/cookie-preferences" className="underline">Cookie settings</Link>. Ignoring the banner does not grant consent in regions where we ask first. Essential hosting and account functionality remains available.
          </p>
        </article>
        <div className="reos-card p-5 flex items-start gap-3 mt-6">
          <Mail className="h-4 w-4 mt-0.5 text-[var(--gold)]" />
          <div className="text-sm">
            <div className="font-medium">Questions about cookies</div>
            <a href="mailto:cs@astravilla.com" className="text-[var(--text)] underline">cs@astravilla.com</a>
          </div>
        </div>
      </section>
    </div>
  );
}
