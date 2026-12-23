import { siteConfig } from "@/config/site";

import type { Dictionary } from "../types";
import { privacyPolicy, termsOfUse } from "./legal-en";

/**
 * English copy. Every claim is taken from the KitabMandi app itself (the free WithoutSubscription
 * build) or its Google Play listing: no invented user numbers, ratings or testimonials.
 */
export const en: Dictionary = {
  meta: {
    title: "KitabMandi — Buy & sell used books with students near you",
    description:
      "KitabMandi is a free app for students in India to buy and sell second-hand textbooks, notes, exam books and study gear nearby. List in a minute, chat safely and meet locally.",
    keywords: [
      "KitabMandi",
      "buy used books",
      "sell old books",
      "second-hand books India",
      "used textbooks near me",
      "student marketplace",
      "NCERT books resale",
      "JEE NEET books",
      "handwritten notes",
      "book exchange app",
    ],
  },

  common: {
    skipToContent: "Skip to content",
    opensInNewTab: " (opens in a new tab)",
    homeLink: "KitabMandi home",
    backToHome: "Back to home",
  },

  nav: {
    mainLabel: "Main",
    mobileLabel: "Mobile",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    main: {
      categories: "Categories",
      features: "Features",
      howItWorks: "How it works",
      safety: "Safety",
      faq: "FAQ",
    },
    legal: {
      privacy: "Privacy policy",
      terms: "Terms of use",
      deleteAccount: "Delete your account",
    },
  },

  header: {
    getApp: "Get app",
    downloadApp: "Download app",
    downloadHint: " from Google Play (opens in a new tab)",
  },

  theme: {
    toggle: "Switch colour theme",
    toLight: "Switch to light theme",
    toDark: "Switch to dark theme",
  },

  language: {
    label: "Language",
    switchTitle: "View in English",
  },

  whatsapp: {
    message: "Hi KitabMandi! I have a question about the app.",
    accessibleName: "Chat with KitabMandi on WhatsApp (opens in a new tab)",
    chat: "Chat on WhatsApp",
    fabTooltip: "Chat with us",
    support: "WhatsApp support",
  },

  playBadge: {
    getItOn: "Get it on",
    store: "Google Play",
    hint: " — download KitabMandi (opens in a new tab)",
  },

  hero: {
    badge: "Free",
    badgeText: "For every student, on Google Play",
    title: ["Buy & sell used books with students ", { mark: "near you", nowrap: true }],
    description:
      "KitabMandi is a free marketplace for textbooks, notes, exam books and study gear. List an item in about a minute, find deals a few kilometres away and chat safely in the app. No commission, no middlemen.",
    secondaryCta: "See how it works",
    highlights: ["Free to list and chat", "Phone numbers stay private", "English & हिन्दी"],
    phoneLabel: "The KitabMandi app home screen: nearby listings, top categories and a search bar",
    notification: { meta: "KitabMandi · now", title: "New listing 1.2 km away", item: "Physics Class 12" },
    chat: {
      question: "Is this still available?",
      answer: "Yes! Meet at the library at 5?",
      note: "Phone numbers stay private",
    },
    distance: { title: "Within 5 km", caption: "Distance filter" },
  },

  facts: {
    label: "KitabMandi at a glance",
    items: [
      { value: "₹0", label: "fees to list, chat or buy" },
      { value: "10", label: "categories, from Class 1 to UPSC" },
      { value: "1–50 km", label: "search radius you control" },
      { value: "2", label: "languages: English & हिन्दी" },
    ],
  },

  categories: {
    eyebrow: "What you can find",
    title: ["Everything a student buys, ", { mark: "and outgrows" }],
    description:
      "From Class 1 textbooks to UPSC prep, there’s a shelf for it. Ten categories and hundreds of sub-categories take you straight to your class, course or exam.",
    items: {
      school: { name: "School Books", examples: "CBSE, ICSE / ISC, State Board and IB, from LKG to Class 12" },
      college: { name: "College Books", examples: "Engineering, medical, commerce, science, arts, law and B.Ed" },
      competitive: { name: "Competitive Exams", examples: "JEE, NEET, UPSC, SSC, banking, CAT, CLAT and CTET" },
      notes: {
        name: "Notes & Study Material",
        examples: "Handwritten and printed notes, coaching material and previous year papers",
      },
      reference: { name: "Reference Books", examples: "Maths, science, English, GK and dictionaries" },
      children: { name: "Children’s Books", examples: "Picture books, stories, comics and early learning" },
      magazines: { name: "Magazines", examples: "Competitive exam, science & tech and kids’ magazines" },
      stationery: { name: "Stationery", examples: "Notebooks, geometry boxes, art supplies and files" },
      electronics: { name: "Electronics", examples: "Laptops, tablets, phones, calculators and accessories" },
      others: { name: "Others", examples: "Bags, lab equipment, study furniture and uniforms" },
    },
  },

  features: {
    eyebrow: "Features",
    title: ["Built for how students actually buy and sell"],
    description:
      "KitabMandi is designed around nearby, face-to-face deals between students: quick to list, easy to find and safe to talk about.",
    items: {
      nearby: {
        title: "Find deals within walking distance",
        description:
          "Every listing shows how far away it is. Set your radius to 1, 2, 5, 10, 25 or 50 km, or browse the whole feed.",
      },
      chat: {
        title: "Chat without sharing your number",
        description:
          "Phone numbers are blocked in chat, whether typed as digits or written out in words, so you can agree on a price and a place without giving out personal details.",
      },
      listing: {
        title: "List in about a minute",
        description: "Add up to 3 photos, a price and the condition: New, Like New or Used. Listing is free.",
      },
      alerts: {
        title: "Alerts for new listings",
        description: "Get notified when something new is listed nearby. Can’t find a book? Request it, and we’ll tell you when someone lists it.",
      },
      wishlist: {
        title: "Save it for later",
        description: "Tap the heart on any listing to keep it in your Wishlist until you’re ready to buy.",
      },
      search: {
        title: "Search, then narrow it down",
        description:
          "Search books, notes and stationery, then filter by category, condition, distance and price, and sort the results your way.",
      },
    },
    visuals: {
      conditions: { new: "New", likeNew: "Like New", used: "Used" },
      chat: {
        listingTitle: "Physics Class 12 (Part 1 & 2)",
        messages: {
          ask: "Hi! Is the Physics set still available?",
          reply: "Yes, both parts. {price}.",
          blocked: "Call me on 98…",
          warning: "Phone numbers can’t be shared here. For your safety, keep the conversation inside KitabMandi.",
          meet: "Okay! Meet at the college library at 5?",
          confirm: "Perfect, see you there.",
        },
        placeholder: "Type a message…",
      },
      listing: { photos: "Photos", condition: "Condition", price: "Price" },
      alerts: {
        meta: "KitabMandi · {time}",
        title: "New listing {distance} away",
        items: [
          { title: "Scientific calculator", time: "now" },
          { title: "Engineering Drawing Kit", time: "12m" },
        ],
      },
      wishlist: ["NEET Biology Notes", "Physics Class 12"],
      filters: {
        query: "physics class 12",
        chips: {
          category: { label: "Category", value: "School Books" },
          condition: { label: "Condition", value: "Like New" },
          distance: { label: "Distance", value: "5 km" },
          price: { label: "Price", value: "Under {price}" },
          sort: { label: "Sort", value: "Nearest first" },
        },
      },
    },
  },

  howItWorks: {
    eyebrow: "How it works",
    title: ["From shelf to sold in ", { mark: "four steps" }],
    description: "Whether you’re clearing out last year’s books or hunting for this year’s, it takes a few taps.",
    journeys: {
      buyers: {
        title: "For buyers",
        summary: "Find what you need nearby, without paying the full new price.",
        steps: [
          {
            title: "Set your area",
            description: "Share your location or set it yourself, then choose how far you’re happy to travel.",
          },
          {
            title: "Find what you need",
            description: "Search or browse by class, course or exam. Each listing shows the price, condition and distance.",
          },
          {
            title: "Chat in the app",
            description: "Ask questions and agree on a price. Your phone number stays private.",
          },
          {
            title: "Meet, check, then pay",
            description:
              "Meet somewhere public, check the item, and pay the seller directly. KitabMandi never handles your money.",
          },
        ],
      },
      sellers: {
        title: "For sellers",
        summary: "Turn last year’s books into cash for next year’s.",
        steps: [
          {
            title: "Snap up to 3 photos",
            description: "Show the cover, the condition and anything a buyer should know.",
          },
          {
            title: "Add the details",
            description: "Pick a category, set your price and choose the condition: New, Like New or Used.",
          },
          {
            title: "Publish for free",
            description: "Your listing goes live and students get a notification showing how far away it is.",
          },
          {
            title: "Hand over and mark sold",
            description:
              "Meet the buyer, then mark the listing sold. Sold listings and their chats are cleared after 7 days.",
          },
        ],
      },
    },
    ctaShort: "Get the app, it’s free",
    ctaLong: "Download KitabMandi, it’s free",
    requirements: "Android {version} or later · English & हिन्दी",
  },

  safety: {
    eyebrow: "Safety",
    title: ["Safe, fair deals by design"],
    description:
      "KitabMandi is built for meeting other students in person, so the rules that protect you are part of the app itself.",
    tipsTitle: "Before you meet",
    tips: [
      "Meet in a busy public place, like your school, college or a library.",
      "Check the book or item properly before you pay.",
      "Never share OTPs, passwords or bank details with anyone.",
    ],
    items: {
      privateNumber: {
        title: "Your number stays private",
        description: "Chat blocks phone numbers, whether they’re typed as digits or spelled out in words.",
      },
      sellerPhotos: {
        title: "Photos only from sellers",
        description: "Only the seller can share photos in a chat, up to 3, and they’re deleted automatically after 7 days.",
      },
      weeklyLimit: {
        title: "One listing a week",
        description:
          "Each account can publish one listing every 7 days. That keeps the feed fair and free of bulk sellers.",
      },
      noPayments: {
        title: "No online payments",
        description: "KitabMandi never asks you to pay in the app. You pay the seller in person, after checking the item.",
      },
      cleanup: {
        title: "Tidy-up after every sale",
        description: "Listings marked sold are removed after 7 days, along with their chats and photos.",
      },
      deleteAccount: {
        title: "Delete your account anytime",
        description: "Profile → Edit Profile → Delete Account permanently removes your listings, chats and profile.",
      },
    },
  },

  benefits: {
    eyebrow: "Why KitabMandi",
    title: ["Good for your wallet, ", { mark: "and the planet" }],
    description:
      "Textbooks are expensive and usually needed for just a year or two. KitabMandi helps them move from one student to the next instead of gathering dust.",
    items: {
      save: {
        title: "Spend less every term",
        description: "Pick up last year’s textbooks and guides from seniors nearby for much less than buying new.",
      },
      earn: {
        title: "Earn from finished books",
        description: "Turn the books, notes and calculators you no longer need into cash for next year.",
      },
      reuse: {
        title: "Keep books in use",
        description: "Every book that finds a second reader is one less wasted. Good for your wallet and the planet.",
      },
      local: {
        title: "Skip the shipping",
        description: "Buy from students in your own area. No delivery charges and no waiting for a courier.",
      },
    },
  },

  download: {
    title: "Get KitabMandi on your phone",
    description: "Start browsing books near you, or list your first one in about a minute.",
    points: ["Free to download · contains ads", "Android {version} or later", "English & हिन्दी, light & dark"],
    appIconAlt: "KitabMandi app icon",
    qrLabel: "QR code that opens KitabMandi on Google Play",
    qrTitle: "Scan with your phone camera",
    qrCaption: "Opens KitabMandi on Google Play",
  },

  faq: {
    eyebrow: "FAQ",
    title: ["Questions, answered"],
    contact: "Can’t find what you’re looking for? Email us at {email} or {whatsapp}.",
    contactEmailOnly: "Can’t find what you’re looking for? Email us at {email}.",
    whatsappLink: "chat with us on WhatsApp",
    emailSubject: "Question about KitabMandi",
    items: [
      {
        question: "Is KitabMandi free to use?",
        answer:
          "Yes. Downloading the app, listing items, chatting and buying are all free. KitabMandi doesn’t take a commission because payments happen directly between students. The app shows ads, which helps keep it free.",
      },
      {
        question: "How do payments work?",
        answer:
          "You pay the seller directly when you meet, in cash or however you both agree. KitabMandi doesn’t process payments, so never pay a stranger in advance, and check the item before you hand over any money.",
      },
      {
        question: "What can I buy and sell?",
        answer:
          "School and college textbooks, competitive exam books, notes and study material, reference books, children’s books, magazines, stationery, electronics such as calculators and laptops, and other student essentials like bags and lab equipment.",
      },
      {
        question: "Why can I post only one listing a week?",
        answer:
          "To keep KitabMandi fair for every student, each account can publish one listing every 7 days. It keeps the feed fresh and stops bulk sellers from flooding it.",
      },
      {
        question: "Can I share my phone number in chat?",
        answer:
          "No. For your safety, phone numbers are blocked in chat, even when they’re written out in words. Keep the conversation inside KitabMandi until you meet.",
      },
      {
        question: "How do I find books near me?",
        answer:
          "Allow location access or set your location yourself. Every listing shows its distance from you, and you can filter the feed to 1, 2, 5, 10, 25 or 50 km.",
      },
      {
        question: "Can I sell all my books for a class together?",
        answer:
          "Yes. When you list a book, turn on “Selling the whole set?”. KitabMandi ticks the standard books for your class, you untick what you don’t have and add anything extra, and buyers see exactly what’s in the set. A whole set counts as one listing in your weekly limit.",
        link: { href: "/book-sets", label: "See the book lists" },
      },
      {
        question: "What if nobody has listed the book I need?",
        answer:
          "Post a book request from Home or from an empty search. Students near you who have the book can offer their listing, and we notify you as soon as a matching book is listed nearby. Requests stay open for 30 days, and you can renew them or mark them found.",
      },
      {
        question: "Which phones does KitabMandi work on?",
        answer: `KitabMandi is available on Google Play for Android phones running Android ${siteConfig.minAndroidVersion} or later.`,
      },
      {
        question: "Which languages does the app support?",
        answer:
          "KitabMandi works in English and Hindi (हिन्दी). You can switch the language, and choose a light or dark theme, inside the app.",
      },
      {
        question: "How do I delete my account?",
        answer:
          "Open Profile → Edit Profile → Delete Account. This permanently deletes your listings, chats and profile. You can also email us to ask for deletion.",
        link: { href: "/privacy#delete-account", label: "Account deletion details" },
      },
    ],
  },

  finalCta: {
    title: ["Your old books are someone’s ", { mark: "next semester" }],
    description:
      "List them on KitabMandi in about a minute. It’s free, and the next student might be just down the road.",
    whatsapp: "Chat on WhatsApp",
    contact: "Contact us",
    emailSubject: "Hello KitabMandi",
  },

  footer: {
    about: "A free marketplace for students across India to buy and sell books, notes and study gear nearby.",
    explore: "Explore",
    legal: "Legal",
    contact: "Contact",
    emailSubject: "KitabMandi support",
    playLink: "KitabMandi on Google Play",
    copyright: "© {year} KitabMandi. Crafted for students across India by {publisher}.",
    trademarks:
      "Google Play and the Google Play logo are trademarks of Google LLC. WhatsApp is a trademark of WhatsApp LLC.",
  },

  mockup: {
    location: "Talwandi, Kota",
    searchHint: "Search books, notes, stationery...",
    heroTitle: "Textbooks, notes & more — from students near you",
    heroCta: "Sell a book",
    heroNote: "Free · takes a minute",
    topCategories: "Top Categories",
    seeAll: "See all",
    popularNearYou: "Popular Near You",
    views: "{count} views",
    listings: [
      { title: "Physics Class 12 (Part 1 & 2)", area: "Talwandi, Kota", posted: "2h ago" },
      { title: "NEET Biology Handwritten Notes", area: "Mahaveer Nagar, Kota", posted: "5h ago" },
      { title: "JEE Maths Practice Set", area: "Landmark City, Kota", posted: "1d ago" },
    ],
    nav: { home: "Home", chat: "Chat", wishlist: "Wishlist", profile: "Profile" },
  },

  legal: {
    lastUpdated: "Last updated",
    onThisPage: "On this page",
    privacyLink: "Privacy Policy",
    googlePrivacyLink: "Google’s Privacy Policy",
    translationNote: null,
    englishVersion: "English version",
    privacy: privacyPolicy,
    terms: termsOfUse,
  },

  exams: {
    navLabel: "Exam calendar",
    metaTitle: "Exam calendar 2027: board and entrance exam dates",
    metaDescription:
      "Countdown to CBSE, ICSE, JEE Main, JEE Advanced, NEET, CUET, GATE, UPSC and more. Dates from official notices, with expected dates clearly marked.",
    eyebrow: "Exam calendar",
    title: "Exam countdown 2027",
    intro:
      "Dates of the board and entrance exams students prepare for, taken from official notices. Dates that are not announced yet are marked tentative.",
    sourcesNote: "Always confirm your own schedule on the exam’s official website and on your admit card.",
    groups: {
      boards: "Board exams",
      entrance: "Entrance exams",
      jobs: "Government jobs & teaching",
      college: "College & university",
    },
    tentative: "Tentative",
    tentativeHint: "Expected date, not announced yet.",
    official: "Official website",
    daysLeft: "{n} days to go",
    tomorrow: "Tomorrow",
    today: "Today",
    ongoing: "On now",
    finished: "Finished",
    emptyTitle: "The calendar is being updated",
    emptyText: "This year’s exam dates are on their way. Check back soon, or follow your exams in the KitabMandi app.",
    appTitle: "Count down in the app, with reminders",
    appText:
      "Follow up to 3 exams in KitabMandi: see the days left every time you open it, get reminders a month, a week and a day before, and find books for your exam from students nearby.",
  },

  bookSets: {
    navLabel: "Book lists by class",
    metaTitle: "NCERT book list 2026-27 for CBSE Classes 1–12",
    metaDescription:
      "Every NCERT textbook for CBSE Classes 1 to 12, stream by stream for Classes 11 and 12. Buy or sell the whole set second-hand from students near you on KitabMandi.",
    eyebrow: "Book lists",
    title: "Book lists for every class",
    intro:
      "The standard textbooks for each class, the same lists students use on KitabMandi to sell their whole set in one go. Buyers see exactly which books a set includes and which are missing.",
    sourcesNote:
      "Lists follow NCERT’s textbooks for the 2026-27 session. Your school may add books of its own, so check its book list before you buy.",
    jumpLabel: "Jump to a class",
    session: "Session {session}",
    books: "{n} core books",
    optional: "Optional",
    appTitle: "Sell your whole set in one listing",
    appText:
      "Finished a class? List all its books as one complete set in KitabMandi; it counts as just one listing. Moving up? Find next year’s whole set from a senior nearby.",
    emptyTitle: "Book lists are on their way",
    emptyText: "We’re adding this year’s book lists. Check back soon, or find complete sets near you in the KitabMandi app.",
  },

  notFound: {
    title: "Page not found",
    eyebrow: "Error 404",
    heading: "This page has gone out of print",
    description: "The page you’re looking for doesn’t exist or has moved. Let’s get you back to the books.",
    home: "Back to home",
    faq: "Read the FAQ",
  },
};
