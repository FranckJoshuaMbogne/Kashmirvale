import dalLake from "@/assets/dest-dal-lake.jpg";
import gulmarg from "@/assets/dest-gulmarg.jpg";
import pahalgam from "@/assets/dest-pahalgam.jpg";
import srinagar from "@/assets/dest-srinagar.jpg";
import sonamarg from "@/assets/dest-sonamarg.jpg";
import betaab from "@/assets/dest-betaab.jpg";
import doodhpathri from "@/assets/dest-doodhpathri.jpg";
import tulip from "@/assets/dest-tulip.jpg";
import aharbal from "@/assets/dest-aharbal.jpg";
import yusmarg from "@/assets/dest-yusmarg.jpg";
import gurez from "@/assets/dest-gurez.jpg";
import verinag from "@/assets/dest-verinag.jpg";
import hero from "@/assets/hero-kashmir.jpg";
import { extraDestinations, foodImage } from "@/lib/trips-data";

/** Built-in photos. Admins can reference them as "asset:<key>" or paste any https image URL. */
export const assetImages: Record<string, string> = {
  "dal-lake": dalLake,
  gulmarg,
  pahalgam,
  srinagar,
  sonamarg,
  betaab,
  doodhpathri,
  tulip,
  aharbal,
  yusmarg,
  gurez,
  verinag,
  hero,
};

export function resolveImage(src?: string | null) {
  if (!src) return hero;
  if (src.startsWith("asset:")) return assetImages[src.slice(6)] ?? hero;
  if (src.startsWith("https://") || src.startsWith("/")) return src;
  return hero;
}

export type Destination = {
  slug: string;
  name: string;
  tag: string;
  filter: string;
  image: string;
  desc: string;
  price: number;
  bestSeason: string;
  duration: string;
  overview: string;
  highlights: string[];
  included: string[];
  notIncluded: string[];
  goodToKnow: string;
  /** "Kashmir" (default), "Domestic", "International" or "Pilgrimage" — drives menus and /trips filters. */
  region?: Region;
  /** State / country shown on cards, e.g. "Karnataka". */
  location?: string;
  /** Couple, Group, Beaches, Mountains, Pilgrimage, International… */
  themes?: string[];
  /** "/ day" (default) or "/ person". Price 0 shows "Ask us". */
  priceUnit?: string;
  idealFor?: string;
  /** Day-by-day plan for multi-day trips. */
  itinerary?: { title: string; desc: string }[];
  /** Extra photos for the trip page. */
  gallery?: string[];
  /** Admin: hidden = draft (not shown on the site); _deleted = removed built-in. */
  hidden?: boolean;
  _deleted?: boolean;
};

export const regions = ["Kashmir", "Domestic", "International", "Pilgrimage"] as const;
export type Region = (typeof regions)[number];
export const regionOf = (d: Destination): Region => d.region ?? "Kashmir";
export const themesOf = (d: Destination) =>
  Array.from(new Set([...(d.themes ?? ["Mountains"]), regionOf(d)]));
export const tripThemes = [
  "Couple",
  "Group",
  "Pilgrimage",
  "International",
  "Beaches",
  "Mountains",
];

const commonIncluded = [
  "Private car with local driver",
  "English/Hindi speaking guide",
  "Hotel pick-up & drop in Srinagar",
];
const commonExcluded = [
  "Entry tickets & pony rides",
  "Meals unless mentioned",
  "Personal expenses",
];

const kashmirDestinations: Destination[] = [
  {
    slug: "dal-lake",
    name: "Dal Lake",
    tag: "Srinagar · Water & heritage",
    filter: "Lakes & heritage",
    image: "asset:dal-lake",
    desc: "Glide past floating gardens and houseboats on a quiet shikara ride.",
    price: 2200,
    bestSeason: "All year (sunrise is best)",
    duration: "Half day",
    overview:
      "Srinagar's lake is a living neighbourhood on water — floating vegetable gardens, carved houseboats and boatmen selling flowers and saffron at dawn.",
    highlights: [
      "Sunrise shikara ride",
      "Floating vegetable market",
      "Char Chinar island",
      "Houseboat tea stop",
    ],
    included: ["1-hour shikara ride", ...commonIncluded],
    notIncluded: commonExcluded,
    goodToKnow: "The floating market starts around 5:30 am — worth the early alarm.",
  },
  {
    slug: "gulmarg",
    name: "Gulmarg",
    tag: "Snow · Gondola",
    filter: "Adventure",
    image: "asset:gulmarg",
    desc: "Take in broad alpine views, with snow sports in the winter season.",
    price: 6500,
    bestSeason: "Dec–Mar for snow, May–Sep for meadows",
    duration: "Full day",
    overview:
      "A high meadow ringed by peaks, home to one of the world's highest cable cars and Kashmir's best-known ski slopes.",
    highlights: [
      "Gondola Phase 1 & 2",
      "Snow play or skiing in winter",
      "Wildflower meadows in summer",
      "St. Mary's Church",
    ],
    included: ["Return transfer from Srinagar", ...commonIncluded.slice(1)],
    notIncluded: ["Gondola tickets", "Ski gear rental", ...commonExcluded.slice(2)],
    goodToKnow: "Book gondola tickets early in peak season; Phase 2 can close in high winds.",
  },
  {
    slug: "pahalgam",
    name: "Pahalgam",
    tag: "Lidder Valley",
    filter: "Valleys & meadows",
    image: "asset:pahalgam",
    desc: "Follow the Lidder River through pine country and open valley scenery.",
    price: 4800,
    bestSeason: "Apr–Oct",
    duration: "Full day",
    overview:
      "A riverside valley town that opens onto pine forest, meadows and the trails toward Aru and Chandanwari.",
    highlights: [
      "Lidder riverside walk",
      "Aru Valley",
      "Chandanwari snow point",
      "Baisaran meadow",
    ],
    included: ["Return transfer from Srinagar", ...commonIncluded.slice(1)],
    notIncluded: ["Local union cab for side valleys", ...commonExcluded],
    goodToKnow: "Side valleys use local taxis only — your guide arranges them on the day.",
  },
  {
    slug: "mughal-gardens",
    name: "Mughal Gardens",
    tag: "Srinagar · Heritage",
    filter: "Lakes & heritage",
    image: "asset:srinagar",
    desc: "Explore terraced gardens, water channels and historic chinar trees.",
    price: 1500,
    bestSeason: "Apr–Nov (autumn chinar colours in Oct–Nov)",
    duration: "Half day",
    overview:
      "Four centuries-old royal gardens step down the hills toward Dal Lake, with fountains, terraces and giant chinar trees.",
    highlights: ["Nishat Bagh", "Shalimar Bagh", "Chashme Shahi spring", "Pari Mahal viewpoint"],
    included: commonIncluded,
    notIncluded: commonExcluded,
    goodToKnow: "Gardens are closed on some public holidays; mornings are quietest.",
  },
  {
    slug: "sonamarg",
    name: "Sonamarg",
    tag: "High alpine meadow",
    filter: "Adventure",
    image: "asset:sonamarg",
    desc: "A mountain-valley day among the Sindh River and glacier-country views.",
    price: 5500,
    bestSeason: "May–Oct",
    duration: "Full day",
    overview:
      "The 'meadow of gold' sits at the gateway to Ladakh, with the Sindh River, glaciers and trekking routes all around.",
    highlights: [
      "Thajiwas Glacier",
      "Sindh River viewpoints",
      "Pony ride to the snowline",
      "Zero Point (road permitting)",
    ],
    included: ["Return transfer from Srinagar", ...commonIncluded.slice(1)],
    notIncluded: ["Ponies & sledges", ...commonExcluded],
    goodToKnow: "The road can close in winter — we confirm access before you travel.",
  },
  {
    slug: "betaab-valley",
    name: "Betaab Valley",
    tag: "Pahalgam · Pine country",
    filter: "Valleys & meadows",
    image: "asset:betaab",
    desc: "Spend an easy-paced day beside clear streams and forested slopes.",
    price: 4200,
    bestSeason: "Apr–Oct",
    duration: "Half day (from Pahalgam)",
    overview:
      "A green, walkable valley with a clear stream and pine forest, named after the film once shot here.",
    highlights: ["Streamside picnic", "Forest walk", "Photo points", "Combine with Aru Valley"],
    included: commonIncluded,
    notIncluded: ["Local union cab", ...commonExcluded],
    goodToKnow: "Best combined with an overnight stay in Pahalgam.",
  },
  {
    slug: "doodhpathri",
    name: "Doodhpathri",
    tag: "Meadow escape",
    filter: "Valleys & meadows",
    image: "asset:doodhpathri",
    desc: "Discover rolling grassland and flowing water beneath the Pir Panjal.",
    price: 3800,
    bestSeason: "May–Oct",
    duration: "Full day",
    overview:
      "A quieter alternative to the famous valleys, with open meadows and a milky-white stream.",
    highlights: ["Meadow walks", "Shaliganga stream", "Shepherd huts", "Pine forests"],
    included: ["Return transfer from Srinagar", ...commonIncluded.slice(1)],
    notIncluded: ["Ponies", ...commonExcluded],
    goodToKnow: "Facilities are basic — bring a snack and a warm layer.",
  },
  {
    slug: "tulip-garden",
    name: "Tulip Garden",
    tag: "Spring season",
    filter: "Seasonal",
    image: "asset:tulip",
    desc: "See Srinagar's celebrated spring blooms when the garden is open.",
    price: 1200,
    bestSeason: "Late Mar–Apr only",
    duration: "2–3 hours",
    overview:
      "Terraces of tulips in every colour, with the Zabarwan hills behind — open for a few weeks each spring.",
    highlights: ["Tulip terraces", "Zabarwan hill views", "Combine with Botanical Garden"],
    included: commonIncluded,
    notIncluded: ["Entry ticket", ...commonExcluded.slice(1)],
    goodToKnow: "Opening dates change each year with the weather — ask us before booking.",
  },
  {
    slug: "aharbal-falls",
    name: "Aharbal Falls",
    tag: "Waterfall · Kulgam",
    filter: "Adventure",
    image: "asset:aharbal",
    desc: "Visit a dramatic mountain cascade surrounded by forest and rock.",
    price: 3900,
    bestSeason: "May–Oct",
    duration: "Full day",
    overview:
      "The Veshaw River drops through a rocky gorge in a powerful, roaring waterfall surrounded by pine forest.",
    highlights: ["Waterfall viewpoints", "Forest trails", "Kulgam countryside drive"],
    included: ["Return transfer from Srinagar", ...commonIncluded.slice(1)],
    notIncluded: commonExcluded,
    goodToKnow: "Rocks near the water are slippery — stay behind the railings.",
  },
  {
    slug: "yusmarg",
    name: "Yusmarg",
    tag: "Meadows · Budgam",
    filter: "Valleys & meadows",
    image: "asset:yusmarg",
    desc: "Take a slower walk through open meadows, pine forest and mountain views.",
    price: 3600,
    bestSeason: "Apr–Oct",
    duration: "Full day",
    overview:
      "A peaceful meadow close to Srinagar, popular with families for walks, pony rides and picnics.",
    highlights: ["Nilnag lake walk", "Doodh Ganga river", "Pony rides", "Picnic meadows"],
    included: ["Return transfer from Srinagar", ...commonIncluded.slice(1)],
    notIncluded: ["Ponies", ...commonExcluded],
    goodToKnow: "Good pick for a relaxed day with children or older travellers.",
  },
  {
    slug: "gurez-valley",
    name: "Gurez Valley",
    tag: "Himalayan frontier",
    filter: "Adventure",
    image: "asset:gurez",
    desc: "Journey to a remote valley of river bends, villages and high peaks.",
    price: 7800,
    bestSeason: "Jun–Sep",
    duration: "2–3 days recommended",
    overview:
      "A remote valley along the Kishanganga River, with wooden villages, Habba Khatoon peak and few crowds.",
    highlights: ["Habba Khatoon peak", "Kishanganga river", "Dawar village", "Razdan Pass drive"],
    included: ["Transfer from Srinagar", ...commonIncluded.slice(1), "Permit assistance"],
    notIncluded: ["Homestay nights", ...commonExcluded],
    goodToKnow: "Carry ID — permits are checked. Mobile network is limited.",
  },
  {
    slug: "verinag-spring",
    name: "Verinag Spring",
    tag: "Anantnag · Heritage",
    filter: "Lakes & heritage",
    image: "asset:verinag",
    desc: "See the clear spring and Mughal-era garden at the source of the Jhelum.",
    price: 3200,
    bestSeason: "Apr–Nov",
    duration: "Full day",
    overview:
      "An octagonal Mughal spring pool, said to be the source of the Jhelum, set in a calm garden.",
    highlights: [
      "Octagonal spring pool",
      "Mughal arcades",
      "Kokernag & Achabal gardens on the way",
    ],
    included: ["Return transfer from Srinagar", ...commonIncluded.slice(1)],
    notIncluded: commonExcluded,
    goodToKnow: "Pair with Achabal and Kokernag gardens for a full south Kashmir day.",
  },
];

/** Kashmir day trips + multi-day trips across India, abroad and pilgrimages. */
export const defaultDestinations: Destination[] = [...kashmirDestinations, ...extraDestinations];

export const destinationFilters = [
  "All places",
  "Valleys & meadows",
  "Lakes & heritage",
  "Adventure",
  "Seasonal",
];

export type Experience = {
  id: string;
  icon: string;
  name: string;
  desc: string;
  price: number;
  unit: string;
  badge: string;
  category: string;
  /** Detail page content (all optional — admin-created activities fall back to sensible defaults). */
  image?: string;
  overview?: string;
  highlights?: string[];
  duration?: string;
  location?: string;
  included?: string[];
  goodToKnow?: string;
  /** Admin: hidden = draft; _deleted = removed built-in. */
  hidden?: boolean;
  _deleted?: boolean;
};

/** URL slug for /experiences/<slug>. */
export const experienceSlug = (x: Experience) => x.id.replace(/^exp-/, "");

export const defaultExperiences: Experience[] = [
  {
    id: "exp-houseboat",
    icon: "ship",
    name: "Luxury Houseboat Stay",
    desc: "Sleep on a hand-carved cedar houseboat with private deck & butler.",
    price: 12500,
    unit: "/ night",
    badge: "Bestseller",
    category: "Slow travel",
    image: "asset:dal-lake",
    location: "Dal & Nigeen lakes, Srinagar",
    duration: "Overnight",
    overview:
      "Stay aboard a hand-carved cedar houseboat moored on the lake, with walnut-wood panelling, a private deck for sunset tea and a host family who cooks Kashmiri breakfast.",
    highlights: [
      "Private sun deck",
      "Walnut-wood interiors",
      "Kahwa on arrival",
      "Shikara transfer to the shore",
    ],
    included: ["Houseboat room for 2", "Breakfast & kahwa", "Shikara transfer"],
    goodToKnow: "Nigeen Lake is quieter than Dal if you want a calm night.",
  },
  {
    id: "exp-gondola",
    icon: "snow",
    name: "Gulmarg Gondola + Ski",
    desc: "Phase-2 gondola pass with gear, instructor and gourmet lunch.",
    price: 6800,
    unit: "/ person",
    badge: "Adventure",
    category: "Adventure",
    image: "asset:gulmarg",
    location: "Gulmarg",
    duration: "Full day",
    overview:
      "Ride both phases of the Gulmarg Gondola to Apharwat, then spend the day skiing or snowboarding with a certified instructor and a hot lunch at the top.",
    highlights: [
      "Phase 1 & 2 gondola",
      "Ski or snowboard lesson",
      "Gear rental",
      "Lunch at Kongdori",
    ],
    included: ["Gondola tickets", "Instructor", "Ski gear", "Lunch"],
    goodToKnow: "Phase 2 closes in strong winds — mornings are the safest bet.",
  },
  {
    id: "exp-shikara-dinner",
    icon: "food",
    name: "Shikara Sunset Dinner",
    desc: "Candle-lit Wazwan feast served as you glide across Dal Lake.",
    price: 4200,
    unit: "/ couple",
    badge: "Romantic",
    category: "Food & craft",
    image: "asset:dal-lake",
    location: "Dal Lake, Srinagar",
    duration: "3 hours",
    overview:
      "A candle-lit shikara glides across Dal Lake at sunset while a Wazwan dinner is served on board — the most romantic evening in Srinagar.",
    highlights: [
      "Sunset on the lake",
      "Candle-lit shikara",
      "Wazwan dinner",
      "Floating market stop",
    ],
    included: ["Private shikara", "Dinner for two", "Hotel transfers"],
    goodToKnow: "Bring a shawl — the lake gets chilly after sunset, even in summer.",
  },
  {
    id: "exp-heli",
    icon: "crown",
    name: "Heli Tour of the Peaks",
    desc: "20-minute scenic helicopter flight over the Himalayan ranges.",
    price: 18900,
    unit: "/ flight",
    badge: "Exclusive",
    category: "Adventure",
    image: "asset:sonamarg",
    location: "Srinagar / Pahalgam",
    duration: "20 minutes",
    overview:
      "A short scenic helicopter flight over snow peaks, glaciers and valleys — the view you can't get from the road.",
    highlights: ["Glacier views", "Valley flyover", "Photo stops", "Certified operator"],
    included: ["Helicopter seat", "Transfers to helipad"],
    goodToKnow: "Flights depend on weather and carry a strict weight limit per passenger.",
  },
  {
    id: "exp-wazwan",
    icon: "food",
    name: "Wazwan Chef's Table",
    desc: "Seven-course royal Kashmiri feast cooked by a master waza in his home kitchen.",
    price: 5900,
    unit: "/ person",
    badge: "Foodie",
    category: "Food & craft",
    image: foodImage,
    location: "Srinagar",
    duration: "3 hours",
    overview:
      "Sit at a master waza's table for a multi-course Wazwan — rista, rogan josh, gushtaba — and learn the story behind each dish.",
    highlights: [
      "Seven-course Wazwan",
      "Meet the waza",
      "Traditional trami sharing",
      "Kahwa & sweets",
    ],
    included: ["Full meal", "Transfers"],
    goodToKnow: "Vegetarian Wazwan can be arranged with notice.",
  },
  {
    id: "exp-snowmobile",
    icon: "flame",
    name: "Snowmobile Safari",
    desc: "Rev across frozen Gulmarg slopes with a pro guide.",
    price: 3500,
    unit: "/ ride",
    badge: "Thrill",
    category: "Adventure",
    image: "asset:gulmarg",
    location: "Gulmarg",
    duration: "30\u201360 minutes",
    overview:
      "Ride a snowmobile across Gulmarg's winter slopes with a guide, stopping for photos at the snow points.",
    highlights: ["Guided ride", "Snow point photo stops", "All safety gear"],
    included: ["Snowmobile & guide", "Helmet & gear"],
    goodToKnow: "Winter only, roughly December to March.",
  },
  {
    id: "exp-craft-tour",
    icon: "craft",
    name: "Saffron Fields & Pashmina Atelier",
    desc: "Meet growers in Pampore, then watch pashmina hand-spun on a charkha.",
    price: 2400,
    unit: "/ person",
    badge: "Culture",
    category: "Food & craft",
    image: "asset:tulip",
    location: "Pampore & Srinagar",
    duration: "Half day",
    overview:
      "Walk the saffron fields of Pampore with a grower, then watch pashmina being hand-spun and woven in an artisan workshop.",
    highlights: ["Saffron fields", "Pashmina spinning", "Artisan workshop", "Kahwa with growers"],
    included: ["Guide", "Transfers", "Kahwa"],
    goodToKnow: "Saffron flowers bloom only in late October to early November.",
  },
  {
    id: "exp-tarsar-trek",
    icon: "mountain",
    name: "Alpine Lakes Trek",
    desc: "A guided multi-day trek through high meadows and glacial lake country, subject to seasonal access.",
    price: 6200,
    unit: "/ person",
    badge: "Trekking",
    category: "Adventure",
    image: "asset:gurez",
    location: "Aru, Pahalgam",
    duration: "4\u20136 days",
    overview:
      "A guided trek through alpine meadows to Kashmir's high glacial lakes, with camping, cooks and ponies arranged.",
    highlights: ["Alpine lakes", "Meadow camping", "Expert trek leader", "Pony support"],
    included: ["Tents & meals", "Trek leader & cook", "Permits"],
    goodToKnow: "Best July–September; good fitness required.",
  },
  {
    id: "exp-kashmiri-cooking",
    icon: "food",
    name: "Kashmiri Home Cooking",
    desc: "Prepare regional dishes with a local host, then share the meal together.",
    price: 3200,
    unit: "/ person",
    badge: "Local table",
    category: "Food & craft",
    image: foodImage,
    location: "Srinagar",
    duration: "3 hours",
    overview:
      "Cook Kashmiri home-style dishes alongside a local host in her kitchen, then sit down and share the meal together.",
    highlights: ["Market visit", "Hands-on cooking", "Family meal", "Recipe card"],
    included: ["Ingredients", "Meal", "Host"],
    goodToKnow: "Tell us about allergies when booking.",
  },
  {
    id: "exp-artisan-workshop",
    icon: "craft",
    name: "Papier-Mâché Workshop",
    desc: "Try the careful painting techniques behind Kashmir's decorated crafts.",
    price: 2600,
    unit: "/ person",
    badge: "Hands-on",
    category: "Food & craft",
    image: "asset:srinagar",
    location: "Old Srinagar",
    duration: "2 hours",
    overview:
      "Learn the patient painting techniques behind Kashmir's papier-mâché in a family workshop, and take home a piece you painted.",
    highlights: ["Meet the artisans", "Paint your own piece", "Workshop tour"],
    included: ["Materials", "Your finished piece"],
    goodToKnow: "Pieces need a day to dry — we deliver them to your hotel.",
  },
  {
    id: "exp-old-srinagar-photo",
    icon: "camera",
    name: "Old Srinagar Photo Walk",
    desc: "A relaxed guided walk through historic lanes, timber architecture and riverside scenes.",
    price: 2800,
    unit: "/ walk",
    badge: "City walk",
    category: "Slow travel",
    image: "asset:srinagar",
    location: "Old Srinagar",
    duration: "3 hours",
    overview:
      "A relaxed guided photo walk through the old city's lanes, timber shrines and Jhelum riverside ghats.",
    highlights: ["Khanqah-e-Moula", "Jhelum bridges", "Old bakeries", "Spice market"],
    included: ["Local guide", "Kahwa stop"],
    goodToKnow: "Mornings have the softest light and the fewest crowds.",
  },
];

export type Faq = { q: string; a: string };

export const defaultFaq: Faq[] = [
  {
    q: "When is the best time to visit Kashmir?",
    a: "April–June for gardens and meadows, September–November for clear skies and autumn colours, and December–March for snow in Gulmarg.",
  },
  {
    q: "Can I customise a package?",
    a: "Yes. Add excursions and experiences to your cart, use the AI planner, or send us an enquiry and we'll tailor the plan.",
  },
  {
    q: "Is Kashmir suitable for families and older travellers?",
    a: "Yes — many places like Dal Lake, the Mughal Gardens and Yusmarg are easy-paced. Tell us about your group and we'll suggest the right pace.",
  },
  {
    q: "What should I pack?",
    a: "Layers in every season, a warm jacket for the mountains, comfortable walking shoes, and snow gear in winter (rentable locally).",
  },
  {
    q: "How do I pay?",
    a: "Add items to your cart and check out online. Our team confirms your booking after payment.",
  },
];

export type Contact = { whatsapp: string; phone: string; email: string };
export const defaultContact: Contact = { whatsapp: "", phone: "", email: "" };

/** Text and look of each home section, editable by admins. */
export type SectionStyles = {
  hero_badge: string;
  hero_title: string;
  hero_highlight: string;
  hero_subtitle: string;
  hero_image: string;
  /** "image" (default) or "video". */
  hero_media: string;
  /** MP4/WebM file URL or a YouTube link; the hero image is used as poster & fallback. */
  hero_video_url: string;
  hero_overlay_opacity: number; // 0–100
  hero_gradient_opacity: number;
  card_overlay_opacity: number; // 0–100
  planner_gradient_opacity: number;
  packages_gradient_opacity: number;
  cta_gradient_opacity: number;
  destinations_title: string;
  destinations_subtitle: string;
  experiences_title: string;
  reviews_title: string;
  faq_title: string;
  enquiry_title: string;
  packages_title: string;
  planner_title: string;
  planner_subtitle: string;
  footer_cta_title: string;
  footer_cta_subtitle: string;
  footer_cta_button: string;
  trips_title: string;
  trips_subtitle: string;
  themes_title: string;
  themes_subtitle: string;
  instagram_title: string;
  why_title: string;
  about_title: string;
  about_text: string;
  about_text_2: string;
  show_sample_reviews: boolean;
  popup_enabled: boolean;
  popup_delay_seconds: number;
  popup_title: string;
  popup_subtitle: string;
  exit_popup_enabled: boolean;
  exit_popup_badge: string;
  exit_popup_title: string;
  exit_popup_subtitle: string;
  heading_font: string;
  body_font: string;
  primary_color: string;
  accent_color: string;
  gold_color: string;
  gradient_start: string;
  gradient_end: string;
};

export const defaultSectionStyles: SectionStyles = {
  hero_badge: "Kashmir travel, planned by locals",
  hero_title: "Paradise on Earth,",
  hero_highlight: "made just for you.",
  hero_subtitle:
    "Houseboats on Dal Lake, snow in Gulmarg, meadows in Pahalgam — trips handcrafted by a Srinagar team, with an AI planner to sketch yours in seconds.",
  hero_image: "asset:hero",
  hero_media: "image",
  hero_video_url: "",
  hero_overlay_opacity: 55,
  hero_gradient_opacity: 55,
  card_overlay_opacity: 85,
  planner_gradient_opacity: 90,
  packages_gradient_opacity: 90,
  cta_gradient_opacity: 100,
  destinations_title: "Find your kind of *Kashmir*.",
  destinations_subtitle:
    "From a quiet lake morning to high mountain valleys, find a place that suits your pace.",
  experiences_title: "Little extras that make the *whole trip*.",
  reviews_title: "Loved by *travellers*.",
  faq_title: "Things people *always* ask.",
  enquiry_title: "Got a place in mind? *Let's build the trip.*",
  packages_title: "Kashmir packages, *ready to book*.",
  planner_title: "Tell us your vibe — get a *tailor-made* Kashmir plan.",
  planner_subtitle: "AI Travel Concierge",
  footer_cta_title: "Wherever you want to go, *we'll get you there.*",
  footer_cta_subtitle:
    "Tell us a place, a month and a budget. We'll come back with a Kashmir trip you'll talk about for years.",
  footer_cta_button: "Plan my trip with AI",
  trips_title: "Trips that have travellers *coming back* for more.",
  trips_subtitle:
    "Our most-loved trips this season — from snow-dusted Kashmir to island beaches and pilgrimages.",
  themes_title: "Trips for every kind of traveller.",
  themes_subtitle:
    "Couples, big groups, sacred pilgrimages or a passport-stamping escape abroad — pick your vibe and we'll handle the rest.",
  instagram_title: "Loved on *Instagram*.",
  why_title: "Not just a booking site. *A local travel team.*",
  about_title: "We started with one idea — *travel should feel personal.*",
  about_text:
    "KashmirVale began in Srinagar with a simple frustration: rushed itineraries and packages that never showed travellers the Kashmir we grew up with. So we plan every trip the way we would for family — the right houseboat, the right driver, the right time to be at the lake.",
  about_text_2:
    "Today we plan Kashmir and beyond — Himalayan road trips, island escapes, pilgrimages and trips abroad — with the same small team and the same care.",
  show_sample_reviews: true,
  popup_enabled: true,
  popup_delay_seconds: 5,
  exit_popup_enabled: true,
  exit_popup_badge: "Exclusive deal",
  exit_popup_title: "Wait! Get up to *₹3,000 off* your trip.",
  exit_popup_subtitle:
    "Leave your number and we'll send the offer with a tailored quote on WhatsApp within minutes.",
  popup_title: "Get a tailored quote for your trip",
  popup_subtitle:
    "Tell us where and when — our team sends a personalised plan and price on WhatsApp.",
  primary_color: "",
  accent_color: "",
  gold_color: "",
  gradient_start: "",
  gradient_end: "",
  heading_font: "Cabinet Grotesk",
  body_font: "Manrope",
};

/**
 * SAMPLE reviews shown (with a visible "Sample" label) only until real approved
 * reviews exist. Replace them by approving genuine reviews in the admin portal.
 */
export type SampleReview = {
  author_name: string;
  destination: string;
  rating: number;
  comment: string;
};
export const sampleReviews: SampleReview[] = [
  {
    author_name: "Sample traveller",
    destination: "Signature Kashmir",
    rating: 5,
    comment:
      "Houseboat night on Dal Lake, a clear day in Gulmarg and a driver who knew every chai stop. Exactly the pace we wanted.",
  },
  {
    author_name: "Sample traveller",
    destination: "Gulmarg",
    rating: 5,
    comment:
      "The team checked the gondola status for us the evening before and moved our day around the weather. Saved the trip.",
  },
  {
    author_name: "Sample traveller",
    destination: "Pahalgam",
    rating: 5,
    comment:
      "Travelled with my parents — everything was arranged at an easy pace, with hotels close to the river.",
  },
  {
    author_name: "Sample traveller",
    destination: "Coorg & Chikmagalur",
    rating: 5,
    comment:
      "Great group, coffee estate stay and a well-organised trip captain. Would book the next weekend trip again.",
  },
  {
    author_name: "Sample traveller",
    destination: "Bali",
    rating: 5,
    comment:
      "Visa guidance, hotels and the Nusa Penida day were all handled. Felt looked after from start to finish.",
  },
  {
    author_name: "Sample traveller",
    destination: "Vaishno Devi",
    rating: 5,
    comment:
      "Helicopter tickets, Katra stay and darshan timings were sorted before we arrived. Very smooth for my grandmother.",
  },
];
