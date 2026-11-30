import { Link } from 'react-router-dom';
/** Current published settings were checked on 2026-11-30: visits and clicks enabled; no custom Lovable events. */
export function AnalyticsDisclosure() {
  return <article className="space-y-3">
    <h2 className="text-lg font-semibold">Visitor analytics and hosting</h2>
    <p className="text-sm text-muted-foreground leading-relaxed">Lovable’s analytics uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify you. It records pages visited, where visitors came from, their country, browser, operating system and device type, time on page, page speed, errors and clicks. Detailed data is kept for 90 days and daily summaries for a year.</p>
    <p className="text-sm text-muted-foreground leading-relaxed">Where we ask first, we record clicks only after you accept. Elsewhere, we record them until you say no. If your browser sends a Global Privacy Control signal, we never record them. Your choice is saved in your browser for 6 months after you reject and 12 months after you accept.</p>
    <p className="text-sm text-muted-foreground leading-relaxed">We count basic visit statistics for every visitor, whatever you choose on our cookie banner: pages visited, time on page, page speed and errors. This uses no cookies and does not identify you.</p>
    <p className="text-sm text-muted-foreground leading-relaxed">Lovable collects this data for us. <a href="https://lovable.dev/privacy" className="underline" target="_blank" rel="noopener noreferrer">Lovable’s privacy policy</a> explains how it handles it.</p>
    <p className="text-sm text-muted-foreground leading-relaxed">Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
    <p className="text-sm text-muted-foreground leading-relaxed">You can revisit <Link to="/cookie-preferences" className="underline">Cookie settings</Link> at any time. Google Analytics is not currently configured; if configured, Google receives analytics events only when your analytics preference permits it. No advertising tag is currently configured.</p>
  </article>;
}
