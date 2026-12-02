# Roadmap — Property SEO & Discovery Engine

- [x] Readable permanent property links (/properties/<slug>) + redirects
- [x] Per-listing SEO title, description, alt text, JSON-LD (listing, offer, residence, breadcrumbs) with validation
- [x] Remove invented amenities fallback on property pages
- [x] Share panel: WhatsApp, Facebook, Telegram, X, Instagram/TikTok workflow, copy link, QR, UTM tags
- [x] Real, bot-filtered, de-duplicated view tracking
- [x] Popular / Trending / Newly listed / Most viewed / saved / shared homepage section
- [x] Internal links on property pages (breadcrumbs, same-area listings, location guide)
- [x] Sitemap: readable links, location pages with ≥5 listings, fix broken sitemap index
- [x] Admin SEO hub: Listing Health tab (completeness, duplicates, thin content, photos, top engagement)
- [ ] Google Search Console data (clicks, impressions, indexing) — blocked: needs a Search Console connection
- [ ] Resized WebP/AVIF photos — blocked: Supabase image resizing needs a paid Supabase plan
- [ ] Per-listing social preview images for WhatsApp/Facebook — blocked: needs server rendering (TanStack Start upgrade)

# Roadmap — Homepage redesign (ASTRA Signature)

- [x] Compact marketplace header (Beranda, Beli, Sewa, Properti Baru, Komersial, Insight, Pasang Iklan, language, Masuk/Daftar)
- [x] Photo hero with Indonesian copy + search (tabs, location autocomplete, type, price, bedrooms) wired to listings filters
- [x] Category shortcuts, Properti Pilihan (real records, DEMO labels), Lokasi Populer tiles, Pasang Iklan band, restrained footer
- [x] Demo inventory flag: DEMO label, noindex, no listing JSON-LD, excluded from sitemap
- [x] Indonesian homepage title/description
- [ ] Real (non-demo) listings — blocked: needs real inventory from owners/agents

# Roadmap — Genuine inventory & organic launch

- [x] Listing form saves correctly (removed missing fields, sale/rent only), full validation, ≥3 photos, private contact number, owner declaration
- [x] Server-side moderation: submissions always pending; owners can't self-approve, feature or un-demo; content edits on live listings return to review
- [x] Visitors only see approved + live listings; samples hidden unless the admin switch is on
- [x] Admin review: approve, request corrections, reject (notes saved), publish/unpublish, submitter contact, inventory counts, sample switch
- [x] Owner My Properties: review status + admin note, working edit page that resubmits corrections
- [x] SEO: unpublished/demo pages noindex without JSON-LD; sitemap, AI search and photo search only use approved real listings
- [ ] Owner sign-up emails — blocked: email service (Resend SMTP) not connected
- [ ] First real listing — blocked: needs a real owner/agent account with an approved listing role
- [ ] Confirm photo upload while signed in — blocked: no signed-in session available to test here

# Roadmap — Owner & agent onboarding

- [x] Safe role pipeline: sign-up never grants listing roles; applicants can't self-approve; approval grants owner/agent/developer role server-side; rejection revokes
- [x] Fix broken backend steps: new-account profile creation, profile edits, admin approval, admin view of agent applications
- [x] Onboarding page (role, contact, service area, bio; public vs private labels) wired to existing applications
- [x] Activation status card on Profile → Roles and on the dashboard; next steps to /post-property and My Properties with real counts
- [x] Admin applications screen: server-side approval only, required rejection note, full applicant details
- [x] Listing enquiry form saves real enquiries (live approved listings only); owners see their leads in My Properties; admins see all
- [x] Indonesian + English texts, tests, desktop/phone checks
- [ ] Owner sign-up emails — blocked: email service (Resend SMTP) not connected

# Roadmap — Enquiry & lead management

- [x] Lead inbox in My Properties: own leads only (database-enforced), filters, details, contact buttons, deep link from notifications
- [x] Statuses new → contacted → viewing scheduled → negotiation → won/lost; no return to "new"; history in the existing activity log
- [x] Private notes and next follow-up date; buyer details and linked listing locked server-side
- [x] Leads only from approved, live, non-sample listings; in-app notice to the lister (respects Messages setting)
- [x] Real lead counts (new, follow-ups due) on the activation card; admin read-only overview in Contacts
- [x] Indonesian + English texts, loading/empty/error states, tests
- [ ] Email alerts for new enquiries — blocked: sender domain notify.astravilla.com DNS verification timed out
- [ ] Signed-in click-through of the inbox — blocked: no signed-in session available here
- [ ] Email new enquiries to cs@astravilla.com — blocked: notify.astravilla.com sender DNS not verified
- [ ] Real owner end-to-end: sign up, admin approve, post listing, confirm live — blocked: confirmation email DNS + real listing details from owner

# Roadmap — Complete website verification (2026-11-30)
- [x] Audit crawl files, metadata, social previews, icons and 404 behavior
- [x] Repair consent and accurately describe hosting/analytics/data practices
- [x] Review secrets, RLS, forms, email and Google integrations
- [x] Check responsive layouts, navigation, accessibility and images
- [x] Measure real visitor performance and remove the reproduced first-visit reload
- [x] Run targeted tests, lint and preview checks; document external blockers

- [x] Read deep security result: 24 errors + 33 warnings; scanner coverage remains incomplete
- [ ] Complete security rescan and signed-in verification — blocked: external Supabase test-session access and incomplete scanner coverage
- [ ] Verify owner/admin/upload/enquiry journeys — blocked: no usable signed-in session and no genuine published inventory
- [ ] Confirm legal operator, retention, jurisdiction and provider agreements — blocked: owner/legal review required
- [ ] True HTTP 404 and per-route social crawler metadata — blocked: current hosting serves a static SPA shell
- [ ] Verify cross-origin property-sitemap discovery in Search Console — blocked: Google ownership/hosting access required
- [ ] Re-measure published performance — blocked: these changes are deliberately not published
- [ ] Review legacy private-key rows and media-bucket permissions — blocked: approved production cleanup/access decision required

# Roadmap — Shared dual-mood design refresh
- [x] Refresh the existing shared header, search actions and accessible phone menu
- [x] Refresh the shared footer, mobile collapse and verified contact links
- [x] Use system theme by default, persist visitor choice and synchronize theme controls
- [x] Verify themes, responsive pages, navigation and targeted checks without publishing

# Roadmap — Selected security fixes
- [x] Secure selected processing endpoints and private intelligence reads
- [x] Protect financial, verification and approval fields in existing tables
- [x] Validate selected property actions, payments, AI context and exports
- [x] Test safeguards and mark the 56 resolved selected findings fixed
- [ ] Remove public lockout-status disclosure — blocked: owner approval to change pre-sign-in lockout messaging
- [ ] Verify legitimate signed-in flows — blocked: no supported test session for this external Supabase project

# Roadmap — Homepage search panel
- [x] Refresh compact two-row search, location picker and grouped property types
- [x] Wire bedroom/bathroom, area and price ranges to existing listing queries
- [x] Verify reset/done, keyboard controls, both themes and three screen sizes; do not publish

# Roadmap — Palette and control elevation
- [x] Update shared light/dark palette and dependent marketplace/admin aliases
- [x] Apply soft theme-aware button elevation with hover, focus, pressed and disabled states
- [x] Verify key pages, search, theme persistence, desktop/mobile and available checks without publishing

# Roadmap — Theme consistency
- [x] Diagnose and remove the homepage header's forced dark palette
- [x] Verify shared navigation, search, menus, dialogs and public page surfaces in both modes on desktop and phone

# Roadmap — Frosted pop-ups
- [x] Apply one theme-aware frosted popup finish and matching header/footer surface tokens
- [x] Verify menus, search pop-ups and sign-in dialogs in both themes on desktop and phone

# Roadmap — Rental search
- [x] Add monthly/yearly duration, start/end date calculation and rental filters
- [x] Carry rental preferences into listing results using existing listing attributes
- [x] Test date rules and verify desktop/mobile searches without publishing

# Roadmap — Rental availability and owner confirmation
- [ ] Connect search dates to private booking-backed availability and preserve dates through booking requests
- [ ] Enable owner confirmation with server-side date calculation, access checks and overlap prevention
- [ ] Test date/availability rules and preview flows without publishing
- [ ] Verify a real renter-to-owner booking — blocked: no genuine approved rental inventory or supported signed-in test session
