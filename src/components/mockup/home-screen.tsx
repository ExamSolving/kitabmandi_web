import { Icon, type IconName } from "@/components/ui/icon";
import { categoryIcons } from "@/config/categories";
import { interpolate } from "@/i18n/config";
import { getDictionary } from "@/i18n/server";
import type { CategoryId, ConditionId, Dictionary } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { formatInr } from "@/lib/format";

import { BookCover, type BookCoverProps } from "./book-cover";
import styles from "./home-screen.module.css";

type MockListing = {
  price: number;
  condition: ConditionId;
  distance: string;
  views: number;
  liked?: boolean;
  photo: BookCoverProps;
};

/** Illustrative sample data for the mockup only; titles, areas and times come from the dictionary. */
const mockCategories: readonly CategoryId[] = ["school", "college", "competitive", "notes"];

const listings: readonly [MockListing, MockListing, MockListing] = [
  {
    price: 350,
    condition: "likeNew",
    distance: "1.2 km",
    views: 34,
    photo: {
      kind: "book",
      title: "Physics",
      subtitle: "Class XII · Part I",
      cover: "linear-gradient(150deg, #1e3a8a, #2f6fe4)",
      back: "linear-gradient(150deg, #c2410c, #fb923c)",
      scene: "linear-gradient(160deg, #f4eee4, #e3d7c4)",
    },
  },
  {
    price: 180,
    condition: "used",
    distance: "2.8 km",
    views: 21,
    liked: true,
    photo: {
      kind: "notebook",
      title: "Biology",
      subtitle: "NEET notes",
      cover: "linear-gradient(150deg, #14532d, #2f9e58)",
      scene: "linear-gradient(160deg, #eef4ec, #d8e6d2)",
    },
  },
  {
    price: 299,
    condition: "new",
    distance: "4.1 km",
    views: 58,
    photo: {
      kind: "book",
      title: "Maths",
      subtitle: "JEE practice",
      cover: "linear-gradient(150deg, #9a3412, #f97316)",
      back: "linear-gradient(150deg, #4c1d95, #8b5cf6)",
      scene: "linear-gradient(160deg, #f6efe6, #e9ddcb)",
    },
  },
];

const navItems: ReadonlyArray<{ id: keyof Dictionary["mockup"]["nav"]; icon: IconName; active?: boolean } | null> = [
  { id: "home", icon: "home", active: true },
  { id: "chat", icon: "chat_bubble_outline" },
  null,
  { id: "wishlist", icon: "favorite_border" },
  { id: "profile", icon: "account_circle" },
];

/** Static, decorative replica of the app's Home tab, in the page's language. Render it inside <PhoneFrame>. */
export async function HomeScreen() {
  const dict = await getDictionary();
  const { mockup } = dict;

  return (
    <div className={styles.screen}>
      <div className={styles.statusBar}>
        <span>10:24</span>
        <span className={styles.statusIcons}>
          <Icon name="signal_cellular_alt" className={styles.icon} />
          <Icon name="wifi" className={styles.icon} />
          <Icon name="battery_full" className={styles.icon} />
        </span>
      </div>

      <div className={styles.header}>
        <div className={styles.topRow}>
          <span className={styles.locationPill}>
            <Icon name="location_on" className={cn(styles.icon, styles.pin)} />
            {mockup.location}
            <Icon name="expand_more" className={cn(styles.icon, styles.chevron)} />
          </span>
          <span className={styles.bell}>
            <Icon name="notifications_none" className={styles.icon} />
            <span className={styles.bellDot} />
          </span>
        </div>
        <div className={styles.search}>
          <Icon name="search" className={styles.icon} />
          <span className={styles.searchHint}>{mockup.searchHint}</span>
          <span className={styles.tune}>
            <Icon name="tune" className={styles.icon} />
          </span>
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.hero}>
          <span className={styles.heroGlow} />
          <Icon name="auto_stories" className={styles.heroIcon} />
          <p className={styles.heroTitle}>{mockup.heroTitle}</p>
          <div className={styles.heroActions}>
            <span className={styles.heroButton}>
              {mockup.heroCta}
              <Icon name="arrow_forward" className={styles.icon} />
            </span>
            <span className={styles.heroNote}>{mockup.heroNote}</span>
          </div>
        </div>

        <div className={styles.sectionHead}>
          <span className={styles.sectionTitle}>{mockup.topCategories}</span>
          <span className={styles.seeAll}>{mockup.seeAll} ›</span>
        </div>
        <div className={styles.categories}>
          {mockCategories.map((id) => (
            <span key={id} className={styles.tile}>
              <span className={styles.tileBox}>
                <Icon name={categoryIcons[id]} className={styles.icon} />
              </span>
              <span className={styles.tileLabel}>{dict.categories.items[id].name}</span>
            </span>
          ))}
          <span className={cn(styles.tile, styles.tileMuted)}>
            <span className={styles.tileBox}>
              <Icon name="apps" className={styles.icon} />
            </span>
            <span className={styles.tileLabel}>{mockup.seeAll}</span>
          </span>
        </div>

        <div className={styles.sectionHead}>
          <span className={styles.sectionTitle}>{mockup.popularNearYou}</span>
          <span className={styles.seeAll}>{mockup.seeAll} ›</span>
        </div>
        <div className={styles.cards}>
          {listings.map((listing, index) => (
            <ListingCard key={index} listing={listing} text={mockup.listings[index] ?? mockup.listings[0]} dict={dict} />
          ))}
        </div>
      </div>

      <div className={styles.nav}>
        <svg className={styles.navShape} viewBox="0 0 360 89" preserveAspectRatio="none" aria-hidden="true">
          <path
            fill="currentColor"
            d="M0 0H140Q144.2 0 144.2 3.4A36 36 0 0 0 215.8 3.4Q215.8 0 220 0H360V89H0Z"
          />
        </svg>
        <span className={styles.fab}>
          <Icon name="add" className={styles.icon} />
        </span>
        <div className={styles.navItems}>
          {navItems.map((item, index) =>
            item ? (
              <span key={item.id} className={cn(styles.navItem, item.active && styles.navItemActive)}>
                <span className={styles.navIcon}>
                  <Icon name={item.icon} className={styles.icon} />
                </span>
                {mockup.nav[item.id]}
                {item.active ? <span className={styles.navDot} /> : null}
              </span>
            ) : (
              <span key={`gap-${index}`} />
            ),
          )}
        </div>
        <span className={styles.gesture} />
      </div>
    </div>
  );
}

function ListingCard({
  listing,
  text,
  dict,
}: {
  listing: MockListing;
  text: Dictionary["mockup"]["listings"][number];
  dict: Dictionary;
}) {
  return (
    <div className={styles.card}>
      <div className={styles.photo}>
        <BookCover {...listing.photo} />
        <span className={cn(styles.heart, listing.liked && styles.heartActive)}>
          <Icon name={listing.liked ? "favorite" : "favorite_border"} className={styles.icon} />
        </span>
      </div>
      <div className={styles.cardBody}>
        <div className={styles.priceRow}>
          <span className={styles.price}>{formatInr(listing.price)}</span>
          <span className={styles.chip}>{dict.features.visuals.conditions[listing.condition]}</span>
        </div>
        <p className={styles.cardTitle}>{text.title}</p>
        <p className={styles.cardLocation}>
          <Icon name="location_on" className={styles.icon} />
          {text.area}
        </p>
        <div className={styles.cardMeta}>
          <span className={styles.distance}>
            <Icon name="near_me" className={styles.icon} />
            {listing.distance}
          </span>
          <span>
            {text.posted} · {interpolate(dict.mockup.views, { count: listing.views })}
          </span>
        </div>
      </div>
    </div>
  );
}
