/**
 * Shape of a dictionary: every piece of text on the site, per language.
 * src/i18n/dictionaries/en.ts and hi.ts must both satisfy it, so TypeScript reports
 * any string that is missing from a translation.
 *
 * Structure (order, icons, links) lives in the components and src/config; only words live here.
 */

/** Text with highlighted phrases, rendered with the "marker" stroke: ["Buy books ", { mark: "near you" }]. */
export type Highlighted = readonly (string | { mark: string; /** Keep the phrase on one line. */ nowrap?: boolean })[];

export type MainNavId = "categories" | "features" | "howItWorks" | "safety" | "faq";
export type LegalNavId = "privacy" | "terms" | "deleteAccount";

export type CategoryId =
  | "school"
  | "college"
  | "competitive"
  | "notes"
  | "reference"
  | "children"
  | "magazines"
  | "stationery"
  | "electronics"
  | "others";

export type FeatureId = "nearby" | "chat" | "listing" | "alerts" | "wishlist" | "search";
export type JourneyId = "buyers" | "sellers";
export type SafetyId = "privateNumber" | "sellerPhotos" | "weeklyLimit" | "noPayments" | "cleanup" | "deleteAccount";
export type BenefitId = "save" | "earn" | "reuse" | "local";
/** Listing conditions, as named in the app. */
export type ConditionId = "new" | "likeNew" | "used";

type TitleAndText = { title: string; description: string };

type SectionIntro = {
  eyebrow: string;
  title: Highlighted;
  description: string;
};

export type Fact = { value: string; label: string };

export type Faq = {
  question: string;
  answer: string;
  /** href is a site path such as "/privacy#delete-account"; the locale prefix is added when rendered. */
  link?: { href: string; label: string };
};

export type LegalBlock = { type: "p"; text: string } | { type: "list"; items: readonly string[] };

export type LegalSection = {
  id: string;
  title: string;
  blocks: readonly LegalBlock[];
};

/**
 * Inline tokens in legal text become links: {email} → support email,
 * {privacy} → the privacy policy, {googlePrivacy} → Google's privacy policy.
 */
export type LegalDocument = {
  title: string;
  description: string;
  intro: string;
  sections: readonly LegalSection[];
};

/** A small mock listing shown in the phone mockup and the feature illustrations. */
type MockListing = {
  title: string;
  area: string;
  posted: string;
};

export type Dictionary = {
  meta: {
    /** Default page title and social title. */
    title: string;
    description: string;
    keywords: readonly string[];
  };

  common: {
    skipToContent: string;
    /** Appended (visually hidden) to links that open a new tab. Starts with a space. */
    opensInNewTab: string;
    /** Accessible name of the logo link. */
    homeLink: string;
    backToHome: string;
  };

  nav: {
    mainLabel: string;
    mobileLabel: string;
    openMenu: string;
    closeMenu: string;
    main: Record<MainNavId, string>;
    legal: Record<LegalNavId, string>;
  };

  header: {
    /** Download button label on phones. */
    getApp: string;
    /** Download button label from tablet width up. */
    downloadApp: string;
    /** Visually hidden end of the download button's name. Starts with a space. */
    downloadHint: string;
  };

  theme: {
    toggle: string;
    toLight: string;
    toDark: string;
  };

  language: {
    /** Label for the group of language links (footer). */
    label: string;
    /** Tooltip on the app-bar button that opens this page in the other language, written in that language. */
    switchTitle: string;
  };

  whatsapp: {
    /** First message pre-filled in the chat. */
    message: string;
    /** Accessible name of the icon-only WhatsApp buttons. */
    accessibleName: string;
    chat: string;
    fabTooltip: string;
    support: string;
  };

  playBadge: {
    getItOn: string;
    store: string;
    /** Visually hidden end of the badge's name. Starts with a space. */
    hint: string;
  };

  hero: {
    badge: string;
    badgeText: string;
    title: Highlighted;
    description: string;
    secondaryCta: string;
    highlights: readonly string[];
    phoneLabel: string;
    notification: { meta: string; title: string; item: string };
    chat: { question: string; answer: string; note: string };
    distance: { title: string; caption: string };
  };

  facts: {
    label: string;
    items: readonly Fact[];
  };

  categories: SectionIntro & {
    items: Record<CategoryId, { name: string; examples: string }>;
  };

  features: SectionIntro & {
    items: Record<FeatureId, TitleAndText>;
    visuals: {
      conditions: Record<ConditionId, string>;
      chat: {
        listingTitle: string;
        messages: { ask: string; reply: string; blocked: string; warning: string; meet: string; confirm: string };
        placeholder: string;
      };
      listing: { photos: string; condition: string; price: string };
      alerts: {
        /** {time} is replaced with the time below. */
        meta: string;
        /** {distance} is replaced with a distance such as "3.4 km". */
        title: string;
        items: readonly [{ title: string; time: string }, { title: string; time: string }];
      };
      wishlist: readonly [string, string];
      filters: {
        query: string;
        chips: {
          category: { label: string; value: string };
          condition: { label: string; value: string };
          distance: { label: string; value: string };
          /** {price} is replaced with a formatted amount. */
          price: { label: string; value: string };
          sort: { label: string; value: string };
        };
      };
    };
  };

  howItWorks: SectionIntro & {
    journeys: Record<
      JourneyId,
      { title: string; summary: string; steps: readonly [TitleAndText, TitleAndText, TitleAndText, TitleAndText] }
    >;
    ctaShort: string;
    ctaLong: string;
    /** {version} is replaced with the minimum Android version. */
    requirements: string;
  };

  safety: SectionIntro & {
    tipsTitle: string;
    tips: readonly string[];
    items: Record<SafetyId, TitleAndText>;
  };

  benefits: SectionIntro & {
    items: Record<BenefitId, TitleAndText>;
  };

  download: {
    title: string;
    description: string;
    /** {version} is replaced with the minimum Android version. */
    points: readonly string[];
    appIconAlt: string;
    qrLabel: string;
    qrTitle: string;
    qrCaption: string;
  };

  faq: {
    eyebrow: string;
    title: Highlighted;
    /** {email} and {whatsapp} become links. */
    contact: string;
    /** Used when no WhatsApp number is configured. {email} becomes a link. */
    contactEmailOnly: string;
    whatsappLink: string;
    emailSubject: string;
    items: readonly Faq[];
  };

  finalCta: {
    title: Highlighted;
    description: string;
    whatsapp: string;
    contact: string;
    emailSubject: string;
  };

  footer: {
    about: string;
    explore: string;
    legal: string;
    contact: string;
    emailSubject: string;
    playLink: string;
    /** {year} and {publisher} are replaced; {publisher} becomes a link. */
    copyright: string;
    trademarks: string;
  };

  mockup: {
    location: string;
    searchHint: string;
    heroTitle: string;
    heroCta: string;
    heroNote: string;
    topCategories: string;
    seeAll: string;
    popularNearYou: string;
    /** {count} is replaced with the number of views. */
    views: string;
    listings: readonly [MockListing, MockListing, MockListing];
    nav: { home: string; chat: string; wishlist: string; profile: string };
  };

  legal: {
    lastUpdated: string;
    onThisPage: string;
    privacyLink: string;
    googlePrivacyLink: string;
    /** Shown on translated legal pages; {english} becomes a link to the English version. Null for English. */
    translationNote: string | null;
    englishVersion: string;
    privacy: LegalDocument;
    terms: LegalDocument;
  };

  /** The public exam calendar (/exams). {n} in daysLeft is the number of days. */
  exams: {
    navLabel: string;
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    title: string;
    intro: string;
    sourcesNote: string;
    groups: { boards: string; entrance: string; jobs: string; college: string };
    tentative: string;
    tentativeHint: string;
    official: string;
    daysLeft: string;
    tomorrow: string;
    today: string;
    ongoing: string;
    finished: string;
    emptyTitle: string;
    emptyText: string;
    appTitle: string;
    appText: string;
  };

  bookSets: {
    navLabel: string;
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    title: string;
    intro: string;
    sourcesNote: string;
    jumpLabel: string;
    /** {session} */
    session: string;
    /** {n} = core books */
    books: string;
    optional: string;
    appTitle: string;
    appText: string;
    emptyTitle: string;
    emptyText: string;
  };

  notFound: {
    title: string;
    eyebrow: string;
    heading: string;
    description: string;
    home: string;
    faq: string;
  };
};
