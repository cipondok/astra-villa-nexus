import { ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  Search, Bell, Globe, Heart, Sparkles, ChevronDown, ChevronRight,
  LayoutDashboard, Building2, TrendingUp, Banknote, Scale, Wrench,
  Store, Cpu, MoreHorizontal, Eye, BookmarkPlus, Wallet, MessageSquare,
  ArrowLeftRight, Calendar, FileText, LifeBuoy, Shield, BarChart3,
  Sliders, CheckCircle2, Sun, Moon, Menu, LogOut, User, X, Home, Plus,
  Brain, PiggyBank, ShoppingCart, KeyRound, Tag, UsersRound, Briefcase,
  Mail, Phone, Newspaper, BookOpen, ScrollText, Lock, Cookie, Gavel, HelpCircle,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/components/ThemeProvider";
import { ReosAuthModal } from "@/components/auth/ReosAuthModal";
import { useBrandingLogo } from "@/hooks/useBrandingLogo";
import { useUserRoles } from "@/hooks/useUserRoles";
import { canManageProperties, isManagementPath } from "@/lib/managementRoles";
import { resolveDashboardPath } from "@/lib/dashboardRoute";
import { useNotifications } from "@/contexts/NotificationContext";
import { useFavorites } from "@/hooks/useFavorites";
import { useTranslation } from "@/i18n/useTranslation";
import { formatDistanceToNow } from "date-fns";
import astraEmblem from "@/assets/brand/astra-emblem.webp.asset.json";

/** The ASTRA Villa gold "A" emblem supplied by the owner (Branding → logo), used when no override is saved. */
export const ASTRA_EMBLEM_URL = astraEmblem.url;

/** Typographic lockup next to the emblem: "ASTRA Villa" with a ruled "PROPERTY" line, as in the brand reference. */
function BrandWordmark({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="block leading-none">
      <span className={`block whitespace-nowrap font-bold tracking-[-0.01em] ${size === "lg" ? "text-[22px]" : "text-[17px] min-[360px]:text-[18px] sm:text-[21px]"}`}>ASTRA Villa</span>
      <span className="mt-1 flex items-center gap-1.5 text-[10px] font-medium tracking-[0.34em] opacity-80" aria-hidden="true">
        <span className="h-px w-3 bg-current" />PROPERTY<span className="h-px w-3 bg-current" />
      </span>
    </span>
  );
}



/* ============================================================
   ReosShell — Shared ASTRA marketplace navigation and footer
   Provides theme tokens, sticky header, and footer used across
   the marketing surfaces (home, properties, etc.)
   ============================================================ */

/** Fired by the phone bottom bar ("Ecosystem") to open the sections menu. */
export const REOS_OPEN_MENU_EVENT = "reos:open-menu";

export const reosTokens = `
  .reos {
    /* ASTRA Villa REOS — Matte charcoal + satin champagne gold (approved emblem palette) */
    --bg: hsl(var(--background));            /* primary background — charcoal gray */
    --header: hsl(var(--surface-header));        /* header / sidebar */
    --bg-2: hsl(var(--secondary));          /* secondary / section */
    --surface: hsl(var(--card));       /* card surface */
    --surface-2: hsl(var(--popover));     /* elevated / popover */
    --inset: hsl(var(--surface-inset));         /* inset fields */
    --line: hsl(var(--border));          /* dividers */
    --line-strong: var(--line-gold-strong);   /* selected / hover border */
    --gold: hsl(var(--primary));          /* primary champagne */
    --gold-2: hsl(var(--primary-strong));        /* gold text */
    --gold-hover: hsl(var(--primary-hover));    /* secondary muted gold */
    --gold-soft: var(--tint-gold);
    --text: hsl(var(--foreground));
    --text-2: hsl(var(--muted-foreground));
    --text-3: hsl(var(--muted-foreground));
    --success: hsl(var(--intel-success));
    --danger: hsl(var(--intel-danger));
    --gold-fg: hsl(var(--primary-foreground));
    --promo-gradient: hsl(var(--secondary));
    --promo-gradient-diag: hsl(var(--secondary));
    --hotspot-bg: hsl(var(--card));
    --hero-overlay: linear-gradient(110deg, rgba(43,48,54,0.92) 0%, rgba(43,48,54,0.6) 55%, transparent 100%);
    --hero-overlay-mobile: linear-gradient(180deg, transparent 72%, var(--bg) 100%), linear-gradient(90deg, rgba(43,48,54,0.95) 0%, rgba(43,48,54,0.80) 48%, rgba(43,48,54,0.30) 100%);
    --scrim: rgba(31,35,40,0.72);
    --hero-text: #F5F3EE;
    --hero-text-2: #B8B3A8;
    color: var(--text);
    background: var(--bg);
    font-family: 'Inter', 'SF Pro Display', system-ui, sans-serif;
    letter-spacing: 0;
  }
  html:not(.dark) .reos {
    /* ASTRA Villa REOS — Warm pearl + muted champagne gold */
    --bg: hsl(var(--background));
    --bg-2: hsl(var(--secondary));
    --surface: hsl(var(--card));
    --surface-2: hsl(var(--popover));
    --inset: hsl(var(--surface-inset));
    --header: hsl(var(--surface-header));
    --line: hsl(var(--border));
    --line-strong: var(--line-gold-strong);
    --gold: hsl(var(--primary));
    --gold-2: hsl(var(--primary-strong));        /* deeper champagne for text on pearl (AA) */
    --gold-hover: hsl(var(--primary-hover));
    --gold-soft: var(--tint-gold);
    --text: hsl(var(--foreground));
    --text-2: hsl(var(--muted-foreground));
    --text-3: hsl(var(--muted-foreground));
    --success: hsl(var(--intel-success));
    --danger: hsl(var(--intel-danger));
    --gold-fg: hsl(var(--primary-foreground));
    --promo-gradient: hsl(var(--secondary));
    --promo-gradient-diag: hsl(var(--secondary));
    --hotspot-bg: hsl(var(--card));
    --hero-overlay: linear-gradient(110deg, rgba(245,243,238,0.92) 0%, rgba(245,243,238,0.55) 55%, rgba(245,243,238,0.15) 100%);
    --hero-overlay-mobile: linear-gradient(180deg, transparent 72%, var(--bg) 100%), linear-gradient(90deg, rgba(245,243,238,0.96) 0%, rgba(245,243,238,0.84) 48%, rgba(245,243,238,0.35) 100%);
    --scrim: rgba(23,22,20,0.45);
    --hero-text: #171614;
    --hero-text-2: #5F5A52;
  }
  /* Photo overlays use a deep architectural navy in both themes so text on photos keeps its contrast. */
  .reos {
    --photo-navy: 18,28,46;   /* #121C2E deep navy (overlay only, never a page background) */
    --photo-scrim: linear-gradient(180deg, rgba(var(--photo-navy),0.78) 0%, rgba(var(--photo-navy),0.30) 30%, rgba(var(--photo-navy),0.18) 55%, rgba(var(--photo-navy),0.80) 100%);
    --photo-scrim-side: linear-gradient(90deg, rgba(var(--photo-navy),0.72) 0%, rgba(var(--photo-navy),0.38) 45%, rgba(var(--photo-navy),0) 75%);
    --tile-scrim: linear-gradient(180deg, rgba(var(--photo-navy),0) 40%, rgba(var(--photo-navy),0.84) 100%);
    --on-photo: #F5F3EE;
    --on-photo-2: rgba(245,243,238,0.84);
    --font-display: 'Playfair Display', Georgia, 'Times New Roman', serif;
  }
  .reos .mk-display { font-family: var(--font-display); font-weight: 600; letter-spacing: 0; }
  .reos .mk-label { display:block; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:0.14em; color: var(--text-2); margin-bottom: 6px; }
  .reos .mk-field { width:100%; height:48px; border-radius:12px; background: var(--inset); border:1px solid var(--line); color: var(--text); font-size:15px; padding-left:12px; padding-right:12px; outline:none; transition: border-color 160ms ease; }
  .reos .mk-field.mk-has-icon { padding-left: 38px; padding-right: 44px; }
  .reos .mk-field::placeholder { color: var(--text-3); }
  .reos .mk-field:hover { border-color: var(--line-gold); }
  .reos .mk-field:focus-visible { border-color: var(--gold); box-shadow: 0 0 0 3px var(--gold-soft); }
  .reos .mk-select { appearance:none; padding-right:36px; background-image: linear-gradient(45deg, transparent 50%, var(--text-2) 50%), linear-gradient(135deg, var(--text-2) 50%, transparent 50%); background-position: calc(100% - 18px) 50%, calc(100% - 13px) 50%; background-size: 5px 5px, 5px 5px; background-repeat: no-repeat; }
  .reos .mk-select option { background: var(--surface-2); color: var(--text); }
  .reos .mk-focus:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
  .reos *::selection { background: var(--gold); color: var(--gold-fg); }
  .reos-card { background: var(--surface); border: 1px solid var(--line-gold); border-radius: 16px; }
  .reos-card-2 { background: var(--surface-2); border: 1px solid var(--line); border-radius: 12px; }
  .reos-gold { color: var(--gold-2); }
  .reos-cta { background: var(--gold); color: var(--gold-fg); font-weight: 600; border: 1px solid var(--gold); transition: background-color 180ms ease, border-color 180ms ease; }
  .reos-cta:hover { background: var(--gold-hover); border-color: var(--gold-hover); }
  .reos-outline { border: 1px solid var(--line-strong); }
  .reos-chip { border: 1px solid var(--line); color: var(--text-2); }
  .reos-chip:hover { border-color: var(--line-strong); color: var(--text); }
  .reos-tab-active { color: var(--gold-2); }
  .reos-tab-active::after { content:''; position:absolute; left:50%; bottom:-10px; transform:translateX(-50%); width: 28px; height: 2px; background: var(--gold); border-radius: 2px; }
  .reos-divider { background-image: linear-gradient(90deg, transparent, var(--line-gold), transparent); height: 1px; }
  .reos-shadow { box-shadow: var(--shadow-popover); }
  .reos-scrollbar::-webkit-scrollbar{width:6px;height:6px}
  .reos-scrollbar::-webkit-scrollbar-thumb{background:var(--line-strong);border-radius:3px}
  .reos-no-scrollbar{scrollbar-width:none;-ms-overflow-style:none}
  .reos-no-scrollbar::-webkit-scrollbar{display:none}
  /* Enlarges the tap area to at least 44x44 without changing the visual size. Element must be positioned. */
  /* Phone layout (<768px): flat sections that sit directly on the page, and a full-bleed hero. */
  @media (max-width: 767px) {
    .reos-m-flat{background:transparent;border-color:transparent;border-radius:0;padding:0;box-shadow:none}
    .reos-m-bleed{margin-left:-1rem;margin-right:-1rem;border-radius:0;border:0;box-shadow:none;background:var(--bg)}
  }
  .reos-hit::after{content:"";position:absolute;left:50%;top:50%;width:max(100%,44px);height:max(100%,44px);transform:translate(-50%,-50%)}
`;

const topTabs = [
  { icon: Home, tKey: "shell.tabs.home", to: "/" },
  { icon: Building2, tKey: "shell.tabs.properties", to: "/properties" },
  { icon: TrendingUp, tKey: "shell.tabs.investment", to: "/investment" },
  { icon: Banknote, tKey: "shell.tabs.finance", to: "/wallet" },
  { icon: Scale, tKey: "shell.tabs.legal", to: "/legal-services" },
  
  { icon: Store, tKey: "shell.tabs.vendors", to: "/services" },
  { icon: Cpu, tKey: "shell.tabs.aiCenter", to: "/ai-search" },
  { icon: MoreHorizontal, tKey: "shell.tabs.more", to: "/search" },
];

/** Marketplace navigation (primary row of the header and top of the phone menu). */
const marketNav = [
  { key: "home", fallback: "Beranda", to: "/" },
  { key: "buy", fallback: "Beli", to: "/dijual" },
  { key: "rent", fallback: "Sewa", to: "/disewa" },
  { key: "newProjects", fallback: "Properti Baru", to: "/new-projects" },
  { key: "commercial", fallback: "Komersial", to: "/properties?type=commercial" },
  { key: "insight", fallback: "Insight", to: "/blog" },
];

const sideNav = [
  { icon: Eye, tKey: "shell.side.overview", to: "/" },
  { icon: BarChart3, tKey: "shell.side.marketIntelligence", to: "/market-heatmap" },
  { icon: BookmarkPlus, tKey: "shell.side.watchlist", to: "/favorites" },
  { icon: Wallet, tKey: "shell.side.portfolio", to: "/investment-performance" },
  { icon: MessageSquare, tKey: "shell.side.messages", to: "/messages", badge: 12 as number | undefined },
  { icon: ArrowLeftRight, tKey: "shell.side.transactions", to: "/wallet" },
  { icon: Calendar, tKey: "shell.side.calendar", to: "/profile" },
  { icon: FileText, tKey: "shell.side.documents", to: "/documents" },
  { icon: LifeBuoy, tKey: "shell.side.support", to: "/support" },
  { icon: Bell, tKey: "shell.notifications", to: "/notifications" },
];



export function ReosHeader() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { user, profile, signOut } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { t } = useTranslation();
  const isHome = pathname === "/";
  const isMarketActive = (to: string) => {
    const [p, q] = to.split("?");
    if (p === "/") return isHome;
    return pathname === p && (!q || search.replace(/^\?/, "") === q);
  };
  const { theme, toggleTheme } = useTheme();
  const { logoUrl: headerLogo } = useBrandingLogo("headerLogo", ASTRA_EMBLEM_URL);
  const { data: userRoles = [] } = useUserRoles();
  const dashboardPath = resolveDashboardPath(userRoles);
  const canManage = canManageProperties(userRoles);
  const isManagementActive = isManagementPath(pathname);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);

  const getMenuItems = () =>
    Array.from(
      profileMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    );

  const handleProfileMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = getMenuItems();
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(index + 1 + items.length) % items.length].focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(index - 1 + items.length) % items.length].focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0].focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items[items.length - 1].focus();
    } else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      setProfileOpen(false);
      profileTriggerRef.current?.focus();
    }
  };


  const [aiQuery, setAiQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authInitial, setAuthInitial] = useState<"login" | "register">("login");
  const [savedOpen, setSavedOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const savedRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (langRef.current && !langRef.current.contains(t)) setLangOpen(false);
      if (notifRef.current && !notifRef.current.contains(t)) setNotifOpen(false);
      if (savedRef.current && !savedRef.current.contains(t)) setSavedOpen(false);
      if (profileRef.current && !profileRef.current.contains(t)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Mobile drawer: close on navigation, close on Escape, lock page scroll while open.
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { setMobileMenuOpen(false); }, [pathname]);
  useEffect(() => {
    const open = () => setMobileMenuOpen(true);
    window.addEventListener(REOS_OPEN_MENU_EVENT, open);
    return () => window.removeEventListener(REOS_OPEN_MENU_EVENT, open);
  }, []);


  useEffect(() => {
    // Separate entry/exit points prevent header resizing from flickering near the top.
    const onScroll = () => setScrolled(previous => previous ? window.scrollY > 16 : window.scrollY > 96);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const runSearch = () => {
    if (!aiQuery.trim()) return navigate("/search");
    navigate(`/search?q=${encodeURIComponent(aiQuery)}`);
  };

  const languages: { code: typeof language; label: string; native: string }[] = [
    { code: "en", label: "EN", native: "English" },
    { code: "id", label: "ID", native: "Bahasa Indonesia" },
    { code: "zh", label: "ZH", native: "中文" },
    { code: "ja", label: "JA", native: "日本語" },
    { code: "ko", label: "KO", native: "한국어" },
    { code: "ru", label: "RU", native: "Русский" },
  ];

  // Real, user-scoped notifications. Guests get an empty list and see a login CTA.
  const {
    notifications: userNotifications,
    unreadCount: notifUnread,
    markAsRead,
  } = useNotifications();
  const notifications = user ? userNotifications : [];
  const unreadCount = user ? notifUnread : 0;

  // Real, user-scoped saved properties.
  const { favorites } = useFavorites();
  const savedCount = user ? favorites.size : 0;
  const savedItems = user
    ? Array.from(favorites).slice(0, 5).map((id) => ({ id, propertyId: id }))
    : [];


  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <>
      <header
        data-compact={scrolled ? "true" : "false"}
        className={`reos-shell-header sticky top-0 z-40 bg-[var(--header)] text-[var(--text)] border-b border-[var(--line)] transition-shadow duration-300 ${scrolled ? "shadow-[var(--shadow-soft)]" : "shadow-[var(--shadow-lift)]"}`}
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        <div
          className="mx-auto max-w-[1280px] px-3 sm:px-6 h-full flex items-center gap-2 sm:gap-4 lg:gap-6"
          style={{ paddingLeft: "max(0.75rem, env(safe-area-inset-left, 0px))", paddingRight: "max(0.75rem, env(safe-area-inset-right, 0px))" }}
        >
          <Button ref={mobileMenuTriggerRef} variant="ghost" size="icon"
            type="button" onClick={() => setMobileMenuOpen(true)}
            aria-label={t("shell.openMenu")} aria-haspopup="dialog"
            aria-expanded={mobileMenuOpen} aria-controls="reos-mobile-drawer"
            className={`${scrolled ? "inline-flex" : "md:hidden"} order-last shrink-0 rounded-lg border border-border hover:bg-muted`}>
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>

          <Link to="/" aria-label="ASTRA Villa home" className="flex items-center gap-2 min-[360px]:gap-2.5 shrink-0 min-h-11 min-w-11">
            <img src={headerLogo} alt="" aria-hidden="true" width={56} height={40} decoding="async" className={`w-auto max-w-[64px] shrink-0 object-contain transition-[height] duration-200 motion-reduce:transition-none ${scrolled ? "h-7 sm:h-8" : "h-9 sm:h-11"}`} />
            <BrandWordmark />
          </Link>

          <form role="search" aria-label={t("marketHome.search.label", "Cari properti")}
            onSubmit={e => { e.preventDefault(); runSearch(); }}
            className="hidden xl:flex flex-1 max-w-md items-center rounded-lg border border-border bg-muted/40">
            <Input value={aiQuery} onChange={e => setAiQuery(e.target.value)}
              aria-label={t("marketHome.search.label", "Cari properti")}
              placeholder={t("marketHome.search.label", "Cari properti")}
              className="h-11 min-w-0 border-0 bg-transparent shadow-none focus-visible:ring-1" />
            <Button type="submit" variant="ghost" size="icon" aria-label={t("nav.search", "Cari")} className="shrink-0">
              <Search aria-hidden="true" />
            </Button>
          </form>


          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-auto">
            {/* Compact screens keep search, theme and menu immediately available. */}
            <Link to="/search" aria-label="Search" className="xl:hidden h-11 w-11 rounded-lg flex items-center justify-center hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
              <Search className="h-[18px] w-[18px] text-[var(--text)]" aria-hidden="true" />
            </Link>
            <Button asChild className="hidden md:inline-flex reos-cta px-3 lg:px-4">
              <Link to="/add-property"><Plus aria-hidden="true" />{t("marketHome.nav.postListing", "Pasang Iklan")}</Link>
            </Button>
            <div className="hidden sm:block" ref={langRef}>
              <DropdownMenu open={langOpen} onOpenChange={setLangOpen}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="px-2" aria-label={t("shell.language")}>
                    <Globe aria-hidden="true" />{language.toUpperCase()}<ChevronDown className="size-3" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 bg-popover text-popover-foreground">
                  {languages.map(l => <DropdownMenuItem key={l.code} onSelect={() => setLanguage(l.code)} className="min-h-11 justify-between">
                    <span>{l.native}</span>{language === l.code && <CheckCircle2 className="size-4" aria-hidden="true" />}
                  </DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <Button variant="ghost"
              type="button"
              onClick={toggleTheme}
              aria-label={t(theme === "dark" ? "shell.switchLight" : "shell.switchDark")}
              title={t(theme === "dark" ? "shell.switchLight" : "shell.switchDark")}
              className="mk-focus flex h-11 w-11 rounded-lg border border-border sm:border-transparent hover:bg-muted items-center justify-center"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-[var(--text-2)]" /> : <Moon className="h-4 w-4 text-[var(--text-2)]" />}
            </Button>

            {user && (
              <div className="relative hidden sm:block" ref={notifRef}>
                <Button variant="ghost"
                  type="button"
                  onClick={() => { setNotifOpen(o => !o); setLangOpen(false); setProfileOpen(false); }}
                  aria-label={t("shell.notifications")}
                  aria-haspopup="menu"
                  aria-expanded={notifOpen}
                  className="h-11 w-11 rounded-full sm:rounded-lg border border-[var(--line)] sm:border-transparent bg-[var(--surface)]/60 sm:bg-transparent lg:h-9 lg:w-9 hover:bg-[var(--surface)] flex items-center justify-center relative"
                >
                  <Bell className="h-[18px] w-[18px] sm:h-4 sm:w-4 text-[var(--text)] sm:text-[var(--text-2)]" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 sm:top-1.5 sm:right-1.5 h-4 min-w-[16px] px-1 rounded-full bg-[var(--gold)] text-[10px] text-[var(--gold-fg)] font-bold flex items-center justify-center">{unreadCount}</span>
                  )}
                </Button>
                {notifOpen && (
                  <div role="menu" className="fixed left-3 right-3 top-[calc(var(--reos-header-h)+env(safe-area-inset-top,0px)+8px)] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[340px] reos-card p-0 z-50 shadow-[var(--shadow-popover)] overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--line)]">
                      <div className="text-[12.5px] font-semibold text-[var(--text)]">{t("shell.notifications")}</div>
                      <span className="text-[10px] uppercase tracking-[0.18em] reos-gold">{unreadCount} {t("shell.newSuffix")}</span>
                    </div>
                    <div className="max-h-[340px] overflow-y-auto reos-scrollbar">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-[12px] text-[var(--text-3)]">
                          {t("shell.noNotifications")}
                        </div>
                      ) : (
                        notifications.slice(0, 8).map((n) => {
                          const to = n.propertyId ? `/property/${n.propertyId}` : "/notifications";
                          const time = (() => {
                            try { return formatDistanceToNow(n.timestamp, { addSuffix: false }); } catch { return ""; }
                          })();
                          return (
                            <Button variant="ghost"
                              key={n.id}
                              type="button"
                              onClick={() => { markAsRead(n.id); setNotifOpen(false); navigate(to); }}
                              className="w-full text-left px-4 py-3 flex gap-3 items-start hover:bg-[var(--surface-2)] border-b border-[var(--line)] last:border-b-0 transition-colors"
                            >
                              <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${!n.read ? "bg-[var(--gold)]" : "bg-[var(--text-3)]/40"}`} />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="text-[12.5px] font-medium text-[var(--text)] truncate">{n.title}</div>
                                  <div className="text-[10px] text-[var(--text-3)] shrink-0">{time}</div>
                                </div>
                                <div className="text-[11.5px] text-[var(--text-2)] mt-0.5 line-clamp-2">{n.message}</div>
                              </div>
                            </Button>
                          );
                        })
                      )}
                    </div>
                    <Button variant="ghost"
                      type="button"
                      onClick={() => { setNotifOpen(false); navigate("/notifications"); }}
                      className="w-full text-[12px] text-center py-3 reos-gold hover:bg-[var(--surface-2)] border-t border-[var(--line)]"
                    >
                      {t("shell.viewAllNotifications")}
                    </Button>
                  </div>
                )}
              </div>
            )}
            {user && (
              <div className="relative hidden sm:block" ref={savedRef}>
                <Button variant="ghost"
                  type="button"
                  onClick={() => { setSavedOpen(o => !o); setLangOpen(false); setNotifOpen(false); setProfileOpen(false); }}
                  aria-label={t("shell.saved")}
                  aria-haspopup="menu"
                  aria-expanded={savedOpen}
                  className="h-11 w-11 lg:h-9 lg:w-9 rounded-lg hover:bg-[var(--surface)] flex items-center justify-center relative"
                >
                  <Heart className="h-4 w-4 text-[var(--text-2)]" />
                  {savedCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-4 min-w-[16px] px-1 rounded-full bg-[var(--gold)] text-[10px] text-[var(--gold-fg)] font-bold flex items-center justify-center">{savedCount}</span>
                  )}
                </Button>
                {savedOpen && (
                  <div role="menu" className="fixed left-3 right-3 top-[calc(var(--reos-header-h)+env(safe-area-inset-top,0px)+8px)] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[320px] reos-card p-0 z-50 shadow-[var(--shadow-popover)] overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--line)]">
                      <div className="text-[12.5px] font-semibold text-[var(--text)]">{t("shell.saved")}</div>
                      <span className="text-[10px] uppercase tracking-[0.18em] reos-gold">{savedCount} {t("shell.itemsSuffix")}</span>
                    </div>
                    <div className="max-h-[340px] overflow-y-auto reos-scrollbar">
                      {savedItems.length === 0 ? (
                        <div className="px-4 py-8 text-center text-[12px] text-[var(--text-3)]">
                          {t("shell.noSaved")}
                        </div>
                      ) : (
                        savedItems.map((s) => (
                          <Button variant="ghost"
                            key={s.id}
                            type="button"
                            onClick={() => { setSavedOpen(false); navigate(`/property/${s.propertyId}`); }}
                            className="w-full text-left px-4 py-3 flex gap-3 items-start hover:bg-[var(--surface-2)] border-b border-[var(--line)] last:border-b-0 transition-colors"
                          >
                            <Heart className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--gold)]" />
                            <div className="flex-1 min-w-0">
                              <div className="text-[12.5px] font-medium text-[var(--text)] truncate">{t("shell.savedProperty")}</div>
                              <div className="text-[11.5px] text-[var(--text-2)] mt-0.5 line-clamp-2 font-mono">{s.propertyId.slice(0, 8)}…</div>
                            </div>
                          </Button>
                        ))
                      )}
                    </div>
                    <Button variant="ghost"
                      type="button"
                      onClick={() => { setSavedOpen(false); navigate("/favorites"); }}
                      className="w-full text-[12px] text-center py-3 reos-gold hover:bg-[var(--surface-2)] border-t border-[var(--line)]"
                    >
                      {t("shell.viewAllSaved")}
                    </Button>
                  </div>
                )}
              </div>
            )}



            {user ? (
              <div className="relative hidden sm:block" ref={profileRef}>
                <Button variant="ghost"
                  type="button"
                  ref={profileTriggerRef}
                  onClick={() => setProfileOpen(o => !o)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setProfileOpen(true);
                      requestAnimationFrame(() => getMenuItems()[0]?.focus());
                    }
                  }}
                  aria-label={t("shell.openUserMenu")}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className="h-11 lg:h-9 pl-1.5 pr-2 rounded-full bg-[var(--surface)] border border-[var(--line)] flex items-center gap-1.5 hover:border-[var(--line-strong)]"
                >
                  <div className="h-7 w-7 rounded-full reos-cta flex items-center justify-center text-[11px] font-bold">
                    {(profile?.full_name || user.email || "U").charAt(0).toUpperCase()}
                  </div>
                  <ChevronDown className="h-3 w-3 text-[var(--text-2)]" />
                </Button>
                {profileOpen && (
                  <div
                    role="menu"
                    ref={profileMenuRef}
                    aria-label={t("shell.openUserMenu")}
                    onKeyDown={handleProfileMenuKeyDown}
                    className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-24px)] reos-card p-1 z-50 shadow-[var(--shadow-popover)]"
                  >

                    {/* Identity block — full name & email live INSIDE the dropdown only */}
                    <div className="px-3 py-3 border-b border-[var(--line)] mb-1">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-full reos-cta flex items-center justify-center text-[12px] font-bold">
                          {(profile?.full_name || user.email || "U").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-semibold text-[var(--text)] truncate">
                            {profile?.full_name || t("shell.member")}
                          </div>
                          <div className="text-[10.5px] text-[var(--text-2)] truncate">{user.email}</div>
                        </div>
                      </div>
                    </div>

                    <Button variant="ghost" type="button" role="menuitem" onClick={() => { setProfileOpen(false); navigate(dashboardPath); }} className="w-full text-left px-3 py-2 min-h-11 lg:min-h-0 rounded-md text-[12.5px] hover:bg-[var(--surface-2)] inline-flex items-center gap-2 text-[var(--text)]"><LayoutDashboard className="h-3.5 w-3.5" /> {t("shell.dashboard")}</Button>
                    <Button variant="ghost" type="button" role="menuitem" onClick={() => { setProfileOpen(false); navigate("/profile"); }} className="w-full text-left px-3 py-2 min-h-11 lg:min-h-0 rounded-md text-[12.5px] hover:bg-[var(--surface-2)] inline-flex items-center gap-2 text-[var(--text)]"><User className="h-3.5 w-3.5" /> {t("shell.myProfile")}</Button>
                    <Button variant="ghost" type="button" role="menuitem" onClick={() => { setProfileOpen(false); navigate("/wallet"); }} className="w-full text-left px-3 py-2 min-h-11 lg:min-h-0 rounded-md text-[12.5px] hover:bg-[var(--surface-2)] inline-flex items-center gap-2 text-[var(--text)]"><Wallet className="h-3.5 w-3.5" /> {t("shell.wallet")}</Button>
                    <Button variant="ghost" type="button" role="menuitem" onClick={() => { setProfileOpen(false); navigate("/favorites"); }} className="w-full text-left px-3 py-2 min-h-11 lg:min-h-0 rounded-md text-[12.5px] hover:bg-[var(--surface-2)] inline-flex items-center gap-2 text-[var(--text)]"><Heart className="h-3.5 w-3.5" /> {t("shell.saved")}</Button>
                    {canManage && (
                      <Button variant="ghost"
                        type="button" role="menuitem"
                        aria-current={isManagementActive ? "page" : undefined}
                        onClick={() => { setProfileOpen(false); navigate("/my-properties"); }}
                        className={`w-full text-left px-3 py-2 min-h-11 lg:min-h-0 rounded-md text-[12.5px] inline-flex items-center gap-2 transition outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold,#C6A66B)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface)] ${
                          isManagementActive
                            ? "bg-[var(--surface-2)] text-[var(--gold,#C6A66B)] font-semibold border-l-2 border-[var(--gold,#C6A66B)] pl-[10px]"
                            : "text-[var(--text)] hover:bg-[var(--surface-2)]"
                        }`}
                      >
                        <Wrench className="h-3.5 w-3.5" aria-hidden="true" /> {t("shell.tabs.management")}
                        {isManagementActive && <span className="sr-only"> (current page)</span>}
                      </Button>
                    )}
                    <div className="reos-divider my-1" />
                    <Button variant="ghost" type="button" role="menuitem" onClick={async () => { setProfileOpen(false); await signOut(); }} className="w-full text-left px-3 py-2 min-h-11 lg:min-h-0 rounded-md text-[12.5px] hover:bg-[var(--surface-2)] text-[var(--danger)] inline-flex items-center gap-2"><LogOut className="h-3.5 w-3.5" /> {t("shell.signOut")}</Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Button variant="ghost" type="button" onClick={() => { setAuthInitial("login"); setShowAuth(true); }} className="mk-focus hidden sm:inline-flex items-center h-11 lg:h-9 px-2.5 xl:px-3.5 rounded-lg text-[12.5px] font-medium whitespace-nowrap hover:bg-[var(--surface)] text-[var(--text)] transition">{t("marketHome.nav.login", "Masuk")}</Button>
                <Button variant="ghost" type="button" onClick={() => { setAuthInitial("register"); setShowAuth(true); }} className="mk-focus hidden sm:inline-flex h-11 px-3 rounded-lg border border-border text-[12.5px] text-foreground whitespace-nowrap items-center gap-1.5 hover:bg-muted">
                  {t("marketHome.nav.register", "Daftar")}
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="reos-market-row hidden md:block border-t border-border bg-background/40">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 h-12 flex items-center justify-between gap-3">
          <nav aria-label={t("marketHome.nav.mainNav", "Navigasi utama")} className="min-w-0">
            <ul className="flex items-center gap-1 lg:gap-1.5">
              {marketNav.map((item) => {
                const active = isMarketActive(item.to);
                return (
                  <li key={item.key}>
                    <Link
                      to={item.to}
                      aria-current={active ? "page" : undefined}
                      className={`mk-focus relative inline-flex items-center h-11 px-2.5 lg:px-3.5 rounded-lg text-[13.5px] whitespace-nowrap transition-colors ${active ? "text-[var(--text)] font-semibold" : "text-[var(--text-2)] hover:text-[var(--text)]"}`}
                    >
                      {t(`marketHome.nav.${item.key}`, item.fallback)}
                      {active && <span aria-hidden="true" className="absolute left-2 right-2 xl:left-3 xl:right-3 bottom-1.5 h-[2px] rounded-full bg-[var(--gold)]" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="ghost" className="shrink-0 text-xs gap-1.5" aria-label={t("marketHome.nav.ecosystem", "Ekosistem ASTRA")}>
                <LayoutDashboard aria-hidden="true" />{t("marketHome.nav.ecosystem", "Ekosistem ASTRA")}<ChevronDown className="size-3" aria-hidden="true" />
              </Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 bg-popover text-popover-foreground">
                {topTabs.map(tab => <DropdownMenuItem key={tab.to} asChild className="min-h-11"><Link to={tab.to}><tab.icon aria-hidden="true" />{t(tab.tKey)}</Link></DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" id="reos-mobile-drawer" className="reos w-[88%] max-w-[360px] p-0 flex flex-col gap-0 bg-[var(--header)]"
          onCloseAutoFocus={event => { event.preventDefault(); mobileMenuTriggerRef.current?.focus(); }}>
          <SheetTitle className="sr-only">{t("shell.openMenu")}</SheetTitle>
          <SheetDescription className="sr-only">{t("marketHome.nav.mainNav", "Navigasi utama")}</SheetDescription>
              <div className="flex items-center justify-between px-4 h-14 shrink-0 border-b border-[var(--line)]">
                <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 min-h-11">
                  <img src={headerLogo} alt="" aria-hidden="true" className="h-8 w-auto max-w-[48px] object-contain" />
                  <span className="font-semibold tracking-[0.18em] text-[14px]">ASTRA<span className="reos-gold ml-1">VILLA</span></span>
                </Link>
                <Button variant="ghost"
                  ref={drawerCloseRef}
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={t("shell.closeMenu")}
                  className="h-11 w-11 -mr-2 rounded-lg hover:bg-[var(--surface)] flex items-center justify-center"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto reos-scrollbar px-3 py-3">
                {!user && (
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <Button variant="ghost" type="button" onClick={() => { setMobileMenuOpen(false); setAuthInitial("login"); setShowAuth(true); }} className="h-11 rounded-lg border border-[var(--line-strong)] text-[13px] font-medium text-[var(--text)] hover:bg-[var(--surface)]">{t("marketHome.nav.login", "Masuk")}</Button>
                    <Button variant="ghost" type="button" onClick={() => { setMobileMenuOpen(false); setAuthInitial("register"); setShowAuth(true); }} className="h-11 rounded-lg reos-cta text-[13px]">{t("marketHome.nav.register", "Daftar")}</Button>
                  </div>
                )}
                {user && (
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <Link to={dashboardPath} onClick={() => setMobileMenuOpen(false)} className="h-11 rounded-lg border border-[var(--line-strong)] text-[13px] font-medium text-[var(--text)] hover:bg-[var(--surface)] inline-flex items-center justify-center gap-2">
                      <LayoutDashboard className="h-4 w-4 reos-gold" aria-hidden="true" /> Dashboard
                    </Link>
                    <Button variant="ghost" type="button" onClick={async () => { setMobileMenuOpen(false); await signOut(); }} className="h-11 rounded-lg border border-[var(--line)] text-[13px] font-medium text-[var(--danger)] hover:bg-[var(--surface)] inline-flex items-center justify-center gap-2">
                      <LogOut className="h-4 w-4" aria-hidden="true" /> {t("shell.signOut")}
                    </Button>
                  </div>
                )}
                <Link
                  to="/add-property"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mb-3 flex items-center justify-center gap-2 h-11 rounded-lg border border-[var(--line-gold)] bg-[var(--surface)] text-[13px] font-semibold text-[var(--text)] hover:border-[var(--line-strong)]"
                >
                  <Plus className="h-4 w-4 reos-gold" /> {t("marketHome.nav.postListing", "Pasang Iklan")}
                </Link>

                <div className="px-3 pb-1.5 text-[10px] uppercase tracking-[0.22em] text-[var(--text-3)]">{t("marketHome.nav.marketplace", "Marketplace")}</div>
                <ul className="space-y-0.5 mb-3">
                  {marketNav.map((item) => {
                    const active = isMarketActive(item.to);
                    return (
                      <li key={item.key}>
                        <Link to={item.to} onClick={() => setMobileMenuOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center px-3 min-h-11 rounded-lg text-[14px] ${active ? "bg-[var(--gold-soft)] reos-gold font-medium" : "text-[var(--text)] hover:bg-[var(--surface)]"}`}>
                          {t(`marketHome.nav.${item.key}`, item.fallback)}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <div className="px-3 pb-1.5 text-[10px] uppercase tracking-[0.22em] text-[var(--text-3)]">{t("marketHome.nav.ecosystem", "Ekosistem ASTRA")}</div>
                <ul className="space-y-0.5">
                  {topTabs.map(tab => {
                    const active = isActive(tab.to);
                    return (
                      <li key={tab.tKey}>
                        <Link to={tab.to} onClick={() => setMobileMenuOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 px-3 min-h-11 rounded-lg text-[14px] ${active ? "bg-[var(--gold-soft)] reos-gold font-medium" : "text-[var(--text-2)] hover:bg-[var(--surface)] hover:text-[var(--text)]"}`}>
                          <tab.icon className="h-4 w-4 shrink-0" /> {t(tab.tKey)}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <div className="reos-divider my-3" />
                <ul className="space-y-0.5">
                  {sideNav.map(n => (
                    <li key={n.tKey}>
                      <Link to={n.to} onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-3 min-h-11 rounded-lg text-[14px] text-[var(--text-2)] hover:bg-[var(--surface)] hover:text-[var(--text)]">
                        <n.icon className="h-4 w-4 shrink-0" /><span className="flex-1">{t(n.tKey)}</span>
                        {n.badge && <span className="text-[10px] bg-[var(--gold)] text-[var(--gold-fg)] font-bold px-1.5 py-0.5 rounded">{n.badge}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Preferences — language + theme live here on phones */}
              <div className="shrink-0 border-t border-[var(--line)] px-4 py-3 space-y-3">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-3)] mb-2">{t("shell.language")}</div>
                  <div className="grid grid-cols-6 gap-1" role="group" aria-label={t("shell.language")}>
                    {languages.map(l => (
                      <Button variant="ghost"
                        key={l.code}
                        type="button"
                        onClick={() => setLanguage(l.code)}
                        aria-pressed={language === l.code}
                        aria-label={l.native}
                        className={`h-11 rounded-lg text-[11px] font-semibold border ${language === l.code ? "border-[var(--gold)] reos-gold bg-[var(--gold-soft)]" : "border-[var(--line)] text-[var(--text-2)] hover:border-[var(--line-strong)]"}`}
                      >
                        {l.label}
                      </Button>
                    ))}
                  </div>
                </div>
                <Button variant="ghost"
                  type="button"
                  onClick={toggleTheme}
                  className="w-full h-11 rounded-lg border border-[var(--line)] flex items-center justify-between px-3 text-[13px] text-[var(--text)] hover:border-[var(--line-strong)]"
                >
                  <span>{t("shell.toggleTheme")}</span>
                  {theme === "dark" ? <Sun className="h-4 w-4 text-[var(--text-2)]" /> : <Moon className="h-4 w-4 text-[var(--text-2)]" />}
                </Button>
              </div>
        </SheetContent>
      </Sheet>


      <ReosAuthModal open={showAuth} onOpenChange={setShowAuth} initialMode={authInitial} />
    </>
  );
}

export function ReosFooter() {
  const { t } = useTranslation();
  const { logoUrl } = useBrandingLogo("footerLogo", ASTRA_EMBLEM_URL);
  type FooterLink = { label: string; to: string; icon: typeof Home; tone: string };
  const columns: { title: string; links: FooterLink[] }[] = [
    {
      title: t("marketHome.footer.marketplace", "Marketplace"),
      links: [
        { label: t("marketHome.nav.buy", "Beli"), to: "/dijual", icon: Home, tone: "text-primary-strong" },
        { label: t("marketHome.nav.rent", "Sewa"), to: "/disewa", icon: KeyRound, tone: "text-admin-accent-info" },
        { label: t("marketHome.nav.newProjects", "Properti Baru"), to: "/new-projects", icon: Building2, tone: "text-intel-success" },
        { label: t("marketHome.nav.commercial", "Komersial"), to: "/properties?type=commercial", icon: Briefcase, tone: "text-intel-purple" },
        { label: t("marketHome.footer.locations", "Lokasi"), to: "/locations", icon: Globe, tone: "text-admin-accent-info" },
        { label: t("marketHome.nav.postListing", "Pasang Iklan"), to: "/add-property", icon: Plus, tone: "text-primary-strong" },
      ],
    },
    {
      title: t("marketHome.footer.ecosystem", "Ekosistem"),
      links: [
        { label: t("marketHome.footer.insight", "Insight"), to: "/blog", icon: BookOpen, tone: "text-admin-accent-info" },
        { label: t("shell.footer.links.marketIntelligence"), to: "/market-intelligence", icon: BarChart3, tone: "text-intel-purple" },
        { label: t("shell.footer.links.investmentFund"), to: "/investment", icon: PiggyBank, tone: "text-primary-strong" },
        { label: t("shell.footer.links.wealthAdvisor"), to: "/wealth-advisor", icon: TrendingUp, tone: "text-intel-success" },
        { label: t("marketHome.footer.agents", "Agen"), to: "/agents", icon: UsersRound, tone: "text-admin-accent-info" },
        { label: t("shell.footer.links.vendors"), to: "/services", icon: Wrench, tone: "text-intel-purple" },
        { label: t("shell.footer.links.sellWithUs"), to: "/sell", icon: Tag, tone: "text-primary-strong" },
      ],
    },
    {
      title: t("marketHome.footer.company", "Perusahaan"),
      links: [
        { label: t("shell.footer.links.about"), to: "/about", icon: Building2, tone: "text-primary-strong" },
        { label: t("shell.footer.links.contact"), to: "/contact", icon: Mail, tone: "text-admin-accent-info" },
        { label: t("shell.footer.links.careers"), to: "/careers", icon: Briefcase, tone: "text-intel-success" },
        { label: t("shell.footer.links.press"), to: "/press", icon: Newspaper, tone: "text-intel-purple" },
      ],
    },
    {
      title: t("marketHome.footer.legal", "Legal & Bantuan"),
      links: [
        { label: t("shell.footer.links.terms"), to: "/terms", icon: FileText, tone: "text-primary-strong" },
        { label: t("shell.footer.links.privacy"), to: "/privacy", icon: Lock, tone: "text-admin-accent-info" },
        { label: t("shell.footer.links.cookies"), to: "/cookies", icon: Cookie, tone: "text-intel-purple" },
        { label: t("shell.footer.links.cookieSettings"), to: "/cookie-preferences", icon: Sliders, tone: "text-intel-success" },
        { label: t("shell.footer.links.compliance"), to: "/compliance", icon: Scale, tone: "text-primary-strong" },
        { label: t("shell.footer.links.helpCenter"), to: "/help", icon: LifeBuoy, tone: "text-admin-accent-info" },
      ],
    },
  ];

  const { theme, toggleTheme } = useTheme();
  const links = (column: typeof columns[number]) => <ul>
    {column.links.map(link => <li key={link.to}><Link to={link.to}
      className="mk-focus inline-flex min-h-11 md:min-h-8 items-center gap-2 rounded text-[13px] leading-5 text-muted-foreground hover:text-foreground transition-colors"><link.icon className={`size-3.5 shrink-0 ${link.tone}`} strokeWidth={1.75} aria-hidden="true" />{link.label}</Link></li>)}
  </ul>;
  return (
    <footer className="border-t border-border bg-[hsl(var(--surface-footer))]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 pt-6 md:pt-7">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] pb-5 border-b border-border">
          <div className="max-w-lg">
            <Link to="/" aria-label="ASTRA Villa home" className="mk-focus inline-flex min-h-11 items-center gap-3 rounded">
              <img src={logoUrl} alt="" width={64} height={48} loading="lazy" decoding="async" className="h-9 w-auto max-w-[56px] object-contain" />
              <span className="text-foreground"><BrandWordmark /></span>
            </Link>
            <p className="mt-2 max-w-md text-[13px] leading-5 text-muted-foreground">{t("marketHome.footer.tagline", "Marketplace properti Indonesia untuk mencari, membandingkan, dan memasang iklan rumah, villa, apartemen, tanah, dan properti komersial.")}</p>
          </div>
          <div className="md:justify-self-end">
            <h2 className="text-sm font-semibold text-foreground mb-2">{t("shell.contactHeading", "Kontak")}</h2>
            <a href="mailto:cs@astravilla.com" className="mk-focus flex items-center gap-2 min-h-11 md:min-h-8 text-[13px] text-muted-foreground hover:text-foreground rounded"><Mail className="size-3.5 text-admin-accent-info" aria-hidden="true" />cs@astravilla.com</a>
            <a href="tel:+6285716008080" className="mk-focus flex items-center gap-2 min-h-11 md:min-h-8 text-[13px] text-muted-foreground hover:text-foreground rounded"><Phone className="size-3.5 text-primary-strong" aria-hidden="true" />+62 857 1600 8080</a>
            <a href="https://wa.me/6285716008080" target="_blank" rel="noopener noreferrer" className="mk-focus flex items-center gap-2 min-h-11 md:min-h-8 text-[13px] text-muted-foreground hover:text-foreground rounded"><MessageSquare className="size-3.5 text-intel-success" aria-hidden="true" />WhatsApp</a>
          </div>
        </div>
        <nav aria-label={t("shell.footer.sections.explore", "Jelajahi")} className="hidden md:grid grid-cols-4 gap-6 py-5">
          {columns.map(column => <div key={column.title}><h2 className="text-[13px] font-semibold text-foreground mb-2">{column.title}</h2>{links(column)}</div>)}
        </nav>
        <nav aria-label={t("shell.footer.sections.explore", "Jelajahi")} className="md:hidden py-3">
          <Accordion type="multiple">
            {columns.map(column => <AccordionItem key={column.title} value={column.title} className="border-border">
              <AccordionTrigger className="min-h-12 text-sm font-semibold text-foreground hover:no-underline">{column.title}</AccordionTrigger>
              <AccordionContent>{links(column)}</AccordionContent>
            </AccordionItem>)}
          </Accordion>
        </nav>
        <div className="border-t border-border pt-3 pb-24 md:pb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-xs leading-5 text-muted-foreground">© {new Date().getFullYear()} {t("shell.footer.copyright")}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/privacy" className="mk-focus min-h-11 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground rounded"><Lock className="size-3.5 text-admin-accent-info" aria-hidden="true" />{t("shell.footer.links.privacy")}</Link>
            <Link to="/terms" className="mk-focus min-h-11 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground rounded"><FileText className="size-3.5 text-primary-strong" aria-hidden="true" />{t("shell.footer.links.terms")}</Link>
            <Link to="/cookie-preferences" className="mk-focus min-h-11 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground rounded"><Sliders className="size-3.5 text-intel-success" aria-hidden="true" />{t("shell.footer.links.cookieSettings")}</Link>
            <Button variant="outline" onClick={toggleTheme} aria-label={t(theme === "dark" ? "shell.switchLight" : "shell.switchDark")} className="min-h-11 text-xs bg-transparent">
              {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}{t(theme === "dark" ? "shell.lightMode" : "shell.darkMode")}
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}


interface ReosShellProps {
  children: ReactNode;
  className?: string;
}

export default function ReosShell({ children, className = "" }: ReosShellProps) {
  useEffect(() => {
    document.documentElement.setAttribute("data-reos-theme", "on");
    return () => document.documentElement.removeAttribute("data-reos-theme");
  }, []);

  // ReosHeader + ReosFooter are rendered globally in App.tsx so every page
  // shares the exact same chrome. ReosShell only ensures the .reos tokens are
  // applied to its subtree (safe to nest when global layout already supplies them).
  return (
    <>
      <style>{reosTokens}</style>
      <div className={`reos flex-1 flex flex-col ${className}`}>
        <div className="flex-1">{children}</div>
      </div>
    </>
  );
}
