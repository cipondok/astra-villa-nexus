import { SEOHead } from "@/components/SEOHead";
import { AnalyticsDisclosure } from "@/components/cookies/AnalyticsDisclosure";
import { Lock, Mail } from "lucide-react";

const sections = [
  { h: "1. Information You Provide", p: "Account registration uses your email and profile details. Listing applications include contact details, service area and a bio; listings include descriptions and photos. Enquiries include the name, email or phone and message you choose to provide. Support requests include the information you submit. Do not send identity documents through public enquiry or support forms." },
  { h: "2. How We Use Information", p: "We use this information to operate accounts, review listing applications and submissions, display approved listings, route enquiries to the assigned agent or owner, and answer support requests. Optional AI tools may send the input you provide to their configured AI provider; avoid including sensitive personal information." },
  { h: "3. Providers and Access", p: "Supabase processes accounts, records and uploaded files. Listing photos are public when published. Buyer contact details are shared with the listing’s assigned agent or owner and administrators, not shown publicly. Private follow-up notes belong to the lister’s lead workflow. Authentication session data is stored in your browser to keep you signed in. Google Fonts and external map/media services, when loaded, receive ordinary connection information such as your IP address." },
  { h: "4. Retention and Requests", p: "Contact cs@astravilla.com to request access, correction or deletion, or ask about retention of account and enquiry records. Specific business retention periods and the legal entity responsible for this site are awaiting owner confirmation; we do not claim a statutory retention schedule here." },
  { h: "5. Security", p: "The site uses HTTPS and database access controls for accounts, listing review and leads. No system is immune to risk. Some uploaded media buckets are publicly accessible; do not upload sensitive documents outside the designated private document workflow." },
  { h: "6. International Processing", p: "Hosting, account, storage and configured service providers may process data outside Indonesia. The owner must confirm provider agreements and applicable transfer requirements; this page does not claim independently verified legal safeguards." },
  { h: "7. Policy Updates", p: "Changes to this notice are posted here. Questions about your information can be sent to the support contact below." },
];

export default function Privacy() {
  return (
    <div className="reos min-h-screen">
      <SEOHead title="Privacy Policy" description="How ASTRA Villa Property collects, uses, and protects your personal data." />
      <section className="relative overflow-hidden border-b border-[var(--line)]">
        <div className="absolute inset-0" style={{ background: "var(--hotspot-bg)" }} />
        <div className="relative max-w-4xl mx-auto px-6 py-16 md:py-20 text-center">
          <Lock className="h-8 w-8 mx-auto mb-4 text-[var(--gold)]" />
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Privacy Policy</h1>
          <p className="mt-4 text-sm text-[var(--text-2)]">Last updated: 30 November 2026</p>
          <p className="mt-3 text-xs text-[var(--text-2)] max-w-2xl mx-auto">
            This page is maintained by ASTRA Villa Property to explain how we handle personal information. It describes our current practices and is not a certification.
          </p>
        </div>
      </section>
      <section className="max-w-3xl mx-auto px-6 py-14 space-y-8">
        <AnalyticsDisclosure />
        {sections.map((s) => (
          <article key={s.h}>
            <h2 className="text-lg font-semibold mb-2">{s.h}</h2>
            <p className="text-sm text-[var(--text-2)] leading-relaxed">{s.p}</p>
          </article>
        ))}
        <div className="reos-card p-5 flex items-start gap-3 mt-10">
          <Mail className="h-4 w-4 mt-0.5 text-[var(--gold)]" />
          <div className="text-sm">
            <div className="font-medium">Privacy requests</div>
            <a href="mailto:cs@astravilla.com" className="text-[var(--text)] underline">cs@astravilla.com</a>
          </div>
        </div>
      </section>
    </div>
  );
}
