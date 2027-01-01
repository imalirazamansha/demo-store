/* ================= CONFIG =================
   Supabase project keys — admin dashboard isi database se chalta hai.
   (anon key public hoti hai; asal security database policies (RLS) se hai.) */
const SUPABASE_URL = "https://vyiwiqcbituttdjgsuwe.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5aXdpcWNiaXR1dHRkamdzdXdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1MTQ0MTYsImV4cCI6MjEwODA5MDQxNn0.fQDW8_b27GzTpu5XBi_Nqw12mmJlJodE0yB3Ei1KLNo";

/* FE-P4: agar supabase-js CDN aur local copy dono fail ho jayein to script.js
   yahin ruk jaye aur #cdnError banner dikhaye (index.html ke end par hai) —
   baghair client ke neeche ka code `window.supabase` par throw karega. */
if (!window.supabase){
  try { var _ce = document.getElementById("cdnError"); if (_ce) _ce.hidden = false; } catch (e) {}
  throw new Error("supabase-js load nahi hua (CDN + local copy dono fail)");
}

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const fmt = n => "Rs." + Number(n || 0).toLocaleString("en-PK");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* V3 Part B security: escapeHtml = esc (wahi naam jo admin files mein hai).
   safeUrl: sirf http(s) ya relative URLs ko jaane deta hai — javascript:,
   data:text/html, vbscript: jaise schemes ko khaali kar deta hai, taa ke
   admin se aayi image/link values se XSS na ho. */
const escapeHtml = esc;
function safeUrl(u){
  const t = String(u || "").trim();
  if (!t) return "";
  let out = "";
  if (/^https?:\/\//i.test(t)) out = t;
  else if (t.startsWith("/") || t.startsWith("./") || t.startsWith("../")) out = t;
  else if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) out = t; /* relative path, koi scheme nahi */
  else return "";
  /* Attribute-breakout guard (X-1): " ' < > ` aur space ko percent-encode
     karein — warna src="${...}"/href="${...}" se bahar nikal kar event
     handler inject ho sakta hai (staff-reachable stored XSS, product
     image-URL input se). Scheme blocking upar waisa hi rehta hai. */
  return out.replace(/["'<>` ]/g, c => ({"\"": "%22", "'": "%27", "<": "%3C", ">": "%3E", "`": "%60", " ": "%20"}[c]));
}
/* Product image placeholder (F-7): koi image na ho to <img src=""> kabhi
   render na ho — ye data-URI placeholder lagta hai (koi network nahi). */
const PLACEHOLDER_IMG = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="100%" height="100%" fill="#eef2f0"/><text x="50%" y="50%" font-size="40" fill="#8a9a94" text-anchor="middle" font-family="sans-serif">ShopNest</text></svg>');
/* safeUrl ya placeholder — kabhi khaali string nahi lotata. */
function imgSrc(u){ return safeUrl(u) || PLACEHOLDER_IMG; }

/* ---------- SVG icons (sprite index.html mein hai: #i-* stroke, #b-* brand) ---------- */
const icon = (name, cls) => `<svg class="ic ${cls || ""}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const brandIcon = name => `<svg class="ic" aria-hidden="true"><use href="#b-${name}"/></svg>`;
/* Admin (Part A) ke FONTS ka mirror — legacy string font_family resolve karne ke liye. */
const STORE_FONTS = {
  "": { name: "", stack: "", google: "" },
  "Poppins": { name: "Poppins", stack: "'Poppins', system-ui, sans-serif", google: "Poppins:wght@400;500;600;700;800" },
  "Inter": { name: "Inter", stack: "'Inter', system-ui, sans-serif", google: "Inter:wght@400;500;600;700;800" },
  "Roboto": { name: "Roboto", stack: "'Roboto', system-ui, sans-serif", google: "Roboto:wght@400;500;700" },
  "Montserrat": { name: "Montserrat", stack: "'Montserrat', system-ui, sans-serif", google: "Montserrat:wght@400;500;600;700;800" },
  "Playfair Display": { name: "Playfair Display", stack: "'Playfair Display', Georgia, serif", google: "Playfair+Display:wght@500;600;700;800" },
  "Rubik": { name: "Rubik", stack: "'Rubik', system-ui, sans-serif", google: "Rubik:wght@400;500;600;700" }
};
/* ---------- V3.2 Style Editor validation ----------
   Color values sirf tab style mein lagti hain jab ye validator pass kare:
   #RRGGBB hex ya chhoti allowlist ke named colors. javascript:, data:,
   url(...) ya koi aur raw string yahan se kabhi style mein nahi jaati. */
const STYLE_NAMED_COLORS = ["white", "black", "red", "green", "blue", "pink", "orange", "purple", "navy", "teal", "maroon", "gold", "cream", "beige", "grey", "gray", "brown", "yellow", "transparent"];
function validStyleColor(v){
  const t = String(v || "").trim();
  if (!t) return "";
  if (/^#[0-9a-fA-F]{6}$/.test(t)) return t;
  const low = t.toLowerCase();
  return STYLE_NAMED_COLORS.indexOf(low) !== -1 ? low : "";
}
function clampStyleRadius(v){
  const n = parseInt(v, 10);
  if (!Number.isFinite(n)) return "";
  return Math.min(30, Math.max(0, n));
}
const STYLE_SHADOWS = ["", "none", "soft", "strong"];
const STYLE_SHADOW_VALUES = { none: "none", soft: "0 10px 26px rgba(10,43,78,.10)", strong: "0 22px 46px rgba(10,43,78,.22)" };
const STYLE_FONT_SIZES = { S: "12px", M: "14px", L: "16px" };
/* Style Editor wale section keys (SECTION_NODE_IDS ka subset — trust strip
   is list mein nahi, us ka style theme se hi aata hai). */
const STYLE_SECTION_KEYS = ["hero", "categories", "best_sellers", "all_products", "promos", "hot", "new_arrivals", "deals", "budget", "about", "how_to_order", "faq", "testimonials"];
/* Hex color ko halka/gahra karna (theme hover shades ke liye). amt: -1..1 */
function shade(hex, amt){
  const n = parseInt(String(hex).slice(1), 16);
  if (!Number.isFinite(n)) return hex;
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p) + r; g = Math.round((t - g) * p) + g; b = Math.round((t - b) * p) + b;
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/* Storefront defaults. Admin Settings in values ko settings table se override kar sakta hai. */
const DEFAULT_SETTINGS = {
  store_name: "ShopNest",
  announcements: [
    "{STORE} — PAKISTAN KA SMART STORE",
    "CASH ON DELIVERY ALL OVER PAKISTAN",
    "FAST DELIVERY 3–5 DAYS",
    "HOT DEALS — LIMITED STOCK"
  ],
  hero: [
    {
      pill: "MEGA SALE — 50% TAK OFF",
      title: "SMART GADGETS, SMART LIFE!",
      subtitle: "Pakistan ke best smart gadgets — quality checked, Cash on Delivery ke saath, seedha aapke ghar tak.",
      button: "SHOP BEST SELLERS",
      image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1200&q=80",
      visible: true
    },
    {
      pill: "AUDIO, WEARABLES & MORE",
      title: "HAR GHAR KI ZAROORAT!",
      subtitle: "Headphones, smart watches aur roz-marra ke useful products | honest prices aur fast dispatch.",
      button: "SHOP DEALS",
      image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80",
      visible: true
    }
  ],
  /* Homepage sections on/off — admin Settings se toggle hote hain. */
  sections: { best: true, hot: true, arrivals: true, deals: true, budget: true, about: true, howto: true, faq: true, reviews: true, promos: true },
  /* Footer policy pages — admin Settings se text edit hota hai; khaali ho to built-in default text. */
  policies: { shipping: "", refund: "", privacy: "", terms: "", contact: "" },
  /* Store profile — logo image + footer contact lines. */
  profile: { logo_url: "", email: "", phone: "", address: "" },
  promo: [
    {
      kicker: "HOME ESSENTIALS",
      heading: "GHAR KE LIYE SMART CHOICE",
      text: "Waqt aur mehnat dono bachayein — smart home products jo roz ka kaam asaan kar dein.",
      category: "Home & Living"
    },
    {
      kicker: "STYLE & FASHION",
      heading: "LOOK BHI, COMFORT BHI",
      text: "Trending fashion essentials — quality checked aur Cash on Delivery ke saath.",
      category: "Fashion"
    }
  ],
  about_heading: "PAKISTAN KA SMART STORE",
  about_text: "ShopNest par hum sirf wohi products rakhte hain jo pehle test kiye jayein. Har order dispatch se pehle quality-check hota hai aur payment Cash on Delivery hai — pehle product aapke haath mein, phir paisay. Poore Pakistan mein fast dispatch, aur damaged ya wrong product par easy exchange. Smart shopping, bina tension!",
  /* --- V3.3 Content (admin "Content" tab; key maujood na ho to ye defaults) --- */
  howSteps: [
    { title: "PRODUCT CHUNEIN", text: "Apni pasand ka product select karein aur details achi tarah parhein." },
    { title: "ORDER FORM BHAREIN", text: "Naam, mobile number, city aur mukammal address likhein." },
    { title: "CONFIRMATION CALL", text: "Humari team call karke order aur address confirm karegi." },
    { title: "DELIVERY PE PAYMENT", text: "Product milne par Cash on Delivery mein payment karein." }
  ],
  faqs: [
    { q: "Kya Cash on Delivery available hai?", a: "Ji haan, poore Pakistan mein Cash on Delivery available hai. Product milne ke baad payment karein." },
    { q: "Delivery kitne din mein hoti hai?", a: "Aam taur par delivery 3–5 working days mein ho jati hai. Kuch shehron mein is se jaldi bhi mil sakti hai." },
    { q: "Order confirm kaise hoga?", a: "Order place karne ke baad humari team aapko call karke naam, address aur product details confirm karegi." },
    { q: "Agar product damaged ya wrong aa jaye to?", a: "Damaged ya wrong product ki soorat mein hum se foran rabta karein. Policy ke mutabiq easy exchange ki sahulat available hai." },
    { q: "Kya products original aur tested hain?", a: "Har product dispatch se pehle quality-check aur test kiya jata hai taa ke aapko sahi aur working product mile." }
  ],
  reviews: [
    { product: "Luxury Perfume — 100ml", name: "Ahmed Raza", city: "Lahore", rating: 4.8, text: "Product bilkul tasveer jaisa mila. Quality boht achi hai aur delivery bhi time par ho gayi." },
    { product: "Wireless Noise-Cancelling Headphones", name: "Fatima Khan", city: "Karachi", rating: 4.8, text: "Cash on Delivery ki wajah se bina tension order kiya. Packing aur product dono zabardast thay." },
    { product: "Running Sneakers — Lightweight", name: "Usman Ali", city: "Islamabad", rating: 4.7, text: "Price ke hisaab se quality boht behtar hai. Main apni family ko bhi recommend karoon ga." },
    { product: "Mechanical Keyboard — RGB", name: "Ayesha Noor", city: "Faisalabad", rating: 4.7, text: "Order confirm karne ke liye call aayi aur do din mein parcel mil gaya. Boht satisfied hoon." }
  ],
  budgetTiles: [
    { label: "UNDER", amount: "Rs.1,499", note: "Choti price, smart choice", budget: "1499" },
    { label: "UNDER", amount: "Rs.1,999", note: "Roz-marra ki essentials", budget: "1999" },
    { label: "UNDER", amount: "Rs.2,999", note: "Value picks, zyada faida", budget: "2999" },
    { label: "★ TOP PICKS", amount: "HIGHEST RATED", note: "Customers ki pehli pasand", budget: "top" }
  ],
  trustItems: [
    { title: "CASH ON DELIVERY", sub: "Pay when it arrives" },
    { title: "FAST DELIVERY", sub: "3–5 days, all Pakistan" },
    { title: "QUALITY CHECKED", sub: "Tested before dispatch" },
    { title: "EASY EXCHANGE", sub: "On damaged items" }
  ],
  whatsapp_number: "",
  delivery_fee_flat: null, /* [FLAT-FEE] null = unset (per-product-once fallback); number, 0 = FREE, = flat fee per order */
  free_delivery_min: null, /* [FREE-DELIVERY] null = no threshold; number = subtotal >= this => delivery FREE */
   /* [MEGA-SALE] Sale end date (2026-12-10): ISO date string ya null; null = rolling (har raat 23:59:59 reset). */
   mega_sale_end: null,
   /* [LIVE-COUNTER] Live counter panel (2026-12-08): sold/viewing/stock display controls. */
   live_show: true,
   live_sold_min: 8,
   live_sold_max: 45,
   live_view_min: 3,
   live_view_max: 25,
   live_step: 2,
   live_interval_sec: 5,
   live_stock_show: true,
   live_stock_limit: 5,
  /* --- V3.6 Playful Pop layout: Instagram reels + blog (Content tab se) --- */ instaHandle: "", instaReels: [], blogPosts: [], showReels: true, showBlog: true, /* --- V3.9 Fashion options + editable section/PDP text --- */ showSizes: true, showColors: true, showDisclaimer: true, sectionText: {}, pdpText: { details: "", related: "", delivery: "" }, /* --- V3.10 Luxury theme content (Festive tiles, Collection tabs, Editorial banner) --- */ luxuryTiles: [], luxuryTabs: [], luxuryBanner: { img: "", eyebrow: "", title: "", button: "", cat: "" }, /* --- V3.11 Luxury: Ready To Wear tabs + Editorial slider --- */ luxuryRtwTabs: [], luxuryBanners: [], collectionPages: [], /* --- V5 Phase 4: custom pages (har theme, menu + SEO) --- */ customPages: [], funnelPages: [], landingPages: [], /* --- V5 Phase 5: Meta (Pixel + CAPI) + custom code (har theme) --- */ meta: { pixelId: "", capiEnabled: false, testEventCode: "", hasCapiToken: false, capiTokenLast4: "" }, customCode: { head: "", body: "" }, webtools: { ga4Id: "", tiktokPixelId: "", gtmId: "", clarityId: "", gscVerification: "" }, waMessages: { orderConfirm: "", greeting: "", confirmEnabled: true }, reviewsEnabled: true, /* [REVIEWS-TOGGLE] default on */ /* --- V2 keys (Part A admin contract) --- */
  font_family: { name: "", stack: "", google: "" },
  theme_color: "",
  logo_url: "",
  favicon_url: "",
  socials: { facebook: "", instagram: "", tiktok: "", youtube: "", x: "", whatsapp: "" },
  menu_links: [],
  footer_links: [],
  footer_text: "",
  sections_order: null,
  custom_sections: [],
  checkout_fields: [],
  product_fields: [],
  animations: true,
  /* --- V3 theme (store admin ki choice; settings.data.theme) --- */
  theme: "",
  /* --- V3.2 Style Editor (admin "Style" tab; khaali = theme default) --- */
  style: {
    card: { radius: "", bg: "", border: "", shadow: "", titleColor: "", priceColor: "" },
    sections: {},
    buttons: { primaryBg: "", primaryColor: "", radius: "", secondaryColor: "", fontSize: "" },
    page: { headerBg: "", footerBg: "", marqueeBg: "", pageBg: "", textColor: "" },
    socialProof: { enabled: true, intervalSec: 20, durationSec: 5, entries: [] },
    sectionStyles: {},
  }
};
let SETTINGS = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
/* [DEFAULT-FIX 2026-12-27] Server pehchan (middleware DOM mein likhi) asal settings
   aane tak mehfooz rahe; default "ShopNest" usay na mitaye. */
let SETTINGS_LOADED = false;
const SERVER_STORE_NAME = (function(){ try { var el=document.getElementById("logoName")||document.getElementById("footerLogoName"); var n=el?String(el.textContent||"").trim():""; return n; } catch(e){ return ""; } })();
if (SERVER_STORE_NAME) SETTINGS.store_name = SERVER_STORE_NAME;

/* ---------- Multi-tenant state ----------
   STORE = get_public_storefront RPC se resolved row { id, slug, name, status }.
   STORE_ID null ho to FAIL-CLOSED hai (Module 4): koi products/settings load
   nahi hote aur "Store load nahi ho saka" dikhta hai — kabhi baghair store
   filter ke purana render nahi hota (kisi aur store ka data leak na ho). */
const PLATFORM_HOSTS = ["localhost", "127.0.0.1", "imalirazamansha.github.io"];
let STORE = null;
let STORE_ID = null;
let STORE_SLUG = "shopnest";

let PRODUCTS = [];
let CATEGORIES = []; /* categories table ki rows (name/image/visible/sort); fail ho to [] = products se derive */
let CAT_LIST = [];
let HERO_SLIDES = []; /* applySettings mein visible hero slides */
let appliedCoupon = null; /* { code, pct } — checkout par ek waqt mein ek hi coupon */
let activeCat = "All";
let maxPrice = null; /* V3.10 Luxury Filters sheet state (sirf Luxury toolbar se set hota hai; khaali = koi filter nahi — doosre themes par be-asar). */ let luxMinPrice = null, luxMaxPrice = null, luxOnSale = false, luxInStock = false, luxSize = null, luxCat = null, luxPcs = null, luxFabric = null;
/* Cart har store ka alag: key boot mein resolve ke baad banti hai
   ("shopnest_cart_<slug>"). Us se pehle cart khaali object hai. */
let CART_KEY = "shopnest_cart";
let cart = {};
let checkoutState = null;
let pdpId = null;
let pdpQty = 1;
let heroIndex = 0;
let heroTimer = null;
let liveTimer = null;
let liveSold = 0;
/* [PDP-REDESIGN] (2026-12-08): PDP gallery + Mega Sale countdown state. */
let pdpGalTimer = null, pdpGalIdx = 0, pdpGalImgs = [];
let pdpMegaTimer = null, pdpMegaEnd = null, pdpMegaFixed = false;
let liveVisiting = 0;

function stars(r){
  const f = Math.max(0, Math.min(5, Math.round(Number(r) || 0)));
  return "★".repeat(f) + "☆".repeat(5 - f);
}
var LANDING_PAGE = null; var LANDING_PRODUCT = null;
function findP(id){ if (LANDING_PRODUCT && LANDING_PRODUCT.id === +id) return LANDING_PRODUCT; return PRODUCTS.find(x => x.id === +id); }
/* [STEP5-REVIEWS] Har product ka reviews number 250-1400 ke darmiyan,
   product id se seeded: har product ka alag, refresh par wohi, badalta
   nahi (Math.random nahi). Server (_middleware) mein exact yehi hisaab
   hai taake refresh par pehli paint aur client number aik hi hon.
   Rating admin/asal likha ho to wohi, na ho to seeded 4.3-4.9 taake
   stars khaali na dikhein. */
function reviewSeed(p){
  var s = (p && p.id != null && String(p.id) !== "") ? ("id:" + String(p.id)) : ("name:" + String((p && p.name) || ""));
  var h = 2166136261;
  for (var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}
function seededReviews(p){
  /* Numeric id par permutation (1151 prime, step 389): alag id ka number
     hamesha alag, phir bhi 250-1400 mein aur refresh par wohi. */
  var idNum = Number(p && p.id);
  if (isFinite(idNum) && idNum > 0) return 250 + ((Math.floor(idNum) * 389 + 271) % 1151);
  return 250 + (reviewSeed(p) % 1151);
}
function seededRating(p){ return Math.round((4.3 + ((reviewSeed(p) >>> 8) % 7) / 10) * 10) / 10; }
function ratingOf(p){
  if (p && Number(p._realReviews) > 0 && Number(p._realRating) > 0) return Number(p._realRating);
  if (p && Number(p.rating) > 0) return Number(p.rating);
  return seededRating(p);
}
function reviewsOf(p){ return seededReviews(p); }
function discountOf(p){
  return p && Number(p.old) > Number(p.price) ? Math.round((1 - Number(p.price) / Number(p.old)) * 100) : 0;
}
/* Card/PDP par nazar aane wala discount %: admin ne discount_pct set kiya ho to wohi,
   warna price/old_price se auto hisaab. */
function effectivePct(p){
  const custom = p ? Number(p.discount_pct) : NaN;
  if (Number.isFinite(custom) && custom > 0) return Math.min(90, Math.round(custom));
  return discountOf(p);
}
/* Description text ko paragraphs mein render karna: khali line = naya paragraph,
   single line break = <br>. Pehle HTML escape hota hai (XSS safe). */
function descHtml(text){
  const t = String(text || "").trim();
  if (!t) return "<p>Quality checked product — dispatch se pehle test kiya jata hai.</p>";
  return t.split(/\n\s*\n/).map(block => `<p>${esc(block.trim()).replace(/\n/g, "<br>")}</p>`).join("");
}
/* Har product ki apni delivery fee (admin se set hoti hai). 0 = FREE delivery.
   Fee product par EK dafa lagti hai — quantity jitni bhi ho. */
/* [FLAT-FEE] Store-level flat delivery fee (SETTINGS.delivery_fee_flat):
   set (number, 0 = FREE) => whole order pays exactly that; unset => each
   DISTINCT product's fee once (DEC-09), regardless of sizes/quantity. */
function flatDeliveryFee(){ const f = SETTINGS && SETTINGS.delivery_fee_flat; return (typeof f === "number" && isFinite(f) && f >= 0) ? Math.floor(f) : null; }
/* [FREE-DELIVERY] Free-delivery threshold (SETTINGS.free_delivery_min):
   set (number) => subtotal >= threshold => delivery FREE (0), overriding flat fee. */
function freeDeliveryMin(){ const f = SETTINGS && SETTINGS.free_delivery_min; return (typeof f === "number" && isFinite(f) && f >= 0) ? Math.floor(f) : null; }
/* [STEP5-DELIVERY] Store ki delivery asal mein free hai ya nahi: flat fee
   0, ya flat unset aur saaray active products ki fee 0. Wording (cart
   note + shipping policy) isi se chalti hai taake "FREE Delivery" aur
   "charges lagen ge" aik saath kabhi na dikhein. */
function isFreeDeliveryStore(){
  const flat = flatDeliveryFee();
  if (flat !== null) return flat === 0;
  if (freeDeliveryMin() === 0) return true;
  const list = (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS)) ? PRODUCTS.filter(p => p && p.active !== false) : [];
  return list.length > 0 && list.every(p => feeOf(p) === 0);
}
/* [LIVE-COUNTER] Live counter config (SETTINGS.live_*): defaults + clamps; max<min => max=min. */
function liveCfg(){
     var s = (typeof SETTINGS !== "undefined" && SETTINGS) || {};
   function num(v, def, lo, hi){ var n = (typeof v === "number" && isFinite(v)) ? Math.floor(v) : def; return Math.max(lo, Math.min(hi, n)); }
   function bool(v, def){ return (typeof v === "boolean") ? v : def; }
   var sMin = num(s.live_sold_min, 8, 0, 10000);
   var sMax = num(s.live_sold_max, 45, 0, 10000); if (sMax < sMin) sMax = sMin;
   var vMin = num(s.live_view_min, 3, 0, 1000);
   var vMax = num(s.live_view_max, 25, 0, 1000); if (vMax < vMin) vMax = vMin;
   return {
        show: bool(s.live_show, true),
        soldMin: sMin, soldMax: sMax,
        viewMin: vMin, viewMax: vMax,
        step: num(s.live_step, 2, 1, 5),
        intervalSec: num(s.live_interval_sec, 5, 2, 60),
        stockShow: bool(s.live_stock_show, true),
        stockLimit: num(s.live_stock_limit, 5, 1, 100)
   };
}
/* Deterministic per-product number in [min,max] — same product always gets the same value. */
function liveSeeded(id, min, max, salt){
     if (max <= min) return min;
     var n = Math.abs(Math.floor(Number(id) || 0)) + (salt || 0);
     var h = (n * 2654435761) % 4294967296;
     return min + (h % (max - min + 1));
}
function feeOf(p){ return Math.max(0, Number(p && p.delivery_fee) || 0); }
function deliveryTotal(entries){
  if (!entries.length) return 0;
  const min = freeDeliveryMin();
  if (min !== null) {
    const sub = entries.reduce((sum, [k, q]) => { const p = findP(parseCartKey(k).id); return p ? sum + Number(p.price) * (q || 0) : sum; }, 0);
    if (sub >= min) return 0;
  }
  const flat = flatDeliveryFee();
  if (flat !== null) return flat;
  const seen = new Set();
  return entries.reduce((sum, [k]) => { const id = parseCartKey(k).id; if (seen.has(id)) return sum; seen.add(id); return sum + feeOf(findP(id)); }, 0);
}
function delivText(p){
  const f = feeOf(p);
  return f === 0 ? `${icon("truck", "ic-inline")} FREE Delivery` : `${icon("truck", "ic-inline")} Delivery: ${fmt(f)}`;
}

/* ---------- V3.6 Playful Pop layout helpers ---------- */ function isPlayful(){ return !!(ACTIVE_THEME && ACTIVE_THEME.key === "playful"); } function isLuxury(){ return !!(ACTIVE_THEME && ACTIVE_THEME.key === "luxury"); } /* ---------- V4 Phase 1: theme registry helpers (def-driven gating/dispatch) ----------    isLuxury() / isPlayful() thin wrappers rehte hain; koi branch Phase 1 mein nahi hat-ti. */ function getThemeDef(){ var key = (typeof ACTIVE_THEME !== "undefined" && ACTIVE_THEME && ACTIVE_THEME.key) ? ACTIVE_THEME.key : ""; try { return (key && window.SHOPNEST_THEME_DEF) ? (window.SHOPNEST_THEME_DEF(key) || null) : null; } catch (e){ return null; } } /* Theme-only section lists def se; na mile to purani literal values. */ function v4OnlySections(themeKey, fallback){ var d = null; try { d = window.SHOPNEST_THEME_DEF ? window.SHOPNEST_THEME_DEF(themeKey) : null; } catch (e){ d = null; } if (d && Array.isArray(d.onlySections) && d.onlySections.length) return d.onlySections.slice(); return fallback.slice(); } /* Section render dispatch table — def ke `render` naam se function. */ var THEME_SECTION_RENDERERS = { renderFestive: renderFestive, renderUnstitchedTabs: renderUnstitchedTabs, renderRtwTabs: renderRtwTabs, renderEditorial: renderEditorial, renderReels: renderReels, renderFeatured: renderFeatured, renderBlog: renderBlog, renderTrending: renderTrending }; /* Def ka renderer chalao; def/section/render na mile to purana call (fallback). */ function renderThemeSection(key, fallbackFn){ var def = getThemeDef(); var sec = null; if (def && Array.isArray(def.sections)){ for (var i = 0; i < def.sections.length; i++){ if (def.sections[i] && def.sections[i].key === key){ sec = def.sections[i]; break; } } } var fn = (sec && sec.render) ? THEME_SECTION_RENDERERS[sec.render] : null; if (typeof fn === "function") fn(); else if (typeof fallbackFn === "function") fallbackFn(); } /* V4 schema sanitizers — def ke parameters se; V3 lines jaisi values. */ function v4CleanStr(v){ return String(v || ""); } function v4SanitizeList(rawList, fields, max, keep){ if (!Array.isArray(rawList)) return null; /* null = raw khaali/ghalat type: V3 line bhi default rehne deti hai */ var out = rawList.filter(function(x){ return x && typeof x === "object"; }).map(function(x){ var o = {}; fields.forEach(function(f){ o[f] = v4CleanStr(x[f]); }); return o; }).filter(function(o){ if (keep === "all") return true; if (keep === "img") return !!o.img; if (keep === "cat") return !!o.cat; return fields.some(function(f){ return !!o[f]; }); /* keep "any" */ }); return (typeof max === "number") ? out.slice(0, max) : out; } function v4SanitizeObject(rawObj, fields){ if (!rawObj || typeof rawObj !== "object") return null; var o = {}; fields.forEach(function(f){ if (typeof rawObj[f] === "string") o[f] = rawObj[f]; }); return o; } /* V4 schema loop — def ki keys whitelist mein. ADDITIVE: V3 lines upar rehti hain aur same values likhti hain; loop unhein dobara same tarah likhta hai. Sirf `deferred` keys skip hoti hain (showDisclaimer — storefront par aaj dead hai; usay chherna behaviour change hoga, Phase 2+ ka kaam). */ function applyThemeSchema(out, raw){ var defs = window.SHOPNEST_THEME_DEFS || {}; Object.keys(defs).forEach(function(dk){ var def = defs[dk]; var schema = def && def.settingsSchema; if (!schema) return; Object.keys(schema).forEach(function(key){ var spec = schema[key]; if (!spec || spec.deferred) return; if (spec.type === "list"){ var list = v4SanitizeList(raw[key], spec.fields, spec.max, spec.keep); if (list !== null) out[key] = list; } else if (spec.type === "string"){ if (typeof raw[key] === "string") out[key] = raw[key].trim(); } else if (spec.type === "boolean"){ if (typeof raw[key] === "boolean") out[key] = raw[key]; } else if (spec.type === "object"){ var obj = v4SanitizeObject(raw[key], spec.fields); if (obj !== null && out[key] && typeof out[key] === "object"){ Object.keys(obj).forEach(function(f){ out[key][f] = obj[f]; }); } } else if (spec.type === "map"){ if (raw[key] && typeof raw[key] === "object"){ if (!out[key] || typeof out[key] !== "object") out[key] = {}; if (spec.kind === "open"){ Object.keys(raw[key]).forEach(function(k){ if (typeof raw[key][k] === "string") out[key][k] = raw[key][k]; }); } else if (spec.kind === "fixed"){ spec.keys.forEach(function(k){ if (typeof raw[key][k] === "string") out[key][k] = raw[key][k]; }); } } } }); }); } /* Product ki gallery: Supabase products.gallery (jsonb array) ya comma wali string — dono support, taa ke purana data bhi chale. */ function galleryOf(p){ const g = p && p.gallery; if (Array.isArray(g)) return g.map(v => String(v || "").trim()).filter(Boolean); if (typeof g === "string") return g.split(",").map(s => s.trim()).filter(Boolean); return []; } /* Fun-hero ke products: Featured pehle, warna top-reviewed; max 4. */ function funHeroItems(){ const live = PRODUCTS.filter(p => p.active !== false); const feats = live.filter(p => p.featured).sort((a, b) => reviewsOf(b) - reviewsOf(a)); const pool = feats.length ? feats : [...live].sort((a, b) => reviewsOf(b) - reviewsOf(a)); return pool.slice(0, 4); } let PLAYFUL_HERO = false; let funHeroTimer = null; let funHeroIndex = 0; function stopFunHero(){ if (funHeroTimer){ clearInterval(funHeroTimer); funHeroTimer = null; } } function showFunHero(i){ const items = document.querySelectorAll("#heroTrack .fh-item"); if (!items.length) return; funHeroIndex = (i + items.length) % items.length; items.forEach((el, j) => el.classList.toggle("active", j === funHeroIndex)); document.querySelectorAll("#heroDots [data-fh-dot]").forEach((b, j) => b.classList.toggle("active", j === funHeroIndex)); const bg = document.querySelector("#heroTrack .fun-hero-bg"); if (bg) bg.className = "fun-hero-bg fh-bg-" + (funHeroIndex % 4); } function startFunHero(){ stopFunHero(); if (SETTINGS.animations === false || REDUCED_MOTION) return; funHeroTimer = setInterval(() => { if (!document.hidden) showFunHero(funHeroIndex + 1); }, 3500); } /* ---------- Settings ---------- */
/* ---------- V5 Phase 2a: per-section style controls (settings.sectionStyles) ----------
   ADDITIVE sixth subtree: settings.sectionStyles.<sectionKey> = {
     cardsDesktop, cardsMobile, total, heightDesktop, heightMobile,
     widthMode, maxWidth, align, bold, italic,
     colors: { heading, text, buttonBg, buttonText, price, badge, badgeText, bannerText },
     bg, padding, margin }.
   Har field optional hai; khaali/ghalat value = aaj ka behaviour (koi override nahi).
   Merge sirf maujood keys likhta hai; render sirf set values lagata hai. */
const SECTION_STYLE_KEYS = ["hero", "trust", "categories", "best_sellers", "featured", "festive", "unstitched_tabs", "readytowear_tabs", "editorial", "all_products", "promos", "reels", "hot", "new_arrivals", "deals", "budget", "about", "how_to_order", "faq", "testimonials", "blog"];
const SECTION_STYLE_GRIDS = { best_sellers: "bestGrid", new_arrivals: "newGrid", deals: "dealGrid", all_products: "grid" };
const SECTION_STYLE_DEFAULT_TOTAL = { best_sellers: 8, hot: 10, new_arrivals: 20, deals: 8, all_products: 0 };
var APPLIED_SEC_INLINE = {};
function clampStyleInt(v, lo, hi){ const n = parseInt(v, 10); if (!Number.isFinite(n)) return 0; return Math.max(lo, Math.min(hi, n)); }
function sanitizeSectionStyle(raw){
  if (!raw || typeof raw !== "object") return null;
  const o = {};
  const cd = clampStyleInt(raw.cardsDesktop, 1, 6); if (cd) o.cardsDesktop = cd;
  const cm = clampStyleInt(raw.cardsMobile, 1, 3); if (cm) o.cardsMobile = cm;
  const tt = clampStyleInt(raw.total, 1, 50); if (tt) o.total = tt;
  const hd = clampStyleInt(raw.heightDesktop, 0, 1200); if (hd) o.heightDesktop = hd;
  const hm = clampStyleInt(raw.heightMobile, 0, 1200); if (hm) o.heightMobile = hm;
  if (["full", "boxed", "narrow"].indexOf(String(raw.widthMode || "")) !== -1) o.widthMode = String(raw.widthMode);
  const mw = clampStyleInt(raw.maxWidth, 320, 1600); if (mw) o.maxWidth = mw;
  if (["left", "center", "right"].indexOf(String(raw.align || "")) !== -1) o.align = String(raw.align);
  if (raw.bold === true) o.bold = true;
  if (raw.italic === true) o.italic = true;
  const cols = {};
  if (raw.colors && typeof raw.colors === "object"){
    ["heading", "text", "buttonBg", "buttonText", "price", "badge", "badgeText", "bannerText"].forEach(function(f){ const c = validStyleColor(raw.colors[f]); if (c) cols[f] = c; });
  }
  if (Object.keys(cols).length) o.colors = cols;
  const bg = validStyleColor(raw.bg); if (bg) o.bg = bg;
  const pd = clampStyleInt(raw.padding, 0, 120); if (pd) o.padding = pd;
  const mg = clampStyleInt(raw.margin, 0, 120); if (mg) o.margin = mg;
  return Object.keys(o).length ? o : null;
}
function mergeSectionStyles(out, raw){
  if (!raw || !raw.sectionStyles || typeof raw.sectionStyles !== "object") return;
  if (!out.sectionStyles || typeof out.sectionStyles !== "object") out.sectionStyles = {};
  SECTION_STYLE_KEYS.forEach(function(k){
    const s = sanitizeSectionStyle(raw.sectionStyles[k]);
    if (s) out.sectionStyles[k] = s;
  });
}
function secStyle(key){
  const all = (typeof SETTINGS !== "undefined" && SETTINGS && SETTINGS.sectionStyles) || {};
  return (all && all[key] && typeof all[key] === "object") ? all[key] : {};
}
function secTotal(key, defTotal){
  const s = secStyle(key);
  if (Number.isFinite(s.total) && s.total > 0) return Math.max(1, Math.min(50, s.total));
  return defTotal;
}
function applySectionStyles(){
  /* Container overrides (bg, heading rang) inline lagte hain — applyStyleSettings()
     ke BAAD chalte hain, is liye set value jeet-ti hai. APPLIED_SEC_INLINE yaad
     rakhta hai ke hum ne kya lagaya tha, taa ke clear karne par sirf apni value
     hatayein (Style-tab ki value ko chhoote nahi). Descendant colors + grid cols
     + heights generated <style> rules se lagte hain (re-render se mehfooz). */
  if (typeof document === "undefined") return;
  const all = (typeof SETTINGS !== "undefined" && SETTINGS && SETTINGS.sectionStyles) || {};
  let css = "";
  Object.keys(SECTION_NODE_IDS).forEach(function(key){
    const el = document.getElementById(SECTION_NODE_IDS[key]);
    if (!el) return;
    const s = (all[key] && typeof all[key] === "object") ? all[key] : {};
    const c = s.colors || {};
    const id = SECTION_NODE_IDS[key];
    const prev = APPLIED_SEC_INLINE[key] || {};
    if (s.bg){ el.style.background = s.bg; prev.bg = true; }
    else if (prev.bg){ el.style.background = ""; prev.bg = false; }
    const h = el.querySelector(".section-title, h1");
    if (c.heading){ if (h) h.style.color = c.heading; prev.heading = true; }
    else if (prev.heading){ if (h) h.style.color = ""; prev.heading = false; }
    APPLIED_SEC_INLINE[key] = prev;
    el.style.paddingTop = s.padding ? s.padding + "px" : "";
    el.style.paddingBottom = s.padding ? s.padding + "px" : "";
    el.style.marginTop = s.margin ? s.margin + "px" : "";
    el.style.marginBottom = s.margin ? s.margin + "px" : "";
    if (s.widthMode === "boxed"){ el.style.maxWidth = (s.maxWidth || 1180) + "px"; el.style.marginLeft = "auto"; el.style.marginRight = "auto"; }
    else if (s.widthMode === "narrow"){ el.style.maxWidth = (s.maxWidth || 900) + "px"; el.style.marginLeft = "auto"; el.style.marginRight = "auto"; }
    else if (s.widthMode === "full"){ el.style.maxWidth = "none"; el.style.marginLeft = ""; el.style.marginRight = ""; }
    else { el.style.maxWidth = ""; el.style.marginLeft = ""; el.style.marginRight = ""; }
    el.style.textAlign = s.align || "";
    el.style.fontWeight = s.bold ? "700" : "";
    el.style.fontStyle = s.italic ? "italic" : "";
    if (s.heightDesktop) css += "#" + id + "{min-height:" + s.heightDesktop + "px}";
    if (s.heightMobile) css += "@media(max-width:760px){#" + id + "{min-height:" + s.heightMobile + "px}}";
    const gridId = SECTION_STYLE_GRIDS[key];
    if (gridId){
      if (s.cardsDesktop) css += "#" + gridId + "{grid-template-columns:repeat(" + s.cardsDesktop + ",1fr)}";
      if (s.cardsMobile) css += "@media(max-width:760px){#" + gridId + "{grid-template-columns:repeat(" + s.cardsMobile + ",1fr)}}";
    }
    if (c.text) css += "#" + id + " .section-sub{color:" + c.text + "}";
    if (c.buttonBg) css += "#" + id + " .btn,#" + id + " .mini-btn{background:" + c.buttonBg + "}";
    if (c.buttonText) css += "#" + id + " .btn,#" + id + " .mini-btn{color:" + c.buttonText + "}";
    if (c.price) css += "#" + id + " .price strong{color:" + c.price + "}";
    if (c.badge) css += "#" + id + " .discount-badge,#" + id + " .sale-off-badge{background:" + c.badge + "}";
    if (c.badgeText) css += "#" + id + " .discount-badge,#" + id + " .sale-off-badge{color:" + c.badgeText + "}";
    if (c.bannerText) css += "#" + id + " .editorial-overlay h3,#" + id + " .editorial-eyebrow,#" + id + " .ed-btn,#" + id + " .hero-content h1,#" + id + " .hero-content p,#" + id + " .hero-pill{color:" + c.bannerText + "}";
  });
  let st = document.getElementById("secStyleRules");
  if (!st){ st = document.createElement("style"); st.id = "secStyleRules"; document.head.appendChild(st); }
  st.textContent = css;
}
function mergeSettings(raw){
  const out = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  if (!raw || typeof raw !== "object") return out;
  if (typeof raw.store_name === "string" && raw.store_name.trim()) out.store_name = raw.store_name.trim();
  if (Array.isArray(raw.announcements)) out.announcements = out.announcements.map((d, i) => typeof raw.announcements[i] === "string" && raw.announcements[i].trim() ? raw.announcements[i] : d);
  /* Hero ab dynamic ARRAY hai (1–4 slides, har slide par visible flag).
     Purana fixed 2-slide shape bhi isi branch se theek render ho jata hai. */
  if (Array.isArray(raw.hero) && raw.hero.length){
    out.hero = raw.hero.slice(0, 4).map(s => {
      const d = { pill: "", title: "", subtitle: "", button: "", image: "", mobile_image: "", visible: true };
      if (!s || typeof s !== "object") return d;
      ["pill", "title", "subtitle", "button", "image", "mobile_image", "image_mobile"].forEach(k => { if (typeof s[k] === "string") d[k] = s[k]; });
      d.visible = s.visible !== false;
      return d;
    });
  }
  if (Array.isArray(raw.promo)) out.promo = out.promo.map((d, i) => ({ ...d, ...(raw.promo[i] && typeof raw.promo[i] === "object" ? raw.promo[i] : {}) }));
  if (typeof raw.about_heading === "string" && raw.about_heading.trim()) out.about_heading = raw.about_heading.trim();
  if (typeof raw.about_text === "string" && raw.about_text.trim()) out.about_text = raw.about_text.trim();
  /* V3.3 Content lists — key maujood ho to wahi (khaali array = admin ne sab
     delete kiye); key na ho to DEFAULT_SETTINGS wale defaults rehte hain. */
  const cleanStr = v => String(v || "");
  if (Array.isArray(raw.howSteps)) out.howSteps = raw.howSteps.filter(x => x && typeof x === "object").map(x => ({ title: cleanStr(x.title), text: cleanStr(x.text) }));
  if (Array.isArray(raw.faqs)) out.faqs = raw.faqs.filter(x => x && typeof x === "object").map(x => ({ q: cleanStr(x.q), a: cleanStr(x.a) }));
  if (Array.isArray(raw.reviews)) out.reviews = raw.reviews.filter(x => x && typeof x === "object").map(x => {
    const r = parseFloat(x.rating);
    return { product: cleanStr(x.product), name: cleanStr(x.name), city: cleanStr(x.city), rating: Number.isFinite(r) ? Math.min(5, Math.max(1, r)) : 5, text: cleanStr(x.text) };
  });
  if (Array.isArray(raw.budgetTiles)) out.budgetTiles = raw.budgetTiles.filter(x => x && typeof x === "object").map(x => ({ label: cleanStr(x.label), amount: cleanStr(x.amount), note: cleanStr(x.note), budget: cleanStr(x.budget) }));
  if (Array.isArray(raw.trustItems)) out.trustItems = raw.trustItems.filter(x => x && typeof x === "object").map(x => ({ title: cleanStr(x.title), sub: cleanStr(x.sub) })); /* V3.6: Instagram reels + blog — key maujood ho to wahi (khaali = delete). */ if (typeof raw.instaHandle === "string") out.instaHandle = raw.instaHandle.trim(); if (Array.isArray(raw.instaReels)) out.instaReels = raw.instaReels.filter(x => x && typeof x === "object").map(x => ({ user: cleanStr(x.user), avatar: cleanStr(x.avatar), video: cleanStr(x.video), poster: cleanStr(x.poster), title: cleanStr(x.title) })); if (Array.isArray(raw.blogPosts)) out.blogPosts = raw.blogPosts.filter(x => x && typeof x === "object").map(x => ({ title: cleanStr(x.title), excerpt: cleanStr(x.excerpt), img: cleanStr(x.img), link: cleanStr(x.link), slug: cleanStr(x.slug), body: cleanStr(x.body), date: cleanStr(x.date), seoTitle: cleanStr(x.seoTitle), imgAlt: cleanStr(x.imgAlt), authorName: cleanStr(x.authorName), authorRole: cleanStr(x.authorRole), authorImg: cleanStr(x.authorImg) })); if (typeof raw.showReels === "boolean") out.showReels = raw.showReels; if (typeof raw.showBlog === "boolean") out.showBlog = raw.showBlog; /* V3.9: fashion toggles + section/PDP text. */ if (typeof raw.showSizes === "boolean") out.showSizes = raw.showSizes; if (typeof raw.showColors === "boolean") out.showColors = raw.showColors; if (raw.sectionText && typeof raw.sectionText === "object"){ Object.keys(raw.sectionText).forEach(k => { const v = raw.sectionText[k]; if (v && typeof v === "object") out.sectionText[k] = { eyebrow: String(v.eyebrow || ""), title: String(v.title || "") }; }); } if (raw.pdpText && typeof raw.pdpText === "object"){ ["details", "related", "delivery"].forEach(k => { if (typeof raw.pdpText[k] === "string") out.pdpText[k] = raw.pdpText[k]; }); } const luxStr = v => String(v || ""); if (Array.isArray(raw.luxuryTiles)) out.luxuryTiles = raw.luxuryTiles.filter(x => x && typeof x === "object").map(x => ({ label: luxStr(x.label), cat: luxStr(x.cat), img: luxStr(x.img) })).filter(x => x.label || x.cat || x.img).slice(0, 4); if (Array.isArray(raw.luxuryTabs)) out.luxuryTabs = raw.luxuryTabs.filter(x => x && typeof x === "object").map(x => ({ label: luxStr(x.label), cat: luxStr(x.cat) })).filter(x => x.label || x.cat).slice(0, 4); if (raw.luxuryBanner && typeof raw.luxuryBanner === "object"){ ["img", "eyebrow", "title", "button", "cat"].forEach(k => { if (typeof raw.luxuryBanner[k] === "string") out.luxuryBanner[k] = raw.luxuryBanner[k]; }); } if (Array.isArray(raw.luxuryRtwTabs)) out.luxuryRtwTabs = raw.luxuryRtwTabs.filter(x => x && typeof x === "object").map(x => ({ label: luxStr(x.label), cat: luxStr(x.cat) })).filter(x => x.label || x.cat).slice(0, 4); if (Array.isArray(raw.luxuryBanners)) out.luxuryBanners = raw.luxuryBanners.filter(x => x && typeof x === "object").map(x => ({ img: luxStr(x.img), eyebrow: luxStr(x.eyebrow), title: luxStr(x.title), button: luxStr(x.button), cat: luxStr(x.cat) })).filter(x => x.img).slice(0, 4); if (Array.isArray(raw.collectionPages)) out.collectionPages = raw.collectionPages.filter(x => x && typeof x === "object").map(x => ({ cat: luxStr(x.cat), title: luxStr(x.title), subtitle: luxStr(x.subtitle), img: luxStr(x.img) })).filter(x => x.cat).slice(0, 12); if (Array.isArray(raw.funnelPages)) out.funnelPages = raw.funnelPages.filter(x => x && typeof x === "object").map(x => ({ slug: String(x.slug || "").trim().toLowerCase(), productId: Number(x.productId) || 0, productSlug: String(x.productSlug || "").trim().toLowerCase(), headline: cleanStr(x.headline), sub: cleanStr(x.sub), img: cleanStr(x.img), oldPrice: Number(x.oldPrice) || 0, desc: String(x.desc || "").slice(0, 2000), benefits: String(x.benefits || "").slice(0, 3000), steps: String(x.steps || "").slice(0, 2000), faqs: String(x.faqs || "").slice(0, 4000), active: x.active !== false })).filter(x => x.slug).slice(0, 20); if (Array.isArray(raw.landingPages)) out.landingPages = raw.landingPages.filter(x => x && typeof x === "object").map(x => ({ slug: String(x.slug || "").trim().toLowerCase(), productId: Number(x.productId) || 0, name: cleanStr(x.name), price: Math.max(0, Math.round(Number(x.price) || 0)), old: Number(x.old) > 0 ? Math.round(Number(x.old)) : null, cat: cleanStr(x.cat), img: cleanStr(x.img), gallery: Array.isArray(x.gallery) ? x.gallery.map(cleanStr).filter(Boolean).slice(0, 10) : [], desc: String(x.desc || "").slice(0, 20000), rating: Math.min(5, Math.max(0, Number(x.rating) || 0)), reviews: Math.max(0, Math.round(Number(x.reviews) || 0)), delivery_fee: Math.max(0, Math.round(Number(x.delivery_fee) || 0)), discount_pct: Number(x.discount_pct) > 0 ? Math.min(90, Math.round(Number(x.discount_pct))) : null, featured: x.featured === true, fabric: cleanStr(x.fabric) || null, sizes: Array.isArray(x.sizes) ? x.sizes.map(cleanStr).filter(Boolean).slice(0, 12) : [], colors: Array.isArray(x.colors) ? x.colors.filter(c => c && typeof c === "object").map(c => ({ name: cleanStr(c.name), hex: /^#[0-9a-fA-F]{6}$/.test(String(c.hex || "")) ? String(c.hex) : "#8A8A8A" })).filter(c => c.name).slice(0, 12) : [], active: x.active !== false })).filter(x => x.slug && x.productId).slice(0, 200); if (Array.isArray(raw.customPages)) out.customPages = raw.customPages.filter(x => x && typeof x === "object").map(x => ({ slug: String(x.slug || "").trim().toLowerCase(), title: luxStr(x.title), body: String(x.body || "").slice(0, 20000), seoTitle: luxStr(x.seoTitle), showInHeader: x.showInHeader === true, showInFooter: x.showInFooter === true })).filter(x => x.slug).slice(0, 20); /* V5 Phase 5: Meta + custom code — whitelist rebuild; capiToken yahan KABHI nahi aata (wo store_meta_secrets mein hai, Part B). */ if (raw.meta && typeof raw.meta === "object"){ out.meta = { pixelId: String(raw.meta.pixelId || "").replace(/[^0-9]/g, "").slice(0, 20), capiEnabled: raw.meta.capiEnabled === true, testEventCode: String(raw.meta.testEventCode || "").slice(0, 64), hasCapiToken: raw.meta.hasCapiToken === true, capiTokenLast4: String(raw.meta.capiTokenLast4 || "").slice(-4) }; } if (raw.customCode && typeof raw.customCode === "object"){ out.customCode = { head: String(raw.customCode.head || "").slice(0, 50000), body: String(raw.customCode.body || "").slice(0, 50000) }; }
  if (raw.webtools && typeof raw.webtools === "object"){ out.webtools = wtSanitize(raw.webtools); } /* [WEB-TOOLS] */
  if (raw.waMessages && typeof raw.waMessages === "object"){ out.waMessages = waMsgSanitize(raw.waMessages); } /* [WA-MESSAGE] */
  if (raw.reviewsEnabled === false) out.reviewsEnabled = false; /* [REVIEWS-TOGGLE] sirf asal false band, missing/ghalat = on */
  if (typeof raw.whatsapp_number === "string") out.whatsapp_number = raw.whatsapp_number.trim();
  /* [FLAT-FEE] Store-level flat delivery fee: plain non-negative integer, else unset. */
  if (typeof raw.delivery_fee_flat === "number" && isFinite(raw.delivery_fee_flat)) out.delivery_fee_flat = Math.max(0, Math.floor(raw.delivery_fee_flat));
  /* [FREE-DELIVERY] Free-delivery threshold: plain non-negative integer, else unset. */
  if (typeof raw.free_delivery_min === "number" && isFinite(raw.free_delivery_min)) out.free_delivery_min = Math.max(0, Math.floor(raw.free_delivery_min));
   /* [MEGA-SALE] Sale end date: sirf valid ISO date string qabool; khaali/ghalat = null (rolling). */
   if (typeof raw.mega_sale_end === "string" && raw.mega_sale_end.trim()){ const _md = new Date(raw.mega_sale_end.trim()); if (isFinite(_md.getTime())) out.mega_sale_end = raw.mega_sale_end.trim(); }
   /* [LIVE-COUNTER] Live counter settings: booleans as-is; numbers clamped. */
   if (typeof raw.live_show === "boolean") out.live_show = raw.live_show;
   if (typeof raw.live_sold_min === "number" && isFinite(raw.live_sold_min)) out.live_sold_min = Math.max(0, Math.min(10000, Math.floor(raw.live_sold_min)));
   if (typeof raw.live_sold_max === "number" && isFinite(raw.live_sold_max)) out.live_sold_max = Math.max(0, Math.min(10000, Math.floor(raw.live_sold_max)));
   if (typeof raw.live_view_min === "number" && isFinite(raw.live_view_min)) out.live_view_min = Math.max(0, Math.min(1000, Math.floor(raw.live_view_min)));
   if (typeof raw.live_view_max === "number" && isFinite(raw.live_view_max)) out.live_view_max = Math.max(0, Math.min(1000, Math.floor(raw.live_view_max)));
   if (typeof raw.live_step === "number" && isFinite(raw.live_step)) out.live_step = Math.max(1, Math.min(5, Math.floor(raw.live_step)));
   if (typeof raw.live_interval_sec === "number" && isFinite(raw.live_interval_sec)) out.live_interval_sec = Math.max(2, Math.min(60, Math.floor(raw.live_interval_sec)));
   if (typeof raw.live_stock_show === "boolean") out.live_stock_show = raw.live_stock_show;
   if (typeof raw.live_stock_limit === "number" && isFinite(raw.live_stock_limit)) out.live_stock_limit = Math.max(1, Math.min(100, Math.floor(raw.live_stock_limit)));
  /* Deep merge: sections toggles */
  if (raw.sections && typeof raw.sections === "object")
    Object.keys(out.sections).forEach(k => { if (typeof raw.sections[k] === "boolean") out.sections[k] = raw.sections[k]; });
  /* Deep merge: policy texts */
  if (raw.policies && typeof raw.policies === "object")
    Object.keys(out.policies).forEach(k => { if (typeof raw.policies[k] === "string") out.policies[k] = raw.policies[k]; });
  /* Deep merge: store profile */
  if (raw.profile && typeof raw.profile === "object")
    Object.keys(out.profile).forEach(k => { if (typeof raw.profile[k] === "string") out.profile[k] = raw.profile[k].trim(); });
  /* --- V2 keys (Part A contract — admin ke merge se match) --- */
  if (raw.font_family && typeof raw.font_family === "object")
    out.font_family = { name: String(raw.font_family.name || ""), stack: String(raw.font_family.stack || ""), google: String(raw.font_family.google || "") };
  else if (typeof raw.font_family === "string" && STORE_FONTS[raw.font_family])
    out.font_family = { ...STORE_FONTS[raw.font_family] };
  if (typeof raw.theme_color === "string") out.theme_color = raw.theme_color;
  if (typeof raw.logo_url === "string") out.logo_url = raw.logo_url;
  if (typeof raw.favicon_url === "string") out.favicon_url = raw.favicon_url;
  if (raw.socials && typeof raw.socials === "object")
    Object.keys(out.socials).forEach(k => { if (typeof raw.socials[k] === "string") out.socials[k] = raw.socials[k]; });
  const cleanLinks = arr => Array.isArray(arr) ? arr.filter(l => l && typeof l === "object").map(l => ({ label: String(l.label || ""), url: String(l.url || "") })) : [];
  out.menu_links = cleanLinks(raw.menu_links);
  out.footer_links = cleanLinks(raw.footer_links);
  if (typeof raw.footer_text === "string") out.footer_text = raw.footer_text;
  if (Array.isArray(raw.sections_order))
    out.sections_order = raw.sections_order.filter(e => e && typeof e.key === "string").map(e => ({ key: e.key, visible: e.visible !== false }));
  if (Array.isArray(raw.custom_sections))
    out.custom_sections = raw.custom_sections.filter(c => c && c.id).map(c => ({ id: String(c.id), heading: String(c.heading || ""), text: String(c.text || ""), img: String(c.img || ""), btn_label: String(c.btn_label || ""), btn_link: String(c.btn_link || "") }));
  const cleanFields = arr => Array.isArray(arr) ? arr.filter(f => f && typeof f === "object" && String(f.label || "").trim()).map(f => ({
    id: String(f.id || ("f" + Math.random().toString(36).slice(2, 9))),
    label: String(f.label || ""),
    type: ["text", "number", "select", "textarea"].includes(f.type) ? f.type : "text",
    options: Array.isArray(f.options) ? f.options.map(x => String(x)).filter(Boolean) : String(f.options || "").split(",").map(x => x.trim()).filter(Boolean),
    required: !!f.required
  })) : [];
  out.checkout_fields = cleanFields(raw.checkout_fields);
  out.product_fields = cleanFields(raw.product_fields);
  if (typeof raw.animations === "boolean") out.animations = raw.animations;
  if (typeof raw.theme === "string") out.theme = raw.theme.trim().toLowerCase();
  /* V3.2 Style Editor — har value validate ho kar aati hai; ghalat value
     khaali (theme default) ban jati hai, kabhi raw style mein nahi jaati. */
  if (raw.style && typeof raw.style === "object"){
    const st = raw.style;
    if (st.card && typeof st.card === "object"){
      out.style.card.radius = clampStyleRadius(st.card.radius);
      out.style.card.bg = validStyleColor(st.card.bg);
      out.style.card.border = validStyleColor(st.card.border);
      out.style.card.shadow = STYLE_SHADOWS.indexOf(String(st.card.shadow || "")) !== -1 ? String(st.card.shadow) : "";
      out.style.card.titleColor = validStyleColor(st.card.titleColor);
      out.style.card.priceColor = validStyleColor(st.card.priceColor);
    }
    if (st.sections && typeof st.sections === "object"){
      STYLE_SECTION_KEYS.forEach(k => {
        if (st.sections[k] && typeof st.sections[k] === "object")
          out.style.sections[k] = { bg: validStyleColor(st.sections[k].bg), heading: validStyleColor(st.sections[k].heading) };
      });
    }
    if (st.buttons && typeof st.buttons === "object"){
      out.style.buttons.primaryBg = validStyleColor(st.buttons.primaryBg);
      out.style.buttons.primaryColor = validStyleColor(st.buttons.primaryColor);
      out.style.buttons.radius = clampStyleRadius(st.buttons.radius);
      out.style.buttons.secondaryColor = validStyleColor(st.buttons.secondaryColor);
      out.style.buttons.fontSize = ["", "S", "M", "L"].indexOf(String(st.buttons.fontSize || "")) !== -1 ? String(st.buttons.fontSize) : "";
    }
    if (st.page && typeof st.page === "object"){
      ["headerBg", "footerBg", "marqueeBg", "pageBg", "textColor"].forEach(k => { out.style.page[k] = validStyleColor(st.page[k]); });
    }
    if (st.socialProof && typeof st.socialProof === "object"){
      const sp = st.socialProof;
      if (typeof sp.enabled === "boolean") out.style.socialProof.enabled = sp.enabled;
      /* V3.3: popups sirf owner ke likhe entries se — purana demo flag yahan
         parha hi nahi jata, aur na hi aage save hota hai. */
      if (Array.isArray(sp.entries)) out.style.socialProof.entries = sp.entries.filter(e => e && typeof e === "object").map(e => ({ name: String(e.name || ""), product: String(e.product || ""), city: String(e.city || ""), amount: String(e.amount || ""), timeText: String(e.timeText || "") })).filter(e => e.name || e.product);
      const iv = parseInt(sp.intervalSec, 10);
      if (Number.isFinite(iv)) out.style.socialProof.intervalSec = Math.max(5, iv);
      const du = parseInt(sp.durationSec, 10);
      if (Number.isFinite(du)) out.style.socialProof.durationSec = Math.max(1, du);
    }
  }
  /* V3 Part B: SEO — Settings tab se (admin). */
  if (typeof raw.seo_title === "string") out.seo_title = raw.seo_title.trim();
  if (typeof raw.seo_description === "string") out.seo_description = raw.seo_description.trim();   /* V5 Phase 2a: per-section style controls (additive). */ mergeSectionStyles(out, raw); /* V4 Phase 1: theme schema loop (additive — V3 lines upar rehti hain). */   applyThemeSchema(out, raw);
  return out;
}
let __customPageOpened = false; /* V5 Phase 4: ?page= sirf aik dafa khulta hai. */
async function loadSettings(){ /* [STEP45] early/server banner render hata diya: refresh par purana banner dikhta tha. heroTrack khaali = skeleton; asal banner applySettings ke renderHero se settings aane par hi lagega. */
  try {
    /* Module 4: fail-closed — store ID ke baghair settings query na karein;
       defaults use hon (kisi aur store ki settings nahi). */
    if (!STORE_ID){
      SETTINGS = mergeSettings(null);
    } else {
      /* Module 1: settings come from the get_public_storefront RPC result
         (cached by resolveStore for this STORE_ID). No direct settings read.
         Cache mismatch ho to defaults (kisi aur store ki settings nahi). */
      const cached = (__publicStorefront && __publicStorefront.store && __publicStorefront.store.id === STORE_ID) ? __publicStorefront.settings : null;
      const raw = cached || null;
      const isEmpty = !raw || (typeof raw === "object" && Object.keys(raw).length === 0);
      /* Settings khaali hon to store ka naam stores table wale name se —
         header/footer mein client ka asal naam nazar aaye. */
      SETTINGS = mergeSettings(isEmpty && STORE && STORE.name ? { store_name: STORE.name } : raw);
    }
  } catch (e) {
    console.warn("Settings load nahi huye; defaults use ho rahe hain.", e);
    SETTINGS = mergeSettings(null);
  }
  SETTINGS_LOADED = true;
  applySettings();
  /* V5 Phase 4: shareable page link (?page=<slug>) — settings load ke baad, sirf aik dafa. */
  if (!__customPageOpened){ __customPageOpened = true; try { var pg = new URLSearchParams(location.search).get("page"); if (pg) openCustomPage(pg); } catch (e){} }
  /* [POLICY-PAGES-STEP6] Direct load / refresh policy URL par (?page= ke baad, sirf aik dafa) — settings load ke baad taa ke admin ka policy text mil jaye. */
  if (!__policyPageOpened){ __policyPageOpened = true; try { var polKey2 = policySlugPath(); if (polKey2){ policySetupLoadStack(polKey2); openPolicyPage(polKey2, false); } } catch (e){} }
  /* [BLOG] Direct load /blog ya /blog/<slug> par wahi page kholein. */
  try { var bp = blogPath(); if (bp){ history.replaceState({ pdpHome: true, view: "home", scroll: 0 }, "", pdpHomeUrl()); if (bp.list) openBlog(true); else if (!openBlogPost(bp.slug, true)) openBlog(true); } } catch (e){}
  initMetaTracking(); /* V5 Phase 5: Pixel + custom code init (settings load ke baad, ?page= ke baad — taa ke pehli view sahi ho). */
}
function applyFavicon(){
  /* FAVICON (2026-12-11): admin ka favicon_url ho to browser tab icon lagayein;
     khaali ho to sirf apna banaya hua link hatayein (id shopnestFavicon se pehchante hain).
     document.title ko bilkul nahi chheerte. */
  const u = safeUrl((SETTINGS.favicon_url || "").trim());
  let link = document.getElementById("shopnestFavicon");
  if (u){
    if (!link){ link = document.createElement("link"); link.id = "shopnestFavicon"; link.rel = "icon"; link.type = "image/png"; document.head.appendChild(link); }
    link.href = u;
  } else if (link){ link.remove(); }
}
/* [PRODUCT-SEO] (2026-12-12): har product ka apna Google title/description.
   Admin product form mein SEO Title/Description khaali ho to auto:
   title = product naam + store naam, description = product description ke
   pehle alfaaz. PDP par meta description, og:/twitter: tags, robots
   (noindex toggle) aur Product JSON-LD schema lagta hai; PDP se nikalte hi
   showPage clearProductSeo() se sab hata deta hai. Note: ye client-side hai
   — Google JS render karke parh leta hai, lekin WhatsApp/Facebook preview
   crawler JS nahi chalata, share preview ke liye server-side meta alag
   feature hoga. */
function seoCleanText(v){
  var s = String(v == null ? "" : v).replace(/<[^>]*>/g, " ");
  s = s.split("&nbsp;").join(" ").split("&amp;").join("&").split("&quot;").join('"').split("&#39;").join("'");
  s = s.split(String.fromCharCode(10)).join(" ").split(String.fromCharCode(13)).join(" ").split(String.fromCharCode(9)).join(" ");
  while (s.indexOf("  ") !== -1) s = s.split("  ").join(" ");
  return s.trim();
}
function seoTruncate(s, max){
  s = String(s || "");
  if (s.length <= max) return s;
  var cut = s.slice(0, max - 1);
  var sp = cut.lastIndexOf(" ");
  if (sp > max * 0.6) cut = cut.slice(0, sp);
  return cut.trim() + "…";
}
function productSeoTitle(p){
  var custom = seoCleanText(p && p.seo_title);
  if (custom) return seoTruncate(custom, 70);
  var name = seoCleanText(p && p.name) || "Product";
  var store = (SETTINGS && SETTINGS.store_name) || DEFAULT_SETTINGS.store_name;
  return name + " | " + store;
}
function productSeoDesc(p){
  var custom = seoCleanText(p && p.seo_description);
  if (custom) return seoTruncate(custom, 200);
  var fromDesc = seoCleanText(p && p.desc);
  if (fromDesc) return seoTruncate(fromDesc, 155);
  var name = seoCleanText(p && p.name) || "Product";
  var store = (SETTINGS && SETTINGS.store_name) || DEFAULT_SETTINGS.store_name;
  return name + " | " + store + " par Cash on Delivery ke saath order karein.";
}
function seoSetMeta(attr, key, content){
  var el = document.querySelector('meta[' + attr + '="' + key + '"]');
  if (!el){ el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute("data-product-seo", "1");
  el.setAttribute("content", content);
}
function clearProductSeo(){
  document.querySelectorAll("[data-product-seo]").forEach(function(el){ el.remove(); });
  var ld = document.getElementById("productJsonLd");
  if (ld) ld.remove();
}
function applyProductSeo(p){
  if (!p) return;
  var title = productSeoTitle(p);
  var desc = productSeoDesc(p);
  document.title = title;
  var metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc){ metaDesc = document.createElement("meta"); metaDesc.name = "description"; document.head.appendChild(metaDesc); }
  metaDesc.content = desc;
  var img = "";
  try { img = new URL(imgSrc(p.img || ""), window.location.href).href; } catch (e) { img = imgSrc(p.img || ""); }
  var url = window.location.origin + SN_BASE + "/" + productSlug(p);
  seoSetMeta("property", "og:type", "product");
  seoSetMeta("property", "og:title", title);
  seoSetMeta("property", "og:description", desc);
  seoSetMeta("property", "og:image", img);
  seoSetMeta("property", "og:url", url);
  seoSetMeta("name", "twitter:card", "summary_large_image");
  seoSetMeta("name", "twitter:title", title);
  seoSetMeta("name", "twitter:description", desc);
  seoSetMeta("name", "twitter:image", img);
  if (p.seo_noindex) seoSetMeta("name", "robots", "noindex, nofollow");
  var store = (SETTINGS && SETTINGS.store_name) || DEFAULT_SETTINGS.store_name;
  var schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": seoCleanText(p.name),
    "image": img ? [img] : [],
    "description": desc,
    "category": seoCleanText(p.cat),
    "brand": { "@type": "Brand", "name": store },
    "offers": {
      "@type": "Offer",
      "url": url,
      "priceCurrency": "PKR",
      "price": Number(p.price) || 0,
      "availability": p.stock === "out" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock"
    }
  };
  var rating = ratingOf(p), reviews = reviewsOf(p);
  if (rating > 0 && reviews > 0){
    schema.aggregateRating = { "@type": "AggregateRating", "ratingValue": rating, "reviewCount": reviews };
  }
  var ld = document.getElementById("productJsonLd");
  if (!ld){ ld = document.createElement("script"); ld.id = "productJsonLd"; ld.type = "application/ld+json"; document.head.appendChild(ld); }
  ld.textContent = JSON.stringify(schema).split("<").join(String.fromCharCode(92) + "u003c");
}
/* [TITLE-RESET-STEP7] (2026-12-12): homepage ka tab title + meta
   description aik jagah se — policy/custom/category page se back aane
   par purana page title tab mein atka na rahe. */
function resetStoreTitle(){
  var name = SETTINGS.store_name || DEFAULT_SETTINGS.store_name;
  document.title = (SETTINGS.seo_title && SETTINGS.seo_title.trim()) ? SETTINGS.seo_title.trim() : name + " | Pakistan Ka Smart Store";
  var metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc){ metaDesc = document.createElement("meta"); metaDesc.name = "description"; document.head.appendChild(metaDesc); }
  metaDesc.content = (SETTINGS.seo_description && SETTINGS.seo_description.trim()) ? SETTINGS.seo_description.trim() : (name + " | Pakistan ka smart online store. Cash on Delivery, fast delivery 3–5 days.");
}
function applySettings(){
  const name = SETTINGS.store_name || DEFAULT_SETTINGS.store_name;
  /* [LOADER-STORE-NAME] asal store naam cache karo taake agli visit loader par yehi dikhe; loader abhi ho to foran badal do. */
  try { if (name && name !== DEFAULT_SETTINGS.store_name) localStorage.setItem("sn_loader_name_" + (STORE_SLUG || "default"), name); var __lw = document.getElementById("loaderStoreName"); if (__lw && name && name !== DEFAULT_SETTINGS.store_name) { __lw.textContent = ""; String(name).toUpperCase().split("").forEach(function(ch, i){ var sp = document.createElement("span"); sp.textContent = ch; sp.style.animationDelay = (0.05 + i * 0.15) + "s"; __lw.appendChild(sp); }); } } catch (e) {}
  /* [TITLE-RESET-STEP7] settings baad mein load hon aur koi page (category/product/custom/policy) pehle se khula ho to us ka tab title/meta na bigaadein — store title sirf homepage par lage. */
  var __nonHomePage = ["productPage", "collectionPage", "customPage", "policyPage", "blogPage", "blogPostPage"].some(function(id){ var el = document.getElementById(id); return el && !el.hidden; });
  if (!__nonHomePage) resetStoreTitle();
  applyFavicon();
  $("#logoName").textContent = name;
  $("#footerLogoName").textContent = name;
  $("#copyStoreName").textContent = name;
  /* Logo: V2 top-level logo_url pehle, warna legacy profile.logo_url.
     Image ke saath store name bhi rehta hai (image ~36px, name us ke saath). */
  const logoUrl = (SETTINGS.logo_url || (SETTINGS.profile && SETTINGS.profile.logo_url) || "").trim();
  const __keepServerIdentity = !SETTINGS_LOADED && !!SERVER_STORE_NAME;
  const logoImg = $("#logoImg");
  if (logoImg && !(__keepServerIdentity && !logoUrl && logoImg.getAttribute("src"))){
    if (logoUrl){ logoImg.src = safeUrl(logoUrl); logoImg.alt = name; logoImg.hidden = false; $("#logoHome").classList.add("has-logo"); $("#logoName").hidden = true; }
    else { logoImg.hidden = true; logoImg.removeAttribute("src"); $("#logoHome").classList.remove("has-logo"); $("#logoName").hidden = false; }
  }
     /* LOADER-OPT5 (2026-12-10): loader mein store logo NAHI — Option 5 mein preview wala bag icon use hota hai (index.html mein inline SVG), is liye loaderLogo block hata diya. */
  const footLogoImg = $("#footerLogoImg");
  if (footLogoImg && !(__keepServerIdentity && !logoUrl && footLogoImg.getAttribute("src"))){
    if (logoUrl){ footLogoImg.src = safeUrl(logoUrl); footLogoImg.alt = name; footLogoImg.hidden = false; }
    else { footLogoImg.hidden = true; footLogoImg.removeAttribute("src"); }
    const bag = $("#footerBagIcon"); if (bag) bag.hidden = !!logoUrl;
    const hbag = $("#headerBagIcon"); if (hbag) hbag.hidden = !!logoUrl;
  }
  /* V3: pehle theme (ACTIVE_THEME resolve + classes/vars), phir font
     (explicit font_family ho to wohi, warna theme ka font). */
  applyTheme();
  applyFont();
  applyAnimations();
  renderSocials();
  if (SETTINGS_LOADED || !SERVER_STORE_NAME || !document.querySelector("#catNav button[data-nav-cat]:not([data-nav-cat='All'])")) renderNav();
  renderFooterLinks();
  if (!(__keepServerIdentity && $("#announceTrack").innerHTML.trim())) {
  const messages = SETTINGS.announcements.map(t => esc(String(t).replaceAll("{STORE}", name).replaceAll("{Store}", name)));
  const group = `<div class="marquee-group">${messages.map(m => `<span>${m}</span>`).join("")}</div>`;
  $("#announceTrack").innerHTML = group + group;
  }
  /* Sirf visible slides render hoti hain; koi slide na ho to hero section hide. */
  /* [STEP46] Asal settings se pehle default hero (Unsplash purana banner) kabhi render na ho: heroTrack khaali = skeleton. Boot ki pehli applySettings() aur loadProducts ka renderHero dono yahin rukte hain. */ if (SETTINGS_LOADED) { HERO_SLIDES = SETTINGS.hero.filter(s => s.visible !== false && (String(s.image || "").trim() || String(s.mobile_image || s.image_mobile || "").trim() || heroSlideHasText(s))); renderHero(); }
  
  $("#promoGrid").innerHTML = SETTINGS.promo.map((p, i) => `
    <article class="promo-card reveal"><small>${esc(p.kicker)}</small><h3>${esc(p.heading)}</h3><p>${esc(p.text)}</p><button class="btn white" type="button" data-promo-cat="${esc(p.category)}">SHOP NOW</button></article>`).join("");
  $$("[data-promo-cat]").forEach(b => b.onclick = () => {
    const cat = CAT_LIST.includes(b.dataset.promoCat) ? b.dataset.promoCat : "All";
    setFilter({ cat, maxPrice: null, sort: "popular" });
  });
  if (SETTINGS_LOADED || !SERVER_STORE_NAME) {
  $("#aboutHeading").textContent = SETTINGS.about_heading;
  $("#aboutText").textContent = SETTINGS.about_text;
  }
  /* footer_text set ho to footer blurb us se; warna about_text hi rehta hai. */
  if (SETTINGS_LOADED || !SERVER_STORE_NAME || !$("#footerAbout").textContent.trim()) $("#footerAbout").textContent = (SETTINGS.footer_text && SETTINGS.footer_text.trim()) ? SETTINGS.footer_text : SETTINGS.about_text;
  const wa = $("#waFloat");
  /* V3.12: WhatsApp float dikhe jab bhi koi WhatsApp/phone number ho — whatsapp_number, warna profile.phone, warna store phone. */
  const digits = String(SETTINGS.whatsapp_number || (SETTINGS.profile && SETTINGS.profile.phone) || (STORE && STORE.phone) || "").replace(/\D/g, "");
  if (digits){ var _greet = waRenderTemplate((SETTINGS.waMessages || {}).greeting, { store: SETTINGS.store_name || "" }); wa.href = "https://wa.me/" + digits + (_greet ? "?text=" + encodeURIComponent(_greet) : ""); wa.hidden = false; } /* [WA-MESSAGE] greeting khaali = purana bina-text link */ else { wa.hidden = true; wa.removeAttribute("href"); }
  /* Homepage sections: sections_order (V2) ho to wohi order + visibility; na ho to legacy settings.sections toggles wala purana behaviour. */ applySections(); applySectionText();
  /* Footer contact lines (profile se) — jo field bhara ho sirf wohi line. */
  const fc = $("#footerContact");
  if (fc){
    const prof = SETTINGS.profile || {};
    const lines = [];
    if (prof.email) lines.push(`<p>${icon("mail", "ic-inline")} <a href="mailto:${esc(prof.email)}">${esc(prof.email)}</a></p>`);
    if (prof.phone) lines.push(`<p>${icon("phone", "ic-inline")} ${esc(prof.phone)}</p>`);
    if (prof.address) lines.push(`<p>${icon("pin", "ic-inline")} ${esc(prof.address)}</p>`);
    fc.innerHTML = lines.join("");
    fc.hidden = lines.length === 0;
  }
  /* V3.3: settings-driven content sections (static HTML ko overwrite karte hain).
     renderFaq/renderReviews yahan LAZMI hain: neechay wali akeli renderFaq()
     call settings load hone se PEHLE chalti hai (is liye FAQ hamesha
     defaults dikhata tha), aur reviews bhi products/settings race mein
     defaults par atak sakte thay — applySettings har settings load par
     dobara chalta hai, is liye yahan re-render hi sahi source hai. */
  renderTrust();
  renderBudget();
  renderSteps(); renderFeatured();
  renderFaq();
  renderReviews(); renderReels(); renderBlog();
  watchReveals();
  syncHeaderOffset();
  applyStyleSettings();
  applySectionStyles();   
  startSocialProof(); /* R6 (§14): render race — products pehle load hon to Luxury sections (festive/tabs/editorial/trending) theme=general samajh kar early-return kar dete hain; settings aane ke baad applySections unhein dikhata hai lekin dobara render nahi karta (headings only, khaali). Products tayyar hon to yahin se dobara render kar dein — renderHero ki tarah (V3.6 "boot race fix" precedent), jo dono paths se chalta hai. Products na aaye hon to kuch nahi (loadProducts baad mein render karega). */ if (PRODUCTS.length && isLuxury()) renderProductSections();
}

/* ---------- V3: Themes (look) + Appearance (font / accent) ----------
   ACTIVE THEME precedence:
     1) settings.data.theme (store admin ki choice) — agar allowed + known
     2) STORE.theme (super admin ka default)      — agar allowed + known
     3) "general" (fallback — aaj ka look, palette/fonts default jaisay)
   allowed_themes: [] / missing = SAB themes allowed.
   Explicit settings.data.theme_color hamesha theme palette ke accent par
   jeet-ta hai (buttons/badges par). */
let ACTIVE_THEME = null;
function resolveActiveTheme(){
  var getTheme = window.SHOPNEST_THEME;
  var getAllowed = window.SHOPNEST_ALLOWED_THEMES;
  var known = window.SHOPNEST_THEME_KNOWN;
  if (!getTheme || !known){
    ACTIVE_THEME = null;
    return null;
  }
  var allowedKeys = getAllowed ? getAllowed(STORE ? STORE.allowed_themes : null).map(function(t){ return t.key; }) : ["general", "fashion", "beauty", "electronics", "food", "playful", "luxury"];
  var pick = function(k){ return (k && allowedKeys.indexOf(k) !== -1 && known(k)) ? k : null; };
  var key = pick(SETTINGS.theme) || pick(STORE && STORE.theme) || "general";
  ACTIVE_THEME = getTheme(key);
  return ACTIVE_THEME;
}
function applyTheme(){
  /* T10 (2026-12-09): settings/store abhi load nahi huye (boot baaqi) to theme ko haath na lagayen — cached theme (early script) rehne dein. General fallback sirf tab jab settings load ho kar confirm ho. */
     if (!SETTINGS.theme && !STORE) return;
   var root = document.documentElement;
  var t = resolveActiveTheme();
  /* Body classes: pichli theme ki classes saaf, nayi lagayen. */
  ["general", "fashion", "beauty", "electronics", "food", "playful", "luxury"].forEach(function(k){ document.body.classList.remove("theme-" + k); });
  ["slider", "banner", "minimal"].forEach(function(x){ document.body.classList.remove("hero-" + x); });
  ["rounded", "sharp", "soft"].forEach(function(x){ document.body.classList.remove("cards-" + x); });
  ["tiles", "pills", "list"].forEach(function(x){ document.body.classList.remove("cats-" + x); });
  /* V3.1 layout classes (purani classes backward compat ke liye rehti hain). */
  ["slider", "banner", "compact", "editorial"].forEach(function(x){ document.body.classList.remove("layout-hero-" + x); });
  ["standard", "centered", "search-first"].forEach(function(x){ document.body.classList.remove("layout-header-" + x); });
  ["dense", "standard", "large"].forEach(function(x){ document.body.classList.remove("layout-grid-" + x); });
  ["compact", "standard", "large", "spec"].forEach(function(x){ document.body.classList.remove("layout-card-" + x); });
  ["tiles", "circles", "pills", "bar"].forEach(function(x){ document.body.classList.remove("layout-cats-" + x); });
  ["strip", "grid"].forEach(function(x){ document.body.classList.remove("layout-deals-" + x); });
  /* V3.2 layout axes: footer/button/heading — sirf tab lagte hain jab theme
     ki layout mein woh key ho. General ki layout mein ye keys nahi hain,
     is liye general par koi nayi class nahi lagti (zero layout change). */
  ["centered", "tinted", "dark", "warm"].forEach(function(x){ document.body.classList.remove("layout-footer-" + x); });
  ["pill-gold", "pill-pink", "sharp", "rounded"].forEach(function(x){ document.body.classList.remove("layout-button-" + x); });
  ["serif-upper", "soft", "condensed-upper", "bold-rounded"].forEach(function(x){ document.body.classList.remove("layout-heading-" + x); });
  if (t){
    document.body.classList.add("theme-" + t.key, "hero-" + t.heroStyle, "cards-" + t.cardStyle, "cats-" + t.categoryStyle);
    /* Layout: themes.js -> layout; missing ho to standard look. */
    var L = t.layout || {};
    document.body.classList.add("layout-hero-" + (L.hero || "slider"), "layout-header-" + (L.header || "standard"), "layout-grid-" + (L.grid || "standard"), "layout-card-" + (L.card || "standard"), "layout-cats-" + (L.cats || "tiles"), "layout-deals-" + (L.deals || "grid"));
    if (L.footer) document.body.classList.add("layout-footer-" + L.footer);
    if (L.button) document.body.classList.add("layout-button-" + L.button);
    if (L.heading) document.body.classList.add("layout-heading-" + L.heading);
    /* search-first: search bar hamesha nazar aaye (boot par; toggle baad
       mein phir bhi kaam karta hai). [hidden] rule class se nahi tootta,
       is liye JS se hidden hatana zaroori hai. */
    var sbEl = $("#searchBar");
    if (sbEl) sbEl.hidden = (L.header !== "search-first");
    var p = t.palette || {};
    var setOrRemove = function(v, val){ if (val) root.style.setProperty(v, val); else root.style.removeProperty(v); };
    setOrRemove("--theme-primary", p.primary);
    setOrRemove("--theme-accent", p.accent);
    setOrRemove("--theme-header", p.header);
    setOrRemove("--theme-footer", p.footer);
    setOrRemove("--theme-price", p.price);
    setOrRemove("--theme-badge", p.badge);
  } else {
    ["--theme-primary", "--theme-accent", "--theme-header", "--theme-footer", "--theme-price", "--theme-badge"].forEach(function(v){ root.style.removeProperty(v); });
  }
  /* Accent: explicit theme_color jeetta hai, warna theme palette ka accent.
     (theme_color na ho to purana behaviour: stylesheet defaults.) */
  var tc = String(SETTINGS.theme_color || "").trim();
  var accent = (/^#[0-9a-fA-F]{6}$/.test(tc)) ? tc : (t && t.palette ? t.palette.accent : "");
  if (accent){
    root.style.setProperty("--green", accent);
    root.style.setProperty("--mint", shade(accent, 0.3));
    root.style.setProperty("--green-dark", shade(accent, -0.3));
    root.style.setProperty("--accent", accent);
  } else {
    ["--green", "--mint", "--green-dark", "--accent"].forEach(function(v){ root.style.removeProperty(v); });
  }
  /* Tapkart Bug 1 fix (2026-12-08): theme cache — agli load par theme pehle se lag jaye (General flash na ho). */
  try {
    var _cls = [];
    var _cl = document.body.classList;
    for (var _i = 0; _i < _cl.length; _i++){ var _c = _cl[_i]; if (/^(theme-|hero-|cards-|cats-|layout-)/.test(_c)) _cls.push(_c); }
    var _vars = {};
    ["--theme-primary","--theme-accent","--theme-header","--theme-footer","--theme-price","--theme-badge","--green","--mint","--green-dark","--accent"].forEach(function(v){ var val = root.style.getPropertyValue(v); if (val) _vars[v] = val; });
    localStorage.setItem("sn_theme_" + (STORE_SLUG || "default"), JSON.stringify({ key: t ? t.key : "general", classes: _cls, vars: _vars }));
  } catch (e) {}
     /* T8 (2026-12-09): theme lag gaya — page dikha dein (head wali hiding khatam). */
     try { document.body.classList.add("theme-ready"); } catch (e) {}
}
function setFontLink(id, google){
  var link = document.getElementById(id);
  if (!google){
    if (link) link.remove();
    return;
  }
  if (!link){
    link = document.createElement("link");
    link.id = id; link.rel = "stylesheet";
    document.head.appendChild(link);
  }
  link.href = "https://fonts.googleapis.com/css2?family=" + google + "&display=swap";
}
/* Font precedence: explicit font_family > theme fonts > stylesheet defaults.
   Theme ke head/body alag ho sakte hain (e.g. Playfair head + Inter body). */
function applyFont(){
  var root = document.documentElement;
  var explicit = SETTINGS.font_family || {};
  var bodyF = null, headF = null;
  if (explicit.name){
    bodyF = explicit; headF = explicit;
  } else if (ACTIVE_THEME && ACTIVE_THEME.fonts){
    bodyF = ACTIVE_THEME.fonts.body; headF = ACTIVE_THEME.fonts.head;
  }
  setFontLink("storeFontLink", bodyF && bodyF.google ? bodyF.google : "");
  setFontLink("storeFontHeadLink", (headF && headF.google && headF.google !== (bodyF && bodyF.google)) ? headF.google : "");
  if (bodyF && bodyF.stack) root.style.setProperty("--font-body", bodyF.stack);
  else root.style.removeProperty("--font-body");
  if (headF && headF.stack) root.style.setProperty("--font-head", headF.stack);
  else root.style.removeProperty("--font-head");
}
/* ---------- V3.2: Style Editor — theme ke BAAD apply (style > theme) ----------
   CSS vars body par INLINE lagti hain, is liye stylesheet ki theme layout
   classes se bhi jeet-ti hain; var clear ho to theme value wapis aa jati
   hai. Khaali style = aaj ka look bilkul waisa hi (saare vars clear). */
function applyStyleSettings(){
  const st = (SETTINGS && SETTINGS.style) || {};
  const card = st.card || {}, btns = st.buttons || {}, page = st.page || {};
  const b = document.body;
  const set = (name, val) => { if (val) b.style.setProperty(name, val); else b.style.removeProperty(name); };
  const rad = v => { const r = clampStyleRadius(v); return r === "" ? "" : r + "px"; };
  set("--card-radius", rad(card.radius));
  set("--card-bg", validStyleColor(card.bg));
  set("--card-border", validStyleColor(card.border));
  set("--card-shadow", STYLE_SHADOW_VALUES[card.shadow] || "");
  set("--card-title", validStyleColor(card.titleColor));
  set("--card-price", validStyleColor(card.priceColor));
  set("--btn-primary-bg", validStyleColor(btns.primaryBg));
  set("--btn-primary-color", validStyleColor(btns.primaryColor));
  set("--btn-radius", rad(btns.radius));
  set("--btn-secondary-color", validStyleColor(btns.secondaryColor));
  set("--btn-font-size", STYLE_FONT_SIZES[btns.fontSize] || "");
  set("--page-bg", validStyleColor(page.pageBg));
  set("--text-color", validStyleColor(page.textColor));
  /* Header/footer/marquee: var + direct background (dono wahi validated
     value; khaali ho to dono clear = theme look wapis). */
  const bgPair = (varName, selector, val) => {
    set(varName, val);
    const el = document.querySelector(selector);
    if (el) el.style.background = val || "";
  };
  bgPair("--header-bg", ".site-header", validStyleColor(page.headerBg));
  bgPair("--footer-bg", ".footer", validStyleColor(page.footerBg));
  bgPair("--marquee-bg", ".marquee", validStyleColor(page.marqueeBg));
  /* Per-section bg + heading color, SECTION_NODE_IDS se (khali = clear). */
  const secs = st.sections || {};
  STYLE_SECTION_KEYS.forEach(k => {
    const el = document.getElementById(SECTION_NODE_IDS[k]);
    if (!el) return;
    const s = secs[k] || {};
    el.style.background = validStyleColor(s.bg) || "";
    const h = el.querySelector(".section-title, h1");
    if (h) h.style.color = validStyleColor(s.heading) || "";
  });
}
/* settings.animations === false ho to marquee + reveals band. */
function applyAnimations(){
  const off = SETTINGS.animations === false;
  document.body.classList.toggle("no-anim", off);
  if (off) $$(".reveal").forEach(el => el.classList.add("in"));
  setupCatRail();
  setupTrustRail();
}

/* ---------- V2: Socials (footer icon buttons) ---------- */
const SOCIAL_DEFS = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["x", "X"], ["whatsapp", "WhatsApp"]];
function renderSocials(){
  const wrap = $("#footerSocials");
  if (!wrap) return;
  const s = SETTINGS.socials || {};
  const html = SOCIAL_DEFS.map(([key, label]) => {
    const u = String(s[key] || "").trim();
    return u ? `<a class="soc-btn" href="${safeUrl(u)}" target="_blank" rel="noopener" aria-label="${label}">${brandIcon(key)}</a>` : "";
  }).join("");
  wrap.innerHTML = html;
  wrap.hidden = !html;
}

/* ---------- V2: Header nav (menu_links) + Footer links ----------
   menu_links khaali hon to header nav = categories (default behaviour).
   "#id" wali url in-page anchor scroll hai; baaki external link. */
function navLinkHTML(l){
  const url = String(l.url || "").trim();
  const label = esc(l.label || url);
  if (!url) return "";
  /* V5 Phase 4: page:<slug> — custom page kholta hai (menu_links/footer_links se). */
  if (url.toLowerCase().startsWith("page:")){ const pg = (SETTINGS.customPages || []).find(p => p && p.slug === url.slice(5).trim().toLowerCase()); if (!pg) return ""; return `<button type="button" data-custompage="${esc(pg.slug)}">${esc(l.label || pg.title)}</button>`; }
  if (url.startsWith("#")) return `<button type="button" data-menu-anchor="${esc(url.slice(1))}">${label}</button>`;
  return `<a href="${safeUrl(url) || "#"}">${label}</a>`;
}
function bindAnchors(root){
  if (!root) return;
  root.querySelectorAll("[data-menu-anchor]").forEach(b => b.onclick = () => {
    const t = document.getElementById(b.dataset.menuAnchor);
    if (t){ showPage("homeView"); t.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });
}
function renderNav(){
  const nav = $("#catNav");
  if (!nav) return;
  const links = (SETTINGS.menu_links || []).filter(l => l && (l.label || l.url));
  if (links.length){
    nav.innerHTML = links.map(navLinkHTML).join("") + customPageNavHTML("header") + blogNavHTML();
    bindAnchors(nav);
    bindCustomPageNav(nav); bindBlogNav(nav);
    return;
  }
  const cats = ["All", ...CAT_LIST];
  nav.innerHTML = cats.map(c => `<button type="button" class="${c === activeCat ? "active" : ""}" data-nav-cat="${esc(c)}">${esc(c)}</button>`).join("") + customPageNavHTML("header") + blogNavHTML(); bindBlogNav(nav);
  nav.querySelectorAll("[data-nav-cat]").forEach(b => b.onclick = () => setFilter({ cat: b.dataset.navCat, maxPrice: null }));
  bindCustomPageNav(nav);
}
function renderFooterLinks(){
  const box = $("#footerHelpLinks");
  const title = $("#footerHelpTitle");
  if (!box) return;
  const links = (SETTINGS.footer_links || []).filter(l => l && (l.label || l.url));
  if (links.length){
    const helpLbl = document.getElementById("footerHelpLabel"); if (helpLbl) helpLbl.textContent = "Quick Links";
    box.innerHTML = links.map(navLinkHTML).join("") + customPageNavHTML("footer") + blogNavHTML();
    bindAnchors(box);
    bindCustomPageNav(box); bindBlogNav(box);
  } else {
    const helpLbl = document.getElementById("footerHelpLabel"); if (helpLbl) helpLbl.textContent = "Help & Policies";
    box.innerHTML = DEFAULT_HELP_HTML + customPageNavHTML("footer") + blogNavHTML();
    bindPolicyButtons(box);
    bindCustomPageNav(box); bindBlogNav(box);
  }
  /* V5 Phase 4: Luxury footer ne accordions bana liye hon to page links wahan le jao. */
  syncLuxFooterPages();
}

/* Step 3 (2026-12-12): footer Categories + Help & Policies dropdown accordions — click khole, click band kare. Luxury ke apne accordions hain (renderLuxFooter), ye sirf standard footer columns ke liye hai. */
(function bindFooterAccordions(){
  document.querySelectorAll(".foot-acc-btn").forEach(function(btn){
    btn.onclick = function(){
      const body = document.getElementById(btn.getAttribute("aria-controls"));
      if (!body) return;
      const open = body.hidden;
      body.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      const col = btn.closest(".foot-acc");
      if (col) col.classList.toggle("open", open);
    };
  });
})();

/* ---------- V2: Homepage sections order + custom sections ---------- */
const SECTION_NODE_IDS = { hero: "heroSection", trust: "trustSection", categories: "categoriesSection", best_sellers: "bestSection", featured: "featuredSection", reels: "reelsSection", blog: "blogSection", all_products: "shop", promos: "promoSection", hot: "hotSection", new_arrivals: "newSection", deals: "dealsSection", budget: "budgetSection", about: "aboutSection", how_to_order: "howSection", faq: "faqSection", testimonials: "reviewsSection", festive: "festiveSection", unstitched_tabs: "unstitchedSection", readytowear_tabs: "rtwSection", editorial: "editorialSection" }; /* V3.6: ye 3 sections sirf Playful Pop theme ka hissa hain — doosre theme par in ka content chhupa rehta hai, chahe Homepage builder mein visible hon. */ const PLAYFUL_ONLY_SECTIONS = v4OnlySections("playful", ["featured", "blog"]).filter(function(k){ return k !== "blog"; }); /* [BLOG] blog har theme mein */ /* V4 Phase 1: theme-only lists def se (same values, source badla). */ const LUXURY_ONLY_SECTIONS = v4OnlySections("luxury", ["festive", "unstitched_tabs", "readytowear_tabs", "editorial"]);
const SECTION_DEFAULT_KEYS = Object.keys(SECTION_NODE_IDS);
function buildCustomSection(def){
  const sec = document.createElement("section");
  sec.className = "section wrap custom-section reveal";
  sec.dataset.customSection = String(def.id);
  const btn = def.btn_label ? `<a class="btn primary" href="${safeUrl(def.btn_link) || "#"}">${esc(def.btn_label)}</a>` : "";
  sec.innerHTML = `${def.img ? `<div class="custom-media"><img src="${safeUrl(def.img)}" alt="${esc(def.heading || "")}" width="1200" height="800" loading="lazy" decoding="async"></div>` : ""}
    <div class="custom-body">${def.heading ? `<h2 class="section-title left">${esc(def.heading)}</h2>` : ""}${def.text ? `<p>${esc(def.text)}</p>` : ""}${btn}</div>`;
  if (def.img) sec.classList.add("has-img");
  return sec;
}
function applySections(){
  const home = $("#homeView");
  if (!home) return;
  /* Purane custom sections hamesha saaf — settings se dobara bante hain. */
  home.querySelectorAll(".custom-section").forEach(el => el.remove());
  let order = Array.isArray(SETTINGS.sections_order) && SETTINGS.sections_order.length ? SETTINGS.sections_order : null;
  if (!order){
    /* V3.1: admin ne custom order NAHI set kiya to active theme ka
       defaultOrder use ho (general ka null hai -> legacy behaviour).
       Custom order set ho to ye kabhi nahi chalta — admin ki pasand
       hamesha theme se upar hai. */
    if (!ACTIVE_THEME) resolveActiveTheme();
    const dflt = ACTIVE_THEME && ACTIVE_THEME.layout && ACTIVE_THEME.layout.defaultOrder;
    if (Array.isArray(dflt) && dflt.length) order = dflt.map(k => ({ key: k, visible: true }));
  }
  if (!order){
    /* Legacy: settings.sections toggles (hero sirf slides par depend karta hai). */
    const SECTION_IDS = { best: "bestSection", hot: "hotSection", arrivals: "newSection", deals: "dealsSection", budget: "budgetSection", about: "aboutSection", howto: "howSection", faq: "faqSection", reviews: "reviewsSection", promos: "promoSection" };
    Object.entries(SECTION_IDS).forEach(([key, id]) => {
      const el = document.getElementById(id);
      if (el) el.hidden = SETTINGS.sections[key] === false || PLAYFUL_ONLY_SECTIONS.includes(key); /* V3.6: legacy path par bhi Playful-only sections hamesha chhupi rahein. */
  }); const luxuryOnLegacy = document.body.classList.contains("theme-luxury"); const playfulOnLegacy = document.body.classList.contains("theme-playful"); LUXURY_ONLY_SECTIONS.forEach(k => { const el = document.getElementById(SECTION_NODE_IDS[k]); if (el) el.hidden = !luxuryOnLegacy; }); const reelsElLegacy = document.getElementById(SECTION_NODE_IDS.reels); if (reelsElLegacy) reelsElLegacy.hidden = !playfulOnLegacy && !luxuryOnLegacy;
    return;
  }
  /* sections_order precedence: order + visibility yahi se. Jo key list mein
     nahi, woh default order ke end par, visible rehti hai. */
  const seen = new Set();
  const seq = []; const playfulOn = document.body.classList.contains("theme-playful"); const luxuryOn = document.body.classList.contains("theme-luxury"); /* V3.11: Luxury mein order mein na likha section khud nahi aata (admin likhe to aata hai). */ const themeOrder = (ACTIVE_THEME && ACTIVE_THEME.layout && Array.isArray(ACTIVE_THEME.layout.defaultOrder)) ? ACTIVE_THEME.layout.defaultOrder : null;
  order.forEach(e => {
    if (typeof e.key !== "string") return;
    /* V3.12: Luxury mein saved order ki woh keys jo luxury defaultOrder mein nahi — ignore (no appending). */
    if (luxuryOn && themeOrder && !themeOrder.includes(e.key) && !String(e.key).startsWith("custom:")) return;
    if (e.key.startsWith("custom:")){
      const def = (SETTINGS.custom_sections || []).find(c => String(c.id) === e.key.slice(7));
      if (!def) return;
      const el = buildCustomSection(def);
      el.hidden = e.visible === false;
      seq.push(el); seen.add(e.key);
      return;
    }
    const el = document.getElementById(SECTION_NODE_IDS[e.key] || "");
    if (!el || seen.has(e.key)) return;
    el.hidden = e.visible === false || (e.key === "hero" && HERO_SLIDES.length === 0 && !PLAYFUL_HERO) || (PLAYFUL_ONLY_SECTIONS.includes(e.key) && !playfulOn) || (LUXURY_ONLY_SECTIONS.includes(e.key) && !luxuryOn) || (e.key === "reels" && !playfulOn && !luxuryOn);
    seq.push(el); seen.add(e.key);
  });
  SECTION_DEFAULT_KEYS.forEach(k => {
    if (seen.has(k)) return;
    const el = document.getElementById(SECTION_NODE_IDS[k]);
    if (!el) return;
    el.hidden = (k === "hero" && HERO_SLIDES.length === 0 && !PLAYFUL_HERO) || (PLAYFUL_ONLY_SECTIONS.includes(k) && !playfulOn) || (LUXURY_ONLY_SECTIONS.includes(k) && !luxuryOn) || (k === "reels" && !playfulOn && !luxuryOn) || (luxuryOn && themeOrder && !themeOrder.includes(k));
    seq.push(el);
  });
  seq.forEach(el => home.appendChild(el)); applySectionText(); } /* ---------- V3.9: editable section titles (Content tab -> settings.sectionText) ---------- Khaali ho to asal HTML heading rehta hai; sirf bhara hua eyebrow/title badalta hai. */ const SECTION_TEXT_DEFAULTS = { categories: { eyebrow: "Apni Pasand Chunein", title: "SHOP BY CATEGORY" }, best: { eyebrow: "SAB SE ZYADA ORDER HONE WALE PRODUCTS", title: "BEST SELLERS" }, all_products: { eyebrow: "Complete Collection", title: "ALL PRODUCTS" }, hot: { eyebrow: "Trending Now", title: "Hot Selling This Week" }, arrivals: { eyebrow: "JUST LAUNCHED", title: "New Arrivals" }, deals: { eyebrow: "LIMITED TIME", title: "MEGA DEALS — HAR GHAR KI ZAROORAT" }, budget: { eyebrow: "Har Budget Ke Liye", title: "SHOP BY BUDGET" }, howto: { eyebrow: "Asaan Tareeqa", title: "HOW TO ORDER" }, faq: { eyebrow: "Aksar Sawalat", title: "FAQ" }, reviews: { eyebrow: "Customer Love", title: "HAPPY CUSTOMERS" }, festive: { eyebrow: "THE FESTIVE EDIT", title: "Festive Couture Edit" }, unstitched_tabs: { eyebrow: "SHOP BY COLLECTION", title: "Unstitched" }, readytowear_tabs: { eyebrow: "SHOP BY COLLECTION", title: "Ready To Wear" } }; const SECTION_TEXT_KEY = { categories: "categories", best_sellers: "best", hot: "hot", new_arrivals: "arrivals", deals: "deals", budget: "budget", how_to_order: "howto", faq: "faq", testimonials: "reviews", festive: "festive", unstitched_tabs: "unstitched_tabs", readytowear_tabs: "readytowear_tabs", all_products: "all_products" }; function applySectionText(){ const custom = (SETTINGS && SETTINGS.sectionText && typeof SETTINGS.sectionText === "object") ? SETTINGS.sectionText : {}; Object.keys(SECTION_TEXT_KEY).forEach(sec => { const el = document.querySelector(`[data-section="${sec}"]`); if (!el) return; const d = SECTION_TEXT_DEFAULTS[SECTION_TEXT_KEY[sec]] || {}; const c = custom[SECTION_TEXT_KEY[sec]] || {}; const eyebrow = String(c.eyebrow || d.eyebrow || "").trim(), title = String(c.title || d.title || "").trim(); const eb = el.querySelector(".eyebrow"), ti = el.querySelector(".section-title"); if (eb && eyebrow) eb.textContent = eyebrow; if (ti && title) ti.textContent = title; }); }
/* V3.6: hero render (applySettings + products load dono se chalta hai, taa ke Fun-hero ko products ka wait na karna pare — boot race fix). */ function heroSlideHasText(s){ return [s&&s.pill,s&&s.title,s&&s.subtitle,s&&s.button].some(v=>String(v||"").trim()); } function heroSlideIsImageOnly(s){ return !!(s&&(String(s.image||"").trim()||String(s.mobile_image||s.image_mobile||"").trim())); } /* Full-width banner hero (Zeebay-style): slide mein image ho to sirf bara banner, upar koi text nahi — admin text fields ignore hote hain. */ function heroBannerSlide(s,i){ return `<article class="hero-slide is-image-only"><picture>${(s.mobile_image||s.image_mobile)&&(s.mobile_image||s.image_mobile)!==s.image?`<source media="(max-width:760px)" srcset="${imgSrc(s.mobile_image||s.image_mobile)}">`:""}<img class="hero-banner-img" width="1920" height="640" src="${imgSrc(s.image||s.mobile_image||s.image_mobile)}"  alt="${esc(s.title||"")}" ${i===0?'fetchpriority="high"':'loading="lazy"'} decoding="async"></picture></article>`; } function renderHero(){ if (!SETTINGS_LOADED) return; /* [STEP46] skeleton rehne do */ PLAYFUL_HERO = false; stopFunHero(); if (isPlayful() && funHeroItems().length){ PLAYFUL_HERO = true; clearInterval(heroTimer); const items = funHeroItems(); const head = HERO_SLIDES[0] || {}; const hTitle = (head.title || "").trim() || (SETTINGS.store_name || "ShopNest"); const hSub = (head.subtitle || "").trim() || "Quality checked products | Cash on Delivery ke saath, poore Pakistan mein."; $("#heroSection").hidden = false; $("#heroTrack").innerHTML = `<article class="fun-hero"><div class="fun-hero-bg fh-bg-0"></div><div class="fun-hero-inner"><div class="fun-hero-copy"><h1>${esc(hTitle)}</h1><p>${esc(hSub)}</p></div><div class="fh-stage">${items.map((p, i) => `<div class="fh-item ${i === 0 ? "active" : ""}"><img src="${imgSrc(p.img || "")}" alt="${esc(productAlt(p))}" loading="lazy" width="800" height="800"><div class="fh-meta"><strong>${esc(p.name)}</strong><span>${fmt(p.price)}</span></div></div>`).join("")}</div><div class="fh-ctas"><button class="btn primary" type="button" data-hero-target="bestSection">Shop Now</button><button class="btn outline-light" type="button" data-hero-target="budgetSection">Shop by Budget</button></div></div></article>`; $("#heroDots").innerHTML = items.map((_, i) => `<button type="button" data-fh-dot="${i}" class="${i === 0 ? "active" : ""}" aria-label="Hero product ${i + 1}"></button>`).join(""); $$("[data-fh-dot]").forEach(b => b.onclick = () => showFunHero(+b.dataset.fhDot)); $$("[data-hero-target]").forEach(b => b.onclick = () => scrollToId(b.dataset.heroTarget)); $$("#heroTrack .fh-item").forEach((el, i) => el.onclick = () => openProduct(items[i].id)); funHeroIndex = 0; startFunHero(); } else if (isLuxury()) { $("#heroSection").hidden = HERO_SLIDES.length === 0; $("#heroTrack").innerHTML = HERO_SLIDES.map((s, i) => heroSlideIsImageOnly(s) ? heroBannerSlide(s, i) : `<article class="hero-slide"><img class="hero-img" src="${imgSrc(s.image)}" ${(s.mobile_image||s.image_mobile)?`srcset="${imgSrc(s.mobile_image||s.image_mobile)} 768w, ${imgSrc(s.image)} 1200w" sizes="(max-width:760px) 100vw, 600px"`:''} alt="${esc(s.title)}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} width="1200" height="675"></article>`).join(""); $("#heroDots").innerHTML = HERO_SLIDES.length > 1 ? HERO_SLIDES.map((_, i) => `<button type="button" data-hero-dot="${i}" class="${i === heroIndex ? "active" : ""}" aria-label="Hero slide ${i + 1}"></button>`).join("") : ""; $$("[data-hero-dot]").forEach(b => b.onclick = () => setHero(+b.dataset.heroDot)); if (HERO_SLIDES.length){ setHero(Math.min(heroIndex, HERO_SLIDES.length - 1)); startHero(); } bindHeroSwipe(); } else { $("#heroSection").hidden = HERO_SLIDES.length === 0; $("#heroTrack").innerHTML = HERO_SLIDES.map((s, i) => heroSlideIsImageOnly(s) ? heroBannerSlide(s, i) : `<article class="hero-slide ${i % 2 === 1 ? "alt" : ""}"><div class="hero-inner"><div class="hero-content"><span class="hero-pill">${esc(s.pill)}</span><h1>${esc(s.title)}</h1><p>${esc(s.subtitle)}</p><button class="btn primary" type="button" data-hero-target="${i === 0 ? "bestSection" : "dealsSection"}">${esc(s.button)}</button></div><img class="hero-img" src="${imgSrc(s.image)}" ${(s.mobile_image||s.image_mobile)?`srcset="${imgSrc(s.mobile_image||s.image_mobile)} 768w, ${imgSrc(s.image)} 1200w" sizes="(max-width:760px) 100vw, 600px"`:''} alt="${esc(s.title)}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} width="1200" height="675"></div></article>`).join(""); $("#heroDots").innerHTML = HERO_SLIDES.length > 1 ? HERO_SLIDES.map((_, i) => `<button type="button" data-hero-dot="${i}" class="${i === heroIndex ? "active" : ""}" aria-label="Hero slide ${i + 1}"></button>`).join("") : ""; $$("[data-hero-dot]").forEach(b => b.onclick = () => setHero(+b.dataset.heroDot)); $$("[data-hero-target]").forEach(b => b.onclick = () => scrollToId(b.dataset.heroTarget)); if (HERO_SLIDES.length){ setHero(Math.min(heroIndex, HERO_SLIDES.length - 1)); startHero(); } } } /* ROUND 4 (§15): hero finger swipe. #heroTrack transform slider hai (scroll container nahi) — finger swipe ka koi handler nahi tha, sirf dots + 5.2s auto. touch-action:pan-y (CSS C-S1) se horizontal drag JS ko milta hai, vertical page scroll ko jata hai. Drag ke dauran auto pause (clearInterval), chhorne par startHero() se resume. */ function bindHeroSwipe(){ const track = document.getElementById("heroTrack"); if (!track || track.dataset.heroSwipe) return; track.dataset.heroSwipe = "1"; let down = false, startX = 0, moved = 0; track.addEventListener("pointerdown", e => { if (!HERO_SLIDES.length) return; down = true; moved = 0; startX = e.clientX; clearInterval(heroTimer); try { track.setPointerCapture(e.pointerId); } catch (err) {} }); track.addEventListener("pointermove", e => { if (!down) return; const dx = e.clientX - startX; moved = dx; if (Math.abs(dx) > 8){ track.style.transition = "none"; track.style.transform = `translateX(calc(${-heroIndex * 100}% + ${dx}px))`; } }); const endSwipe = commit => { if (!down) return; down = false; track.style.transition = ""; if (commit && Math.abs(moved) > 50) setHero(heroIndex + (moved < 0 ? 1 : -1)); else setHero(heroIndex); startHero(); }; track.addEventListener("pointerup", () => endSwipe(true)); track.addEventListener("pointercancel", () => endSwipe(false)); } function setHero(i){
  if (!HERO_SLIDES.length) return;
  heroIndex = (i + HERO_SLIDES.length) % HERO_SLIDES.length;
  $("#heroTrack").style.transform = `translateX(-${heroIndex * 100}%)`;
  $$(".hero-slide").forEach((s, j) => s.classList.toggle("active-slide", j === heroIndex));
  $$("[data-hero-dot]").forEach((b, j) => b.classList.toggle("active", j === heroIndex));
}
function startHero(){
  clearInterval(heroTimer);
  heroTimer = setInterval(() => setHero(heroIndex + 1), 5200);
}

/* ---------- Load products + categories ---------- */
let categoriesReady = null;
async function loadCategories(){
  /* Module 4: fail-closed — store ID ke baghair categories query na karein. */
  if (!STORE_ID) return;
  try {
    /* Module 1: categories come from the get_public_storefront RPC result
       (cached by resolveStore for this STORE_ID). No direct categories read. */
    const cachedCats = (__publicStorefront && __publicStorefront.store && __publicStorefront.store.id === STORE_ID && Array.isArray(__publicStorefront.categories)) ? __publicStorefront.categories : null;
    if (!cachedCats) throw new Error("Categories cache nahi mila");
    CATEGORIES = cachedCats;
  } catch (e) {
    /* Table na ho / fail ho to purana behaviour: products se categories derive. */
    console.warn("Categories table load nahi hui; products se derive hoga.", e);
    CATEGORIES = [];
  }
}
async function loadProducts(){
  /* Module 4: fail-closed — store ID ke baghair products query na karein. */
  if (!STORE_ID) return;
  /* Module 1: products come from the get_public_storefront RPC result
     (cached by resolveStore; ACTIVE products for this store only).
     No direct products table read. */
  const cachedProducts = (__publicStorefront && __publicStorefront.store && __publicStorefront.store.id === STORE_ID && Array.isArray(__publicStorefront.products)) ? __publicStorefront.products : null;
if (!cachedProducts){
    console.error("Products cache nahi mila; storefront reload karein.");
       document.querySelectorAll("#grid .sk-card").forEach(n => n.remove());
    $("#loadError").hidden = false;
    $("#resultsText").textContent = "";
    return;
  }
PRODUCTS = cachedProducts;
   buildSlugMap(); /* [PDP-SLUG] (2026-12-09): slug map banayein - product URLs ke liye. */
  if (!categoriesReady) categoriesReady = loadCategories();
  await categoriesReady;
  /* Visible categories table se; hidden categories nav/tiles/footer se gayab
     (un ke products All Products grid mein phir bhi aate hain). */
  const visibleCats = CATEGORIES.filter(c => c.visible !== false).map(c => c.name).filter(Boolean);
  CAT_LIST = visibleCats.length ? visibleCats : [...new Set(PRODUCTS.map(p => p.cat).filter(Boolean))];
  /* F-1: boot + har product load ke baad ghost cart prune (toast sirf tab jab kuch hata ho). */
  pruneCart();
  renderCats(); renderHero(); applySections(); renderProductSections(); renderGrid(); renderLuxFooter(); renderCart();
  /* [STEP5 SPEED] Review aggregates render ko rokte thay (alag RPC, 1.5s tak).
     Ab page pehle render, aggregates peeche; aayein to cards dobara. */
  loadReviewAggregates().then(function(){ try { renderGrid(); renderProductSections(); } catch (e) {} }).catch(function(){});
  startSocialProof();
   /* [PDP-SLUG] (2026-12-09): refresh / shared link - slug path /<slug> ya purana #product/<id> ho to wahi product kholo; history stack bhi set karo taa ke back homepage par jaye. PDP pehle se khula ho to dobara na kholo. */
   /* [OPTION2] Refresh par wohi page: history.state cart/checkout ho to wohi kholo.
      Checkout entries state se, warna cart se. Fresh direct load par state nahi hota. */
   try { var _hs = history.state; if (typeof landingContextFromUrl === "function") landingContextFromUrl(_hs && _hs.landingSlug); var _cc = snCartCheckoutPath(); if (_cc === "checkout" || (_hs && _hs.view === "checkout")){ var _en = (_hs && _hs.entries && _hs.entries.length) ? _hs.entries : cartEntries(); _en = _en.filter(function(en){ return isResolvableKey(en[0]); }); if (_en.length){ checkoutState = { source: (_hs && _hs.source) || "cart", entries: _en, landingSlug: (_hs && _hs.landingSlug) || (LANDING_PAGE && LANDING_PAGE.slug) || null }; showCheckoutPage(false); return; } renderCart(); showPage("cartPage"); return; } if (_cc === "cart" || (_hs && _hs.view === "cart")){ renderCart(); showPage("cartPage"); return; } } catch(e){}
   if (typeof landingRoute === "function" && landingRoute()) return; if (typeof funnelRoute === "function" && funnelRoute()) return;
   (function(){ /* [STEP47] Server productPage khula bhejta hai, is liye !hidden ko "pehle se khula" samajhna ghalat tha: openProduct kabhi chalta hi nahi tha, pdpId null rehta tha, rating/stock/live/mega/delivery ghayab aur Add to Cart / Order Now dead thay. Ab slug se product dhoondh kar openProduct lazmi chalega; sirf wahi product pehle se asal mein khula ho (pdpId match) to dobara nahi. */ var hid = pdpHashId(); if (hid !== null){ var hp = null; try { hp = findP(hid); } catch (e) {} if (hp){ if (pdpId === hp.id) return; pdpSetupLoadStack(hp.id); openProduct(hp.id, false); return; } } var slug = pdpQuerySlug() || pdpSlugPath(); if (slug === null) return; var sp = null; try { sp = findBySlug(slug); } catch (e) {} if (!sp) return; if (pdpId === sp.id) return; pdpSetupLoadStack(sp.id); openProduct(sp.id, false); })();
   /* [CATEGORY-PAGES-STEP7] Direct load / refresh category URL par (products + categories load ke baad, sirf aik dafa) — koi aur page pehle se khula ho to na chheerein; unknown category slug homepage par saaf URL ke saath. */
   (function(){ if (__categoryPageOpened) return; __categoryPageOpened = true; var cs = categorySlugPath(); if (cs === null) return; var anyOpen = ["productPage", "customPage", "policyPage", "blogPage", "blogPostPage"] /* [STEP47] collectionPage is list se bahar: server refresh par collectionPage khula bhejta hai, pehle yehi guard openCategoryPage ko rok deta tha aur saada server card hi reh jata tha. __categoryPageOpened once-guard dobara render rokta hai. */.some(function(id){ var el = document.getElementById(id); return el && !el.hidden; }); if (anyOpen) return; var cat = findCategoryBySlug(cs); if (!cat){ cleanCategoryUrl(); return; } categorySetupLoadStack(cat, cat); openCategoryPage(cat, cat, false); })();
}
function renderCats(){
  renderNav();
  /* Categories rail: tiles do dafa render hote hain (seamless marquee loop ke
     liye). setupCatRail tay karta hai ke auto-scroll chale ya manual scroll. */
  const tiles = CAT_LIST.map(c => {
    const row = CATEGORIES.find(x => x.name === c);
    const p = PRODUCTS.find(x => x.cat === c);
    const tileImg = (row && row.image) || (p ? p.img : "");
    return `<button class="cat-tile reveal ${c === activeCat ? "active" : ""}" type="button" data-tile-cat="${esc(c)}"><img src="${imgSrc(tileImg)}" alt="${esc(c)}" loading="lazy" width="400" height="400"><span>${esc(c)}</span></button>`;
  }).join("");
  $("#catTiles").innerHTML = `<div class="cat-rail">${tiles}${tiles}</div>`;
  $$("[data-tile-cat]").forEach(b => b.onclick = () => setFilter({ cat: b.dataset.tileCat, maxPrice: null }));
  setupCatRail();
  watchReveals();
  $("#footerCats").innerHTML = CAT_LIST.map(c => `<button type="button" data-footer-cat="${esc(c)}">${esc(c)}</button>`).join("");
  $$("[data-footer-cat]").forEach(b => b.onclick = () => setFilter({ cat: b.dataset.footerCat, maxPrice: null }));
}
/* Categories marquee — [SHOPBYCAT-STEP6] (2026-12-11): pehle CSS animation
   (catScroll) + overflow:hidden tha — ungli se swipe NAHI hoti thi, aur
   kinaron ka fade (mask) naam aadha kaat deta tha. Ab row asal scroll
   container hai: ungli/mouse se swipe hoti hai, auto-scroll JS se
   scrollLeft chalata hai (wahi 55px/s raftaar, duplicate set ki wajah se
   seamless loop), aur mask hata diya. prefers-reduced-motion ya
   animations-off par aaj ki tarah koi auto-scroll nahi — sirf manual swipe.
   Playful Pop par aaj ki tarah hamesha auto-slide (1 se zyada category ho). */
function setupCatRail(){
  const vp = $("#catTiles");
  const rail = vp && vp.querySelector(".cat-rail");
  if (!vp || !rail) return;
  stopCatAutoScroll();
  vp.classList.remove("marquee-on");
  const off = SETTINGS.animations === false || REDUCED_MOTION; /* V3.6: Playful Pop par categories hamesha auto-slide (chahe content viewport se bara ho ya na ho) — FunBug wali manual swipe nahi. */ if (!off && document.body.classList.contains("theme-playful") && CAT_LIST.length > 1){ vp.classList.add("marquee-on"); startCatAutoScroll(); return; }
  const half = rail.scrollWidth / 2;
  if (!off && half > vp.clientWidth + 10){
    vp.classList.add("marquee-on");
    startCatAutoScroll();
  } else {
    /* Marquee nahi — dusra (duplicate) set hata dein. */
    const tiles = rail.querySelectorAll(".cat-tile");
    tiles.forEach((t, i) => { if (i >= CAT_LIST.length) t.remove(); });
  }
}

/* [SLIDERS-STEP4] (2026-12-12): shared smooth auto-slide engine — Shop by
   Category aur trust cards dono ke liye. Pehle category rail setInterval
   (50ms tick, 2.75px jump = 20 updates/sec) se chalti thi: 60Hz phone par
   position har teesre frame par aik saath 2.75px kudti thi, is liye slide
   shaky lagti thi. Ab requestAnimationFrame har display frame par chalta
   hai, position fractional variable (pos) mein accumulate hoti hai
   (55px/s = 60fps par 0.92px/frame, 120fps par 0.46px/frame), aur dt
   clamp (max 50ms) tab-switch ke baad jump rokta hai. Scroll-snap auto ke
   dauran "none" rehta hai (warna snap har chhoti advance wapas kheench
   leta hai — S6b wala trap); user interaction par bhi snap "none" rehta hai taake swipe atke na.
   Finger swipe ke dauran pause, chhorne par 0.9s mein auto resume; hover / off-screen /
   hidden tab par pause, phir khud resume. Duplicate sets ki wajah se
   loop width par wrap seamless hai. */
function slideRailState(vp){
  if (!vp._slide4){
    vp._slide4 = { raf: null, last: 0, pos: null, userAt: 0, hover: false, focus: false, touching: false, inView: true, loop: 0, repeats: 2, railSel: "", onClass: "", bound: false, io: null };
  }
  return vp._slide4;
}
function slideRailLoop(vp, st){
  if (st.loop > 0) return st.loop;
  const rail = vp.querySelector(st.railSel);
  if (!rail || !st.repeats) return 0;
  st.loop = rail.scrollWidth / st.repeats;
  return st.loop;
}
function slideRailFrame(vp, now){
  const st = slideRailState(vp);
  st.raf = requestAnimationFrame(function(t){ slideRailFrame(vp, t); });
  if (!vp.isConnected || !vp.classList.contains(st.onClass)){ stopSlideRail(vp); return; }
  const dt = st.last ? Math.min(50, Math.max(0, now - st.last)) : 16.7;
  st.last = now;
  if (st.hover || st.focus || st.touching || !st.inView || document.hidden || (now - st.userAt <= 900)){ st.pos = vp.scrollLeft; return; }
  if (st.pos === null || Math.abs(vp.scrollLeft - st.pos) > 2) st.pos = vp.scrollLeft;
  const loop = slideRailLoop(vp, st);
  if (!(loop > 0)) return;
  vp.style.scrollSnapType = "none";
  st.pos += (55 * dt) / 1000;
  while (st.pos >= loop) st.pos -= loop;
  while (st.pos < 0) st.pos += loop;
  vp.scrollLeft = st.pos;
}
function bindSlideRail(vp){
  const st = slideRailState(vp);
  if (st.bound) return;
  st.bound = true;
  const user = function(){ st.userAt = performance.now(); vp.style.scrollSnapType = "none"; st.pos = vp.scrollLeft; };  const down = function(){ st.touching = true; user(); };  const up = function(){ st.touching = false; user(); };
  ["pointerdown", "touchstart"].forEach(function(ev){ vp.addEventListener(ev, down, { passive: true }); }); vp.addEventListener("wheel", user, { passive: true });
  ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach(function(ev){ vp.addEventListener(ev, up, { passive: true }); });
  vp.addEventListener("scroll", function(){
    if (st.touching){ st.pos = vp.scrollLeft; }
  }, { passive: true });
  vp.addEventListener("mouseenter", function(){ if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) st.hover = true; });
  vp.addEventListener("mouseleave", function(){ st.hover = false; });
  vp.addEventListener("focusin", function(e){ try { st.focus = !!(e.target && e.target.matches && e.target.matches(":focus-visible")); } catch (err) { st.focus = false; } });
  vp.addEventListener("focusout", function(){ st.focus = false; st.userAt = performance.now(); });
  window.addEventListener("resize", function(){ st.loop = 0; st.pos = vp.scrollLeft; }, { passive: true });
  if ("IntersectionObserver" in window){
    st.io = new IntersectionObserver(function(entries){ entries.forEach(function(e){ st.inView = e.isIntersecting; }); }, { threshold: 0 });
    st.io.observe(vp);
  }
  if (document.fonts && document.fonts.ready && document.fonts.ready.then){
    document.fonts.ready.then(function(){ st.loop = 0; });
  }
}
function startSlideRail(vp, railSel, onClass, repeats){
  if (!vp) return;
  const st = slideRailState(vp);
  st.railSel = railSel;
  st.onClass = onClass;
  st.repeats = repeats || 2;
  st.loop = 0;
  st.pos = vp.scrollLeft;
  st.last = 0;
  st.userAt = performance.now() - 901;
  bindSlideRail(vp);
  if (st.raf === null) st.raf = requestAnimationFrame(function(t){ slideRailFrame(vp, t); });
}
function stopSlideRail(vp){
  if (!vp || !vp._slide4) return;
  const st = vp._slide4;
  if (st.raf !== null){ cancelAnimationFrame(st.raf); st.raf = null; }
  st.last = 0;
  st.pos = null;
  vp.style.scrollSnapType = "";
}
function startCatAutoScroll(){
  startSlideRail(document.getElementById("catTiles"), ".cat-rail", "marquee-on", 2);
}
function stopCatAutoScroll(){
  stopSlideRail(document.getElementById("catTiles"));
}
function setupTrustRail(){
  const vp = document.querySelector("#trustSection .trust-grid");
  if (!vp) return;
  if (vp.classList.contains("trust-slide-on")) startSlideRail(vp, ".trust-rail", "trust-slide-on", 4);
  else stopSlideRail(vp);
}
/* ---------- Product cards & sections ---------- */
function cardHTML(p, opts = {}){
  const off = effectivePct(p);
  const out = p.stock === "out";
  const badge = (opts.newBadge || (isLuxury() && isNewP(p))) ? `<span class="new-badge">NEW</span>` : (off > 0 ? `<span class="discount-badge">-${off}%</span>` : "");
  const oosBadge = out ? `<span class="oos-badge">OUT OF STOCK</span>` : "";
  const actions = out
    ? `<button class="mini-btn oos" type="button" disabled>OUT OF STOCK</button>`
    : (opts.buyOnly
      ? `<button class="mini-btn order" type="button" data-order="${p.id}">BUY NOW</button>`
      : `<button class="mini-btn add" type="button" data-add="${p.id}">Add to Cart</button><button class="mini-btn order" type="button" data-order="${p.id}">Order Now</button>`);
  /* V3.1 spec line: sirf card-spec layout (electronics) par, desc ke pehle
     ~60 chars, escaped; desc khaali ho to line hi nahi banti. */
  const spec = (ACTIVE_THEME && ACTIVE_THEME.layout && ACTIVE_THEME.layout.card === "spec" && String(p.desc || "").trim())
    ? `<p class="card-spec">${esc(String(p.desc).slice(0, 60))}</p>` : "";
  /* V3.6: gallery ho (main + extra images) to card image swipeable carousel banti hai — dots + touch swipe + auto-rotate. */ const imgs = [String(p.img || "").trim(), ...galleryOf(p)].filter(Boolean); const imgArea = imgs.length > 1 ? `<div class="card-gallery" data-gallery><div class="cg-track">${imgs.map((u, i) => `<img src="${imgSrc(u)}" alt="${esc(productAlt(p))}" loading="lazy" width="800" height="800" class="${i === 0 ? "on" : ""}">`).join("")}</div><div class="cg-dots">${imgs.map((_, i) => `<button type="button" data-cg-dot="${i}" class="${i === 0 ? "on" : ""}" aria-label="Image ${i + 1}"></button>`).join("")}</div></div>` : `<img src="${imgSrc(p.img || "")}" alt="${esc(productAlt(p))}" loading="lazy" width="800" height="800">`; return `<article class="card reveal ${out ? "is-oos" : ""}" data-card="${p.id}">
    <a class="card-imgwrap" href="${SN_BASE}/${productSlug(p)}" data-view="${p.id}">${imgArea}${badge}${oosBadge}${out ? "" : `<button type="button" class="lux-plus" data-add="${p.id}" aria-label="Add to cart">+</button>`}</a>
    <div class="card-body">
      <p class="card-fabric${p.fabric ? " has-fabric" : ""}">${esc(p.fabric || "")}</p> <a class="card-title" href="${SN_BASE}/${productSlug(p)}" data-view="${p.id}">${esc(p.name)}</a>${spec}
      <p class="stars">${stars(ratingOf(p))} <small>${ratingOf(p).toFixed(1)} (${reviewsOf(p)})</small></p>
      <div class="price"><strong>${fmt(p.price)}</strong>${Number(p.old) > Number(p.price) ? `<del>${fmt(p.old)}</del>` : ""}${off > 0 ? `<span class="sale-off-badge">-${off}%</span>` : ""}</div>
      <p class="deliv ${feeOf(p) ? "paid" : ""}">${delivText(p)}</p>
      <div class="card-actions">${actions}</div>
    </div></article>`;
}
function cgShow(g, i){ const imgs = g.querySelectorAll(".cg-track img"); if (!imgs.length) return; const n = (i + imgs.length) % imgs.length; imgs.forEach((im, j) => im.classList.toggle("on", j === n)); g.querySelectorAll("[data-cg-dot]").forEach((d, j) => d.classList.toggle("on", j === n)); g.dataset.cg = String(n); } /* V3.6: saari card galleries ka EK shared auto-rotate timer (sirf nazar aane wali galleries, sirf jab tab khula ho aur animations on hon). */ let cgTimer = null; function startCardGalleries(){ if (cgTimer) return; cgTimer = setInterval(() => { if (document.hidden || SETTINGS.animations === false || REDUCED_MOTION) return; document.querySelectorAll("[data-gallery]").forEach(g => { const r = g.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) return; cgShow(g, +(g.dataset.cg || 0) + 1); }); }, 3500); } /* F-2: card-level Add/Buy — product ke sizes/colors hon to PDP kholein taa ke
   customer variant chune; variant-less line kabhi cart mein na jaye. (Server
   INVALID_VARIANT reject abhi prepared migration hai — us par depend nahi.) */
function productHasOptions(p){ const o = productOptions(p); return (o.sizes && o.sizes.length > 0) || (o.colors && o.colors.length > 0); }
function cardAddToCart(id, qty){ const p = findP(id); if (!p) return; if (productHasOptions(p)){ openProduct(id); return; } addToCart(id, qty); }
function cardBuyNow(id, qty){ const p = findP(id); if (!p) return; if (productHasOptions(p)){ openProduct(id); return; } buyNow(id, qty); }
function bindCards(root){
  if (!root) return;
  root.querySelectorAll("[data-add]").forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); cardAddToCart(+b.dataset.add, 1); });
  root.querySelectorAll("[data-order]").forEach(b => b.onclick = e => { e.stopPropagation(); cardBuyNow(+b.dataset.order, 1); });
  root.querySelectorAll("[data-view]").forEach(el => el.onclick = e => { if (e) e.preventDefault(); openProduct(+el.dataset.view); });
   root.querySelectorAll("[data-card]").forEach(c => c.onclick = e => { if (e.target.closest("button,a,input,select,textarea")) return; openProduct(+c.dataset.card); }); /* V3.6 card gallery: dots + touch swipe (click card kholne se nahi takrata). */ root.querySelectorAll("[data-gallery]").forEach(g => { g.querySelectorAll("[data-cg-dot]").forEach(d => d.onclick = e => { e.stopPropagation(); cgShow(g, +d.dataset.cgDot); }); let sx = null; g.addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, { passive: true }); g.addEventListener("touchend", e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 30) cgShow(g, +(g.dataset.cg || 0) + (dx < 0 ? 1 : -1)); sx = null; }, { passive: true }); });
}
function renderInto(id, list, opts){
  const el = document.getElementById(id);
  el.innerHTML = list.map(p => cardHTML(p, opts)).join("");
  bindCards(el); /* V3.12 FIX B1/B3: cardHTML gives every card class "reveal" (opacity:0 until the IntersectionObserver adds "in"). watchReveals() only ran at boot / in renderGrid / renderProductSections — any later re-render (tab switch, Trending pause, filters) left the new cards unobserved and permanently invisible. Observe them here, the one place every grid render passes through. */ watchReveals();
}
function renderProductSections(){
  /* Best Sellers: featured products pehle, phir reviews ke hisaab se. */
  renderInto("bestGrid", [...PRODUCTS].sort((a,b) => ((b.featured ? 1 : 0) - (a.featured ? 1 : 0)) || reviewsOf(b) - reviewsOf(a)).slice(0, secTotal("best_sellers", 8)));
  /* V3.11: Luxury mein Hot = Trending Products grid (renderTrending), baaqi themes mein carousel. */ renderThemeSection("hot", function(){ renderInto("hotTrack", [...PRODUCTS].sort((a,b) => ratingOf(b) - ratingOf(a) || reviewsOf(b) - reviewsOf(a)).slice(0, secTotal("hot", 10))); });
  renderInto("newGrid", [...PRODUCTS].sort((a,b) => b.id - a.id).slice(0, secTotal("new_arrivals", 20)), { newBadge: true }); if (isLuxury()){ appendViewAll("newGrid", "DAILY NEW IN", "All"); ensureSwipeWrap(document.getElementById("newGrid")); }
  renderInto("dealGrid", PRODUCTS.filter(p => effectivePct(p) >= 20).sort((a,b) => effectivePct(b) - effectivePct(a) || reviewsOf(b) - reviewsOf(a)).slice(0, secTotal("deals", 8))); renderThemeSection("featured", renderFeatured); renderThemeSection("reels", renderReels); renderThemeSection("blog", renderBlog); renderThemeSection("festive", renderFestive); renderThemeSection("unstitched_tabs", renderUnstitchedTabs); renderThemeSection("readytowear_tabs", renderRtwTabs); renderThemeSection("editorial", renderEditorial); updateLuxNav(); startCardGalleries();
  renderReviews();
  watchReveals();
  /* V3.4: hot + reviews auto-slide (pehli render par setup; dataset
     guard dobara timer nahi banne deta). */
  if (!isLuxury()) setupTrackAutoSlide($("#hotTrack"), $("#hotPrev"), $("#hotNext"));
  setupTrackAutoSlide($("#reviewTrack"), $("#revPrev"), $("#revNext")); /* ROUND 4 (§15): Luxury swipe rows — finger drag + auto-slide. newGrid/unstitched/rtw par R8 touch-action:pan-y hai, is liye native touch scroll blocked hai — bindRowDrag JS se drag deta hai; setupTrackAutoSlide 4s auto deta hai (touch/hover par pause, sirf jab row overflow kare — desktop grid par no-op). bestGrid: native touch chalta hai (is rule par pan-y nahi), sirf auto-slide add — drag nahi. */ if (isLuxury()){ bindRowDrag($("#newGrid")); bindRowDrag($("#unstitchedGrid")); bindRowDrag($("#rtwGrid")); setupTrackAutoSlide($("#newGrid"), null, null); setupTrackAutoSlide($("#unstitchedGrid"), null, null); setupTrackAutoSlide($("#rtwGrid"), null, null); setupTrackAutoSlide($("#bestGrid"), null, null); }
}
function currentList(){
  const q = $("#searchInput").value.trim().toLowerCase();
  let list = PRODUCTS.filter(p =>
    (activeCat === "All" || p.cat === activeCat) &&
    (maxPrice === null || Number(p.price) <= maxPrice) && (luxMinPrice === null || Number(p.price) >= luxMinPrice) && (luxMaxPrice === null || Number(p.price) <= luxMaxPrice) && (!luxOnSale || effectivePct(p) > 0) && (!luxInStock || p.stock !== "out") && (!luxSize || (productOptions(p).sizes || []).includes(luxSize)) && (!luxCat || p.cat === luxCat) && (!luxFabric || String(p.fabric || "").trim() === luxFabric) && (!luxPcs || pcsOf(p) === luxPcs) &&
    (!q || String(p.name).toLowerCase().includes(q) || String(p.cat).toLowerCase().includes(q) || String(p.desc || "").toLowerCase().includes(q)));
  const s = $("#sortSelect").value;
  if (s === "newest") list = [...list].sort((a,b) => (new Date(b.created_at || 0) - new Date(a.created_at || 0)) || (Number(b.id || 0) - Number(a.id || 0)));
  if (s === "price-low") list = [...list].sort((a,b) => a.price - b.price);
  if (s === "price-high") list = [...list].sort((a,b) => b.price - a.price);
  if (s === "rating") list = [...list].sort((a,b) => ratingOf(b) - ratingOf(a));
  if (s === "popular") list = [...list].sort((a,b) => reviewsOf(b) - reviewsOf(a));
  return list;
}
/* [STEP6-LOADMORE] All Products pehle 8, Load More par aur 8, khatam hon
   to button ghayab (user faisla 2026-12-28). Admin secTotal cap ho to woh
   kul hadd (ceiling) hai — paging phir bhi 8, 8. Data boot par pehle se
   page ke saath aata hai (Step 5 speed), Load More par server se kuch nahi
   mangwaya jata, sirf aglay 8 card bante hain — is liye click foran hai aur
   page ki pehli speed behtar hoti hai (kam card/tasveerein pehle).
   Duplicate product (aik hi id do dafa data mein ho) grid mein aik hi
   dafa dikhta hai. */
const GRID_PAGE = 8;
let gridShown = GRID_PAGE;
function dedupeProducts(list){
  const seen = new Set(); const out = [];
  (list || []).forEach(p => {
    const key = (p && p.id !== undefined && p.id !== null && p.id !== "")
      ? "id:" + p.id
      : "slug:" + String((p && (p.slug || p.name)) || "").trim().toLowerCase();
    if (seen.has(key)) return;
    seen.add(key); out.push(p);
  });
  return out;
}
function renderGrid(){
  const _q = $("#searchInput").value.trim();
  const _allList = dedupeProducts(currentList()); const _cap = secTotal("all_products", 0);
  const _max = _cap ? Math.min(_cap, _allList.length) : _allList.length;
  const _limit = Math.min(gridShown, _max);
  const list = _allList.slice(0, _limit);
  /* F-6: zero products | khaali shop ki bajaye dostana message. */
  const _emptyMsg = $("#emptyMsg");
  if (!PRODUCTS.length){
    $("#resultsText").textContent = "";
    _emptyMsg.textContent = "Abhi products nahi hain — jald aa rahe hain.";
    _emptyMsg.hidden = false;
  } else {
    $("#resultsText").textContent = _q
      ? ('"' + _q + '" ke ' + ((_max > list.length) ? (list.length + " of " + _max) : _max) + (_max === 1 ? " result" : " results"))
      : ((_max > list.length) ? (list.length + " of " + _max + " products") : (list.length + " products"));
    _emptyMsg.textContent = "No products found. Search, category ya budget filter change karke dobara dekhein.";
    _emptyMsg.hidden = list.length !== 0;
  }
  const _all = activeCat === "All"; $("#shopTitle").textContent = _all ? "ALL PRODUCTS" : activeCat.toUpperCase(); if (_all) applySectionText();
  /* [STEP6-SEARCH] Search chal rahi ho to saaf label: title SEARCH RESULTS,
     note mein likha hua lafz, count resultsText mein, Clear button toolbar
     mein (khaali result par bhi wahi button, neeche dhundna nahi padta). */
  if (_q) $("#shopTitle").textContent = "SEARCH RESULTS";
  $("#filterNote").textContent = _q
    ? ('Search: "' + _q + '"')
    : `${activeCat === "All" ? "Saari categories" : activeCat}${maxPrice !== null ? " • Under " + fmt(maxPrice) : " • Har price range"}`;
  const _clearBtn = $("#clearSearchBtn"); if (_clearBtn) _clearBtn.hidden = !_q;
  const grid = $("#grid");
  if (luxActiveCount()) document.getElementById("filterNote").textContent += " " + String.fromCharCode(8226) + " " + luxActiveCount() + " filter" + (luxActiveCount() > 1 ? "s" : ""); const luxBtn = document.getElementById("luxFilterBtn"), luxCount = document.getElementById("luxFilterCount"); if (luxBtn) luxBtn.hidden = !isLuxury(); if (luxCount){ luxCount.hidden = !luxActiveCount(); luxCount.textContent = luxActiveCount();} grid.innerHTML = list.map(p => cardHTML(p)).join("");
  /* [STEP6-LOADMORE] Button sirf tab jab mazeed products baaki hon;
     khatam hon to ghayab. */
  const _lm = $("#loadMoreBtn");
  if (_lm) _lm.hidden = list.length >= _max;
  bindCards(grid);
  watchReveals();
}
function setFilter({ cat = activeCat, maxPrice: nextMax = maxPrice, sort, label} = {}){ gridShown = GRID_PAGE; /* [STEP6-LOADMORE] naya filter = pehle 8 se shuru */ activeCat = cat; maxPrice = nextMax; if (sort) $("#sortSelect").value = sort; /* [CATEGORY-PAGES-STEP7] (2026-12-12): asal category (All/budget nahi) ka click har theme mein category ka apna page kholta hai /category/<slug> URL ke saath — homepage filter-scroll khatam. All / budget / New Arrivals ka purana behaviour waisa hi hai (Luxury collection page, baaki themes homepage scroll), sirf category URL saaf ho jata hai. */ if (cat !== "All" && nextMax === null){ openCategoryPage(cat, label || cat, true, sort); return; } if (isLuxury()){ cleanCategoryUrl(); openCollection({ cat, label: label || (cat === "All"? "All Products": cat), maxPrice: nextMax, sort}); return;}


  cleanCategoryUrl(); resetStoreTitle();
  showPage("homeView");
  renderCats(); renderGrid();
  requestAnimationFrame(() => scrollToId("shop"));
}
function resetFilters(label, sort){ document.getElementById("searchInput").value = ""; luxMinPrice = null; luxMaxPrice = null; luxOnSale = false; luxInStock = false; luxSize = null; luxCat = null; luxPcs = null; luxFabric = null; setFilter({ cat: "All", maxPrice: null, sort: sort || "popular", label: label || "All Products" }); } function luxActiveCount(){ return (luxMinPrice !== null ? 1 : 0) + (luxMaxPrice !== null ? 1 : 0) + (luxOnSale ? 1 : 0) + (luxInStock ? 1 : 0) + (luxSize ? 1 : 0) + (luxCat ? 1 : 0) + (luxPcs ? 1 : 0) + (luxFabric ? 1 : 0);}
function scrollToId(id){
  showPage("homeView");
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* V3.3: Reviews ab SETTINGS.reviews se aate hain (admin Content tab).
   Product image naam se match karke lagti hai; match na ho to glyph. */
function renderReviews(){
  const list = (SETTINGS && Array.isArray(SETTINGS.reviews)) ? SETTINGS.reviews : [];
  const pool = PRODUCTS.filter(x => x.active !== false && x.img);
  $("#reviewTrack").innerHTML = list.map((r, i) => {
    const p = PRODUCTS.find(x => x.name === r.product) || pool[i % Math.max(pool.length, 1)];
    const pname = p ? p.name : r.product;
    const media = (p && p.img) ? `<img src="${safeUrl(p.img)}" alt="${esc(pname)}" loading="lazy" width="200" height="200">` : `<span class="review-glyph">${icon("bag")}</span>`;
    const who = r.city ? `${esc(r.name)} — ${esc(r.city)}` : esc(r.name);
    const rt = Number(r.rating) || 0;
    return `<article class="review-card reveal">
    <div class="review-product">${media}<strong>${esc(pname)}</strong></div>
    <p class="stars">${stars(rt)} <small>${rt.toFixed(1)}</small></p>
    <p>${esc(r.text)}</p>
    <p class="reviewer">${who}</p>
  </article>`;
  }).join("");
}
/* ---------- V3.6: Featured pick + Instagram reels + Blog ---------- */ function renderFeatured(){ const el = document.getElementById("featuredSection"); if (!el) return; if (!isPlayful()){ el.hidden = true; return; } const pool = PRODUCTS.filter(p => p.active !== false); const pick = pool.find(p => p.featured) || [...pool].sort((a, b) => reviewsOf(b) - reviewsOf(a))[0]; if (!pick){ el.hidden = true; return; } el.hidden = false; const bullets = String(pick.desc || "").split(String.fromCharCode(10)).map(s => s.trim()).filter(Boolean).slice(0, 4); document.getElementById("featuredBand").innerHTML = `<div class="fb-band"><div class="fb-media"><img src="${imgSrc(pick.img || "")}" alt="${esc(productAlt(pick))}" loading="lazy" width="800" height="800"></div><div class="fb-body"><p class="eyebrow">FEATURED PICK</p><h3>${esc(pick.name)}</h3>${bullets.length ? `<ul>${bullets.map(b => `<li>✓ ${esc(b)}</li>`).join("")}</ul>` : ""}<p class="stars">${stars(ratingOf(pick))} <small>${ratingOf(pick).toFixed(1)} (${reviewsOf(pick)})</small></p><div class="price"><strong>${fmt(pick.price)}</strong>${Number(pick.old) > Number(pick.price) ? `<del>${fmt(pick.old)}</del>` : ""}</div><p class="deliv">${delivText(pick)}</p><div class="fb-actions"><button class="btn primary" type="button" data-fb-add="${pick.id}">Add to Cart</button><button class="btn" type="button" data-fb-view="${pick.id}">See full details →</button></div></div></div>`; const add = document.querySelector("[data-fb-add]"); const view = document.querySelector("[data-fb-view]"); if (add) add.onclick = () => cardAddToCart(pick.id, 1); if (view) view.onclick = () => openProduct(pick.id); } function renderReels(){ const el = document.getElementById("reelsSection"); if (!el) return; const list = (SETTINGS && Array.isArray(SETTINGS.instaReels)) ? SETTINGS.instaReels : []; const show = (isPlayful() || isLuxury()) && SETTINGS.showReels !== false && list.length > 0; el.hidden = !show; if (!show) return; /* V3.12: Luxury par section "Spotted Wearing Asim Jofa" kehlata hai — left-aligned, no eyebrow. */ if (isLuxury()){ const ti = el.querySelector(".section-title"); if (ti){ ti.textContent = "Spotted Wearing Asim Jofa"; ti.classList.add("left"); } } const handle = String(SETTINGS.instaHandle || "").replace(/^@/, "").trim(); /* V3.11: Luxury mein Spotted IG-post card hota hai (neechay). */ if (isLuxury()){ renderReelsLuxury(list, handle); return;} document.getElementById("reelsFollow").innerHTML = handle ? `<a class="btn outline-light" href="https://instagram.com/${encodeURIComponent(handle)}" target="_blank" rel="noopener">Follow @${esc(handle)}</a>` : ""; document.getElementById("reelsRow").innerHTML = list.map(r => { const v = String(r.video || "").trim(); const media = /\.mp4(\?|$)/i.test(v) ? `<video src="${safeUrl(v)}" poster="${safeUrl(r.poster || "")}" muted loop playsinline preload="metadata"></video>` : `<a href="${safeUrl(v) || "#"}" target="_blank" rel="noopener"><img src="${imgSrc(r.poster || "")}" alt="${esc(r.title || "")}" loading="lazy" width="800" height="800"></a>`; return `<article class="reel-card">${media}<p>${esc(r.title || "")}</p></article>`; }).join(""); document.querySelectorAll("#reelsRow video").forEach(v => { try { const pr = v.play(); if (pr) pr.catch(() => {}); } catch (e) {} }); bindReelsDrag(); } function productAlt(p){ var parts = [String((p && p.name) || "").trim()]; if (p && p.cat) parts.push(String(p.cat).trim()); parts.push((SETTINGS.store_name || DEFAULT_SETTINGS.store_name) + " Pakistan"); return parts.filter(Boolean).join(" | "); }
function blogSlugOf(b){ return slugify(b && b.slug) || slugify(b && b.title) || "post"; }
function blogList(){ var used = {}; return ((SETTINGS && Array.isArray(SETTINGS.blogPosts)) ? SETTINGS.blogPosts : []).filter(function(b){ return b && String(b.title || "").trim(); }).map(function(b){ var s = blogSlugOf(b); while (used[s]) s = s + "-2"; used[s] = true; return Object.assign({}, b, { __slug: s }); }); }
function blogImgOf(b){ if (b.img) return b.img; var t=(b.__slug+" "+b.title).toLowerCase(); var keys=t.includes("car")?["windshield crack","car glass"]:t.includes("kitchen")?["vegetable chopper","spray mop"]:["shoe rack","storage trolley","storage"]; for (var k of keys){ var pr=(typeof PRODUCTS!=="undefined"?PRODUCTS:[]).find(function(x){ return String(x.name||"").toLowerCase().includes(k); }); if (pr && pr.img) return pr.img; } var f=(typeof PRODUCTS!=="undefined"?PRODUCTS:[]).find(function(x){ return x.img; }); return f?f.img:""; }
function blogDateFmt(d){ var m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return d || ""; var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]; return (+m[3]) + " " + months[(+m[2]) - 1] + " " + m[1]; } function blogCardHTML(b){ var im=blogImgOf(b); var inner=(im?'<img src="'+safeUrl(im)+'" alt="'+esc(b.imgAlt||b.title)+'" width="800" height="500" loading="lazy" decoding="async">':"")+"<h3>"+esc(b.title)+"</h3>"+(b.date?'<p class="blog-date">'+esc(blogDateFmt(b.date))+"</p>":"")+"<p>"+esc(b.excerpt)+"</p>"; return '<article class="blog-card"><a class="blog-card-link" href="'+snUrl('/blog/'+b.__slug)+'" data-blogpost="'+b.__slug+'">'+inner+"<span>Read more \u2192</span></a></article>"; }
function bindBlogCards(root){ (root || document).querySelectorAll("[data-blogpost]").forEach(function(a){ a.onclick = function(e){ e.preventDefault(); openBlogPost(a.dataset.blogpost, true); }; }); }
function renderBlog(){ const el = document.getElementById("blogSection"); if (!el) return; const list = blogList(); const show = SETTINGS.showBlog !== false && list.length > 0; el.hidden = !show; if (!show) return; document.getElementById("blogGrid").innerHTML = list.slice(0, 6).map(blogCardHTML).join(""); bindBlogCards(el); }
function blogBodyHTML(body){
  var lines = String(body || "").split(/\r?\n/); var html = ""; var inList = false;
  function inline(t){ return esc(t).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\[([^\]]+)\]\((\/[^)\s]+|https?:\/\/[^)\s]+)\)/g, function(m, txt, url){ var ext = /^https?:/i.test(url); return '<a href="' + url + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + txt + "</a>"; }); }
  lines.forEach(function(raw){ var line = raw.trim();
    if (!line){ if (inList){ html += "</ul>"; inList = false; } return; }
    if (/^-\s*/.test(line) && line.length > 1 && !/^--/.test(line)){ if (!inList){ html += "<ul>"; inList = true; } html += "<li>" + inline(line.replace(/^-\s*/, "")) + "</li>"; return; }
    if (inList){ html += "</ul>"; inList = false; }
    var __im = line.match(/^!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)$/); if (__im) html += '<figure class="blog-fig"><img src="' + safeUrl(__im[2]) + '" alt="' + esc(__im[1]) + '" width="1200" height="675" loading="lazy" decoding="async"></figure>'; else if (/^#{2,3}\s*/.test(line)) html += "<h2>" + inline(line.replace(/^#{2,3}\s*/, "")) + "</h2>";
    else html += "<p>" + inline(line) + "</p>";
  });
  if (inList) html += "</ul>";
  return html;
}
function blogSetMeta(title, desc){ document.title = title; var m = document.querySelector('meta[name="description"]'); if (!m){ m = document.createElement("meta"); m.name = "description"; document.head.appendChild(m); } m.content = desc; }
function openBlog(push){
  var list = blogList(); var grid = document.getElementById("blogListGrid"); if (!grid) return false;
  grid.innerHTML = list.length ? list.map(blogCardHTML).join("") : '<p class="hint">Abhi koi article nahi.</p>';
  bindBlogCards(grid);
  var name = SETTINGS.store_name || DEFAULT_SETTINGS.store_name;
  blogSetMeta("Blog | " + name, "Buying guides aur tips | " + name + ". Cash on Delivery across Pakistan.");
  if (push !== false){ __saveHomeScroll(); var url = snUrl("/blog"); if ((location.pathname + location.search) !== url){ try { history.pushState({ view: "blog" }, "", url); } catch (e) {} } }
  showPage("blogPage"); if (typeof updateLuxNav === "function") updateLuxNav(); return true;
}
function openBlogPost(slug, push){
  var post = blogList().find(function(b){ return b.__slug === String(slug || "").toLowerCase(); });
  if (!post) return false;
  /* [STEP5] Body trimmed ho (boot data) to excerpt dikha kar peeche fresh
     body le aao, phir wahi article dobara render. */
  if (!post.body || !String(post.body).trim()){ try { snEnsureBlogBody(post.__slug).then(function(ok){ if (ok) openBlogPost(post.__slug, false); }); } catch (e) {} }
  var t = document.getElementById("blogPostTitle"); if (t) t.textContent = post.title;
  var d = document.getElementById("blogPostDate"); if (d){ d.textContent = blogDateFmt(post.date); d.hidden = !post.date; }
  var im = document.getElementById("blogPostImg"); if (im){ var __bim=blogImgOf(post); if (__bim){ im.src = safeUrl(__bim); im.alt = post.imgAlt || post.title; im.hidden = false; } else im.hidden = true; }
  var b = document.getElementById("blogPostBody"); if (b) b.innerHTML = blogBodyHTML(post.body || post.excerpt);
  var name = SETTINGS.store_name || DEFAULT_SETTINGS.store_name;
  blogSetMeta((function(){ var bt = String(post.seoTitle || post.title || ""); return bt.toLowerCase().endsWith("| " + String(name).toLowerCase()) ? bt : bt + " | " + name; })(), String(post.excerpt || post.title).slice(0, 200));
  if (push !== false){ __saveHomeScroll(); var url = snUrl("/blog/" + post.__slug); if ((location.pathname + location.search) !== url){ try { history.pushState({ view: "blogpost", slug: post.__slug }, "", url); } catch (e) {} } }
  var cr = document.getElementById("blogCrumb"); if (cr){ cr.innerHTML = '<a href="' + snUrl("/") + '" data-crumb-home="1">Home</a> &gt; <a href="' + snUrl("/blog") + '" data-crumb-blog="1">Blog</a> &gt; <span>' + esc(post.title) + "</span>"; var ch = cr.querySelector("[data-crumb-home]"); if (ch) ch.onclick = function(e){ e.preventDefault(); showHome(); }; var cb = cr.querySelector("[data-crumb-blog]"); if (cb) cb.onclick = function(e){ e.preventDefault(); openBlog(true); }; }
  var au = document.getElementById("blogAuthor"); if (au){ var aName = post.authorName || name; var aRole = post.authorRole || "Store team"; var aImg = post.authorImg || SETTINGS.logo_url || ""; au.innerHTML = (aImg ? '<img src="' + safeUrl(aImg) + '" alt="' + esc(aName) + '">' : "") + "<div><strong>" + esc(aName) + "</strong><span>" + esc(aRole) + "</span></div>"; au.hidden = false; }
  showPage("blogPostPage"); if (typeof updateLuxNav === "function") updateLuxNav(); return true;
}
function blogPath(){ var parts = snRouteParts(); if (parts.length === 1 && parts[0].toLowerCase() === "blog") return { list: true }; if (parts.length === 2 && parts[0].toLowerCase() === "blog") return { slug: parts[1].toLowerCase() }; return null; }
/* showBlog sirf homepage blog section hide/show karta hai; header/footer Blog link posts honay par hamesha dikhe. */ function blogNavHTML(){ return (blogList().length) ? '<button type="button" data-blognav="1">Blog</button>' : ""; }
function bindBlogNav(root){ (root || document).querySelectorAll("[data-blognav]").forEach(function(b){ b.onclick = function(){ openBlog(true); }; }); } /* ---------- V3.12 helpers ---------- */
function isNewP(p){ return [...PRODUCTS].sort((a, b) => b.id - a.id).slice(0, 20).some(x => x.id === p.id); }
function pcsOf(p){ const t = String((p.name || "") + " " + (p.desc || "")).toLowerCase(); if (/3\s?pc/.test(t)) return "3pc"; if (/2\s?pc/.test(t)) return "2pc"; if (/1\s?pc/.test(t)) return "1pc"; return null; }
function luxFabricOptions(){ const set = new Set(); PRODUCTS.forEach(p => { const f = String(p.fabric || "").trim(); if (f) set.add(f); }); return [...set]; }
function luxPcsOptions(){ const set = new Set(); PRODUCTS.forEach(p => { const v = pcsOf(p); if (v) set.add(v); }); return ["1pc", "2pc", "3pc"].filter(v => set.has(v)); }
/* V3.12 FIX B2: row arrows that do nothing must not ship — New Arrivals is a vertical grid at desktop (>900px), so its ‹ › arrows scroll nothing. Hide both arrows when the row cannot scroll; at the edges disable the arrow that has nowhere to go. Re-synced on scroll, on resize, and after every re-render (ensureSwipeWrap runs on each one). */ let rowArrowResizeBound = false; function syncRowArrows(grid){ if (!grid) return; const wrap = grid.parentElement; if (!wrap ||!wrap.classList.contains("swipe-wrap")) return; const prev = wrap.querySelector(".row-arrow.prev"), next = wrap.querySelector(".row-arrow.next"); const can = grid.scrollWidth > grid.clientWidth + 4; if (prev) prev.hidden =!can; if (next) next.hidden =!can; if (can){ if (prev) prev.disabled = grid.scrollLeft <= 4; if (next) next.disabled = grid.scrollLeft >= grid.scrollWidth - grid.clientWidth - 4;}} function ensureSwipeWrap(grid){ if (!grid ||!isLuxury()) return; if (!(grid.parentElement && grid.parentElement.classList.contains("swipe-wrap"))){ const wrap = document.createElement("div"); wrap.className = "swipe-wrap"; grid.parentNode.insertBefore(wrap, grid); wrap.appendChild(grid); const mk = (cls, label, dir) => { const b = document.createElement("button"); b.type = "button"; b.className = "row-arrow " + cls; b.textContent = label; b.setAttribute("aria-label", label === "‹" ? "Previous" : "Next"); b.onclick = () => grid.scrollBy({ left: dir * grid.clientWidth * 0.8, behavior: "smooth" }); wrap.appendChild(b); }; mk("prev", "‹", -1); mk("next", "›", 1); if (!grid.dataset.arrowScroll){ grid.dataset.arrowScroll = "1"; grid.addEventListener("scroll", () => syncRowArrows(grid), { passive: true});} if (!rowArrowResizeBound){ rowArrowResizeBound = true; window.addEventListener("resize", () => { document.querySelectorAll(".swipe-wrap >.grid").forEach(syncRowArrows);});}} syncRowArrows(grid);}
/* ---------- V3.10: Luxury Complete (Asim Jofa) ---------- */ function luxCats(){ const seen = []; PRODUCTS.filter(p => p.active !== false).forEach(p => { if (p.cat && !seen.includes(p.cat)) seen.push(p.cat); }); return seen; } function catFirstImg(cat){ const p = PRODUCTS.find(x => x.cat === cat && x.img); return p ? p.img : ""; } function luxuryTiles(){ const saved = (SETTINGS && Array.isArray(SETTINGS.luxuryTiles)) ? SETTINGS.luxuryTiles : []; if (saved.length) return saved; return [{ label: "Festive Wear", cat: "Festive Wear", img: "" }, { label: "Festive Luxe", cat: "Festive Luxe", img: "" }, { label: "Premium Festive Vol 1", cat: "Premium Festive Vol 1", img: "" }, { label: "Premium Festive Vol 2", cat: "Premium Festive Vol 2", img: "" }]; } function luxuryTabs(){ const saved = (SETTINGS && Array.isArray(SETTINGS.luxuryTabs)) ? SETTINGS.luxuryTabs : []; if (saved.length) return saved; return defaultLuxTabs(); } function renderFestive(){ const el = document.getElementById("festiveSection"); if (!el) return; if (!isLuxury()){ el.hidden = true; return; } const tiles = luxuryTiles(); if (!tiles.length){ el.hidden = true; return; } el.hidden = false; document.getElementById("festiveGrid").innerHTML = tiles.map(t => { const img = t.img || catFirstImg(t.cat); return "<button type=\"button\" class=\"festive-tile\" data-festive-cat=\"" + esc(t.cat) + "\" data-festive-label=\"" + esc(t.label) + "\">" + (img ? "<img src=\"" + safeUrl(img) + "\" alt=\"" + esc(t.label) + "\" width=\"800\" height=\"1000\" loading=\"lazy\" decoding=\"async\">" : "") + "<span>" + esc(t.label) + "</span></button>"; }).join(""); document.querySelectorAll("#festiveGrid [data-festive-cat]").forEach(b => b.onclick = () => setFilter({ cat: b.dataset.festiveCat, label: b.dataset.festiveLabel, maxPrice: null })); } let luxTabState = { unstitched: 0, rtw: 0}; function renderTabSection(secId, tabsId, gridId, tabs, stateKey){ const el = document.getElementById(secId); if (!el) return; if (!isLuxury()){ el.hidden = true; return;} if (!tabs.length){ el.hidden = true; return;} el.hidden = false; if (luxTabState[stateKey] >= tabs.length) luxTabState[stateKey] = 0; document.getElementById(tabsId).innerHTML = tabs.map((t, i) => `<button type="button" class="lux-tab${i === luxTabState[stateKey]? " on": ""}" data-luxtab="${i}">${esc(t.label)}</button>`).join(""); const tab = tabs[luxTabState[stateKey]]; const list = PRODUCTS.filter(p => p.active!== false && (!tab.cat || p.cat === tab.cat)); renderInto(gridId, list); appendViewAll(gridId, tab.label.toUpperCase() + " - " + (stateKey === "rtw" ? "PRET" : "UNSTITCHED"), tab.cat); ensureSwipeWrap(document.getElementById(gridId)); $$("#" + tabsId + " [data-luxtab]").forEach(b => b.onclick = () => { luxTabState[stateKey] = +b.dataset.luxtab; renderTabSection(secId, tabsId, gridId, tabs, stateKey);});} function renderUnstitchedTabs(){ renderTabSection("unstitchedSection", "unstitchedTabs", "unstitchedGrid", luxuryTabs(), "unstitched");} function renderRtwTabs(){ renderTabSection("rtwSection", "rtwTabs", "rtwGrid", luxuryRtwTabs(), "rtw");} /* V3.11: VIEW ALL tile (Luxury) — row ke end par "VIEW ALL IN {GROUP}". */ function viewAllTile(label, cat){ const n = (!cat || cat === "All")? PRODUCTS.filter(p => p.active!== false).length: PRODUCTS.filter(p => p.active!== false && p.cat === cat).length; return `<button type="button" class="view-all-tile" data-viewall-cat="${esc(cat || "All")}" data-viewall-label="${esc(label)}"><span>VIEW ALL IN</span><strong>${esc(label)}</strong><small>${n} Products →</small></button>`;} function appendViewAll(gridId, label, cat){ const grid = document.getElementById(gridId); if (!grid) return; grid.insertAdjacentHTML("beforeend", viewAllTile(label, cat)); grid.querySelectorAll("[data-viewall-cat]").forEach(b => b.onclick = () => setFilter({ cat: b.dataset.viewallCat, label: b.dataset.viewallLabel, maxPrice: null}));} /* V3.11: Luxury tab defaults — pehle Luxury / Daily Wear / Embroidered naam wali categories, phir baaqi categories (tab label hamesha Asim Jofa jaisa). */ function defaultLuxTabs(){ const cats = luxCats(); const out = []; [["Luxury", /luxury/i], ["Daily Wear", /daily/i], ["Embroidered", /embroider/i]].forEach(([label, re]) => { const c = cats.find(x => re.test(x)); out.push({ label, cat: c || label }); }); return out.slice(0, 3); } function defaultLuxRtwTabs(){ const cats = luxCats(); const out = []; [["Luxury", /luxury/i], ["Daily Wear", /daily/i], ["Embroidered", /embroider/i]].forEach(([label, re]) => { const c = cats.find(x => /pret|stitched/i.test(x) && re.test(x)) || cats.find(x => /pret|stitched/i.test(x)); out.push({ label, cat: c || (label + " Pret") }); }); return out.slice(0, 3); } function luxuryRtwTabs(){ const saved = (SETTINGS && Array.isArray(SETTINGS.luxuryRtwTabs))? SETTINGS.luxuryRtwTabs: []; if (saved.length) return saved; return defaultLuxRtwTabs();} /* V3.11: Editorial slider (Asim Jofa fabric banners — Silk, Cambric...) — dots + 4s auto-rotate. Banners: admin list, warna purana single banner, warna hero slides. */ let editorialTimer = null, editorialIdx = 0; function luxuryBanners(){ const saved = (SETTINGS && Array.isArray(SETTINGS.luxuryBanners))? SETTINGS.luxuryBanners.filter(x => x && String(x.img || "").trim()): []; if (saved.length) return saved; const single = (SETTINGS && SETTINGS.luxuryBanner && typeof SETTINGS.luxuryBanner === "object")? SETTINGS.luxuryBanner: {}; if (String(single.img || "").trim()) return [{ img: single.img, eyebrow: single.eyebrow || "", title: single.title || "", button: single.button || "", cat: single.cat || ""}]; return []; } /* ROUND 4 (§15): editorial finger swipe. #editorialBanner single-img rotator hai — finger swipe ka koi handler nahi tha, sirf dots + 4s auto. touch-action:pan-y (CSS C-S1) se horizontal drag JS ko milta hai. Drag ke dauran timer pause (clearInterval). NOTE: pointerup par renderEditorial() SIRF tab call hota hai jab swipe hua ho (|dx|>50) — tap par re-render innerHTML badal dega aur dot/img ka click swallow ho jayega; tap par sirf timer restart hota hai, DOM nahi badalta. */ function bindEditorialSwipe(){ const ban = document.getElementById("editorialBanner"); if (!ban || ban.dataset.edSwipe) return; ban.dataset.edSwipe = "1"; let down = false, startX = 0, moved = false; const restartTimer = () => { const b = luxuryBanners(); if (b.length > 1 && !editorialTimer) editorialTimer = setInterval(() => { editorialIdx = (editorialIdx + 1) % b.length; renderEditorial(); }, 4000); }; ban.addEventListener("pointerdown", e => { down = true; moved = false; startX = e.clientX; if (editorialTimer){ clearInterval(editorialTimer); editorialTimer = null;}}); ban.addEventListener("pointermove", e => { if (!down) return; if (Math.abs(e.clientX - startX) > 4){ if (!moved){ moved = true; try { ban.setPointerCapture(e.pointerId);} catch (err) {}}}}); ban.addEventListener("pointerup", e => { if (!down) return; down = false; const dx = e.clientX - startX; if (Math.abs(dx) > 50){ const b = luxuryBanners(); if (b.length > 1) editorialIdx = (editorialIdx + (dx < 0 ? 1 : -1) + b.length) % b.length; renderEditorial(); } else restartTimer(); }); ban.addEventListener("pointercancel", () => { down = false; restartTimer(); }); ban.addEventListener("click", e => { if (moved){ e.preventDefault(); e.stopPropagation(); moved = false; } }, true); } function renderEditorial(){ const el = document.getElementById("editorialSection"); if (!el) return; if (editorialTimer){ clearInterval(editorialTimer); editorialTimer = null;} if (!isLuxury()){ el.hidden = true; return;} const banners = luxuryBanners(); if (!banners.length){ el.hidden = true; return;} el.hidden = false; if (editorialIdx >= banners.length) editorialIdx = 0; const b = banners[editorialIdx]; const cat = String(b.cat || "").trim() || "All"; const eb = String(b.eyebrow || "").trim(); const ti = String(b.title || "").trim(); const bt = String(b.button || "").trim(); document.getElementById("editorialBanner").innerHTML = `<img src="${safeUrl(b.img)}" alt="${esc(String(b.alt || b.title || ""))}" loading="lazy" data-ed-cat="${esc(cat)}">${(eb || ti || bt) ? `<div class="editorial-overlay">${eb ? `<p class="editorial-eyebrow">${esc(eb)}</p>` : ""}${ti ? `<h3>${esc(ti)}</h3>` : ""}${bt ? `<button type="button" class="ed-btn" data-ed-btn="${esc(cat)}">${esc(bt)}</button>` : ""}</div>` : ""}<div class="editorial-dots">${banners.map((_, i) => `<button type="button" data-ed-dot="${i}" class="${i === editorialIdx? "on": ""}" aria-label="Banner ${i + 1}"></button>`).join("")}</div>`; const imgEl = document.querySelector("#editorialBanner img"); if (imgEl) imgEl.onclick = () => setFilter({ cat: imgEl.dataset.edCat, label: imgEl.dataset.edCat === "All"? "All Products": imgEl.dataset.edCat, maxPrice: null}); const btnEl = document.querySelector("#editorialBanner [data-ed-btn]"); if (btnEl) btnEl.onclick = () => setFilter({ cat: btnEl.dataset.edBtn, label: btnEl.dataset.edBtn === "All"? "All Products": btnEl.dataset.edBtn, maxPrice: null}); $$("#editorialBanner [data-ed-dot]").forEach(d => d.onclick = () => { editorialIdx = +d.dataset.edDot; renderEditorial();}); bindEditorialSwipe(); if (banners.length > 1) editorialTimer = setInterval(() => { editorialIdx = (editorialIdx + 1) % banners.length; renderEditorial();}, 4000);} function luxSizeOptions(){ const set = new Set(); PRODUCTS.forEach(p => (productOptions(p).sizes || []).forEach(s => set.add(s))); return [...set]; } /* V3.11: Spotted — Instagram post jaisa card (avatar, @username, caption, video, like/share, Shop Now) + Visit Instagram button. Sirf Luxury. */ function renderReelsLuxury(list, handle){ const follow = document.getElementById("reelsFollow"); if (follow) follow.innerHTML = ""; const visit = document.getElementById("reelsVisit"); if (visit) visit.innerHTML = handle? `<a class="btn lux-visit-ig" href="https://instagram.com/${encodeURIComponent(handle)}" target="_blank" rel="noopener"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.5" fill="currentColor"/></svg> Visit Instagram</a>`: ""; document.getElementById("reelsRow").innerHTML = list.map(r => { const v = String(r.video || "").trim(); const user = String(r.user || "").trim() || handle || "instagram"; const ava = String(r.avatar || "").trim() ? `<img class="ig-ava" src="${safeUrl(r.avatar)}" alt="">` : `<span class="ig-ava-txt">${esc((user || "A")[0].toUpperCase())}</span>`; const media = /\.mp4(\?|$)/i.test(v) ? `<video src="${safeUrl(v)}" poster="${safeUrl(r.poster || "")}" muted loop playsinline preload="metadata"></video>` : `<a href="${safeUrl(v) || "#"}" target="_blank" rel="noopener"><img src="${imgSrc(r.poster || "")}" alt="${esc(r.title || "")}" loading="lazy" width="800" height="800"></a>`; return `<article class="reel-card ig"><div class="ig-head">${ava}<div><strong>@${esc(user)}</strong><span>${esc(r.title || "")}</span></div></div><div class="ig-media">${media}</div><div class="ig-foot"><button type="button" class="ig-like" data-ig-like aria-label="Like"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg></button><a class="ig-act" href="${safeUrl(v) || "#"}" target="_blank" rel="noopener" aria-label="Comment"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></a><button type="button" class="ig-act" data-ig-share="${esc(v)}" aria-label="Share"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg></button><a class="ig-shop" href="${safeUrl(v) || "#"}" target="_blank" rel="noopener">Shop Now</a></div></article>`; }).join(""); document.querySelectorAll("#reelsRow video").forEach(v => { try { const pr = v.play(); if (pr) pr.catch(() => {});} catch (e) {}}); $$("#reelsRow [data-ig-like]").forEach(b => b.onclick = () => b.classList.toggle("liked")); $$("#reelsRow [data-ig-share]").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.igShare); toast("Reel link copy ho gaya");} catch (e) { toast(b.dataset.igShare);}}); bindReelsDrag();} /* ROUND 4 (§15): unified pointer-drag for swipe rows — B4 generalised. R8 (§14) ne #newGrid/#unstitchedGrid/#rtwGrid/#reelsRow par touch-action:pan-y lagaya: browser horizontal touch scroll nahi karta, drag JS ko milta hai. B4 sirf mouse handle karta tha (touch skip) — is liye finger swipe dead thi. Ye binder SAB pointer types (touch + mouse + pen) handle karta hai; vertical drag par browser pointercancel bhejta hai aur page scroll karta hai (R8 intact). scroll-snap-type:x mandatory release par nearest card par snap karta hai. */ function bindRowDrag(row){ if (!row || row.dataset.dragBound) return; row.dataset.dragBound = "1"; let down = false, startX = 0, startLeft = 0, moved = false; row.addEventListener("pointerdown", e => { down = true; moved = false; startX = e.clientX; startLeft = row.scrollLeft; row.classList.add("dragging");}); row.addEventListener("pointermove", e => { if (!down) return; const dx = e.clientX - startX; if (Math.abs(dx) > 4){ if (!moved){ moved = true; try { row.setPointerCapture(e.pointerId);} catch (err) {}} row.scrollLeft = startLeft - dx;}}); const endDrag = () => { down = false; row.classList.remove("dragging"); }; row.addEventListener("pointerup", endDrag); row.addEventListener("pointercancel", endDrag); row.addEventListener("click", e => { if (moved){ e.preventDefault(); e.stopPropagation(); moved = false; } }, true); } /* V3.12 FIX B4: Spotted row is overflow-x:auto, so touch swipe works — but a mouse drag does nothing on a plain scroll container, and there are no arrows, so reels 2–4 are unreachable at desktop. Pointer-drag scrolling for mouse (touch pointers skip, keeping native touch scrolling). A drag swallows the click that follows it so a dragged reel does not navigate. */ /* V3.12 FIX B4 (ROUND 4 §15 — comment corrected): Spotted row overflow-x:auto hai, lekin R8 (§14) ne is par touch-action:pan-y lagaya — browser horizontal touch scroll NAHI karta, is liye "touch swipe works" wali baat ab ghalat hai. B4 ka mouse-only drag bhi touch skip karta tha. Ab unified bindRowDrag (touch + mouse) + setupTrackAutoSlide (4s auto, touch/hover par pause) — dono isi function se. */ function bindReelsDrag(){ const row = document.getElementById("reelsRow"); if (!row) return; bindRowDrag(row); setupTrackAutoSlide(row, null, null); } /* V3.11: Trending Products — Asim Jofa jaisa grid + toolbar (collection dropdown, pause, sort, filter). Sirf Luxury; baaqi themes carousel. */ let trendCat = "All", trendSort = "newest", trendOffset = 0, trendPaused = false, trendTimer = null; function trendPool(){ let pool = PRODUCTS.filter(p => p.active!== false); if (trendCat!== "All") pool = pool.filter(p => p.cat === trendCat); /* V3.12 FIX F4: Filters sheet state must apply to the Trending pool too — previously trendPool ignored every lux filter, so APPLY could never change the visible grid. Same conditions as currentList(). */ if (luxMinPrice!== null) pool = pool.filter(p => Number(p.price) >= luxMinPrice); if (luxMaxPrice!== null) pool = pool.filter(p => Number(p.price) <= luxMaxPrice); if (luxOnSale) pool = pool.filter(p => effectivePct(p) > 0); if (luxInStock) pool = pool.filter(p => p.stock!== "out"); if (luxSize) pool = pool.filter(p => (productOptions(p).sizes || []).includes(luxSize)); if (luxCat) pool = pool.filter(p => p.cat === luxCat); if (luxFabric) pool = pool.filter(p => String(p.fabric || "").trim() === luxFabric); if (luxPcs) pool = pool.filter(p => pcsOf(p) === luxPcs); if (trendSort === "newest") pool = [...pool].sort((a,b) => b.id - a.id); else if (trendSort === "price-low") pool = [...pool].sort((a,b) => a.price - b.price); else if (trendSort === "price-high") pool = [...pool].sort((a,b) => b.price - a.price); else if (trendSort === "rating") pool = [...pool].sort((a,b) => ratingOf(b) - ratingOf(a)); else pool = [...pool].sort((a,b) => ratingOf(b) - ratingOf(a) || reviewsOf(b) - reviewsOf(a)); return pool;} function renderTrending(){ const el = document.getElementById("hotSection"); if (!el) return; if (!isLuxury()) return; const customHot = SETTINGS.sectionText && SETTINGS.sectionText.hot && String(SETTINGS.sectionText.hot.title || "").trim(); if (!customHot){ const ti = el.querySelector(".section-title"); if (ti) ti.textContent = "Trending Products"; } const tb = document.getElementById("trendToolbar"); if (tb) tb.hidden = false; const catBtn = document.getElementById("trendCatBtn"); if (catBtn) catBtn.innerHTML = esc(trendCat === "All" ? "All Collections" : trendCat) + '<svg class="ic trend-chevron" aria-hidden="true"><use href="#i-chevron"/></svg>'; const catMenu = document.getElementById("trendCatMenu"); if (catMenu){ const cats = ["All", ...luxCats()]; catMenu.innerHTML = cats.map(c => `<button type="button" data-trendcat="${esc(c)}">${c === "All" ? "All Collections" : esc(c)}</button>`).join(""); catMenu.querySelectorAll("[data-trendcat]").forEach(b => b.onclick = () => { trendCat = b.dataset.trendcat; trendOffset = 0; catMenu.hidden = true; renderTrending(); }); } const sortBtn = document.getElementById("trendSortBtn"); if (sortBtn){ const labels = { newest: "Newest", "price-low": "Price: Low to High", "price-high": "Price: High to Low", popular: "Most Popular" }; sortBtn.innerHTML = "Sort: " + esc(labels[trendSort] || "Newest") + '<svg class="ic trend-chevron" aria-hidden="true"><use href="#i-chevron"/></svg>'; } const pool = trendPool(); renderInto("hotTrack", secTotal("hot", 0) ? pool.slice(0, secTotal("hot", 0)) : pool); const pb = document.getElementById("trendPause"); if (pb) pb.textContent = trendPaused ? "▶" : "⏸"; if (trendTimer){ clearInterval(trendTimer); trendTimer = null; } } /* V3.12 FIX (collection pages): Luxury tile / VIEW ALL clicks open a dedicated collection page instead of filtering the hidden All Products grid. The page reads its title/subtitle from settings.collectionPages (admin Content tab), defaulting to the collection's name + product count. */ let collCat = "All", collLabel = "All Products", collMaxPrice = null, collSort = "newest", collCats = null; function collTitleOf(label){ const s = String(label || "").trim(); if (s && s === s.toUpperCase()) return s.toLowerCase().split(" ").map(w => w? w[0].toUpperCase() + w.slice(1): w).join(" "); return s;} function collPageText(cat, label){ const rows = (SETTINGS && Array.isArray(SETTINGS.collectionPages))? SETTINGS.collectionPages: []; const row = rows.find(x => String(x.cat || "").trim().toLowerCase() === String(cat || "").trim().toLowerCase()); const title = row && String(row.title || "").trim()? row.title.trim(): collTitleOf(label); return { title, subtitle: row && String(row.subtitle || "").trim()? row.subtitle.trim(): "", img: row && String(row.img || "").trim()? row.img.trim(): ""};} function collPool(){ let pool = PRODUCTS.filter(p => p.active!== false); if (collCats && collCats.length) pool = pool.filter(p => collCats.includes(p.cat)); else if (collCat!== "All") pool = pool.filter(p => p.cat === collCat); if (collMaxPrice!== null) pool = pool.filter(p => Number(p.price) <= collMaxPrice); /* Filters sheet state — same conditions as currentList()/trendPool(). */ if (luxMinPrice!== null) pool = pool.filter(p => Number(p.price) >= luxMinPrice); if (luxMaxPrice!== null) pool = pool.filter(p => Number(p.price) <= luxMaxPrice); if (luxOnSale) pool = pool.filter(p => effectivePct(p) > 0); if (luxInStock) pool = pool.filter(p => p.stock!== "out"); if (luxSize) pool = pool.filter(p => (productOptions(p).sizes || []).includes(luxSize)); if (luxCat) pool = pool.filter(p => p.cat === luxCat); if (luxFabric) pool = pool.filter(p => String(p.fabric || "").trim() === luxFabric); if (luxPcs) pool = pool.filter(p => pcsOf(p) === luxPcs); if (collSort === "price-low") pool = [...pool].sort((a,b) => a.price - b.price); else if (collSort === "price-high") pool = [...pool].sort((a,b) => b.price - a.price); else if (collSort === "popular") pool = [...pool].sort((a,b) => ratingOf(b) - ratingOf(a) || reviewsOf(b) - reviewsOf(a)); else pool = [...pool].sort((a,b) => b.id - a.id); return pool;} function renderCollection(){ const pool = collPool(); const t = collPageText(collCat, collLabel); const ti = document.getElementById("collTitle"); if (ti) ti.textContent = t.title; const sub = document.getElementById("collSub"); if (sub) sub.textContent = t.subtitle || (t.title + " online Pakistan mein | " + pool.length + (pool.length === 1? " product": " products") + ", sab Cash on Delivery ke saath. Quality checked products, ghar baithe order karein, payment parcel milne par."); const im = document.getElementById("collImg"); if (im){ if (t.img){ im.src = safeUrl(t.img); im.hidden = false; } else { im.hidden = true; im.removeAttribute("src"); } } const sel = document.getElementById("collSort"); if (sel) sel.value = collSort; renderInto("collectionGrid", pool); if (!pool.length){ const g = document.getElementById("collectionGrid"); if (g) g.innerHTML = `<p class="hint" style="grid-column:1/-1;text-align:center;padding:24px 0">Is collection mein abhi koi product nahi.</p>`;} /* [CATEGORY-PAGES-STEP7] tab title + meta har category/collection page par. */ document.title = t.title + " | " + (SETTINGS.store_name || DEFAULT_SETTINGS.store_name); var __collMeta = document.querySelector('meta[name="description"]'); if (__collMeta) __collMeta.content = t.title + " | " + pool.length + (pool.length === 1? " product": " products") + ". Cash on Delivery available.";} function openCollection({ cat = "All", label = "All Products", maxPrice = null, sort, cats} = {}){ collCat = cat; collLabel = label; collMaxPrice = maxPrice; collCats = (cats && cats.length)? cats.slice(): null; /* R9 (§14): bottom-nav group pages — Unstitched = Unstitched tab collections (luxuryTabs: Luxury / Daily Wear / Embroidered), Stitched = RTW/Pret tab collections (luxuryRtwTabs: Luxury Pret / Daily Wear Pret / Embroidered Pret). openCollection ka `cats` array (collCats) ek se zyada categories ka pool banata hai; single-cat pages (tiles / VIEW ALL) pehle jaisi hi hain. */ if (sort && ["newest", "price-low", "price-high", "popular"].includes(sort)) collSort = sort; renderCollection(); showPage("collectionPage");}
/* ---------- V5 Phase 4: Custom Pages (SIMPLE) ----------
  Data: SETTINGS.customPages[] = { slug, title, body (safe HTML),
  seoTitle, showInHeader, showInFooter }. Har theme par chalta hai —
  theme-independent content hai (custom_sections / menu_links jaisi),
  is liye kisi theme def mein nahi hai (F13 note §1 D3).
  Body mein sirf whitelist tags chalte hain — sanitizePageHtml baaki
  sab strip karta hai (script/style/img/iframe/on* attributes). */
function sanitizePageHtml(html){
  var allowed = { B: 1, STRONG: 1, I: 1, EM: 1, A: 1, UL: 1, OL: 1, LI: 1, P: 1, BR: 1, H2: 1, H3: 1 };
  var drop = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, FORM: 1, INPUT: 1, BUTTON: 1, IMG: 1, VIDEO: 1, AUDIO: 1 };
  var div = document.createElement("div");
  div.innerHTML = String(html || "");
  var walk = function(node){
    var i = 0;
    while (i < node.childNodes.length){
      var ch = node.childNodes[i];
      if (ch.nodeType === 3){ i++; continue; }
      if (ch.nodeType !== 1){ ch.remove(); continue; }
      if (drop[ch.tagName]){ ch.remove(); continue; }
      /* Disallowed tag: unwrap — children move up to this spot and are
        re-scanned in place (a <script> inside a <div> must not survive
        the unwrap — the first draft only walked the snapshot). */
      if (!allowed[ch.tagName]){ while (ch.firstChild) node.insertBefore(ch.firstChild, ch); ch.remove(); continue; }
      if (ch.tagName === "A"){
        var href = (ch.getAttribute("href") || "").trim();
        if (!/^(https?:|mailto:|page:)/i.test(href)) ch.removeAttribute("href");
        else if (!/^page:/i.test(href)){ ch.setAttribute("target", "_blank"); ch.setAttribute("rel", "noopener"); }
      }
      Array.prototype.slice.call(ch.attributes).forEach(function(a){ if (a.name !== "href" && a.name !== "target" && a.name !== "rel") ch.removeAttribute(a.name); });
      walk(ch);
      i++;
    }
  };
  walk(div);
  return div.innerHTML;
}
function customPageNavHTML(where){
  var list = (SETTINGS.customPages || []).filter(function(p){ return p && p.slug && (where === "header" ? p.showInHeader : p.showInFooter); });
  return list.map(function(p){ return `<button type="button" data-custompage="${esc(p.slug)}">${esc(p.title)}</button>`; }).join("");
}
function bindCustomPageNav(root){
  if (!root) return;
  root.querySelectorAll("[data-custompage]").forEach(function(b){ b.onclick = function(){ openCustomPage(b.dataset.custompage); }; });
}
function findCustomPage(slug){
  slug = String(slug || "").trim().toLowerCase();
  return (SETTINGS.customPages || []).find(function(p){ return p && p.slug === slug; }) || null;
}
function openCustomPage(slug){
  var pg = findCustomPage(slug);
  if (!pg) return false;
  renderCustomPage(pg);
  showPage("customPage");
  return true;
}
function renderCustomPage(pg){
  var t = document.getElementById("customPageTitle");
  if (t) t.textContent = pg.title || "Page";
  var b = document.getElementById("customPageBody");
  if (b) b.innerHTML = sanitizePageHtml(pg.body);
  var name = SETTINGS.store_name || DEFAULT_SETTINGS.store_name;
  document.title = (pg.seoTitle && pg.seoTitle.trim() ? pg.seoTitle.trim() : (pg.title || "Page")) + " | " + name;
  var metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc){ var tmp = document.createElement("div"); tmp.innerHTML = sanitizePageHtml(pg.body); var txt = (tmp.textContent || "").replace(/\s+/g, " ").trim(); metaDesc.content = txt ? txt.slice(0, 160) : ((pg.title || "Page") + " | " + name); }
}
/* V5 Phase 4: Luxury footer — page links Information accordion mein.
  renderFooterLinks dobara chale (settings reload) to accordion ban chuka
  hota hai; ye sync tab bhi links ko sahi jagah le jata hai — pehle purane
  page links hatata hai, phir naye lagata hai (duplicate nahi bante). */
function syncLuxFooterPages(){
  if (!isLuxury()) return;
  var acc = document.getElementById("luxInfoLinks");
  if (!acc) return;
  acc.querySelectorAll("[data-custompage]").forEach(function(b){ b.remove(); });
  document.querySelectorAll("#footerHelpLinks [data-custompage]").forEach(function(b){ if (b.parentNode) b.parentNode.removeChild(b); acc.appendChild(b); });
}
/* §16 FIX: openLuxGroup MUST be top-level — R9 (§14) ne isay openCollection ke ANDAR likh diya tha, is liye nav handler ko global scope mein ye mila hi nahi aur click par ReferenceError throw hota tha (kuch bhi nahi hota tha). */ function openLuxGroup(kind){ const tabs = kind === "stitched"? luxuryRtwTabs(): luxuryTabs(); const cats = tabs.map(t => t.cat).filter(Boolean); openCollection({ cat: kind === "stitched"? "Stitched": "Unstitched", cats, label: kind === "stitched"? "Stitched": "Unstitched"}); } /* V3.12: Luxury footer — logo FIRST (centred), then newsletter, then 4 accordions
   (Contact / Information / Customer Care / Policies). Contact shows the STORE's own
   profile lines (settings.profile) — never another brand's details. Policy buttons are
   MOVED (not cloned) so their handlers survive. */ function renderLuxFooter(){ if (!isLuxury()) return; const footIn = document.querySelector(".footer-in"); if (!footIn) return; if (footIn.dataset.luxDone) return; footIn.dataset.luxDone = "1"; const cols = footIn.querySelectorAll(":scope > div"); if (cols[0]) cols[0].classList.add("lux-logo-col"); const newsCol = document.getElementById("subForm") ? document.getElementById("subForm").closest("div") : null; if (newsCol){ newsCol.classList.add("lux-news-col"); const h = document.createElement("h2"); h.className = "lux-news-h"; h.textContent = "Join Our Newsletter"; const sub = document.createElement("p"); sub.className = "lux-news-sub"; sub.textContent = "Never miss a drop, a sale, or an exclusive offer."; newsCol.insertBefore(sub, newsCol.firstChild); newsCol.insertBefore(h, sub); } const catsCol = document.getElementById("footerCats") ? document.getElementById("footerCats").parentElement : null; if (catsCol) catsCol.hidden = true; const helpCol = document.getElementById("footerHelpLinks") ? document.getElementById("footerHelpLinks").parentElement : null; if (helpCol) helpCol.hidden = true; const pick = sel => { const b = document.querySelector(sel); if (b && b.parentNode) b.parentNode.removeChild(b); return b; }; const mkAcc = (title, nodes) => { const d = document.createElement("div"); d.className = "lux-acc"; const h3 = document.createElement("h3"); h3.textContent = title; h3.onclick = () => d.classList.toggle("open"); const body = document.createElement("div"); body.className = "lux-acc-body"; nodes.forEach(x => { if (x) body.appendChild(x); }); d.appendChild(h3); d.appendChild(body); footIn.appendChild(d); return d; }; const fc = document.getElementById("footerContact"); let contactNodes = []; if (fc && fc.innerHTML.trim()){ const wrap = document.createElement("div"); wrap.className = "footer-contact"; wrap.innerHTML = fc.innerHTML; contactNodes = [wrap]; } else { const p = document.createElement("p"); p.textContent = "Contact us via WhatsApp or email."; contactNodes = [p]; } const waNum = String((SETTINGS && SETTINGS.whatsapp_number) || "").replace(/\D/g, ""); if (waNum){ const a = document.createElement("a"); a.href = "https://wa.me/" + waNum; a.target = "_blank"; a.rel = "noopener"; a.textContent = "WhatsApp Channel"; contactNodes.push(a); } const infoLinks = document.createElement("div"); infoLinks.className = "footer-links"; infoLinks.id = "luxInfoLinks"; const bContact = pick('[data-policy="contact"]'); if (bContact) infoLinks.appendChild(bContact); const careLinks = document.createElement("div"); careLinks.className = "footer-links"; const bShip = pick('[data-policy="shipping"]'), bRefund = pick('[data-policy="refund"]'); if (bShip) careLinks.appendChild(bShip); if (bRefund) careLinks.appendChild(bRefund); const polLinks = document.createElement("div"); polLinks.className = "footer-links"; const bPriv = pick('[data-policy="privacy"]'), bTerms = pick('[data-policy="terms"]'); if (bPriv) polLinks.appendChild(bPriv); if (bTerms) polLinks.appendChild(bTerms); mkAcc("Contact", contactNodes); mkAcc("Information", [infoLinks]); mkAcc("Customer Care", [careLinks]); mkAcc("Policies", [polLinks]); /* V5 Phase 4: footer ke custom-page links Information accordion mein. */ syncLuxFooterPages(); } /* V3.11: Collections popup (bottom-nav Menu). */ function openLuxMenu(){ const sheet = $("#luxMenuSheet"), back = $("#luxMenuBackdrop"); if (!sheet) return; document.getElementById("luxMenuGrid").innerHTML = luxCats().map(c => { const img = catFirstImg(c); return `<button type="button" class="menu-tile" data-menu-cat="${esc(c)}">${img? `<img src="${safeUrl(img)}" alt="${esc(c)}" loading="lazy">`: ""}<span>${esc(c)}</span></button>`; }).join("") || `<p class="hint">Abhi koi category nahi — pehle Products mein categories likhein.</p>`; /* V5 Phase 4: Menu sheet mein pages (header-menu wale) — sheet khula rehta to page dhak jata, is liye click par pehle closeLuxMenu(). */ const mp = document.getElementById("luxMenuPages"); if (mp){ const pages = (SETTINGS.customPages || []).filter(function(p){ return p && p.slug && p.showInHeader; }); mp.innerHTML = pages.length ? "<h4>Pages</h4>" + pages.map(function(p){ return `<button type="button" data-custompage="${esc(p.slug)}">${esc(p.title)}</button>`; }).join("") : ""; mp.querySelectorAll("[data-custompage]").forEach(function(b){ b.onclick = function(){ closeLuxMenu(); openCustomPage(b.dataset.custompage); }; }); } $$("#luxMenuGrid [data-menu-cat]").forEach(b => b.onclick = () => { closeLuxMenu(); setFilter({ cat: b.dataset.menuCat, label: b.dataset.menuCat, maxPrice: null});}); sheet.hidden = false; if (back) back.hidden = false;} function closeLuxMenu(){ const sheet = $("#luxMenuSheet"), back = $("#luxMenuBackdrop"); if (sheet) sheet.hidden = true; if (back) back.hidden = true;} function openLuxSheet(){ const sheet = document.querySelector("#luxSheet"), back = document.querySelector("#luxSheetBackdrop"); if (!sheet) return; document.querySelector("#luxFOnSale").checked = luxOnSale; document.querySelector("#luxFInStock").checked = luxInStock; document.querySelector("#luxFMin").value = luxMinPrice === null ? "" : luxMinPrice; document.querySelector("#luxFMax").value = luxMaxPrice === null ? "" : luxMaxPrice; const pillRow = (id, values, current, attr, hint) => { const box = document.querySelector(id); if (!box) return; box.innerHTML = values.length ? values.map(v => "<button type=\"button\" class=\"size-pill" + (current === v ? " on" : "") + "\" data-" + attr + "=\"" + esc(v) + "\">" + esc(v) + "</button>").join("") : "<span class=\"hint\">" + hint + "</span>"; }; pillRow("#luxFCatPills", luxCats(), luxCat, "luxcat", "Koi category nahi."); pillRow("#luxFPcsPills", luxPcsOptions(), luxPcs, "luxpcs", "Kisi product mein pcs nahi likha."); pillRow("#luxFFabricPills", luxFabricOptions(), luxFabric, "luxfabric", "Kisi product mein fabric nahi likha."); const sizes = luxSizeOptions(); document.querySelector("#luxFSizePills").innerHTML = sizes.length ? sizes.map(s => "<button type=\"button\" class=\"size-pill" + (luxSize === s ? " on" : "") + "\" data-luxsize=\"" + esc(s) + "\">" + esc(s) + "</button>").join("") : "<span class=\"hint\">Kisi product mein sizes nahi likhe — pehle Product form se sizes likhein.</span>"; const bindPills = (sel, attr, set) => { document.querySelectorAll(sel).forEach(b => b.onclick = () => { const v = b.dataset[attr]; set(v === (attr === "luxcat" ? luxCat : attr === "luxpcs" ? luxPcs : attr === "luxfabric" ? luxFabric : luxSize) ? null : v); document.querySelectorAll(sel).forEach(x => x.classList.toggle("on", x.dataset[attr] === (attr === "luxcat" ? luxCat : attr === "luxpcs" ? luxPcs : attr === "luxfabric" ? luxFabric : luxSize))); }); }; bindPills("#luxFCatPills [data-luxcat]", "luxcat", v => { luxCat = v; }); bindPills("#luxFPcsPills [data-luxpcs]", "luxpcs", v => { luxPcs = v; }); bindPills("#luxFFabricPills [data-luxfabric]", "luxfabric", v => { luxFabric = v; }); document.querySelectorAll("#luxFSizePills [data-luxsize]").forEach(b => b.onclick = () => { luxSize = (luxSize === b.dataset.luxsize) ? null : b.dataset.luxsize; document.querySelectorAll("#luxFSizePills [data-luxsize]").forEach(x => x.classList.toggle("on", x.dataset.luxsize === luxSize)); }); sheet.hidden = false; if (back) back.hidden = false; } function closeLuxSheet(){ const sheet = document.querySelector("#luxSheet"), back = document.querySelector("#luxSheetBackdrop"); if (sheet) sheet.hidden = true; if (back) back.hidden = true; } function applyLuxFilters(){ luxOnSale = document.querySelector("#luxFOnSale").checked; luxInStock = document.querySelector("#luxFInStock").checked; const mn = parseInt(document.querySelector("#luxFMin").value, 10), mx = parseInt(document.querySelector("#luxFMax").value, 10); luxMinPrice = Number.isFinite(mn) && mn > 0 ? mn : null; luxMaxPrice = Number.isFinite(mx) && mx > 0 ? mx : null; closeLuxSheet(); if (isLuxury() &&!document.getElementById("collectionPage").hidden){ renderCollection();} else if (isLuxury()){ renderTrending(); scrollToId("hotSection");} else { renderGrid(); scrollToId("shop");}} function clearLuxFilters(){ luxMinPrice = null; luxMaxPrice = null; luxOnSale = false; luxInStock = false; luxSize = null; luxCat = null; luxPcs = null; luxFabric = null; if (isLuxury() &&!document.getElementById("collectionPage").hidden) renderCollection(); else if (isLuxury()) renderTrending(); else renderGrid(); openLuxSheet();} function updateLuxNav(){ const nav = document.getElementById("luxBottomNav"); if (!nav) return; const onPdp = !document.querySelector("#productPage").hidden; nav.hidden = !isLuxury() || onPdp; const badge = document.getElementById("luxNavCartCount"); if (badge){ const n = cartCount(); badge.hidden = n === 0; badge.textContent = n; } const pkr = document.getElementById("luxPkrChip"); if (pkr) pkr.hidden = !isLuxury() || onPdp; } function recentKey(){ return "shopnest_recent_" + (STORE_SLUG || "default"); } function recordRecent(id){ try { let arr = JSON.parse(localStorage.getItem(recentKey()) || "[]"); arr = [id, ...arr.filter(x => x !== id)].slice(0, 8); localStorage.setItem(recentKey(), JSON.stringify(arr)); } catch (e) {} } function renderRecent(currentId){ const box = document.getElementById("recentSection"); if (!box) return; if (!isLuxury()){ box.hidden = true; return; } let arr = []; try { arr = JSON.parse(localStorage.getItem(recentKey()) || "[]"); } catch (e) {} const list = arr.filter(id => id !== currentId).map(id => findP(id)).filter(Boolean).slice(0, 4); if (!list.length){ box.hidden = true; return; } box.hidden = false; document.getElementById("recentWrap").innerHTML = list.map(x => cardHTML(x, { buyOnly: true })).join(""); bindCards(document.getElementById("recentWrap")); } (function bindLuxuryUI(){ const fb = document.querySelector("#luxFilterBtn"); if (fb) fb.onclick = () => openLuxSheet(); const sc = document.querySelector("#luxSheetClose"); if (sc) sc.onclick = () => closeLuxSheet(); const sb = document.querySelector("#luxSheetBackdrop"); if (sb) sb.onclick = () => closeLuxSheet(); const ap = document.querySelector("#luxFApply"); if (ap) ap.onclick = () => applyLuxFilters(); const cl = document.querySelector("#luxFClear"); if (cl) cl.onclick = () => clearLuxFilters(); document.addEventListener("keydown", e => { if (e.key === "Escape") closeLuxSheet(); }); /* R9 (§14): bottom nav = Menu / Unstitched / Stitched / New In / Cart — Home aur Search hata diye (user spec). "new" ab sirf section par scroll nahi karta, New Arrivals collection page kholta hai (viewNewBtn jaisa). Nav markup index.html mein script tags se PEHLE hai, is liye ye binding parse par attach hoti hai. */ document.querySelectorAll("#luxBottomNav [data-luxnav]").forEach(b => b.onclick = () => { const k = b.dataset.luxnav; if (k === "menu") openLuxMenu(); if (k === "unstitched") openLuxGroup("unstitched"); if (k === "stitched") openLuxGroup("stitched"); if (k === "new") resetFilters("New Arrivals", "newest");  if (k === "cart"){ openCartPage(); } }); const mc = $("#luxMenuClose"); if (mc) mc.onclick = () => closeLuxMenu(); const mb = $("#luxMenuBackdrop"); if (mb) mb.onclick = () => closeLuxMenu(); const pk = $("#luxPkrChip"); if (pk) pk.onclick = () => toast("Prices PKR mein hain"); /* V3.12: Trending toolbar BUTTON bindings (no native selects). */ const tcb = $("#trendCatBtn"); if (tcb) tcb.onclick = e => { e.stopPropagation(); const m = $("#trendCatMenu"); if (m) m.hidden = !m.hidden; const sm = $("#trendSortMenu"); if (sm) sm.hidden = true; }; const tsb = $("#trendSortBtn"); if (tsb) tsb.onclick = e => { e.stopPropagation(); const m = $("#trendSortMenu"); if (m) m.hidden = !m.hidden; const cm = $("#trendCatMenu"); if (cm) cm.hidden = true; }; $$("#trendSortMenu [data-trendsort]").forEach(b => b.onclick = () => { trendSort = b.dataset.trendsort; trendOffset = 0; const m = $("#trendSortMenu"); if (m) m.hidden = true; renderTrending(); }); document.addEventListener("click", e => { if (!e.target.closest(".trend-drop")){ const cm = $("#trendCatMenu"), sm = $("#trendSortMenu"); if (cm) cm.hidden = true; if (sm) sm.hidden = true; } }); const tp = $("#trendPause"); if (tp) tp.onclick = () => { trendPaused = !trendPaused; renderTrending(); }; /* V3.12 FIX (§12 A): under Luxury the Filters sheet opens WITHOUT scrolling — "shop" is the hidden All Products grid. Non-Luxury keeps the scroll. */ const tf = $("#trendFilterBtn"); if (tf) tf.onclick = () => { openLuxSheet(); if (!isLuxury()) scrollToId("shop");}; const mt = $("#menuToggle"); if (mt) mt.onclick = () => openLuxMenu(); /* V3.12 FIX (collection pages): back / sort / filter bindings. Filter kholne par scroll nahi — Trending toolbar wale button ka scrollToId("shop") yahan nahi lagta. */ const cb = $("#collBack"); if (cb) cb.onclick = () => showHome(); /* V5 Phase 4: custom page back + body ke page: links. */ const cpb = $("#customPageBack"); if (cpb) cpb.onclick = () => showHome(); const cpBody = document.getElementById("customPageBody"); if (cpBody) cpBody.onclick = (e) => { const a = e.target.closest('a[href^="page:"]'); if (a){ e.preventDefault(); openCustomPage(a.getAttribute("href").slice(5)); } }; const cs = $("#collSort"); if (cs) cs.onchange = () => { collSort = cs.value; renderCollection();}; const cf = $("#collFilterBtn"); if (cf) cf.onclick = () => openLuxSheet(); /* V3.12 FIX R2: the Filters + Menu sheets live INSIDE #homeView, so on any other page (collection, PDP, cart...) the hidden homeView hides them too and the Filter/Menu buttons do nothing. Reparent both sheets + backdrops to <body> once at boot — they are position:fixed, so DOM location does not affect layout, and every binding uses getElementById, so they keep working. (An index.html move was rejected: the sheet blocks are ~2,000-char collapsed anchors, far too fragile to paste.) */ ["luxSheet", "luxSheetBackdrop", "luxMenuSheet", "luxMenuBackdrop"].forEach(id => { const el = document.getElementById(id); if (el) document.body.appendChild(el);});})(); /* V3.3: Trust strip, budget tiles, how-to steps — sab settings-driven. */
const TRUST_ICONS = ["cash", "truck", "shield", "returns"];
function renderTrust(){
  const wrap = document.querySelector("#trustSection .trust-grid");
  if (!wrap) return;
  const list = (SETTINGS && Array.isArray(SETTINGS.trustItems)) ? SETTINGS.trustItems : [];
  const item = function(t, i, hidden){
    return '<div' + (hidden ? ' aria-hidden="true"' : '') + '>' + icon(TRUST_ICONS[i % TRUST_ICONS.length]) + "<strong>" + esc(t.title) + "</strong><span>" + esc(t.sub) + "</span></div>";
  };
  const html = list.map(function(t, i){ return item(t, i, false); }).join("");
  const dup = list.map(function(t, i){ return item(t, i, true); }).join("");
  /* [SLIDERS-STEP4] (2026-12-12): trust cards har theme mein auto-slide
     (pehle sirf Playful par CSS marquee thi, swipe bhi nahi hoti thi).
     Motion allowed ho aur 1 se zyada card hon to rail banta hai: asal set
     + 3 duplicate sets (aria-hidden) taa ke loop width viewport se chhoti
     ho tab bhi wrap seamless rahe. Animations off / reduced-motion par
     wahi purana grid (desktop 4, mobile 2x2), koi slide nahi. */
  const off = SETTINGS.animations === false || REDUCED_MOTION;
  const slide = !off && list.length > 1;
  wrap.classList.toggle("trust-slide-on", slide);
  wrap.innerHTML = slide ? '<div class="trust-rail">' + html + dup + dup + dup + '</div>' : html;
  setupTrustRail();
}
function bindBudgetTiles(){
  $$("#budgetSection [data-budget]").forEach(b => b.onclick = () => {
    if (b.dataset.budget === "top") setFilter({ cat: "All", maxPrice: null, sort: "rating" });
    else { const v = Number(b.dataset.budget); setFilter({ cat: "All", maxPrice: Number.isFinite(v) ? v : null, sort: "price-low" }); }
  });
}
function renderBudget(){
  const wrap = document.querySelector("#budgetSection .budget-grid");
  if (!wrap) return;
  const list = (SETTINGS && Array.isArray(SETTINGS.budgetTiles)) ? SETTINGS.budgetTiles : [];
  const html = list.map(b => `<button class="budget-tile${b.budget === "top" ? " top-pick" : ""}" type="button" data-budget="${esc(b.budget)}"><span>${b.budget === "top" ? icon("star", "ic-inline") + " " : ""}${esc(b.label)}</span><strong>${esc(b.amount)}</strong><small>${esc(b.note)}</small></button>`).join("");
  bindBudgetTiles();
}
function renderSteps(){
  const wrap = document.querySelector("#howSection .steps-grid");
  if (!wrap) return;
  const list = (SETTINGS && Array.isArray(SETTINGS.howSteps)) ? SETTINGS.howSteps : [];
  const html = list.map((st, i) => `<div><span>${String(i + 1).padStart(2, "0")}</span><h3>${esc(st.title)}</h3><p>${esc(st.text)}</p></div>`).join("");
}

/* ---------- Scroll-reveal animations ----------
   body par "anim" class sirf tab lagti hai jab motion allowed ho aur
   IntersectionObserver available ho — warna sab content foran visible rehta hai. */
const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
let revealObs = null;
if (!REDUCED_MOTION && "IntersectionObserver" in window){
  document.body.classList.add("anim");
  revealObs = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting){ e.target.classList.add("in"); revealObs.unobserve(e.target); }
  }), { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
}
function watchReveals(){
  $$(".reveal").forEach(el => {
    if (el.dataset.rv) return;
    el.dataset.rv = "1";
    if (revealObs) revealObs.observe(el); else el.classList.add("in");
  });
}

/* ---------- FAQ (V3.3: SETTINGS.faqs se, admin Content tab) ---------- */
function renderFaq(){
  const list = (SETTINGS && Array.isArray(SETTINGS.faqs)) ? SETTINGS.faqs : [];
  $("#faqWrap").innerHTML = list.map((f, i) => `<div class="faq-item ${i === 0 ? "open" : ""}"><button class="faq-q" type="button">${esc(f.q)}${icon("chevron", "faq-caret")}</button><div class="faq-a">${esc(f.a)}</div></div>`).join("");
  $$(".faq-item").forEach(item => item.querySelector(".faq-q").onclick = () => item.classList.toggle("open"));
}

/* ---------- Analytics: visits tracking ----------
   Har session mein har page (home/product/cart/checkout) sirf EK dafa count
   hota hai (sessionStorage flag). Insert fire-and-forget hai — fail ho jaye
   to store par koi asar nahi parta, kabhi render block nahi hota. */
function visitSessionId(){
  try {
    let sid = sessionStorage.getItem("sn_sid");
    if (!sid){
      sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem("sn_sid", sid);
    }
    return sid;
  } catch (e) { return null; }
}

/* [ORDER-SOURCE] UTM pehchan: ad link se capture, browser mein yaad,
   order/adhoore cart ke saath attach. Latest ad click jeet-ta hai:
   naya UTM aaye to purana badal jata hai, baghair UTM wali visit
   purani pehchan nahi mitati. Har fail silent — checkout kabhi nahi rukta. */
function snCleanUtm(v){
  try { return String(v || "").trim().slice(0, 120).replace(/[^A-Za-z0-9_\-\. ]/g, "") || null; }
  catch (e) { return null; }
}
function snCaptureUtm(){
  try {
    const q = new URLSearchParams(window.location.search);
    const u = {
      utm_source: snCleanUtm(q.get("utm_source")),
      utm_medium: snCleanUtm(q.get("utm_medium")),
      utm_campaign: snCleanUtm(q.get("utm_campaign")),
      utm_content: snCleanUtm(q.get("utm_content"))
    };
    if (u.utm_source || u.utm_medium || u.utm_campaign || u.utm_content){
      try { localStorage.setItem("sn_utm", JSON.stringify(u)); } catch (e) {}
      return u;
    }
    try { return JSON.parse(localStorage.getItem("sn_utm") || "null"); } catch (e) { return null; }
  } catch (e) { return null; }
}
function snAttachSource(rpcName, extra){
  try {
    const u = snCaptureUtm();
    if (!u || (!u.utm_content && !u.utm_campaign && !u.utm_source)) return;
    fetch(SUPABASE_URL + "/rest/v1/rpc/" + rpcName, {
      method: "POST",
      headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": "Bearer " + SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({}, extra, {
        p_utm_source: u.utm_source, p_utm_medium: u.utm_medium,
        p_utm_campaign: u.utm_campaign, p_utm_content: u.utm_content
      })), keepalive: true
    }).catch(function(){});
  } catch (e) {}
}
function trackPage(page){
  snCaptureUtm();
   
  try {
    const flag = "sn_v_" + page;
    if (sessionStorage.getItem(flag)) return;
    sessionStorage.setItem(flag, "1");
    let refHost = "direct";
    try { if (document.referrer) refHost = new URL(document.referrer).hostname || "direct"; } catch (e) {}
    let utm = null;
    try { utm = new URLSearchParams(window.location.search).get("utm_source"); } catch (e) {}
    const ua = navigator.userAgent || "";
    const device = (window.innerWidth < 768 || /Mobi|Android|iPhone|iPad/i.test(ua)) ? "mobile" : "desktop";
    const row = { page, referrer_host: refHost, utm_source: utm, device, session_id: visitSessionId() };
    if (STORE_ID) row.store_id = STORE_ID;
    /* await nahi — result/error dono ignore; tracking kabhi store ko nahi rok sakti. */
    /* Module 7: visits go through the rate-limited track_visit RPC. */
     sb.rpc("track_visit", { p_store_id: row.store_id || null, p_page: row.page, p_referrer_host: row.referrer_host, p_utm_source: row.utm_source, p_device: row.device, p_session_id: row.session_id }).then(() => {}, () => {});
  } catch (e) { /* tracking fail = silent */ }
}
/* Live presence heartbeat: pageview sirf session mein ek dafa likha jata hai,
   is liye jo visitor live window (2 minute) se zyada ruka rahe wo "live now"
   se ghayab ho jata tha. Har 30 second mein page="presence" ping jata hai
   (sirf tab visible ho to); admin isay sirf live count mein ginta hai, visitor
   totals/chart/traffic mein NAHI. 30s ping + 2 minute window = banda chala
   jaye to zyada se zyada ~2 minute mein live se hat jata hai, aur ruka rahe
   to har ping se live rehta hai. NOTE: 30s = 120 ping/hour/device — agar
   track_visit ki 100/hour/IP limit ab bhi lagi hai to lambi session mein
   ping reject ho sakta hai; staging par ye check karna baaki hai. */
function presencePing(){
  try {
    if (!STORE_ID || document.hidden) return;
    const ua = navigator.userAgent || "";
    const device = (window.innerWidth < 768 || /Mobi|Android|iPhone|iPad/i.test(ua)) ? "mobile" : "desktop";
    sb.rpc("track_visit", { p_store_id: STORE_ID, p_page: "presence", p_referrer_host: null, p_utm_source: null, p_device: device, p_session_id: visitSessionId() }).then(() => {}, () => {});
  } catch (e) { /* presence fail = silent */ }
}
function startPresence(){
  if (window.__presenceTimer) return;
  presencePing(); /* page khulte hi pehla ping — live count mein foran aaye */
  window.__presenceTimer = setInterval(presencePing, 30 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) presencePing(); });
}

/* ---------- Pages ---------- */
const PAGE_IDS = ["homeView", "productPage", "collectionPage", "customPage", "policyPage", "blogPage", "blogPostPage", "cartPage", "checkoutPage", "successPage", "funnelPage"];
const PAGE_TRACK = { homeView: "home", productPage: "product", collectionPage: "collection", customPage: "custom", policyPage: "policy", blogPage: "blog", blogPostPage: "blogpost", cartPage: "cart", checkoutPage: "checkout" };
/* ================= V5 Phase 5: Meta Pixel + Conversions API + custom code =================
   Data model: SETTINGS.meta { pixelId, capiEnabled, testEventCode, hasCapiToken, capiTokenLast4 }
   + SETTINGS.customCode { head, body }. CAPI TOKEN kabhi settings.data mein nahi — wo
   store_meta_secrets table mein hai (Part B); storefront ko sirf hasCapiToken pata hota hai.
   Fail-open rule: tracking ki koi bhi ghalti kabhi checkout/store ko nahi rokegi. */
const META_CAPI_URL = SUPABASE_URL + "/functions/v1/meta-capi";
const META_PURCHASE_URL = SUPABASE_URL + "/functions/v1/meta-purchase"; /* Meta CAPI fix: order-bound Purchase dispatch (§2.3). */
const META_LOG_KEY = "sn_meta_log_v1";
let __metaInit = false;
let __metaReady = false; /* [DEDUP-FIX] pixel init mukammal honay tak events queue */
const __metaQueue = []; /* [DEDUP-FIX] cap 20, purana drop */
function metaEventId(){ try { if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID(); } catch (e){} return "evt_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10); }
function metaFbpFbc(){ const out = {}; try { const m = document.cookie.match(/(?:^|; )_fbp=([^;]*)/); if (m && m[1]) out.fbp = m[1]; const c = document.cookie.match(/(?:^|; )_fbc=([^;]*)/); if (c && c[1]) out.fbc = c[1]; else { const q = String(location.search || "").match(/[?&]fbclid=([^&#]*)/); if (q && q[1]) out.fbc = "fb.1." + Date.now() + "." + q[1]; } } catch (e){} return out; } /* [FBC-FIX] cookie/fbclid bilkul waisa hi, decode/lowercase/truncate kabhi nahi */
function metaLog(entry){ try { const arr = JSON.parse(localStorage.getItem(META_LOG_KEY) || "[]"); if (!Array.isArray(arr)) throw 0; arr.unshift({ t: new Date().toISOString(), ...entry }); localStorage.setItem(META_LOG_KEY, JSON.stringify(arr.slice(0, 20))); } catch (e){} }
function metaPixelId(){ const m = (SETTINGS && SETTINGS.meta) || {}; return String(m.pixelId || "").replace(/[^0-9]/g, ""); }
function metaCapiOn(){ const m = (SETTINGS && SETTINGS.meta) || {}; return m.capiEnabled === true; }
async function sendCapiEvent(payload){
  try {
    const ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    const to = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e){} }, 8000) : null;
    const r = await fetch(META_CAPI_URL, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined });
    if (to) clearTimeout(to);
    const j = await r.json().catch(() => ({}));
    metaLog({ kind: "capi", name: payload.event_name, ok: !!j.events_received, detail: j.events_received ? ("events_received=" + j.events_received) : (j.error || ("http " + r.status)) });
  } catch (e){ metaLog({ kind: "capi", name: payload.event_name, ok: false, detail: "send fail: " + (e && e.message ? e.message : "network") }); }
}
/* Meta CAPI fix: order-bound Purchase dispatch (§2.3). Sends
   {order_id, store_slug, tracking_token} + browser identifiers
   (fbp/fbc cookies + page URL) for Event Match Quality [EMQ]
   (2026-12-12); the server builds the event from the canonical
   order row and validates every extra field. Fire-and-forget,
   fail-open — never awaited, never blocks the success page. */
async function sendMetaPurchase(orderId, token){
  try {
    const ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    const to = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e){} }, 8000) : null;
    const r = await fetch(META_PURCHASE_URL, { method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY },
      body: JSON.stringify(Object.assign({ order_id: orderId, store_slug: STORE_SLUG, tracking_token: token }, metaFbpFbc(), { event_source_url: String(location.href || "").slice(0, 500) })), /* [EMQ] fbp/fbc + page URL, missing cookie = key omitted */
      signal: ctrl ? ctrl.signal : undefined });
    if (to) clearTimeout(to);
    const j = await r.json().catch(() => ({}));
    metaLog({ kind: "capi-purchase", name: "Purchase", ok: !!j.ok, detail: j.already_sent ? "already_sent" : (j.events_received ? ("events_received=" + j.events_received) : (j.error || ("http " + r.status))) });
  } catch (e){ metaLog({ kind: "capi-purchase", name: "Purchase", ok: false, detail: "send fail: " + (e && e.message ? e.message : "network") }); }
}
function metaTrack(name, params, opts){
  opts = opts || {};
  try {
    const eid = opts.eventId || metaEventId();
    /* [DEDUP-FIX] Pixel configured hai lekin init nahi hua to event queue
       karein — warna server event akela jata hai aur browser jora nahi
       milta (dedup warning). Init ke baad dono taraf SAME eid jayega.
       Pixel hi nahi hai to purana behaviour (CAPI-only store server bhejta
       hai, dedup ka sawal hi nahi). Queue cap 20 — zyada ho to purana drop,
       checkout kabhi nahi rukta. */
    if (metaPixelId() && !__metaReady){
      __metaQueue.push({ name: name, params: params || {}, opts: opts, eid: eid,
        url: String(location.href || "").slice(0, 500), time: Math.floor(Date.now() / 1000) });
      while (__metaQueue.length > 20) __metaQueue.shift();
      return;
    }
    const m = (SETTINGS && SETTINGS.meta) || {};
    /* Browser Pixel (agar load hai aur ID save hai). */
    if (typeof window.fbq === "function" && metaPixelId()){ try { window.fbq("track", name, params || {}, { eventID: eid }); } catch (e){} }
    /* Server CAPI (agar ON hai + token save hai) — fire-and-forget, checkout kabhi nahi rukta. */
    if (metaCapiOn()){
      const payload = { store_slug: STORE_SLUG, event_name: name, event_time: opts.time || Math.floor(Date.now() / 1000), event_id: eid, action_source: "website", event_source_url: opts.url || String(location.href || "").slice(0, 500), user_data: metaFbpFbc(), custom_data: params || {} }; /* [DEDUP-FIX] page URL har event par */
      if (opts.phone) payload.user_data.ph = opts.phone;
      if (m.testEventCode) payload.test_event_code = m.testEventCode;
      sendCapiEvent(payload);
    }
    const channels = (metaPixelId() ? "pixel " : "") + (metaCapiOn() ? "capi" : "");
    metaLog({ kind: "event", name: name, ok: true, detail: channels ? channels : "no tracking configured" });
  } catch (e){}
}
function metaPageView(){ wtPageView(); if (!metaPixelId() && !metaCapiOn()) return; metaTrack("PageView", {}); }
function metaViewContent(p){ wtViewContent(p); if (!p || (!metaPixelId() && !metaCapiOn())) return; metaTrack("ViewContent", { content_ids: [String(p.id)], content_type: "product", content_name: p.name, value: Number(p.price) || 0, currency: "PKR" }); }
function metaAddToCart(id, qty){ wtAddToCart(id, qty); const p = findP(id); if (!p || (!metaPixelId() && !metaCapiOn())) return; metaTrack("AddToCart", { content_ids: [String(p.id)], content_type: "product", content_name: p.name, value: (Number(p.price) || 0) * (Number(qty) || 1), currency: "PKR" }); }
function metaInitiateCheckout(){ wtInitiateCheckout(); if (!metaPixelId() && !metaCapiOn()) return; const t = checkoutTotals(); const entries = checkoutState ? checkoutState.entries : []; const ids = entries.map(([k]) => String(parseCartKey(k).id)); metaTrack("InitiateCheckout", { content_ids: ids, num_items: entries.reduce((a,[,q]) => a + Number(q || 0), 0), value: Number(t.sub) || 0, currency: "PKR" }); }
/* Meta CAPI fix (§2.6.2): Purchase no longer goes through metaTrack /
   legacy meta-capi (which now rejects Purchase). Browser Pixel fires
   directly with the deterministic event_id (§2.4); the server copy
   goes via meta-purchase with the tracking token (memory-only, from
   the create_order response — never localStorage/sessionStorage).
   No token → browser Pixel only. No phone leaves the browser. */
function metaPurchase(orderId, total, lines, token){
  wtPurchase(orderId, total, lines);
  if (!metaPixelId() && !metaCapiOn()) return;
  const eid = "purchase_" + STORE_SLUG + "_" + orderId; /* deterministic, §2.4 */
  const contents = (lines || []).map(l => ({ id: String(l.id), quantity: Number(l.qty) || 1, item_price: Number(l.price) || 0 }));
  const params = { content_ids: contents.map(c => c.id), contents: contents,
    num_items: contents.reduce((a,c) => a + c.quantity, 0), value: Number(total) || 0, currency: "PKR" };
  try { if (typeof window.fbq === "function" && metaPixelId()) window.fbq("track", "Purchase", params, { eventID: eid }); } catch (e){}
  metaLog({ kind: "event", name: "Purchase", ok: true, detail: "pixel " + eid });
  if (metaCapiOn() && token) sendMetaPurchase(orderId, token); /* no token → browser Pixel only */
}
/* [WEB-TOOLS] (2026-12-12): GA4 / TikTok / GTM / Clarity / Search Console.
   Admin Web Tools tab mein sirf ID save hota hai; code yahan se khud lagta hai.
   ID khaali ya format ghalat ho to woh tool bilkul load nahi hota — store waisa
   hi chalta hai. Events Meta walay hi points par jate hain (metaPageView,
   metaViewContent, metaAddToCart, metaInitiateCheckout, metaPurchase ke andar
   se wt walay function bulaye jate hain). */
function wtFull(re, v){ const m = String(v).match(re); return !!m && m[0] === v; }
/* [WA-MESSAGE] (2026-12-12): WhatsApp message templates admin Settings se.
   Khaali = default (order) / koi text nahi (greeting, purana behaviour).
   Placeholders: {store} {order_id} {name} {total} {items}; unknown
   placeholder waisa hi rehta hai. */
function waMsgSanitize(raw){
  var o = { orderConfirm: "", greeting: "", confirmEnabled: true };
  if (raw && typeof raw === "object"){
    if (typeof raw.orderConfirm === "string") o.orderConfirm = raw.orderConfirm.slice(0, 500);
    if (typeof raw.greeting === "string") o.greeting = raw.greeting.slice(0, 500);
    if (raw.confirmEnabled === false) o.confirmEnabled = false; /* [WA-TOGGLE] sirf asal false band karega, missing/ghalat = on */
  }
  return o;
}
function waRenderTemplate(tpl, vals){
  var s = String(tpl || "");
  Object.keys(vals || {}).forEach(function(k){
    s = s.split("{" + k + "}").join(String(vals[k] == null ? "" : vals[k]));
  });
  return s.trim();
}
function waDefaultOrderMsg(){
  var nl = String.fromCharCode(10);
  return ["Assalam o Alaikum {store}! Mera order #{order_id} confirm kar dein.",
    "Naam: {name}", "Items: {items}", "Total (COD): {total}"].join(nl);
}
function waDigits(){
  return String(SETTINGS.whatsapp_number || (SETTINGS.profile && SETTINGS.profile.phone) || (STORE && STORE.phone) || "").replace(/[^0-9]/g, "");
}
/* [WASLIDE] Order-success WhatsApp slide-confirm. Sirf tab chalta hai jab
   WA number ho aur admin toggle on ho; warna purana success page bilkul
   waisa hi rehta hai. Slide complete -> parcel truck cargo mein exact,
   short pause, truck rawana + confetti, phir wohi purana wa.me link
   (admin template/default message, order id/total/items same). */
function waSlideInit(waUrl, orderLabel){
  var box = document.getElementById("waSlideBox");
  var range = document.getElementById("waSlideRange");
  var tap = document.getElementById("successWaBtn");
  if (!box || !range || !tap) return false;
  var scene = document.getElementById("waSlideScene");
  var parcel = document.getElementById("waSlideParcel");
  var label = document.getElementById("waSlideLabel");
  var status = document.getElementById("waSlideStatus");
  var bar = document.getElementById("waSlideBarFill");
  var order = document.getElementById("waSlideOrder");
  var done = false;
  tap.href = waUrl; tap.hidden = false;
  if (order) order.textContent = orderLabel;
  ["successIcon","successTitle","successOrderId","successText","successCallText"].forEach(function(id){
    var el = document.getElementById(id); if (el) el.hidden = true;
  });
  var cont = document.getElementById("continueBtn");
  if (cont) cont.classList.add("waslide-continue");
  box.hidden = false;
  function paint(){
    var v = Number(range.value) || 0;
    range.style.setProperty("--waslide-fill", v + "%");
    if (label) label.style.opacity = (v > 55 && !done) ? "0" : "1";
    var t = Math.min(v, 96) / 96;
    var targetX = Math.max(120, (scene ? scene.clientWidth : 320) - 178);
    var lift = Math.sin(t * Math.PI) * 18;
    if (parcel) parcel.style.transform = "translate(" + (t * targetX) + "px," + (-lift - 4 * t) + "px) scale(" + (1 - t * 0.34) + ") rotate(" + (t * 5) + "deg)";
  }
  range.value = 0; box.classList.remove("waslide-done","waslide-touched");
  if (parcel) parcel.style.opacity = "1";
  if (bar) bar.style.width = "82%";
  if (label){ label.textContent = "WHATSAPP BUTTON SLIDE KAREIN \u2192"; label.style.color = ""; }
  if (status) status.textContent = "WhatsApp icon aage peeche ho raha hai, usay slide karein";
  paint();
  range.onpointerdown = function(){ box.classList.add("waslide-touched"); };
  range.oninput = function(){
    box.classList.add("waslide-touched"); paint();
    if (Number(range.value) >= 96 && !done){
      done = true; range.value = 100; paint();
      if (label){ label.textContent = "PARCEL TRUCK MEIN RAKH DIYA \u2713"; label.style.opacity = "1"; label.style.color = "#fff"; }
      if (status) status.textContent = "Parcel truck mein rakh diya gaya hai.";
      setTimeout(function(){ if (parcel) parcel.style.opacity = "0"; }, 260);
      setTimeout(function(){
        box.classList.add("waslide-done");
        if (bar) bar.style.width = "100%";
        if (label) label.textContent = "CONFIRM HO GAYA \u2713";
        if (status) status.textContent = "Zabardast! WhatsApp khul raha hai, sirf Send dabana hai.";
      }, 620);
      setTimeout(function(){
        var win = window.open(waUrl, "_blank");
        if (!win) window.location.href = waUrl;
      }, 1500);
    }
  };
  range.onchange = function(){ if (Number(range.value) < 96 && !done){ range.value = 0; paint(); } };
  return true;
}
function wtSanitize(raw){
  const patterns = { ga4Id: /^G-[A-Z0-9]{4,20}/, tiktokPixelId: /^[A-Za-z0-9]{10,30}/, gtmId: /^GTM-[A-Z0-9]{4,12}/, clarityId: /^[a-z0-9]{6,20}/, gscVerification: /^[A-Za-z0-9_-]{10,100}/ };
  const out = { ga4Id: "", tiktokPixelId: "", gtmId: "", clarityId: "", gscVerification: "" };
  if (!raw || typeof raw !== "object") return out;
  Object.keys(out).forEach(function(k){
    let v = String(raw[k] || "").trim();
    if (k === "ga4Id" || k === "gtmId") v = v.toUpperCase();
    if (k === "clarityId") v = v.toLowerCase();
    out[k] = wtFull(patterns[k], v) ? v : "";
  });
  return out;
}
function wtIds(){ return wtSanitize((SETTINGS && SETTINGS.webtools) || {}); }
let __wtInit = false;
function wtLoadScript(src){
  const sc = document.createElement("script");
  sc.async = true;
  sc.src = src;
  document.head.appendChild(sc);
  return sc;
}
function initWebTools(){
  if (__wtInit) return; __wtInit = true;
  try {
    const w = wtIds();
    if (w.gscVerification && !document.querySelector("meta[name=google-site-verification]")){
      const mv = document.createElement("meta");
      mv.setAttribute("name", "google-site-verification");
      mv.setAttribute("content", w.gscVerification);
      document.head.appendChild(mv);
    }
    if (w.ga4Id && typeof window.gtag !== "function"){
      window.dataLayer = window.dataLayer || [];
      window.gtag = function(){ window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", w.ga4Id, { send_page_view: false });
      wtLoadScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(w.ga4Id));
    }
    if (w.gtmId && !window.__wtGtm){
      window.__wtGtm = true;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
      wtLoadScript("https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(w.gtmId));
    }
    if (w.tiktokPixelId && typeof window.ttq === "undefined"){
      window.TiktokAnalyticsObject = "ttq";
      const ttq = window.ttq = window.ttq || [];
      ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];
      ttq.setAndDefer = function(t, e){ t[e] = function(){ t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
      for (let i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.instance = function(t){ const e = ttq._i[t] || []; for (let n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; };
      ttq.load = function(e, n){
        const r = "https://analytics.tiktok.com/i18n/pixel/events.js";
        ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = r;
        ttq._t = ttq._t || {}; ttq._t[e] = +new Date();
        ttq._o = ttq._o || {}; ttq._o[e] = n || {};
        wtLoadScript(r + "?sdkid=" + encodeURIComponent(e) + "&lib=ttq");
      };
      ttq.load(w.tiktokPixelId);
      ttq.page();
    }
    if (w.clarityId && typeof window.clarity !== "function"){
      window.clarity = window.clarity || function(){ (window.clarity.q = window.clarity.q || []).push(arguments); };
      wtLoadScript("https://www.clarity.ms/tag/" + encodeURIComponent(w.clarityId));
    }
  } catch (e){}
}
function wtGa(event, params){
  try { if (typeof window.gtag === "function" && wtIds().ga4Id) window.gtag("event", event, params || {}); } catch (e){}
}
function wtTt(event, params){
  try { if (typeof window.ttq !== "undefined" && window.ttq.track && wtIds().tiktokPixelId) window.ttq.track(event, params || {}); } catch (e){}
}
function wtPageView(){
  wtGa("page_view", { page_location: window.location.href, page_title: document.title });
}
function wtViewContent(p){
  if (!p) return;
  wtGa("view_item", { currency: "PKR", value: Number(p.price) || 0, items: [{ item_id: String(p.id), item_name: p.name, price: Number(p.price) || 0, quantity: 1 }] });
  wtTt("ViewContent", { content_id: String(p.id), content_type: "product", content_name: p.name, value: Number(p.price) || 0, currency: "PKR" });
}
function wtAddToCart(id, qty){
  const p = findP(id); if (!p) return;
  const q = Number(qty) || 1;
  wtGa("add_to_cart", { currency: "PKR", value: (Number(p.price) || 0) * q, items: [{ item_id: String(p.id), item_name: p.name, price: Number(p.price) || 0, quantity: q }] });
  wtTt("AddToCart", { content_id: String(p.id), content_type: "product", content_name: p.name, value: (Number(p.price) || 0) * q, currency: "PKR" });
}
function wtCheckoutItems(){
  const entries = checkoutState ? checkoutState.entries : [];
  return entries.map(function(pair){
    const pid = parseCartKey(pair[0]).id;
    const p = findP(pid);
    return { item_id: String(pid), item_name: p ? p.name : "", price: p ? (Number(p.price) || 0) : 0, quantity: Number(pair[1]) || 1 };
  });
}
function wtInitiateCheckout(){
  const t = checkoutTotals();
  const items = wtCheckoutItems();
  wtGa("begin_checkout", { currency: "PKR", value: Number(t.sub) || 0, items: items });
  wtTt("InitiateCheckout", { content_ids: items.map(function(i){ return i.item_id; }), value: Number(t.sub) || 0, currency: "PKR" });
}
function wtPurchase(orderId, total, lines){
  const items = (lines || []).map(function(l){ return { item_id: String(l.id), price: Number(l.price) || 0, quantity: Number(l.qty) || 1 }; });
  wtGa("purchase", { transaction_id: String(orderId), currency: "PKR", value: Number(total) || 0, items: items });
  wtTt("CompletePayment", { content_ids: items.map(function(i){ return i.item_id; }), value: Number(total) || 0, currency: "PKR" });
}
function injectRawHtml(target, html){
  if (!target || !html || !String(html).trim()) return;
  try {
    const tpl = document.createElement("template");
    tpl.innerHTML = String(html);
    const frag = tpl.content || tpl;
    const nodes = Array.from(frag.childNodes || []);
    nodes.forEach(n => {
      if (n.nodeType === 1 && n.tagName === "SCRIPT"){
        const sc = document.createElement("script");
        /* Attribute-based (hasAttribute/getAttribute) — IDL reflection (n.src/n.async)
           par depend nahi karte; fake DOM aur real browser dono mein chalta hai. */
        if (n.getAttribute("src")) sc.src = n.getAttribute("src");
        if (n.hasAttribute("async")) sc.async = true;
        if (n.hasAttribute("defer")) sc.defer = true;
        if (n.getAttribute("type")) sc.type = n.getAttribute("type");
        sc.textContent = n.textContent || "";
        target.appendChild(sc);
      } else {
        target.appendChild(n);
      }
    });
  } catch (e){}
}
function initMetaTracking(){
  if (__metaInit) return; __metaInit = true;
  try {
    const cc = (SETTINGS && SETTINGS.customCode) || {};
    if (cc.head) injectRawHtml(document.head, cc.head);
    if (cc.body) injectRawHtml(document.body, cc.body);
    initWebTools(); /* [WEB-TOOLS] GA4/TikTok/GTM/Clarity/GSC — ID ho to load, warna kuch nahi. */
    const pid = metaPixelId();
    if (pid){
      /* Meta Pixel base code (Meta ka official snippet — verbatim). */
      !function(f,b,e,v,n,t,s){ if(f.fbq) return; n=f.fbq=function(){ n.callMethod ? n.callMethod.apply(n,arguments) : n.queue.push(arguments); }; if(!f._fbq) f._fbq=n; n.push=n; n.loaded=!0; n.version="2.0"; n.queue=[]; t=b.createElement(e); t.async=!0; t.src=v; s=b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t,s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      /* [DEDUP-FIX] Automatic events band — sirf hamaray coded events jayein,
         bina event ID walay automatic events dedup nahi hotay. autoConfig
         init se PEHLE set hota hai (Meta docs). */
      try { window.fbq("set", "autoConfig", false, pid); window.fbq("init", pid); } catch (e){}
    }
    /* [DEDUP-FIX] Queue flush: init se pehle walay events ab dono taraf
       SAME eid ke saath. Queue mein PageView pehle se ho to neeche wala
       initial PageView dobara nahi bhejna (double count). */
    __metaReady = true;
    const queued = __metaQueue.splice(0, __metaQueue.length);
    let queuedPageView = false;
    queued.forEach(function(q){ if (q.name === "PageView") queuedPageView = true;
      metaTrack(q.name, q.params, Object.assign({}, q.opts, { eventId: q.eid, url: q.url, time: q.time })); });
    /* Pehli view ka PageView — loadSettings mein ?page= ke baad chalta hai, is liye current view settled hai. */
    if (!queuedPageView) metaPageView();
  } catch (e){}
}
/* [PDP-SLUG] (2026-12-09): product page clean slug URL - /<slug> (product name se auto). Purana #product/<id> hash abhi bhi chalta hai (backwards compat) - slug path par replace ho jata hai. Store routing (?store= / custom domain) ko path se kuch nahi hota. */
/* [OPTION2 2026-12-27] Base path: staging GitHub Pages /demo-store-staging, production "".
   Saaray URL builder/parser isi se guzrein ge taake refresh par base na giray. */
var SN_BASE = (function(){ try { var p = String(location.pathname || "/"); if (p === "/demo-store-staging" || p.indexOf("/demo-store-staging/") === 0) return "/demo-store-staging"; } catch(e){} return ""; })();
function snRouteParts(){ var p = String(location.pathname || "/"); if (SN_BASE && p.indexOf(SN_BASE) === 0) p = p.slice(SN_BASE.length) || "/"; return p.split("/").filter(function(x){ return x; }); }
function snUrl(path){ return SN_BASE + path + (location.search || ""); }
var SLUG_RESERVED = ["blog","admin","cart","checkout","search","login","api","pages","product","category","categories","home","shop","account","track","order","orders","wishlist","compare","sitemap","robots","shipping-policy","refund-policy","privacy-policy","terms-of-service","contact-us"];
function slugify(name){ var s = String(name == null ? "" : name).toLowerCase().trim().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-+|-+$/g, ""); return s; }
var SLUG_BY_ID = {}; var ID_BY_SLUG = {};
function buildSlugMap(){ SLUG_BY_ID = {}; ID_BY_SLUG = {}; var used = {}; PRODUCTS.forEach(function(p){ var s = slugify(p.name); if (!s) s = "product-" + p.id; if (SLUG_RESERVED.indexOf(s) !== -1) s = s + "-" + p.id; while (used[s]) s = s + "-" + p.id; used[s] = true; SLUG_BY_ID[p.id] = s; ID_BY_SLUG[s] = p.id; }); }
function productSlug(p){ if (p && SLUG_BY_ID[p.id]) return SLUG_BY_ID[p.id]; var s = slugify(p && p.name); return s || ("product-" + (p ? p.id : "0")); }
function findBySlug(slug){ var id = ID_BY_SLUG[slug]; if (id === undefined || id === null) return null; return findP(id); }
function pdpSlugPath(){ var seg = snRouteParts().join("/"); if (!seg || seg.indexOf("/") !== -1) return null; if (/\.[a-z0-9]+$/i.test(seg)) return null; if (SLUG_RESERVED.indexOf(seg) !== -1) return null; return seg; }
function pdpQuerySlug(){ try { var q = (new URLSearchParams(location.search).get("product") || "").trim().toLowerCase(); if (!q || SLUG_RESERVED.indexOf(q) !== -1) return null; return q; } catch (e) { return null; } } /* [RECOVERY-TRACKING] ?product=<slug> link */
function pdpProductUrl(p){ return snUrl("/" + productSlug(p)); }
function pdpHomeUrl(){ return snUrl("/"); }
function pdpHashId(){ var m = /^#product\/([^\/]+)$/.exec(location.hash || ""); if (!m) return null; if (/^\d+$/.test(m[1])) return +m[1]; var sp = null; try { sp = findBySlug(m[1]); } catch (e) {} return sp ? sp.id : null; }
function pdpCleanHash(){ try { history.replaceState(null, "", pdpHomeUrl()); } catch (e) {} }
function pdpPushState(id){ try { var p = findP(id); if (!p) return; var url = pdpProductUrl(p); if ((location.pathname + location.search) === url) return; history.pushState({ pdp: id, view: "product" }, "", url); } catch (e) {} }
function pdpSetupLoadStack(id){ try { var p = findP(id); if (!p) return; history.replaceState({ pdpHome: true, view: "home", scroll: 0 }, "", pdpHomeUrl()); history.pushState({ pdp: id, view: "product" }, "", pdpProductUrl(p)); } catch (e) {} }
function pdpBackToShop(){ showHome(); }
/* [BACKFLOW-STEP1] (2026-12-10): browser back/forward = view stack ko ulta chalaye (checkout -> product/cart -> home-at-saved-scroll). history.state PEHLE (cart/checkout ki apni entries hoti hain, URL wahi rehta hai — Design B), phir slug/hash fallback (purana behaviour — direct load / purane links / state na ho), phir home + scroll restore. scrollRestoration "manual" — browser ki auto-restore hamari restore se takra na jaye. */
try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
window.addEventListener("popstate", function(e){
  var st = null; try { st = (e && e.state) || history.state; } catch (err) {}
  /* [LANDING-BACK] Landing active ho to back kabhi store home par nahi:
     checkout entry aage jaane par waisa hi khule, baaki har back landing
     par hi wapas (trap entry dobara push). Normal store par guard band. */
  if (typeof LANDING_PAGE !== "undefined" && LANDING_PAGE && !(st && st.view === "checkout")){
    landingBackTrap();
    if (LANDING_PRODUCT) openProduct(LANDING_PRODUCT.id, false);
    return;
  }
  /* 1) State-first: cart/checkout entries. */
  if (st && st.view === "checkout"){
    if ((!checkoutState || !checkoutState.entries || !checkoutState.entries.length) && st.entries && st.entries.length) checkoutState = { source: st.source || "cart", entries: st.entries };
    if (checkoutState && checkoutState.entries && checkoutState.entries.length){ showCheckoutPage(false); return; }
    if (cartCount()){ renderCart(); showPage("cartPage"); return; }
    showHomeRestore(); return;
  }
  if (st && st.view === "cart"){ renderCart(); showPage("cartPage"); return; }
  if (st && st.view === "home"){ showHomeRestore(); return; }
  if (st && st.view === "policy" && st.policy){ openPolicyPage(st.policy, false); return; }
  if (st && st.view === "category" && st.cat){ openCategoryPage(st.cat, st.label || st.cat, false); return; }
  if (st && st.view === "blog"){ openBlog(false); return; }
  if (st && st.view === "blogpost" && st.slug){ openBlogPost(st.slug, false); return; }
  var _cc2 = snCartCheckoutPath();
  if (_cc2 === "checkout"){ if (!checkoutState || !checkoutState.entries || !checkoutState.entries.length) checkoutState = { source: "cart", entries: cartEntries() }; if (checkoutState.entries.length){ showCheckoutPage(false); return; } renderCart(); showPage("cartPage"); return; }
  if (_cc2 === "cart"){ renderCart(); showPage("cartPage"); return; }
  /* 2) Slug/hash fallback (purana behaviour). */
  var bp2 = blogPath(); if (bp2){ if (bp2.list) openBlog(false); else openBlogPost(bp2.slug, false); return; }
  var polKey = policySlugPath(); if (polKey){ openPolicyPage(polKey, false); return; }
  var catSlug = categorySlugPath(); if (catSlug !== null){ var catName = findCategoryBySlug(catSlug); if (catName){ openCategoryPage(catName, catName, false); return; } }
  var slug = pdpQuerySlug() || pdpSlugPath(); if (slug !== null){ var sp = null; try { sp = findBySlug(slug); } catch (err2) {} if (sp){ openProduct(sp.id, false); return; } }
  var id = pdpHashId(); if (id !== null) { var p = null; try { p = findP(id); } catch (err3) {} if (p) { openProduct(id, false); return; } }
  /* 3) Warna home — usi scroll position par jahan se gaye thay. */

  showHomeRestore();
});
                     function showPage(id){
  /* [STEP6-SEARCH] Doosre page par jate hi search band: bar chhup jata hai
     aur likha hua lafz saaf ho jata hai, taake category/product/blog/
     policy/cart/checkout par khuli search page ko neeche na dhakele aur
     wapas home par purani search ka filter na laga rahe. search-first
     layout (electronics theme) mein bar design se hamesha dikhta hai,
     wahan sirf lafz saaf hota hai, bar nahi chhupta. Har view change
     yahin se guzarta hai, is liye ek hi jagah kaafi hai. */
  if (id !== "homeView" && typeof closeSearchBar === "function") closeSearchBar();
  /* [BACKFLOW-STEP1] (2026-12-10): home se kahin aur jate waqt home ki scroll position save karein — back button par usi jagah wapas aane ke liye. Sirf home se nikalte waqt (homeView abhi visible ho). */
  if (id !== "homeView"){ var __hv = document.getElementById("homeView"); if (__hv && !__hv.hidden) __saveHomeScroll(); }
  if (id !== "productPage"){ if (typeof hideFloatVideo === "function") hideFloatVideo(); stopLiveTicker(); clearProductSeo(); if (id === "cartPage" || id === "checkoutPage" || id === "successPage") resetStoreTitle(); } /* [PRODUCT-SEO] PDP se nikalte hi product meta/schema hata dein */
  PAGE_IDS.forEach(pid => { document.getElementById(pid).hidden = pid !== id; }); try { document.body.classList.remove("route-nonhome"); } catch(e){} /* [OPTION2] */ /* V3.12 FIX F5: PDP par transparent header ke peeche koi hero nahi — white-on-white. lux-pdp class se header ko solid white + dark text milta hai (CSS). Collection page par bhi koi hero nahi, is liye wahi class wahan bhi lagti hai. */ document.body.classList.toggle("lux-pdp", id === "productPage" || id === "collectionPage" || id === "customPage" || id === "policyPage" || id === "cartPage" || id === "checkoutPage" || id === "successPage"); /* [CATEGORY-STEP3] (2026-12-10): category menu bar sirf home + cart par — product + checkout par #catNav chhupa dein. Har view change yahin se guzarta hai (in-app, back/forward, direct load, refresh), is liye ek hi jagah kaafi hai. */ document.body.classList.toggle("no-catnav", id === "productPage" || id === "checkoutPage");
  if (id !== "homeView") window.scrollTo({ top: 0 });
  if (typeof updatePdpSticky === "function") updatePdpSticky();
  if (typeof updateBackTop === "function") updateBackTop();
  if (typeof updateCartFloat === "function") updateCartFloat();
  if (PAGE_TRACK[id]) trackPage(PAGE_TRACK[id]);
  metaPageView(); /* V5 Phase 5: Meta PageView (har view par). */
}
/* [PILL-HIGHLIGHT-FIX] (2026-12-12): homepage par wapas aane par category
   pill "All" par reset ho. Category page activeCat ko category par set
   kar deta hai; back chain (category -> product -> back -> back) se
   homepage aane par purani category highlighted reh jati thi, halanke
   grid/title "All" thay. Sirf tab reset karein jab activeCat asal
   category ho — homepage ke apne filter (budget / New Arrivals,
   activeCat "All") ko bilkul na chheerein, taa ke back par wahi filter
   aur scroll restore bacha rahe. showPage("homeView") ke BAAD chalta
   hai: renderCats ka setupCatRail width measure karta hai, hidden
   homepage par render karne se slider ke duplicate tiles ur jate. */
function resetHomeCatPill(){
  if (activeCat === "All") return;
  activeCat = "All"; maxPrice = null; gridShown = GRID_PAGE;
  renderCats(); renderGrid();
}
function showHome(){ showPage("homeView"); resetHomeCatPill(); window.scrollTo({ top: 0 }); updateLuxNav(); pdpCleanHash(); resetStoreTitle(); }

/* [BACKFLOW-STEP1] (2026-12-10): back-navigation helpers — home scroll save/restore + cart/checkout history entries. showHome() waisa hi hai jaisa tha (in-app buttons ke liye top par); back button ke liye showHomeRestore() hai. */
var __homeScrollY = 0;
function __saveHomeScroll(){
  try {
    __homeScrollY = window.scrollY || 0;
    var st = null; try { st = history.state; } catch (e) {}
    /* Sirf home entry par replaceState — product/cart/checkout entry ki state kabhi na bigaadein (direct-load product par state {pdp} hoti hai). */
    if (!st || st.view === "home" || st.pdpHome) history.replaceState({ view: "home", scroll: __homeScrollY }, "", location.pathname + location.search);
  } catch (e) {}
}
function showHomeRestore(){
  /* [LANDING-BACK] Back se home restore landing par kabhi nahi. */
  if (typeof LANDING_PAGE !== "undefined" && LANDING_PAGE && LANDING_PRODUCT){ landingBackTrap(); openProduct(LANDING_PRODUCT.id, false); return; }
  resetStoreTitle();
  var y = 0;
  try { var st = history.state; if (st && typeof st.scroll === "number" && isFinite(st.scroll)) y = Math.max(0, st.scroll); } catch (e) {}
  showPage("homeView");
  resetHomeCatPill();
  window.scrollTo({ top: y });
  updateLuxNav();
  /* Ek rAF baad dobara lagayein — render/layout shift ho to position na bigde. */
  try { requestAnimationFrame(function(){ try { var hv = document.getElementById("homeView"); if (hv && !hv.hidden) window.scrollTo({ top: y }); } catch (e2) {} }); } catch (e3) {}
  /* URL abhi bhi kisi slug par ho (unknown-slug fallback) to home URL par le aao. Normal back case mein URL pehle se "/" hai — replaceState nahi chalta aur scroll state bachta hai. */
  try { if (snRouteParts().length) pdpCleanHash(); } catch (e4) {}
}
function __pushViewState(st, url){
  /* [STEP4] Cart/checkout ko asal URL (/cart, /checkout): pehle URL wahi
     rehta tha, refresh par policy/blog direct-load history.state mita kar
     wohi purana page khol deta tha. Ab refresh par server bhi wohi page
     bhejta hai aur client pathname se pehchan leta hai. */
  try { history.pushState(st, "", url || (location.pathname + location.search)); } catch (e) {}
}
function snCartCheckoutPath(){ try { var parts = snRouteParts(); if (parts.length === 1 && (parts[0] === "cart" || parts[0] === "checkout")) return parts[0]; } catch(e){} return null; }
function openCartPage(){
  renderCart();
  var fromPdp = null;
  try { var pp = document.getElementById("productPage"); if (pp && !pp.hidden && typeof pdpId === "number") fromPdp = pdpId; } catch (e) {}
  __saveHomeScroll();
  __pushViewState({ view: "cart", pdp: fromPdp }, snUrl("/cart"));
  showPage("cartPage");
}

/* ---------- Product page ---------- */
function dateText(days){
  const d = new Date(); d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-PK", { weekday: "short", day: "numeric", month: "short" });
}
function openProduct(id, push){
  const p = findP(id); if (!p) return;
  if (!LANDING_PAGE && typeof showFloatVideo === "function") showFloatVideo(p); if (LANDING_PAGE && typeof hideFloatVideo === "function") hideFloatVideo();
  pdpId = id; pdpQty = 1;
  if (LANDING_PAGE){ document.title = p.name + " | " + (SETTINGS.store_name || "Store"); var _nr = document.querySelector('meta[name="robots"]'); if (!_nr){ _nr = document.createElement("meta"); _nr.name = "robots"; document.head.appendChild(_nr); } _nr.content = "noindex,nofollow"; } else applyProductSeo(p); /* [PRODUCT-SEO] title + meta + og + JSON-LD */

  $("#pdpImg").src = imgSrc(p.img || ""); $("#pdpImg").alt = productAlt(p);
   /* [PDP-REDESIGN] (2026-12-08): PDP gallery — dots + finger swipe + auto-slide (card-gallery V3.6 pattern). Thumbnail strip hata di — user: dots hone chahiye, thumbnail nahi. */
   const galImgs = [String(p.img || "").trim(), ...galleryOf(p)].filter(Boolean);
   pdpGalImgs = galImgs; pdpGalIdx = 0;
   const dotsBox = $("#pdpDots");
   if (dotsBox){ dotsBox.querySelectorAll("[data-pdp-dot]").forEach(x => x.remove()); galImgs.forEach((u, i) => { const b = document.createElement("button"); b.type = "button"; b.dataset.pdpDot = String(i); b.className = i === 0 ? "on" : ""; b.setAttribute("aria-label", "Image " + (i + 1)); b.onclick = () => { pdpGalShow(i); pdpGalStart(); }; dotsBox.appendChild(b); }); dotsBox.hidden = galImgs.length < 2; }
   pdpGalShow(0); pdpGalStart();
  $("#pdpCrumbCat").textContent = p.cat;
  $("#pdpCrumbName").textContent = p.name;
  $("#pdpTitle").textContent = p.name;
  $("#pdpRating").innerHTML = `${stars(ratingOf(p))} <small>${ratingOf(p).toFixed(1)} (${reviewsOf(p)}+ Reviews)</small>`;
  const pct = effectivePct(p);
  const save = Number(p.old) > Number(p.price) ? Number(p.old) - Number(p.price) : 0;
  let pill = "";
  if (save) pill = `<span class="save-pill">Save ${fmt(save)}${pct ? ` (-${pct}%)` : ""}</span>`;
  else if (pct) pill = `<span class="save-pill">-${pct}% OFF</span>`;
  const isOut = p.stock === "out";
  $("#pdpPrice").innerHTML = `<strong>${fmt(p.price)}</strong>${save ? `<del>${fmt(p.old)}</del>` : ""}${pill}${isOut ? `<span class="save-pill oos-pill">OUT OF STOCK</span>` : ""}`;
   /* [PDP-REDESIGN] (2026-12-08): image corner badges — BEST SELLER jab product featured ho (admin ka "Featured (Best Sellers mein pehle)" flag); % OFF jab effectivePct > 0. */
   const _bsBadge = $("#pdpBadgeBest"); if (_bsBadge) _bsBadge.hidden = !p.featured;
   const _offBadge = $("#pdpBadgeOff"); if (_offBadge){ if (pct > 0){ _offBadge.textContent = "-" + pct + "%"; _offBadge.hidden = false; } else _offBadge.hidden = true; }
  const pdpAddBtn = $("#pdpAdd"), pdpOrderBtn = $("#pdpOrder");
  pdpAddBtn.disabled = isOut; pdpAddBtn.textContent = isOut ? "OUT OF STOCK" : (LANDING_PAGE ? "WhatsApp" : "ADD TO CART"); pdpAddBtn.classList.toggle("landing-wa-btn", !!LANDING_PAGE);
  pdpOrderBtn.disabled = isOut; pdpOrderBtn.innerHTML = isOut ? "OUT OF STOCK" : `${icon("lock", "ic-inline")} ORDER NOW`;
  /* [LIVE-COUNTER] (2026-12-08): live counters + stock line — admin-controlled (SETTINGS.live_*). */
   var _lc = liveCfg();
  var _ll = $("#pdpLiveLine"), _sl = $("#pdpStockLine");
   if (!_lc.show){
        if (_ll) _ll.hidden = true;
      if (_sl) _sl.hidden = true;
   } else {
        if (_ll) _ll.hidden = false;
      liveSold = liveSeeded(p.id, _lc.soldMin, _lc.soldMax, 0);
      liveVisiting = liveSeeded(p.id, _lc.viewMin, _lc.viewMax, 101);
    countUpNum($("#pdpSold"), liveSold);
    countUpNum($("#pdpVisiting"), liveVisiting);
      /* Stock line: per-product items_left (products.options.items_left, 1-100) likha ho to wahi dikhega; warna seeded display number [1, stockLimit] (sold/viewing jaisa). Product model mein asli stock quantity nahi hai (p.stock sirf "in"/"out" hai) — sirf in-stock products par. */
      if (_sl){
           if (_lc.stockShow && p.stock !== "out"){
        var _leftEl = $("#pdpStockLeft");
              if (_leftEl) _leftEl.textContent = (p.options && typeof p.options.items_left === "number" && isFinite(p.options.items_left) && p.options.items_left > 0) ? Math.max(1, Math.min(100, Math.floor(p.options.items_left))) : 10; /* [STEP4-STOCK] stock na likha ho to display + limit dono 10. */
              _sl.hidden = false;
           } else {
                _sl.hidden = true;
           }
      }
   }
  $("#pdpFee").innerHTML = ""; $("#pdpFee").hidden = true; { const rEl=$("#pdpRating"); if(rEl && !feeOf(p)) rEl.innerHTML += ' <span class="pdp-free-del">🚚 FREE Delivery</span>'; }
  /* Stock indicator (products.stock field se). */
  const stockEl = $("#pdpStock");
  if (stockEl){
    stockEl.className = "pdp-stock " + (isOut ? "out" : "in");
    stockEl.innerHTML = `<span class="stock-dot"></span> ${isOut ? "Out of Stock" : "In Stock"}`;
  }
  /* [STEP3-SHARE] Share link hamesha IS product ka canonical link:
     origin + base + /<product-slug>. Pehle location.pathname liya jata
     tha — category se product khola ho to pathname category wala rehta
     tha, share par category link + ?store=shopnest jata tha. Ab product
     slug se banta hai, mojooda page jo bhi ho. ?store= sirf tab jab
     platform host (staging/localhost) par default se alag store ho —
     wahan baghair param ke ghalat store khulega; custom domain
     (tapkart.store) par saaf link, koi param nahi. */
  const shareNeedsStore = PLATFORM_HOSTS.includes((location.hostname || "").toLowerCase()) && STORE_SLUG && STORE_SLUG !== "shopnest";
  const shareUrl = location.origin + SN_BASE + "/" + productSlug(p) + (shareNeedsStore ? "?store=" + encodeURIComponent(STORE_SLUG) : "");
  const shareText = `${p.name} — ${fmt(p.price)} | ${SETTINGS.store_name}`;
  const waShare = $("#shareWa"); if (waShare) waShare.href = "https://wa.me/?text=" + encodeURIComponent(shareText + " " + shareUrl);
  const fbShare = $("#shareFb"); if (fbShare) fbShare.href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(shareUrl);
  const copyBtn = $("#shareCopy");
  if (copyBtn) copyBtn.onclick = async () => {
    try { await navigator.clipboard.writeText(shareUrl); toast("Product link copy ho gaya"); }
    catch (e) { toast(shareUrl); }
  };
  /* product_fields: values sirf product.custom?.[id] se — na hon to khamoshi se skip. */
  renderPdpCustomFields(p); /* V3.9: sizes/colors (products.options) + PDP texts (settings.pdpText). */ renderPdpOptions(p); /* V3.10: Recently Viewed (Luxury PDP). */ recordRecent(p.id); renderRecent(p.id); const pdpT = (SETTINGS && SETTINGS.pdpText) || {}; if (String(pdpT.delivery || "").trim()){ const dEl = document.querySelector("#pdpFee .pdp-fee-days"); if (dEl) dEl.textContent = "• " + String(pdpT.delivery).trim();} const pdDet = document.querySelector(".pdp-details .section-title"); if (pdDet && String(pdpT.details || "").trim()) pdDet.textContent = String(pdpT.details).trim(); const pdRel = document.querySelector(".related .section-title"); if (pdRel && String(pdpT.related || "").trim()) pdRel.textContent = String(pdpT.related).trim(); /* V3.11: Luxury PDP defaults (admin ka custom pdpText ho to wahi). */ if (isLuxury()){ if (!String(pdpT.delivery || "").trim()){ const dEl = document.querySelector("#pdpFee .pdp-fee-days"); if (dEl) dEl.textContent = "• Local 5–7 working days • International 10–14 days";} if (!String(pdpT.related || "").trim() && pdRel) pdRel.textContent = "Most In Demand";}
  /* Mobile sticky buy bar ki values. */
  const stPrice = $("#pdpStickyPrice"); if (stPrice) stPrice.textContent = fmt(p.price);
  const stName = $("#pdpStickyName"); if (stName) stName.textContent = p.name;
  const stAdd = $("#pdpStickyAdd"), stOrder = $("#pdpStickyOrder");
  if (stAdd){ stAdd.disabled = isOut; stAdd.textContent = LANDING_PAGE ? "WhatsApp" : "ADD TO CART"; stAdd.classList.toggle("landing-wa-btn", !!LANDING_PAGE); }
  if (stOrder){ stOrder.disabled = isOut; stOrder.textContent = LANDING_PAGE ? "ORDER NOW" : "BUY NOW"; }
  pdpQty = 1; syncPdpQty();
  $("#pdpEtaText").textContent = `Get it by ${dateText(3)} – ${dateText(5)}`;
  $("#pdpD1").textContent = dateText(0);
  $("#pdpD2").textContent = dateText(1);
  $("#pdpD3").textContent = `${dateText(3)} – ${dateText(5)}`;
  $("#pdpDesc").innerHTML = descHtml(p.desc) + '<p style="margin-top:12px">' + esc(p.name) + ' online Pakistan mein ' + esc(SETTINGS.store_name || "hamare store") + ' par sirf ' + fmt(p.price) + ' mein | Cash on Delivery available hai, payment parcel milne par karein. ' + (p.cat ? esc(p.cat) + ' category ka ye product quality checked hai aur poore Pakistan mein delivery hoti hai.' : 'Quality checked product, poore Pakistan mein delivery.') + '</p>';
  renderPdpReviews(p); /* [REVIEWS] */
  const related = LANDING_PAGE ? [] : PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  const wrap = $("#relatedWrap");
  wrap.innerHTML = related.map(x => cardHTML(x, { buyOnly: true })).join("");
  bindCards(wrap);
  /* V3.12: Luxury PDP par Disclaimer + delivery lines + badges dikhayein (admin toggle showDisclaimer, default ON). */
  if (isLuxury()){ const showDisc = SETTINGS.showDisclaimer !== false; document.body.classList.toggle("lux-no-disclaimer", !showDisc); ["pdpDisclaimer", "pdpDeliveryLines", "pdpBadges"].forEach(id => { const el = document.getElementById(id); if (el) el.hidden = !showDisc; }); }
  showPage("productPage"); updateLuxNav();
   /* [PDP-ROUTING] (2026-12-08): product kholne par history entry — back button homepage par jaye. Restore (popstate / load) se khole to push=false, dobara entry na bane. */
   if (push !== false) pdpPushState(id);
  metaViewContent(p); /* V5 Phase 5: Meta ViewContent. */
  watchReveals();
  startLiveTicker();
   pdpMegaStart();
}
/* Tapkart Bug 3 fix (2026-12-08): live counters wapas (V3.12 mein delete hue thay — Asim Jofa ke liye hataye gaye thay; Tapkart par user ne wapas mangaye). Sold + viewing now, per-product seeded values, modern animation ke saath. */
function flashNum(el){
  if (!el) return;
  el.classList.remove("tick");
  void el.offsetWidth;
  el.classList.add("tick");
}
function countUpNum(el, target){
  if (!el) return;
  target = Number(target) || 0;
  if (document.body.classList.contains("no-anim") || (typeof REDUCED_MOTION !== "undefined" && REDUCED_MOTION)){ el.textContent = target.toLocaleString("en-PK"); return; }
  var start = null, dur = 700, from = 0;
  function step(ts){
    if (!start) start = ts;
    var k = Math.min(1, (ts - start) / dur);
    var eased = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (target - from) * eased).toLocaleString("en-PK");
    if (k < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
/* [LIVE-COUNTER] (2026-12-08): ticker uses admin config — sold sirf upar jata hai (1..step per tick, soldMax par cap); viewing -step..+step random-walk, [viewMin, viewMax] mein. */
   function startLiveTicker(){
        stopLiveTicker();
      var cfg = liveCfg();
      if (!cfg.show) return;
      liveTimer = setInterval(() => {
    const visEl = $("#pdpVisiting");
    const soldEl = $("#pdpSold");
    if (!visEl || !soldEl || $("#productPage").hidden){ stopLiveTicker(); return; }
      var step = cfg.step;
      var dv = Math.floor(Math.random() * (2 * step + 1)) - step;
      if (dv === 0) dv = Math.random() < 0.5 ? -1 : 1;
      liveVisiting = Math.min(cfg.viewMax, Math.max(cfg.viewMin, liveVisiting + dv));
      visEl.textContent = liveVisiting;
      flashNum(visEl);
      if (Math.random() < 0.25){
           liveSold = Math.min(cfg.soldMax, liveSold + 1 + Math.floor(Math.random() * step));
         soldEl.textContent = liveSold.toLocaleString("en-PK");
         flashNum(soldEl);
      }
   }, cfg.intervalSec * 1000);
}
function stopLiveTicker(){
  if (liveTimer){ clearInterval(liveTimer); liveTimer = null; }
}
/* [PDP-REDESIGN] (2026-12-08): PDP gallery — dots + finger swipe + auto-slide (card-gallery V3.6 pattern, 30px swipe threshold, 4s auto-slide). */
function pdpGalShow(i){
   if (!pdpGalImgs.length) return;
   const n = (i + pdpGalImgs.length) % pdpGalImgs.length;
   pdpGalIdx = n;
   const m = $("#pdpImg"); if (m) m.src = safeUrl(pdpGalImgs[n]);
   const dotsBox = $("#pdpDots");
   if (dotsBox) dotsBox.querySelectorAll("[data-pdp-dot]").forEach((d, j) => d.classList.toggle("on", j === n));
}
function pdpGalStart(){
   pdpGalStop();
   if (pdpGalImgs.length < 2) return;
   pdpGalTimer = setInterval(() => {
      if (document.hidden || SETTINGS.animations === false || REDUCED_MOTION) return;
      if ($("#productPage").hidden){ pdpGalStop(); return; }
      pdpGalShow(pdpGalIdx + 1);
   }, 4000);
}
function pdpGalStop(){ if (pdpGalTimer){ clearInterval(pdpGalTimer); pdpGalTimer = null; } }
/* [MEGA-SALE] (2026-12-10): Mega Sale countdown — target: SETTINGS.mega_sale_end (ISO date, admin Settings se set) ho to wohi; warna aaj raat 23:59:59 (rolling "ends tonight"). Fixed date guzar jaye to bar chhup jata hai; rolling har raat reset hota hai. % OFF / Save badge PDP ke discount rules (effectivePct, 90 cap) se banta hai — koi fake discount nahi. */
function pdpMegaStart(){
   pdpMegaStop();
   const bar = $("#pdpMegaBar"), tEl = $("#pdpMegaTimer");
   if (!bar ||!tEl) return;
   let end = null, fixed = false;
   try { const raw = (typeof SETTINGS!== "undefined" && SETTINGS)? SETTINGS.mega_sale_end: null; const d = raw? new Date(raw): null; if (d && isFinite(d.getTime())){ end = d; fixed = true;}} catch (e) {}
   if (!end){ end = new Date(); end.setHours(23, 59, 59, 999);}
   pdpMegaEnd = end; pdpMegaFixed = fixed;
   bar.hidden = false;
   /* [MEGA-SALE] (2026-12-10): Zeebay-style % OFF / Save badge — PDP ke discount rules se (effectivePct, 90 cap; Save = old - price). Koi discount na ho to badge chhupa rehta hai. */
   var _off = $("#pdpMegaOff"), _offPct = $("#pdpMegaOffPct"), _offSave = $("#pdpMegaOffSave");
   if (_off){
      var _mp = null;
      try { _mp = (typeof pdpId !== "undefined" && pdpId != null) ? findP(pdpId) : null; } catch (e) {}
      var _pct = _mp ? effectivePct(_mp) : 0;
      var _save = (_mp && Number(_mp.old) > Number(_mp.price)) ? (Number(_mp.old) - Number(_mp.price)) : 0;
      if (_pct > 0){
         if (_offPct) _offPct.textContent = _pct + "% OFF";
         if (_offSave){ if (_save > 0){ _offSave.textContent = "Save " + fmt(_save); _offSave.hidden = false; } else { _offSave.hidden = true; } }
         _off.hidden = false;
      } else {
         _off.hidden = true;
      }
   }
   const tick = () => {
      if ($("#productPage").hidden){ pdpMegaStop(); return;}
      let ms = pdpMegaEnd.getTime() - Date.now();
      if (ms <= 0){
         if (pdpMegaFixed){ bar.hidden = true; pdpMegaStop(); return;}
         const nx = new Date(); nx.setHours(23, 59, 59, 999); pdpMegaEnd = nx; ms = pdpMegaEnd.getTime() - Date.now();
      }
      const s = Math.floor(ms / 1000);
      const hh = String(Math.floor(s / 3600)).padStart(2, "0");
      const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
      const ss = String(s % 60).padStart(2, "0");
      tEl.textContent = hh + ":" + mm + ":" + ss;
   };
   tick();
   if (!bar.hidden) pdpMegaTimer = setInterval(tick, 1000);
}
function pdpMegaStop(){ if (pdpMegaTimer){ clearInterval(pdpMegaTimer); pdpMegaTimer = null;}}

/* product_fields (admin-defined) — product record mein `custom` object ho to
   usi se values; storage na ho to section chhupa rehta hai (koi error nahi). */
function renderPdpCustomFields(p){
  const box = $("#pdpCustomFields");
  if (!box) return;
  const fields = Array.isArray(SETTINGS.product_fields) ? SETTINGS.product_fields : [];
  const custom = p && p.custom && typeof p.custom === "object" ? p.custom : {};
  const rows = fields.map(f => {
    const v = custom[f.id];
    if (v === undefined || v === null || String(v).trim() === "") return "";
    return `<div class="pdp-field-row"><span>${esc(f.label)}</span><strong>${esc(String(v))}</strong></div>`;
  }).join("");
  box.innerHTML = rows;
  box.hidden = !rows;
}
/* ---------- PDP image zoom (desktop hover) + lightbox ---------- */
(function initPdpZoom(){
  const wrap = document.querySelector(".pdp-imgwrap");
  const img = $("#pdpImg");
  if (!wrap || !img) return;
  wrap.addEventListener("mousemove", e => {
    if (!window.matchMedia || !window.matchMedia("(hover: hover)").matches) return;
    const r = wrap.getBoundingClientRect();
    img.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + "% " + ((e.clientY - r.top) / r.height * 100) + "%";
    img.classList.add("zooming");
  });
  wrap.addEventListener("mouseleave", () => img.classList.remove("zooming"));
   /* [PDP-REDESIGN] (2026-12-08): PDP image finger swipe — card-gallery jaisa 30px threshold; swipe ke baad auto-slide dobara chalu; swipe ke foran baad click (lightbox) ignore hota hai. */
   let pdpSwipedAt = 0;
   let pdpSwipeX = null;
   wrap.addEventListener("touchstart", e => { pdpSwipeX = e.touches[0].clientX;}, { passive: true});
   wrap.addEventListener("touchend", e => {
      if (pdpSwipeX === null) return;
      const dx = e.changedTouches[0].clientX - pdpSwipeX;
      if (Math.abs(dx) > 30){ pdpSwipedAt = Date.now(); pdpGalShow(pdpGalIdx + (dx < 0? 1: -1)); pdpGalStart();}
      pdpSwipeX = null;
   }, { passive: true});
   
  const openLb = () => {
    const lb = $("#pdpLightbox"), li = $("#pdpLightboxImg");
    if (!lb || !li || !img.src) return;
     if (Date.now() - pdpSwipedAt < 350) return;
    li.src = img.src; li.alt = img.alt || "";
    lb.hidden = false;
  };
  img.addEventListener("click", openLb);
  /* Dots/swipe sirf main image badalte hain (openProduct mein bandha hai); lightbox sirf main image (#pdpImg) ke click par khulta hai — swipe ke foran baad click ignore hota hai. */
  const closeLb = () => { const lb = $("#pdpLightbox"); if (lb) lb.hidden = true; };
  const lbEl = $("#pdpLightbox");
  if (lbEl) lbEl.addEventListener("click", closeLb);
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeLb(); });
})();
/* ---------- PDP sticky buy bar (mobile) ---------- */
$("#pdpStickyAdd").onclick = () => { if (LANDING_PAGE){ openLandingWhatsApp(); return; } if (pdpId !== null) addToCart(pdpId, pdpQty, pdpVariant); };
$("#pdpStickyOrder").onclick = () => { if (pdpId !== null) buyNow(pdpId, pdpQty, pdpVariant); };
function updatePdpSticky(){
  const bar = $("#pdpSticky");
  if (!bar) return;
  const show = !$("#productPage").hidden && window.scrollY > 560;
  bar.classList.toggle("show", show);
  /* [WA-STICKY-FIX] (2026-12-13): sticky bar aaye to WhatsApp float oopar
     uth jaye — warna wo BUY NOW button ke oopar aa kar click rok deta tha. */
  document.body.classList.toggle("pdp-sticky-on", show);
  /* V3.3: buy bar aate hi dikhta hua popup hata do (timers chalte rehte hain,
     agli cycle waise hi aayegi) — popup kabhi buy buttons par nahi chadhega. */
  if (show && typeof spEl !== "undefined" && spEl) spEl.classList.remove("show");
}
window.addEventListener("scroll", updatePdpSticky, { passive: true });

$("#crumbHome").onclick = pdpBackToShop;
$("#pdpCrumbCat").onclick = () => { const p = findP(pdpId); if (p) setFilter({ cat: p.cat, maxPrice: null }); };
/* [STEP4-STOCK] Quantity rok: product par items_left likha ho to limit wahi,
   na likha ho to limit 10. Display wala "Only X left" bhi yahi number hai
   (client + server dono), taake dikhai dene wala stock aur rok takrayein nahi.
   Rok har jagah hai: PDP plus, Add to Cart (cart mein pehle se mojood mila kar,
   saaray variants mila kar), cart plus, Order Now, purani over-limit cart/checkout. */
function stockLimitFor(p){
  if (!p) return 10;
  if (p.stock === "out") return 0;
  var v = p.options && p.options.items_left;
  return (typeof v === "number" && isFinite(v) && v > 0) ? Math.max(1, Math.min(100, Math.floor(v))) : 10;
}
function cartQtyForProduct(id, exceptKey){
  return Object.entries(cart).reduce(function(a, en){
    if (exceptKey !== undefined && en[0] === exceptKey) return a;
    return parseCartKey(en[0]).id === Number(id) ? a + (Number(en[1]) || 0) : a;
  }, 0);
}
function stockLimitMessage(p, limit){
  toast("Sirf " + limit + " hi available hain \u2014 is se zyada order nahi ho sakta.");
}
function clampCartToStock(){
  var seen = {}, changed = false;
  Object.keys(cart).forEach(function(k){
    var id = parseCartKey(k).id, p = findP(id);
    if (!p) return;
    var limit = stockLimitFor(p);
    var allowed = Math.max(0, limit - (seen[id] || 0));
    var q = Number(cart[k]) || 0;
    if (q > allowed){
      changed = true;
      if (allowed <= 0) delete cart[k]; else cart[k] = allowed;
      seen[id] = (seen[id] || 0) + allowed;
      stockLimitMessage(p, limit);
    } else seen[id] = (seen[id] || 0) + q;
  });
  if (changed) saveCart();
  return changed;
}
function clampEntriesToStock(entries){
  var seen = {}, out = [];
  (entries || []).forEach(function(en){
    var k = en[0], id = parseCartKey(k).id, p = findP(id);
    var qty = Math.max(0, Math.floor(Number(en[1]) || 0));
    if (p){
      var limit = stockLimitFor(p);
      var allowed = Math.max(0, limit - (seen[id] || 0));
      if (qty > allowed){ qty = allowed; stockLimitMessage(p, limit); }
      seen[id] = (seen[id] || 0) + qty;
    }
    if (qty > 0) out.push([k, qty]);
  });
  return out;
}
/* [/STEP4-STOCK] */
/* F-4 + STEP4: PDP qty stock limit tak (cart mein pehle se mojood mila kar).
   Plus limit par disable nahi hota — dabane par saaf message aata hai. */
function pdpQtyCap(){
  const p = pdpId !== null ? findP(pdpId) : null;
  if (!p) return 10;
  return Math.max(1, stockLimitFor(p) - cartQtyForProduct(p.id));
}
function syncPdpQty(){
  pdpQty = Math.max(1, Math.min(pdpQtyCap(), Number(pdpQty) || 1));
  $("#pdpQty").textContent = pdpQty;
  const _mn = $("#pdpMinus"), _pl = $("#pdpPlus");
  if (_mn) _mn.disabled = pdpQty <= 1;
  if (_pl) _pl.disabled = false;
}
$("#pdpMinus").onclick = () => { pdpQty--; syncPdpQty(); };
$("#pdpPlus").onclick = () => {
  if (pdpQty >= pdpQtyCap()){
    const p = pdpId !== null ? findP(pdpId) : null;
    if (p) stockLimitMessage(p, stockLimitFor(p));
    syncPdpQty(); return;
  }
  pdpQty++; syncPdpQty();
};
$("#pdpAdd").onclick = () => { if (LANDING_PAGE){ openLandingWhatsApp(); return; } if (pdpId !== null) addToCart(pdpId, pdpQty, pdpVariant); };
$("#pdpOrder").onclick = () => { if (pdpId !== null) buyNow(pdpId, pdpQty, pdpVariant); };

/* ---------- V3.9: per-product sizes/colors (products.options) ---------- options = { sizes: ["S","M","L","XL"], colors: [{name, hex}] }. Cart keys variant-aware hain: "id" (purani cart, bina variant) ya "id|size|color" — purani cart entries bina toote chalti rehti hain. */ let pdpVariant = { size: null, color: null }; const COLOR_NAME_HEX = {"red":"#DC2626","blue":"#2563EB","green":"#16A34A","black":"#111111","white":"#F5F5F5","yellow":"#EAB308","pink":"#EC4899","purple":"#9333EA","orange":"#EA580C","brown":"#92400E","grey":"#6B7280","gray":"#6B7280","beige":"#D6CDBF","maroon":"#7F1D1D","navy":"#1E3A8A","teal":"#0D9488","gold":"#D4A017","silver":"#C0C0C0","lavender":"#E6E6FA","mustard":"#D9A404","olive":"#808000","cream":"#FFFDD0","sky blue":"#38BDF8","coral":"#FF7F50"}; function productOptions(p){ const o = (p && p.options && typeof p.options === "object") ? p.options : {}; const sizes = Array.isArray(o.sizes) ? o.sizes.map(s => String(s).trim()).filter(Boolean).slice(0, 12) : []; const colors = Array.isArray(o.colors) ? o.colors.map(c => (typeof c === "string" ? { name: c.trim(), hex: COLOR_NAME_HEX[c.trim().toLowerCase()] || "#8A8A8A" } : c)).filter(c => c && typeof c === "object" && String(c.name || "").trim()).map(c => ({ name: String(c.name).trim(), hex: /^#[0-9a-fA-F]{6}$/.test(String(c.hex || "")) ? String(c.hex) : (COLOR_NAME_HEX[String(c.name).trim().toLowerCase()] || "#8A8A8A") })).slice(0, 12) : []; return { sizes, colors }; } function cartKey(id, v){ const s = (v && v.size) ? String(v.size) : ""; const c = (v && v.color) ? String(v.color) : ""; return (s || c) ? (id + "|" + s + "|" + c) : String(id); } function parseCartKey(k){ const parts = String(k).split("|"); return { id: +parts[0], size: parts[1] || null, color: parts[2] || null }; } function variantText(v){ const parts = []; if (v && v.size) parts.push("Size: " + v.size); if (v && v.color) parts.push(v.color); return parts.join(" • "); } function renderPdpOptions(p){ let box = document.getElementById("pdpOptions"); if (!box){ box = document.createElement("div"); box.id = "pdpOptions"; const qtyRow = document.querySelector(".pdp-info .qty-row"); if (qtyRow && qtyRow.parentNode) qtyRow.parentNode.insertBefore(box, qtyRow); else return; } const { sizes, colors } = productOptions(p); const showSizes = SETTINGS.showSizes !== false && sizes.length > 0; const showColors = SETTINGS.showColors !== false && colors.length > 0; pdpVariant = { size: showSizes ? sizes[0] : null, color: showColors ? colors[0].name : null }; let h = ""; if (showSizes) h += `<div class="opt-block"><span class="opt-label">Size: <strong>${esc(pdpVariant.size)}</strong></span><div class="size-pills">${sizes.map(s => `<button type="button" class="size-pill${s === pdpVariant.size ? " on" : ""}" data-size="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>`; if (showColors) h += `<div class="opt-block"><span class="opt-label">Color: <strong>${esc(pdpVariant.color)}</strong></span><div class="color-swatches">${colors.map(c => `<button type="button" class="color-swatch${c.name === pdpVariant.color ? " on" : ""}" data-color="${esc(c.name)}" style="background:${c.hex}" title="${esc(c.name)}" aria-label="${esc(c.name)}"></button>`).join("")}</div></div>`; box.innerHTML = h; box.hidden = !h; box.querySelectorAll("[data-size]").forEach(b => b.onclick = () => { pdpVariant.size = b.dataset.size; b.closest(".opt-block").querySelectorAll("[data-size]").forEach(x => x.classList.toggle("on", x === b)); b.closest(".opt-block").querySelector(".opt-label strong").textContent = b.dataset.size; }); box.querySelectorAll("[data-color]").forEach(b => b.onclick = () => { pdpVariant.color = b.dataset.color; b.closest(".opt-block").querySelectorAll("[data-color]").forEach(x => x.classList.toggle("on", x === b)); b.closest(".opt-block").querySelector(".opt-label strong").textContent = b.dataset.color; }); } /* ---------- Cart ---------- */
function saveCart(){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
/* F-1: cart entry tab "resolvable" hai jab us ka product maujood aur active ho.
   get_public_storefront sirf active products deta hai, is liye missing =
   deleted ya deactivated (ghost). */
function isResolvableKey(k){ const p = findP(parseCartKey(k).id); return !!p && p.active !== false; }
/* F-1: cartCount SIRF resolvable entries ginta hai — ghost lines badge aur
   checkout button ko kabhi enable nahi karti. */
function cartCount(){ return cartEntries().filter(([k]) => isResolvableKey(k)).reduce((a,[,q]) => a + Number(q || 0), 0); }
function cartEntries(){ return Object.entries(cart).map(([k,q]) => [k, Number(q)]).filter(([,q]) => q > 0); }
/* F-1 ghost-cart prune: unresolvable lines cart se hata dein; kuch hata ho to
   toast dikhayein. Hataayi gayi lines ki tadad lotata hai. */
function pruneCart(){
  let removed = 0;
  Object.keys(cart).forEach(k => { if (!isResolvableKey(k)){ delete cart[k]; removed++; } });
  if (removed > 0){ saveCart(); renderCart(); toast("Kuch products ab available nahi hain, cart se hata diye gaye"); }
  return removed;
}
function cartSubtotal(){ return cartEntries().reduce((sum,[k,q]) => { const p = findP(parseCartKey(k).id); return p ? sum + Number(p.price) * q : sum; }, 0); }
function addToCart(id, qty, variant){
  const p = findP(id); if (!p) return 0;
  const limit = stockLimitFor(p);
  const wanted = Math.max(0, Math.floor(Number(qty) || 0));
  const actual = Math.min(wanted, Math.max(0, limit - cartQtyForProduct(id)));
  if (actual <= 0){ stockLimitMessage(p, limit); return 0; }
  const k = cartKey(id, variant); cart[k] = (Number(cart[k]) || 0) + actual;
  saveCart(); renderCart();
  if (actual < wanted) stockLimitMessage(p, limit); else toast(`Added: ${p.name}`);
  metaAddToCart(id, actual); /* V5 Phase 5: Meta AddToCart (asal added qty). */
  /* V3.2 cart bump: icon ek dafa uchhalta hai, animationend par class hat
     jati hai taa ke agla add dobara bump kare. */
  const cb = document.getElementById("cartBtn");
  if (cb){
    cb.classList.remove("bump");
    void cb.offsetWidth;
    cb.classList.add("bump");
    cb.addEventListener("animationend", function h(){ cb.classList.remove("bump"); cb.removeEventListener("animationend", h); });
  }
  return actual;
}
function setQty(key, q){
  if (q <= 0){ delete cart[key]; saveCart(); renderCart(); return; }
  const p = findP(parseCartKey(key).id);
  if (p){
    const limit = stockLimitFor(p);
    const max = Math.max(0, limit - cartQtyForProduct(p.id, key));
    if (q > max){
      if (max <= 0) delete cart[key]; else cart[key] = max;
      saveCart(); renderCart(); stockLimitMessage(p, limit); return;
    }
    cart[key] = q;
  } else cart[key] = Math.min(99, q);
  saveCart(); renderCart();
}
function updateCartFloat(n){ var b=document.getElementById("cartFloat"); if(!b) return; if(n===undefined) n=cartCount(); var hide=["cartPage","checkoutPage","successPage"].some(function(id){ var el=document.getElementById(id); return el && !el.hidden; }); b.hidden = !(n>0) || hide; b.innerHTML = "Cart ("+n+") &bull; Checkout &rarr;"; b.onclick = function(){ openCartPage(); }; }
function renderCart(){
  clampCartToStock(); /* [STEP4-STOCK] purani cart limit se zyada ho to yahin ruk jaye. */
  const n = cartCount();
  $("#cartCount").textContent = n;
  updateCartFloat(n);
  const entries = cartEntries();
  $("#cartEmptyMsg").hidden = entries.length !== 0;
  $("#cartRows").innerHTML = entries.map(([k,q]) => { const { id, size, color } = parseCartKey(k); const p = findP(id);
    /* F-1 safety net: agar koi stale line phir bhi render ho to usay Remove
       button ke saath dikhayein (checkout is par kabhi block nahi hota). */
    if (!p || p.active === false) return `<div class="cart-row"><div><h3>Product ab available nahi hai</h3><p>Ye product store se hata diya gaya hai.</p><div class="cart-controls"><button class="remove-link" type="button" data-crem="${esc(k)}">Remove</button></div></div></div>`;
    const vt = variantText({ size, color });
    return `<div class="cart-row">
      <img src="${imgSrc(p.img || "")}" alt="${esc(productAlt(p))}" loading="lazy" width="800" height="800">
      <div><h3>${esc(p.name)}</h3><p>${fmt(p.price)} each • ${delivText(p)}</p>${vt ? `<p class="cart-variant">${esc(vt)}</p>` : ""}
        <div class="cart-controls"><button class="qty-btn" type="button" data-cdec="${esc(k)}">−</button><strong>${q}</strong><button class="qty-btn" type="button" data-cinc="${esc(k)}">+</button><button class="remove-link" type="button" data-crem="${esc(k)}">Remove</button></div>
      </div><strong class="line-total">${fmt(Number(p.price) * q)}</strong>
    </div>`;
  }).join("");
  $$("[data-cinc]").forEach(b => b.onclick = () => setQty(b.dataset.cinc, Number(cart[b.dataset.cinc]) + 1));
  $$("[data-cdec]").forEach(b => b.onclick = () => setQty(b.dataset.cdec, Number(cart[b.dataset.cdec]) - 1));
  $$("[data-crem]").forEach(b => b.onclick = () => setQty(b.dataset.crem, 0));
  const sub = cartSubtotal();
  const fee = deliveryTotal(entries);
  $("#cpSubtotal").textContent = fmt(sub);
  $("#cpDelivery").textContent = n === 0 ? "—" : (fee === 0 ? "FREE" : fmt(fee));
  { const note = document.getElementById("cpSummaryNote"); if (note) note.textContent = (n > 0 ? fee === 0 : isFreeDeliveryStore()) ? "FREE Delivery hai — delivery charges nahi hain." : "Delivery charges upar total mein shamil hain."; } /* [STEP5-DELIVERY] */
  $("#cpTotal").textContent = fmt(sub + fee);
  try { localStorage.setItem("sn_totals_" + (STORE_SLUG || "default"), JSON.stringify({ n: n, sub: sub, fee: fee, total: sub + fee, ts: Date.now() })); } catch (e) {} /* [STEP5] refresh par Rs.0 jhalak nahi: early script ye total pehli paint par lagata hai */
  $("#cpCheckoutBtn").disabled = !n; updateLuxNav();
}
$("#cartBtn").onclick = () => { openCartPage(); };
$("#backFromCart").onclick = showHome;
$("#cpCheckoutBtn").onclick = () => {
  if (!cartCount()) return;
  checkoutState = { source: "cart", entries: cartEntries() };
  showCheckoutPage();
};

/* ---------- Checkout page ---------- */
function checkoutTotals(){
  const entries = checkoutState ? checkoutState.entries : [];
  const sub = entries.reduce((sum,[k,q]) => { const p = findP(parseCartKey(k).id); return p ? sum + Number(p.price) * q : sum; }, 0);
  const fee = deliveryTotal(entries);
  /* Coupon discount sirf products subtotal par — delivery par nahi. */
  const discount = appliedCoupon ? Math.round(sub * Math.min(90, Math.max(0, appliedCoupon.pct)) / 100) : 0;
  return { sub, fee, discount, total: sub + fee - discount };
}
function renderCheckoutSummary(){
  const entries = checkoutState ? checkoutState.entries : [];
  $("#coItems").innerHTML = entries.map(([k,q]) => { const { id, size, color } = parseCartKey(k); const p = findP(id); if (!p) return ""; const vt = variantText({ size, color });
    return `<div class="co-item"><img src="${imgSrc(p.img || "")}" alt="${esc(productAlt(p))}" loading="lazy" width="200" height="200"><div class="co-item-info"><h4>${esc(p.name)}</h4><p>${fmt(p.price)} × ${q} • ${delivText(p)}</p>${vt ? `<p class="cart-variant">${esc(vt)}</p>` : ""}</div><strong>${fmt(Number(p.price) * q)}</strong></div>`;
  }).join("");
  const { sub, fee, discount, total } = checkoutTotals();
  $("#coSubtotal").textContent = fmt(sub);
  $("#coDelivery").textContent = fee === 0 ? "FREE" : fmt(fee);
  const dRow = $("#coDiscountRow");
  if (dRow){
    dRow.hidden = !(appliedCoupon && discount > 0);
    if (appliedCoupon) $("#coCouponCode").textContent = appliedCoupon.code;
    $("#coDiscount").textContent = "−" + fmt(discount);
  }
  $("#coTotal").textContent = fmt(total);
  try { var _n = entries.reduce(function(a, e){ return a + Number(e[1] || 0); }, 0); localStorage.setItem("sn_totals_" + (STORE_SLUG || "default"), JSON.stringify({ n: _n, sub: sub, fee: fee, total: total, ts: Date.now() })); } catch (e) {} /* [STEP5] */
  $("#checkoutError").textContent = "";
  const _rb1 = $("#idemRetryBtn"); if (_rb1) _rb1.hidden = true;
}
/* ---------- Coupon (checkout) ---------- */
function renderCouponUI(){
  const applied = $("#couponApplied");
  if (!applied) return;
  applied.hidden = !appliedCoupon;
  if (appliedCoupon) $("#couponAppliedText").textContent = `${appliedCoupon.code} — ${appliedCoupon.pct}% OFF laga diya gaya hai`;
  $("#couponInput").disabled = !!appliedCoupon;
  $("#couponApplyBtn").disabled = !!appliedCoupon;
}
async function applyCoupon(){
  const msg = $("#couponMsg");
  const code = $("#couponInput").value.trim().toUpperCase();
  msg.className = "coupon-msg"; msg.textContent = "";
  if (!code){ msg.textContent = "Pehle coupon code likhein."; msg.classList.add("err"); return; }
  const btn = $("#couponApplyBtn");
  btn.disabled = true; btn.textContent = "Check ho raha hai…";
  try {
    /* check_coupon RPC — codes ki list public nahi hoti, sirf yahi verify hota hai.
       Tenant mode mein RPC store-scoped hai (p_store lazmi); fallback mein purana signature. */
    const { data, error } = await sb.rpc("check_coupon", STORE_ID ? { p_code: code, p_store: STORE_ID } : { p_code: code });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    const pct = row ? Number(row.pct) : NaN;
    if (!Number.isFinite(pct) || pct <= 0) throw new Error("invalid");
    appliedCoupon = { code, pct };
    msg.textContent = `Coupon ${code} lag gaya — ${pct}% discount!`;
    msg.classList.add("ok");
  } catch (e) {
    appliedCoupon = null;
    msg.textContent = "Coupon valid nahi hai";
    msg.classList.add("err");
  } finally {
    btn.disabled = false; btn.textContent = "APPLY";
    renderCouponUI();
    renderCheckoutSummary();
  }
}
function removeCoupon(){
  appliedCoupon = null;
  $("#couponInput").value = "";
  const msg = $("#couponMsg");
  msg.className = "coupon-msg"; msg.textContent = "";
  renderCouponUI();
  renderCheckoutSummary();
}
/* ---------- V2: Checkout custom fields (settings.checkout_fields) ---------- */
function renderCheckoutFields(){
  const wrap = $("#coCustomFields");
  if (!wrap) return;
  const fields = Array.isArray(SETTINGS.checkout_fields) ? SETTINGS.checkout_fields : [];
  wrap.innerHTML = fields.map(f => {
    const req = f.required ? " required" : "";
    const name = "cf_" + esc(f.id);
    const label = esc(f.label) + (f.required ? ' <span class="req-star">*</span>' : "");
    if (f.type === "textarea") return `<label>${label}<textarea name="${name}" rows="2"${req}></textarea><small class="field-err" data-ferr="${esc(f.id)}" hidden>Ye field lazmi hai</small></label>`;
    if (f.type === "select"){
      /* F-21: required select jis ke zero options hon — checkout kabhi block na
         kare: disabled render + note, validation mein bhi skip (neeche onsubmit). */
      if (!f.options || !f.options.length) return `<label>${label}<select name="${name}" disabled><option value="">— Koi option nahi —</option></select><small>Is field mein abhi koi option nahi hai — order ke liye lazmi nahi.</small></label>`;
      return `<label>${label}<select name="${name}"${req}><option value="">— Select karein —</option>${(f.options || []).map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join("")}</select><small class="field-err" data-ferr="${esc(f.id)}" hidden>Ye field lazmi hai</small></label>`;
    }
    return `<label>${label}<input name="${name}" type="${f.type === "number" ? "number" : "text"}"${req}><small class="field-err" data-ferr="${esc(f.id)}" hidden>Ye field lazmi hai</small></label>`;
  }).join("");
  wrap.hidden = fields.length === 0;
}
/* [OPTION2] Checkout draft: bhari field refresh ke baad wapas. sessionStorage
   (tab band = khatam, shared device par PII nahi rehta), 24h se purana ignore. */
function snCoDraftKey(){ return "sn_co_draft_" + (STORE_SLUG || "default"); }
function snCoSaveDraft(){ try { var f = document.getElementById("checkoutForm"); if (!f) return; var o = { ts: Date.now() }; ["name","phone","city","address","landmark"].forEach(function(k){ var el = f.elements[k]; if (el) o[k] = el.value || ""; }); o.cf = {}; Array.prototype.forEach.call(f.querySelectorAll("[name^='cf_']"), function(el){ o.cf[el.name] = el.value || ""; }); sessionStorage.setItem(snCoDraftKey(), JSON.stringify(o)); } catch(e){} }
function snCoRestoreDraft(){ try { var raw = sessionStorage.getItem(snCoDraftKey()); if (!raw) return; var o = JSON.parse(raw); if (!o || !o.ts || Date.now() - o.ts > 86400000) return; var f = document.getElementById("checkoutForm"); if (!f) return; ["name","phone","city","address","landmark"].forEach(function(k){ var el = f.elements[k]; if (el && !el.value && o[k]) el.value = o[k]; }); if (o.cf) Object.keys(o.cf).forEach(function(k){ var el = f.elements[k]; if (el && !el.value && o.cf[k]) el.value = o.cf[k]; }); } catch(e){} }
function snCoClearDraft(){ try { sessionStorage.removeItem(snCoDraftKey()); } catch(e){} }
function showCheckoutPage(push){ if (checkoutState && checkoutState.entries && checkoutState.entries.length) checkoutState.entries = clampEntriesToStock(checkoutState.entries); if(typeof refreshCouponVisibility==="function") refreshCouponVisibility(); renderCheckoutFields(); snCoRestoreDraft(); renderCheckoutSummary(); if (push !== false){ __saveHomeScroll(); var _cs = { view: "checkout", source: (checkoutState && checkoutState.source) || "cart", pdp: null, entries: (checkoutState && checkoutState.entries) || [], landingSlug: (checkoutState && checkoutState.landingSlug) || (LANDING_PAGE && LANDING_PAGE.slug) || null }; if (_cs.source === "buynow" && checkoutState && checkoutState.entries && checkoutState.entries.length){ try { _cs.pdp = parseCartKey(checkoutState.entries[0][0]).id; } catch (e) {} } __pushViewState(_cs, snUrl("/checkout")); } showPage("checkoutPage"); if (push !== false) metaInitiateCheckout(); /* V5 Phase 5: Meta InitiateCheckout. */ }
function buyNow(id, qty, variant){
  const p = findP(id); if (!p) return;
  const limit = stockLimitFor(p);
  if (limit <= 0){ toast("Ye product abhi out of stock hai."); return; }
  const wanted = Math.max(1, Math.floor(Number(qty) || 1));
  const actual = Math.min(wanted, limit);
  if (actual < wanted) stockLimitMessage(p, limit);
  checkoutState = { source: "buynow", entries: [[cartKey(id, variant), actual]], landingSlug: LANDING_PAGE ? LANDING_PAGE.slug : null };
  showCheckoutPage();
}
$("#continueBtn").onclick = showHome;
/* F-22: Retry — stale idempotency key clear karke nayi key se dobara submit. */
const _idemRetryBtn = $("#idemRetryBtn");
if (_idemRetryBtn) _idemRetryBtn.onclick = () => {
  idemClearKey();
  _idemRetryBtn.hidden = true;
  const _ce = $("#checkoutError"); if (_ce) _ce.textContent = "";
  const _cf = $("#checkoutForm");
  if (_cf){
    if (typeof _cf.requestSubmit === "function") _cf.requestSubmit();
    else _cf.dispatchEvent(new Event("submit", { cancelable: true }));
  }
};
$("#couponApplyBtn").onclick = applyCoupon;
$("#couponRemoveBtn").onclick = removeCoupon;
$("#couponInput").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); applyCoupon(); } });
/* Idempotency helpers — one key per checkout attempt; the SAME key is reused
   when the same checkout is submitted again (retry), so a duplicate insert is
   rejected by the DB unique index instead of creating a second order. */
/* Idempotency (production): duplicate-order prevention. A UUID key identifies one
   checkout attempt-set. The key is stored in sessionStorage (survives a page
      refresh in the same tab) until the order is confirmed, then cleared. A retry
         reuses the SAME key; a new checkout generates a NEW key. The server enforces
            uniqueness on (store_id, idempotency_key) — a second insert with the same key
               is rejected with HTTP 409. A 409 is NEVER treated as success on its own: the
                  client verifies the existing order via get_order_by_idempotency_key and
                     confirms the total AND the line items match the submitted purchase. */
function idemKeyName(){ return "shopnest_idem_" + (STORE_ID || "default"); }
function idemNewKey(){
     if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
     return "idem-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10) + "-" + Math.random().toString(36).slice(2, 10);
}
function idemGetKey(){ try { return sessionStorage.getItem(idemKeyName()) || ""; } catch (e) { return ""; } }
function idemSetKey(k){ try { sessionStorage.setItem(idemKeyName(), k); } catch (e) {} }
function idemClearKey(){ try { sessionStorage.removeItem(idemKeyName()); } catch (e) {} }
function idemLinesEqual(a, b){
     if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
     const norm = arr => arr.map(l => [l.id, l.qty, l.price, l.size || "", l.color || "", l.delivery_fee || 0].join("|")).sort().join(";");
     return norm(a) === norm(b);
}
async function idemVerifyOrder(storeId, key, total, lines){
     /* Returns the existing order if it matches this purchase (total + lines),
          otherwise null. The RPC returns NO customer PII (id/status/total/items/
               created_at only) and filters by BOTH store_id and key. */
     try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_order_by_idempotency_key`, {
                     method: "POST",
                     headers: {
                                apikey: SUPABASE_ANON_KEY,
                                Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
                                "Content-Type": "application/json"
                     },
                     body: JSON.stringify({ p_store_id: storeId, p_key: key })
            });
            if (!res.ok) return null;
            const rows = await res.json().catch(() => null);
            const row = Array.isArray(rows) ? rows[0] : null;
            if (!row) return null;
            if (Number(row.total) !== Number(total)) return null;
            const rowLines = (row.items && Array.isArray(row.items.lines)) ? row.items.lines : (Array.isArray(row.items) ? row.items : null);
            if (!rowLines || !idemLinesEqual(rowLines, lines)) return null;
            return row;
     } catch (e) { return null; }
}
/* ---------- Module 6: server-authoritative checkout helpers ---------- */
/* Map a create_order RPC error code to a user-friendly message. */
function m6CheckoutErrorMessage(code){
     switch (String(code || "")){
        case "INVALID_COUPON": return "Coupon valid nahi hai — dobara check karein ya coupon hata dein.";
        case "COUPON_EXPIRED": return "Coupon ki expiry ho gayi hai — coupon hata kar dobara try karein.";
        case "COUPON_LIMIT_REACHED": return "Coupon ki limit poori ho gayi hai — coupon hata kar dobara try karein.";
        case "INVALID_PRODUCT":
        case "INVALID_VARIANT": return "Kuch products ab available nahi hain — cart refresh karein.";
        case "INVALID_QTY": return "Quantity theek nahi hai — dobara check karein.";
        case "STORE_NOT_ACTIVE": return "Store load nahi ho saka — internet check karke dobara try karein.";
        case "RATE_LIMITED": return "Bohat zyada koshishein ho gayi hain — kuch der baad dobara try karein.";
        case "INVALID_PHONE": return "Sahi phone number likhein — sirf digits, +, space ya -.";
        case "INVALID_CUSTOMER":
        case "INVALID_KEY":
        case "EMPTY_CART":
        case "TOO_MANY_LINES":
        case "INVALID_TOTAL":
        default: return "Order save nahi ho saka — internet check karke dobara try karein.";
     }
}
/* Verify a duplicate order returned by create_order is THIS purchase.
   Compares purchase IDENTITY only (product ids, quantities, variants,
      coupon code) — NOT prices or the total, because the server's total wins
         when a price changed between page load and checkout. */
function m6OrderMatchesCart(serverOrder, rpcLines, couponCode){
     const items = serverOrder && serverOrder.items;
     const storedLines = (items && Array.isArray(items.lines)) ? items.lines : null;
     if (!storedLines || storedLines.length !== rpcLines.length) return false;
     const norm = ls => ls.map(l => [Number(l.id), Number(l.qty), String(l.size || ""), String(l.color || "")].join("|")).sort().join(";");
     if (norm(storedLines) !== norm(rpcLines)) return false;
     const storedCoupon = (items && items.coupon) ? String(items.coupon).toUpperCase() : null;
     const wantCoupon = couponCode ? String(couponCode).toUpperCase() : null;
     return storedCoupon === wantCoupon;
}

/* Module 6: create_order ki EK koshish — fetch + duplicate verify. F-1/F-22
   retry ke liye alag function taa ke onsubmit dobara bhej sake. Server
   authoritativeness waisi hi: browser sirf ids/qty/variant/coupon bhejta hai. */
async function createOrderAttempt(rpcBody, rpcLines){
  let error = null;
  let serverOrder = null; /* the order row returned by create_order */
  let idemDuplicate = false; /* true when the RPC returned an existing order */
  try {
    const idemCtrl = new AbortController();
    const idemTimer = setTimeout(() => idemCtrl.abort(), 90000); /* 90s client timeout */
    let orderRes;
    try {
      orderRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/create_order`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(rpcBody),
        signal: idemCtrl.signal
      });
    } finally { clearTimeout(idemTimer); }
    if (!orderRes.ok){
      const errBody = await orderRes.json().catch(() => ({}));
      error = { code: (errBody && errBody.message) || "", message: "Order save failed" };
    } else {
      const rows = await orderRes.json().catch(() => null);
      serverOrder = Array.isArray(rows) ? rows[0] : null;
      if (!serverOrder || typeof serverOrder.order_id !== "number"){ error = { message: "Order verify nahi ho saka — store se rabta karein." }; }
      else {
        idemDuplicate = !!serverOrder.is_duplicate;
        if (idemDuplicate && !m6OrderMatchesCart(serverOrder, rpcLines, appliedCoupon ? appliedCoupon.code : null)){
          /* F-22: mismatch — dead-end error nahi, caller Retry button dikhata hai. */
          error = { code: "IDEM_MISMATCH", message: "Order verify nahi ho saka — store se rabta karein." };
        }
      }
    }
  } catch (e) { error = e; }
  return { error, serverOrder, idemDuplicate };
}

/* [PHONE11] (2026-12-28) Checkout mobile number kam az kam 11 digits lazmi:
   kam digits wala number poora nahi hota, order RPC se pehle hi ruk jata hai
   aur customer ko saaf message milta hai. Dash/space/+ ginay nahi jate, sirf
   digits ginte hain — 0300-1234567 (11 digits) aur +92 300 1234567 (12 digits)
   dono chalte hain. Letters hon to bhi rukta hai (server bhi yahi maanta hai). */
function snPhoneDigitCount(v){ return String(v || "").replace(/[^0-9]/g, "").length; }
function snPhoneOk(v){ var s = String(v || "").trim(); return /^[0-9+\- ]+$/.test(s) && snPhoneDigitCount(s) >= 11; }
$("#checkoutForm").onsubmit = async e => {
  e.preventDefault();
  if (!checkoutState || !checkoutState.entries.length) return;
  const btn = $("#placeOrderBtn");
  /* V3 Part B: double-submit guard + honeypot (bot bhara to chupchaap rok dein). */
  if (btn.disabled) return;
  if (String(new FormData(e.target).get("website") || "").trim() !== ""){ btn.disabled = false; btn.textContent = "ORDER PLACE KAREIN"; return; }
  const err = $("#checkoutError");
  err.textContent = "";
  const _rb0 = $("#idemRetryBtn"); if (_rb0) _rb0.hidden = true;
  const f = new FormData(e.target);
  /* [PHONE11] Number 11 digits se kam ho to order yahin rukay — server par
     bhejna hi nahi, customer ko saaf batao kitne digits likhe hain. */
  var _phoneVal = String(f.get("phone") || "").trim();
  if (!snPhoneOk(_phoneVal)){
    var _pd = snPhoneDigitCount(_phoneVal);
    err.textContent = "Mobile number poora likhein — 11 digits ka number lazmi hai (misal: 0300-1234567)." + (_pd ? " Aap ne " + _pd + " digits likhe hain." : "");
    toast(err.textContent);
    var _pinp = e.target.querySelector('[name="phone"]');
    if (_pinp) _pinp.focus();
    return;
  }
  /* Custom fields: required wale khaali hon to inline error + submit rokein. */
  const coFields = Array.isArray(SETTINGS.checkout_fields) ? SETTINGS.checkout_fields : [];
  let firstMissing = null;
  coFields.forEach(cf => {
    const msg = document.querySelector(`[data-ferr="${CSS.escape(cf.id)}"]`);
    const val = String(f.get("cf_" + cf.id) || "").trim();
    /* F-21: required select jis ke zero options hon — kabhi block na kare. */
    const noOptions = cf.type === "select" && (!cf.options || !cf.options.length);
    const bad = cf.required && !val && !noOptions;
    if (msg) msg.hidden = !bad;
    if (bad && !firstMissing) firstMissing = cf;
  });
  if (firstMissing){
    err.textContent = `"${firstMissing.label}" lazmi hai — pehle ye field bharein.`;
    const inp = e.target.querySelector(`[name="cf_${CSS.escape(firstMissing.id)}"]`);
    if (inp) inp.focus();
    return;
  }
  /* F-1: submit se pehle stale lines prune karein — checkout kabhi stale
     line par block na ho (pruneCart toast bhi dikhata hai agar kuch hata ho). */
  pruneCart();
  checkoutState.entries = checkoutState.entries.filter(([k]) => isResolvableKey(k));
  if (!checkoutState.entries.length){
    btn.disabled = false; btn.innerHTML = `${icon("check", "ic-inline")} ORDER PLACE KAREIN`;
    err.textContent = "Cart mein koi available product nahi raha — dobara shopping karein.";
    renderCheckoutSummary();
    return;
  }
  btn.disabled = true; btn.textContent = "Order save ho raha hai…";
     /* Module 6: server-authoritative checkout. The browser sends NO price, NO
          delivery fee, NO total — only product ids, quantities, variants and the
               coupon code. The create_order RPC validates every line against the
                    canonical catalogue and computes the total server-side. */
  /* Idempotency: reuse the stored key for a retry of this checkout, else a new key. */
  let idemKey = idemGetKey();
  if (!idemKey){ idemKey = idemNewKey(); idemSetKey(idemKey); }
  const buildRpcBody = () => {
    const lines = checkoutState.entries.map(([k,q]) => { const { id, size, color } = parseCartKey(k);
      const line = { id, qty: q }; if (size) line.size = size; if (color) line.color = color; if (checkoutState && checkoutState.landingSlug) line.landing_slug = checkoutState.landingSlug; return line;
    });
    /* Custom checkout fields: [{label, value}] — not price-relevant, stored as-is. */
    const customFields = coFields.length
      ? coFields.map(cf => ({ label: cf.label, value: String(f.get("cf_" + cf.id) || "").trim() })).filter(x => x.value !== "")
      : null;
    return { body: {
      p_store_id: STORE_ID,
      p_customer_name: String(f.get("name") || "").trim(),
      p_phone: String(f.get("phone") || "").trim(),
      p_city: String(f.get("city") || "").trim(),
      p_address: (String(f.get("address") || "").trim() + (String(f.get("landmark") || "").trim() ? " | Nearest Famous Place: " + String(f.get("landmark")).trim() : "")),
      p_lines: lines,
      p_coupon_code: appliedCoupon ? appliedCoupon.code : null,
      p_idempotency_key: idemKey,
      p_custom_fields: customFields
    }, lines };
  };
  let _built = buildRpcBody();
  let rpcBody = _built.body, rpcLines = _built.lines;
  let result = await createOrderAttempt(rpcBody, rpcLines);
  /* F-1: server ne INVALID_PRODUCT/INVALID_VARIANT diya to stale line hata kar
     EK dafa dobara bhejein — baaqi lines ka order rukna nahi chahiye. Koi order
     bana hi nahi tha, is liye wohi idempotency key dobara istemal safe hai. */
  if (result.error && (result.error.code === "INVALID_PRODUCT" || result.error.code === "INVALID_VARIANT")){
    pruneCart();
    checkoutState.entries = checkoutState.entries.filter(([k]) => isResolvableKey(k));
    if (checkoutState.entries.length){
      toast("Kuch products ab available nahi hain — unhein hata kar order dobara bhej rahe hain.");
      renderCheckoutSummary();
      _built = buildRpcBody();
      rpcBody = _built.body; rpcLines = _built.lines;
      result = await createOrderAttempt(rpcBody, rpcLines);
    }
  }
  const error = result.error;
  const serverOrder = result.serverOrder;
  btn.disabled = false; btn.innerHTML = `${icon("check", "ic-inline")} ORDER PLACE KAREIN`;
  if (error){
    console.error(error);
    /* F-22: idempotency mismatch — dead-end nahi, Retry button: key clear karke
       nayi key se dobara submit. Purana order waisa hi rehta hai. */
    if (error.code === "IDEM_MISMATCH"){
      err.textContent = "Pehla order save ho gaya tha, lekin cart tab se badal gaya hai. Dobara try karein — naya order banega, purana order waisa hi rahega.";
      const _rb = $("#idemRetryBtn"); if (_rb) _rb.hidden = false;
    } else {
      err.textContent = m6CheckoutErrorMessage(error.code || "");
    }
    return;
  }
  /* Server total wins (the RPC computed it from the canonical catalogue).
     Meta Purchase fires AFTER the success page renders (see below, §2.6.3). */
     const serverTotal = Number(serverOrder.total) || 0;
     const serverLines = (serverOrder.items && Array.isArray(serverOrder.items.lines)) ? serverOrder.items.lines : [];
  idemClearKey(); /* checkout confirmed (new order or verified duplicate) — new key next time */
  if (checkoutState.source === "cart"){ cart = {}; saveCart(); renderCart(); }
  checkoutState = null;
  appliedCoupon = null;
  const ci = $("#couponInput"); if (ci) ci.value = "";
  const cm = $("#couponMsg"); if (cm) cm.textContent = "";
  renderCouponUI();
  /* [WA-MESSAGE] Success page WhatsApp confirm button: number ho aur
     [WA-TOGGLE] admin toggle on ho to dikhe, message admin template ya
     default se, order ki asal maloomat ke saath. */
  try {
    var _waBtn = document.getElementById("successWaBtn");
    var _waDigits = waDigits();
    if (_waBtn && _waDigits && (SETTINGS.waMessages || {}).confirmEnabled !== false){
      var _tpl = String((SETTINGS.waMessages || {}).orderConfirm || "").trim() || waDefaultOrderMsg();
      var _items = serverLines.map(function(l){ return (l.name || "Item") + " x" + (l.qty || 1); }).join(", ");
      var _msg = waRenderTemplate(_tpl, { store: SETTINGS.store_name || "", order_id: serverOrder.order_id, name: String(f.get("name") || "").trim(), total: fmt(serverTotal), items: _items });
      var _waUrl = "https://wa.me/" + _waDigits + "?text=" + encodeURIComponent(_msg);
      /* [WASLIDE] slide design; koi ghalti ho to purana button fallback */
      var _slideOk = false;
      try { _slideOk = waSlideInit(_waUrl, "Order #" + serverOrder.order_id + " \u2022 Total (COD): " + fmt(serverTotal)); } catch (e3) { _slideOk = false; }
      if (!_slideOk){ _waBtn.href = _waUrl; _waBtn.hidden = false; }
    } else if (_waBtn){ _waBtn.hidden = true; }
  } catch (e2) {}
  acMarkRecovered(String(f.get("phone") || ""), serverOrder.order_id); /* [ABANDONED-CART] */
  snAttachSource("attach_order_source", { p_order_id: serverOrder.order_id, p_store_id: STORE_ID, p_phone: String(f.get("phone") || "") }); /* [ORDER-SOURCE] */
  e.target.reset(); snCoClearDraft(); /* [OPTION2] */
  $("#successText").textContent = "Shukriya! Aapka order save ho gaya hai — hum jald call karke confirm karein ge.";
  $("#successOrderId").textContent = "Order #" + serverOrder.order_id + " • Total (COD): " + fmt(serverTotal);
  showPage("successPage");
  /* Meta Purchase — order-bound (meta-purchase). Fired AFTER the success
     page renders so tracking can never delay it (fail-open, §2.6.3).
     No idemDuplicate guard anymore: a replay returns a FRESH token
     (§2.1.4), and the server dedups via the deterministic event_id +
     sent-flag, so re-firing on a duplicate is safe and DESIRED (it
     covers a first attempt whose tracking never fired). The token lives
     only in the serverOrder local — never localStorage/sessionStorage. */
  metaPurchase(serverOrder.order_id, serverTotal, serverLines, serverOrder.meta_tracking_token || null);
};

/* [ABANDONED-CART] (2026-12-12): checkout par mobile number likhte hi cart
   chupke se server par save (admin "Adhoore Cart" list ke liye). Sirf
   checkout page par, sirf sahi PK mobile par, debounced. Har fail silent
   hai — checkout kabhi nahi rukta. Order ho jaye to recovered mark. */
var _acTimer = null;
var _acLastSig = "";
function acNormalizePhone(v){
  var d = String(v || "").replace(/[^0-9]/g, "");
  if (/^03[0-9]{9}$/.test(d)) d = "92" + d.slice(1);
  return /^923[0-9]{9}$/.test(d) ? d : "";
}
function acRpc(name, body){
  try {
    fetch(SUPABASE_URL + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": "Bearer " + SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body), keepalive: true
    }).catch(function(){});
  } catch (e) {}
}
function acSaveAbandoned(){
  try {
    if (!STORE_ID || !checkoutState || !checkoutState.entries || !checkoutState.entries.length) return;
    var form = document.getElementById("checkoutForm");
    if (!form) return;
    var phone = acNormalizePhone(form.elements.phone ? form.elements.phone.value : "");
    if (!phone) return;
    var items = checkoutState.entries.map(function(en){
      var parsed = parseCartKey(en[0]);
      var line = { id: parsed.id, qty: Number(en[1]) || 1 };
      if (parsed.size) line.size = parsed.size;
      if (parsed.color) line.color = parsed.color;
      if (checkoutState.landingSlug){ line.landing_slug = checkoutState.landingSlug; var _lp = (typeof findLanding === "function") ? findLanding(checkoutState.landingSlug) : null; if (_lp && Number(_lp.productId) === Number(parsed.id)){ line.name = _lp.name; line.price = Number(_lp.price) || 0; } } /* [LANDING-RECOVERY-FIX] landing snapshot ki qeemat/title, store product ki nahi (findP ghalat tha) */
      return line;
    }).filter(function(l){ return l.id > 0; });
    if (!items.length) return;
    var name = form.elements.name ? String(form.elements.name.value || "").trim() : "";
    var city = form.elements.city ? String(form.elements.city.value || "").trim() : "";
    var sig = phone + "|" + name + "|" + city + "|" + JSON.stringify(items);
    if (sig === _acLastSig) return;
    _acLastSig = sig;
    acRpc("save_abandoned_cart", { p_store_id: STORE_ID, p_phone: phone, p_name: name, p_city: city, p_items: items });
    setTimeout(function(){ snAttachSource("attach_cart_source", { p_store_id: STORE_ID, p_phone: phone }); }, 1500); /* [ORDER-SOURCE] */
    /* [LANDING-RECOVERY-FIX] attach_landing_cart_source timer hataya: woh
       race tha (page band/navigation par timer mar jata tha). Ab
       save_abandoned_cart khud items ke landing_slug ko server par verify
       karke abandoned_carts.landing_slug + landing qeemat atomic save
       karta hai (migration-staging-recoveryfix.sql). */
  } catch (e) {}
}
function acScheduleSave(){
  if (_acTimer) clearTimeout(_acTimer);
  _acTimer = setTimeout(acSaveAbandoned, 1200);
}
function acRecoveryToken(){
  try {
    var q = new URLSearchParams(location.search).get("rc");
    if (q){ localStorage.setItem("sn_rc_token", q); return q; }
    return localStorage.getItem("sn_rc_token") || "";
  } catch (e) { return ""; }
}
acRecoveryToken(); /* [RECOVERY-TRACKING] WhatsApp link ka token yaad rakho */
function acMarkRecovered(phone, orderId){
  var normalized = acNormalizePhone(phone);
  if (!STORE_ID || !normalized || !orderId) return;
  _acLastSig = "";
  /* [RECOVERY-FIX 2026-12-26] purana mark_abandoned_recovered call hataya:
     woh har order ko recovered kar deta tha. Ab v2 akela tay karta hai —
     link/khud(>=1h ya WhatsApp gaya) = recovered, usi-waqt order =
     completed (recovery nahi). Fire-and-forget, order par asar nahi. */
  var _rcBody = { p_store_id: STORE_ID, p_phone: normalized,
    p_order_id: orderId, p_token: acRecoveryToken() || null };
  acRpc("mark_cart_recovered_v2", _rcBody);
  /* [RECOVERY-FIX] race guard: cart save (1.2s debounce) order ke baad
     land ho to pehli call ko cart nahi milta. 3s baad wohi call dobara —
     server pehla record jeet-ta hai, dobara call harmless hai. */
  setTimeout(function(){ acRpc("mark_cart_recovered_v2", _rcBody); }, 3000);
  try { localStorage.removeItem("sn_rc_token"); } catch (e) {}
}
(function(){
  var form = document.getElementById("checkoutForm");
  if (!form) return;
  ["name", "phone", "city"].forEach(function(field){
    var el = form.elements[field];
    if (el) el.addEventListener("input", acScheduleSave);
  });
  form.addEventListener("input", function(){ snCoSaveDraft(); }); /* [OPTION2] */
})();
/* [REVIEWS] (2026-12-12): asal customer reviews + admin approval.
   Aggregates alag RPC se aate hain (get_public_storefront nahi chhua);
   fail/timeout ho to admin wala rating/reviews backup chalta rehta hai.
   Review submit pending jata hai, admin approve kare to dikhta hai.
   Phone kabhi public nahi dikhta, sirf Verified Buyer badge ke liye hai. */
var _rvStarPick = 5;
async function loadReviewAggregates(){
  try {
    if (!STORE_ID || !PRODUCTS.length) return;
    if (SETTINGS.reviewsEnabled === false) return; /* [REVIEWS-TOGGLE] band ho to aggregates nahi, admin backup stars */
    var res = await Promise.race([
      sb.rpc("get_store_review_aggregates", { p_store_id: STORE_ID }),
      new Promise(function(resolve){ setTimeout(function(){ resolve({ data: null, error: true }); }, 1500); })
    ]);
    if (!res || res.error || !Array.isArray(res.data)) return;
    var byId = {};
    res.data.forEach(function(r){ if (r && r.product_id) byId[r.product_id] = r; });
    PRODUCTS.forEach(function(p){
      var r = byId[p.id];
      if (r && Number(r.review_count) > 0){
        p._realRating = Number(r.avg_rating) || 0;
        p._realReviews = Number(r.review_count) || 0;
      }
    });
  } catch (e) {}
}
function rvDateText(iso){
  try {
    var d = new Date(iso);
    if (!d.getTime()) return "";
    return d.toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });
  } catch (e) { return ""; }
}
function rvReviewHtml(r){
  return '<article class="rv-item"><div class="rv-head"><strong>' + esc(r.customer_name || "Customer") + "</strong>"
    + (r.verified_buyer ? ' <span class="rv-verified">✓ Verified Buyer</span>' : "")
    + ' <span class="rv-date">' + esc(rvDateText(r.created_at)) + "</span></div>"
    + '<p class="stars rv-stars">' + stars(r.rating) + "</p>"
    + '<p class="rv-text">' + esc(r.review_text || "") + "</p></article>";
}
async function renderPdpReviews(p){
  var section = document.getElementById("pdpReviewsSection");
  if (SETTINGS.reviewsEnabled === false){ if (section) section.hidden = true; return; } /* [REVIEWS-TOGGLE] section+form hide, koi RPC nahi */
  if (section) section.hidden = false;
  var list = document.getElementById("pdpReviewsList");
  var head = document.getElementById("pdpReviewsHead");
  if (!list || !p) return;
  if (head) head.textContent = "CUSTOMER REVIEWS (" + reviewsOf(p) + ")";
  list.innerHTML = '<p class="rv-empty">Reviews load ho rahe hain…</p>';
  try {
    var res = await sb.rpc("get_product_reviews", { p_store_id: STORE_ID, p_product_id: p.id });
    if (pdpId !== p.id) return;
    if (res.error || !Array.isArray(res.data) || !res.data.length){
      list.innerHTML = '<p class="rv-empty">Abhi is product ka koi review nahi. Pehla review aap likhein!</p>';
      return;
    }
    list.innerHTML = res.data.map(rvReviewHtml).join("");
  } catch (e) {
    if (pdpId === p.id) list.innerHTML = '<p class="rv-empty">Abhi is product ka koi review nahi. Pehla review aap likhein!</p>';
  }
}
function rvSetStars(n){
  _rvStarPick = Math.max(1, Math.min(5, Number(n) || 5));
  document.querySelectorAll("[data-rv-star]").forEach(function(b){
    var on = Number(b.dataset.rvStar) <= _rvStarPick;
    b.classList.toggle("on", on);
    b.setAttribute("aria-checked", Number(b.dataset.rvStar) === _rvStarPick ? "true" : "false");
  });
}
(function(){
  var form = document.getElementById("pdpReviewForm");
  if (!form) return;
  rvSetStars(5);
  document.querySelectorAll("[data-rv-star]").forEach(function(b){
    b.onclick = function(){ rvSetStars(b.dataset.rvStar); };
  });
  form.addEventListener("submit", async function(e){
    e.preventDefault();
    if (SETTINGS.reviewsEnabled === false) return; /* [REVIEWS-TOGGLE] */
    var msg = document.getElementById("rvMsg");
    var btn = document.getElementById("rvSubmitBtn");
    var name = String(form.elements.rvName.value || "").trim();
    var text = String(form.elements.rvText.value || "").trim();
    var phoneRaw = String(form.elements.rvPhone.value || "").trim();
    var phone = phoneRaw.replace(/[^0-9]/g, "");
    if (/^03[0-9]{9}$/.test(phone)) phone = "92" + phone.slice(1);
    function fail(t){ if (msg){ msg.textContent = t; msg.className = "rv-msg err"; } }
    if (name.length < 2){ fail("Baraye meharbani apna naam likhein."); return; }
    if (text.length < 3){ fail("Review mein kuch alfaaz likhein."); return; }
    if (phoneRaw && !/^923[0-9]{9}$/.test(phone)){ fail("Mobile number sahi likhein (03XX-XXXXXXX) ya khaali chor dein."); return; }
    if (!STORE_ID || !pdpId){ fail("Review nahi bheja ja saka, dobara koshish karein."); return; }
    if (btn) btn.disabled = true;
    try {
      var res = await sb.rpc("submit_review", {
        p_store_id: STORE_ID, p_product_id: pdpId, p_name: name,
        p_phone: phone || null, p_rating: _rvStarPick, p_text: text
      });
      if (res.error || res.data !== true){
        fail("Review nahi bheja ja saka. Thodi der baad dobara koshish karein.");
      } else {
        form.reset();
        rvSetStars(5);
        if (msg){ msg.textContent = "Shukriya! Review mil gaya hai, approval ke baad yahan dikhega."; msg.className = "rv-msg ok"; }
      }
    } catch (err) {
      fail("Review nahi bheja ja saka. Thodi der baad dobara koshish karein.");
    }
    if (btn) btn.disabled = false;
  });
})();
/* ---------- Header, filters, footer, misc ---------- */
$("#logoHome").onclick = e => { e.preventDefault(); showHome(); };
$("#searchToggle").onclick = () => {
  const bar = $("#searchBar");
  bar.hidden = !bar.hidden;
  if (!bar.hidden) $("#searchInput").focus();
  syncHeaderOffset();
};
/* V3.1c: fixed header ki height ke barabar body padding — header ki height
   theme/search-bar/mobile wrap se badal sakti hai, is liye measure karke
   lagayen (resize + settings apply par dobara). */
function syncHeaderOffset(){
  const h = $("#siteHeader") || document.querySelector(".site-header");
  if (!h) return;
  /* STAGING banner offset (2026-11-10): the staging banner is a static div at
     the top of <body> (staging only; production mein banner hota hi nahi).
     Header position:fixed (most themes) ya position:absolute (Luxury) hai,
     dono top:0 par chipke hote hain, is liye banner se overlap ho jata tha.
     Header ko banner ki measured height se neeche dhakelen (bh=0 ho to kuch
     nahi badalta — production be-asar), aur body padding mein bhi banner ki
     height shamil karein. Resize par dobara measure hota hai (banner wrap). */
  const b = document.querySelector(".staging-banner");
  const bh = b ? b.offsetHeight : 0;
  /* [HEADER-STEP2] (2026-12-10): announcement marquee ab bhi fixed top par hai - us ki measured height (+ staging banner, sirf staging) CSS var --announce-h mein; body padding sirf --announce-h se banta hai. Header ab in-flow hai (kisi theme mein fixed nahi), is liye --header-h hamesha 0 — CSS ab is var ko use nahi karta. */
   var mq = document.querySelector(".marquee");
   var mqH = mq ? mq.offsetHeight : 0;
   document.documentElement.style.setProperty("--announce-h", (mqH + bh) + "px");
   document.documentElement.style.setProperty("--header-h", "0px");
   /* (Body padding ab sirf --announce-h se banta hai - inline paddingTop yahan set nahi hota.) */
}
window.addEventListener("resize", syncHeaderOffset);
/* [HEADER-STEP2] (2026-12-10): S3 hide/show scroll handler HATA DIYA — header ab in-flow hai (position:static), is liye scroll par header khud content ke saath upar/neeche jata hai; koi JS hide/show, koi 0.3s slide, koi lag nahi. Announcement marquee waise hi fixed top par rehti hai. (Back-to-top aur PDP sticky buy bar ke apne alag scroll listeners hain — woh waisi ki waisi hain.) */
$("#searchBtn").onclick = () => { cleanCategoryUrl(); resetStoreTitle(); showPage("homeView"); resetHomeCatPill(); gridShown = GRID_PAGE; renderGrid(); requestAnimationFrame(() => scrollToId("shop")); };
/* [STEP6-SEARCH] Search band karna + saaf karna. closeSearchBar doosre
   page par jane se chalta hai (showPage); clearSearch Clear button se —
   lafz saaf, pehle 8 par wapas, poori list dobara. */
function closeSearchBar(){
  try {
    const bar = $("#searchBar"), inp = $("#searchInput");
    const hadQuery = !!(inp && inp.value.trim());
    if (inp) inp.value = "";
    if (bar && !document.body.classList.contains("layout-header-search-first")) bar.hidden = true;
    if (hadQuery){ gridShown = GRID_PAGE; if (typeof PRODUCTS !== "undefined" && PRODUCTS.length) renderGrid(); }
    if (typeof syncHeaderOffset === "function") syncHeaderOffset();
  } catch (e) {}
}
function clearSearch(){
  const inp = $("#searchInput"); if (inp) inp.value = "";
  gridShown = GRID_PAGE; renderGrid();
}
const _clearSearchBtn = $("#clearSearchBtn");
if (_clearSearchBtn) _clearSearchBtn.onclick = () => { clearSearch(); scrollToId("shop"); };
/* FE-Q1: search debounce (~200 ms) — har keystroke par grid re-render nahi.
   [STEP6-LOADMORE] Nayi search = pehle 8 result se shuru. */
let searchDebounce = null;
$("#searchInput").addEventListener("input", () => { clearTimeout(searchDebounce); searchDebounce = setTimeout(() => { gridShown = GRID_PAGE; renderGrid(); }, 200); });
$("#searchInput").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); $("#searchBtn").click(); } });
$("#sortSelect").onchange = () => { gridShown = GRID_PAGE; renderGrid(); };
$("#viewAllBtn").onclick = () => resetFilters("All Products", "popular");
/* [STEP6-LOADMORE] Load More — aur 8 products dikhayein. Data pehle se
   page mein hai, server se kuch nahi aata, click foran lagta hai. */
const _loadMoreBtn = $("#loadMoreBtn");
if (_loadMoreBtn) _loadMoreBtn.onclick = () => { gridShown += GRID_PAGE; renderGrid(); };
$("#viewNewBtn").onclick = () => resetFilters("New Arrivals", "newest");
$("#shopDealsBtn").onclick = () => scrollToId("dealsSection");
$("#hotPrev").onclick = () => $("#hotTrack").scrollBy({ left: -280, behavior: "smooth" });
$("#hotNext").onclick = () => $("#hotTrack").scrollBy({ left: 280, behavior: "smooth" });
$("#revPrev").onclick = () => $("#reviewTrack").scrollBy({ left: -330, behavior: "smooth" });
$("#revNext").onclick = () => $("#reviewTrack").scrollBy({ left: 330, behavior: "smooth" });
/* V3.4: Tracks auto-slide (hot + reviews) — interval se ek card aage,
   aakhir par wapas shuru, smooth scroll. Touch/drag/hover ke dauran
   pause (force-scroll nahi — manual swipe se nahi takrata), chhorne
   par resume; arrow click timer dobara shuru karta hai. Animations
   off / reduced-motion par kabhi nahi chalta. */
function setupTrackAutoSlide(track, prevBtn, nextBtn){
  if (!track || track.dataset.autoSlide) return;
  track.dataset.autoSlide = "1";
  let timer = null, touching = false, hovering = false;
  const animOff = () => SETTINGS.animations === false || REDUCED_MOTION || document.body.classList.contains("no-anim");
  const overflows = () => track.scrollWidth > track.clientWidth + 10;
  const stop = () => { if (timer){ clearInterval(timer); timer = null; } };
  const start = () => { stop(); if (animOff() || !overflows()) return; timer = setInterval(advance, 4000); };
  const advance = () => {
    if (touching || hovering || document.hidden) return;
    if (animOff()){ stop(); return; }
    if (!overflows()) return;
    const card = track.querySelector(":scope > *");
    const gap = parseFloat(getComputedStyle(track).gap) || 16;
    const step = (card ? card.offsetWidth : 280) + gap;
    if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 20) track.scrollTo({ left: 0, behavior: "smooth" });
    else track.scrollBy({ left: step, behavior: "smooth" });
  };
  track.addEventListener("pointerdown", () => { touching = true; stop(); });
  ["pointerup", "pointercancel"].forEach(ev => track.addEventListener(ev, () => { touching = false; start(); }));
  track.addEventListener("mouseenter", () => { hovering = true; stop(); });
  track.addEventListener("mouseleave", () => { hovering = false; start(); });
  [prevBtn, nextBtn].forEach(b => { if (b) b.addEventListener("click", () => start()); });
  window.addEventListener("resize", () => start());
  start();
}
bindBudgetTiles();
const POLICIES = {
  contact: ["Contact Us", "<p>Order, delivery ya product ke baray mein sawal ho to store ke WhatsApp ya admin se rabta karein. Humari team aapko order ki sahi maloomat aur guidance degi.</p>"],
  shipping: ["Shipping Policy", "<p>Orders aam taur par 3–5 working days mein deliver kiye jate hain. Delivery bilkul FREE hai — koi delivery charges nahi hain.</p><p>Har parcel dispatch se pehle quality-check kiya jata hai.</p>"], /* [STEP5-DELIVERY] */
  refund: ["Refund Policy", "<p>Damaged ya wrong product milne par foran rabta karein. Masla verify hone ke baad exchange ya refund policy ke mutabiq process kiya jata hai.</p><p>Product unused aur original packing mein hona chahiye, siwaye damaged delivery ke.</p>"],
  privacy: ["Privacy Policy", "<p>Aapka naam, phone number, city aur address sirf order processing aur delivery ke liye istemal hota hai. Hum aapki maloomat kisi irrelevant third party ko nahi bechte.</p>"],
  terms: ["Terms of Service", "<p>Order place karke aap product details, price aur delivery terms se ittefaq karte hain. Confirmation call par order verify hone ke baad hi parcel dispatch kiya jata hai.</p><p>Prices aur stock baghair notice change ho sakte hain.</p>"]
};
/* [POLICY-PAGES-STEP6] (2026-12-12): policy pages ab popup nahi, apne
   dedicated pages hain clean URL ke saath (/shipping-policy waghera) —
   ads ke liye direct link aur refresh lazmi tha. Content wahi purana
   hai: admin Settings ka policy text (SETTINGS.policies) ho to wohi,
   warna built-in POLICIES default. Footer buttons (har theme, Luxury
   accordions समेत) ab page kholte hain; purana popup modal hata diya
   gaya hai. Policy slugs SLUG_RESERVED mein hain, is liye koi product
   in naamon se slug le kar page ko nahi rok sakta (aise product ko
   slug-id mil jata hai, jaise baaki reserved naamon par hota hai). */
var POLICY_SLUGS = { "shipping-policy": "shipping", "refund-policy": "refund", "privacy-policy": "privacy", "terms-of-service": "terms", "contact-us": "contact" };
var POLICY_PATHS = { shipping: "shipping-policy", refund: "refund-policy", privacy: "privacy-policy", terms: "terms-of-service", contact: "contact-us" };
var __policyPageOpened = false;
function policySlugPath(){
  var parts = snRouteParts();
  if (parts.length !== 1) return null;
  return POLICY_SLUGS[parts[0]] || null;
}
function policyContactHtml(){
  var prof = SETTINGS.profile || {};
  var lines = [];
  var digits = String(SETTINGS.whatsapp_number || prof.phone || (STORE && STORE.phone) || "").replace(/[^0-9]/g, "");
  if (digits) lines.push("<p>" + icon("phone", "ic-inline") + ' <a href="https://wa.me/' + digits + '" target="_blank" rel="noopener">WhatsApp par message karein</a></p>');
  if (prof.email) lines.push("<p>" + icon("mail", "ic-inline") + ' <a href="mailto:' + esc(prof.email) + '">' + esc(prof.email) + "</a></p>");
  if (prof.phone) lines.push("<p>" + icon("phone", "ic-inline") + " " + esc(prof.phone) + "</p>");
  if (prof.address) lines.push("<p>" + icon("pin", "ic-inline") + " " + esc(prof.address) + "</p>");
  return lines.length ? '<div class="policy-contact">' + lines.join("") + "</div>" : "";
}
function renderPolicyPage(key){
  var p = POLICIES[key]; if (!p) return false;
  var t = document.getElementById("policyPageTitle");
  if (t) t.textContent = p[0];
  /* Admin Settings mein policy text likha ho to wohi; warna built-in default. */
  var custom = SETTINGS.policies && SETTINGS.policies[key];
  var html = (typeof custom === "string" && custom.trim()) ? descHtml(custom) : p[1];
  /* [STEP5-DELIVERY] Delivery free ho to shipping policy mein charges
     wali purani baat (admin custom text sameet) nahi chalegi; paid store
     par custom text waisa hi, default na ho to charges wali baat. */
  if (key === "shipping"){
    html = isFreeDeliveryStore() ? p[1]
      : ((typeof custom === "string" && custom.trim()) ? descHtml(custom)
        : "<p>Orders aam taur par 3–5 working days mein deliver kiye jate hain. Delivery charges checkout par wazeh dikhaye jate hain.</p><p>Har parcel dispatch se pehle quality-check kiya jata hai.</p>");
  }
  if (key === "contact") html += policyContactHtml();
  var b = document.getElementById("policyPageBody");
  if (b) b.innerHTML = html;
  var name = SETTINGS.store_name || DEFAULT_SETTINGS.store_name;
  document.title = p[0] + " | " + name;
  var metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc){ var tmp = document.createElement("div"); tmp.innerHTML = html; var txt = (tmp.textContent || "").split(" ").filter(Boolean).join(" ").trim(); metaDesc.content = txt ? txt.slice(0, 160) : (p[0] + " | " + name); }
  return true;
}
function openPolicyPage(key, push){
  if (!POLICIES[key]) return false;
  if (!renderPolicyPage(key)) return false;
  if (push !== false){
    __saveHomeScroll();
    var url = snUrl("/" + POLICY_PATHS[key]);
    if ((location.pathname + location.search) !== url){
      try { history.pushState({ view: "policy", policy: key }, "", url); } catch (e) {}
    }
  }
  showPage("policyPage");
  if (typeof updateLuxNav === "function") updateLuxNav();
  return true;
}
function policySetupLoadStack(key){
  /* Direct load / refresh policy URL par: pehle home entry, phir policy
     entry — back button homepage par jaye (product slug jaisa hi). */
  try {
    history.replaceState({ pdpHome: true, view: "home", scroll: 0 }, "", pdpHomeUrl());
    history.pushState({ view: "policy", policy: key }, "", snUrl("/" + POLICY_PATHS[key]));
  } catch (e) {}
}
function bindPolicyButtons(root){
  (root || document).querySelectorAll("[data-policy]").forEach(function(b){
    b.onclick = function(){ openPolicyPage(b.dataset.policy, true); };
  });
}
bindPolicyButtons(document);
var __blogBackBtn = document.getElementById("blogBack"); if (__blogBackBtn) __blogBackBtn.onclick = function(){ showHome(); };
var __blogPostBackBtn = document.getElementById("blogPostBack"); if (__blogPostBackBtn) __blogPostBackBtn.onclick = function(){ openBlog(true); };
var __policyBackBtn = document.getElementById("policyBack");
if (__policyBackBtn) __policyBackBtn.onclick = function(){ showHome(); };
/* [CATEGORY-PAGES-STEP7] (2026-12-12): category click ab homepage
   filter-scroll nahi, category ka apna page kholta hai clean URL ke
   saath (/category/<slug>) — tiles, header bar, footer, promo cards,
   PDP breadcrumb, sab setFilter se yahin aate hain. Page wahi purana
   collectionPage hai (cards/sort/count waisay hi), sirf ab har theme
   mein chalta hai aur URL/history entry milti hai: direct load aur
   refresh par wahi category, back par homepage, product khol kar back
   par wapas category page. "All" / budget / New Arrivals clicks ka
   purana behaviour waisa hi hai. Slug category ke current naam se
   banta hai; naam badle to URL bhi badal jata hai (purana link
   homepage par jata hai). Do categories ka slug aik ho jaye to direct
   link par pehli category khulti hai; click par hamesha sahi wali. */
var __categoryPageOpened = false;
function categorySlug(cat){ var s = slugify(cat); return s || "category"; }
function categoryPath(cat){ return snUrl("/category/" + categorySlug(cat)); }
function categorySlugPath(){
  var parts = snRouteParts();
  if (parts.length !== 2 || parts[0] !== "category") return null;
  return parts[1];
}
function findCategoryBySlug(slug){
  var names = [];
  (CAT_LIST || []).forEach(function(c){ if (c && names.indexOf(c) === -1) names.push(c); });
  (CATEGORIES || []).forEach(function(c){ if (c && c.name && names.indexOf(c.name) === -1) names.push(c.name); });
  (PRODUCTS || []).forEach(function(p){ if (p && p.cat && names.indexOf(p.cat) === -1) names.push(p.cat); });
  for (var i = 0; i < names.length; i++){ if (categorySlug(names[i]) === slug) return names[i]; }
  return null;
}
function cleanCategoryUrl(){
  /* Homepage par wapas aate waqt URL /category/... par atka na rahe. */
  try { if (categorySlugPath() !== null) history.replaceState(null, "", pdpHomeUrl()); } catch (e) {}
}
function openCategoryPage(cat, label, push, sort){
  activeCat = cat; maxPrice = null;
  if (sort && ["newest", "price-low", "price-high", "popular"].indexOf(sort) !== -1) collSort = sort;
  renderCats();
  if (push !== false){
    __saveHomeScroll();
    var url = categoryPath(cat);
    if ((location.pathname + location.search) !== url){
      try { history.pushState({ view: "category", cat: cat, label: label || cat }, "", url); } catch (e) {}
    }
  }
  openCollection({ cat: cat, label: label || cat, maxPrice: null });
  return true;
}
function categorySetupLoadStack(cat, label){
  /* Direct load / refresh category URL par: pehle home entry, phir
     category entry — back button homepage par jaye (product/policy
     slug jaisa hi). */
  try {
    history.replaceState({ pdpHome: true, view: "home", scroll: 0 }, "", pdpHomeUrl());
    history.pushState({ view: "category", cat: cat, label: label || cat }, "", categoryPath(cat));
  } catch (e) {}
}
/* V3.10: newsletter ab asal mein save hoti hai (newsletter_subscribers table). Duplicate email (unique store+email) ho to bhi success jaisa jawab — dobara email nahi mangta. Table na ho to saaf error. */ document.getElementById("subForm").onsubmit = async e => { e.preventDefault(); const email = String(document.getElementById("subEmail").value || "").trim(); const msg = document.getElementById("subMsg"); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ msg.textContent = "Sahi email likhein."; return; } msg.textContent = "Subscribe ho raha hai…"; try { const { data, error } = await sb.rpc("subscribe_newsletter", { p_store_id: STORE_ID, p_email: email }); if (error) throw error; if (data === false) throw new Error("subscribe failed"); msg.innerHTML = icon("check", "ic-inline") + " Shukriya! Aap subscribe ho gaye hain."; e.target.reset(); } catch (err) { msg.textContent = "Subscribe nahi ho saka — dobara koshish karein."; } };
$("#backTop").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
/* Tapkart Bug 4 fix (2026-12-08): back-to-top arrow product page par nahi — sirf home par. PDP khula ho to arrow chhupa rahe (warna sticky Buy Now ke upar aa jata hai). */
function updateBackTop(){
  var b = $("#backTop"); if (!b) return;
  var onPdp = !$("#productPage").hidden;
  b.classList.toggle("show", !onPdp && window.scrollY >= 500);
}
window.addEventListener("scroll", updateBackTop, { passive: true });

let toastTimer;
function toast(text){
  const t = $("#toast");
  t.textContent = text; t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ---------- V3.3: Social-proof popups — SIRF MANUAL ENTRIES ----------
   Cycle: pehla popup 8s baad → durationSec dikhaye → hide → intervalSec
   wait → agla entry (tartib se, loop). Entries admin Style tab mein owner
   khud likhta hai (name/product/city/amount/timeText) — koi previous-order
   fetch nahi, koi demo entry nahi, koi "Verified" daawa nahi. timeText
   EXACT waisa dikhta hai jaisa owner ne likha (kabhi compute nahi hota).
   PDP sticky buy bar dikh raha ho to us cycle popup skip hota hai taake
   popup buy buttons par na chadhe; dikhta hua popup bhi bar aate hi chhup
   jata hai (updatePdpSticky mein hook hai). */
let spStarted = false, spTimer = null, spHideTimer = null, spEl = null;
let spIndex = 0;
function spConfig(){
  const st = (SETTINGS && SETTINGS.style && SETTINGS.style.socialProof) || {};
  const entries = Array.isArray(st.entries) ? st.entries.filter(e => e && (e.name || e.product)).map(e => ({ name: String(e.name || ""), product: String(e.product || ""), city: String(e.city || ""), amount: String(e.amount || ""), timeText: String(e.timeText || "") })) : [];
  return {
    enabled: typeof st.enabled === "boolean" ? st.enabled : true,
    intervalSec: Math.max(5, parseInt(st.intervalSec, 10) || 20),
    durationSec: Math.max(1, parseInt(st.durationSec, 10) || 5),
    entries
  };
}
function spHide(schedule){
  if (spEl) spEl.classList.remove("show");
  clearTimeout(spHideTimer);
  if (schedule) spSchedule(spConfig().intervalSec * 1000);
}
function spSchedule(ms){
  clearTimeout(spTimer);
  spTimer = setTimeout(spShowNext, ms);
}
function spShowNext(){
  const cfg = spConfig();
  if (!cfg.enabled){ stopSocialProof(); return; }
  if (!cfg.entries.length){ spSchedule(cfg.intervalSec * 1000); return; }
  const bar = document.getElementById("pdpSticky");
  if (bar && bar.classList.contains("show")){ spSchedule(cfg.intervalSec * 1000); return; }
  const item = cfg.entries[spIndex % cfg.entries.length];
  spIndex++;
  if (!spEl){
    spEl = document.createElement("div");
    spEl.id = "spPopup";
    spEl.className = "sp-popup";
    document.body.appendChild(spEl);
  }
  const initial = esc(String(item.name || "C").charAt(0).toUpperCase());
  const metaParts = [];
  if (item.city) metaParts.push(esc(item.city));
  if (item.amount) metaParts.push("Rs " + esc(item.amount));
  if (item.timeText) metaParts.push(esc(item.timeText));
  spEl.innerHTML = `<button class="sp-close" type="button" aria-label="Band karein">×</button>`
    + `<span class="sp-avatar">${initial}</span>`
    + `<div class="sp-body"><p class="sp-line"><strong>${esc(item.name)}</strong> ne <strong>${esc(item.product)}</strong> order kiya</p>`
    + (metaParts.length ? `<p class="sp-meta">${metaParts.join(" • ")}</p>` : "") + `</div>`;
  spEl.querySelector(".sp-close").onclick = e => { e.stopPropagation(); spHide(true); };
  spEl.onclick = () => {
    const p = PRODUCTS.find(x => x.name === item.product);
    if (p) openProduct(p.id);
  };
  requestAnimationFrame(() => { if (spEl) spEl.classList.add("show"); });
  clearTimeout(spHideTimer);
  spHideTimer = setTimeout(() => spHide(true), cfg.durationSec * 1000);
}
function stopSocialProof(){
  spStarted = false;
  clearTimeout(spTimer); clearTimeout(spHideTimer);
  if (spEl) spEl.classList.remove("show");
}
function startSocialProof(){
  if (!spConfig().enabled){ stopSocialProof(); return; }
  if (spStarted) return;
  spStarted = true;
  spSchedule(8000);
}

/* ---------- Tenant resolution + boot ----------
   Pehle ye tay hota hai ke visitor KIS store par hai, phir hi koi
   products/settings load hote hain (saari queries usi store ki hoti hain).
   Resolution order:
     1) ?store=<slug> URL param  (explicit — na mile to "Store nahi mila")
     2) sessionStorage 'sn_store_slug' (pehle visit se yaad)
     3) custom domain: hostname platform ke apne hosts se alag ho to
        storefront_stores mein custom_domain match
     4) default 'shopnest'
   Stores lookup hi fail ho jaye to FAIL-CLOSED (Module 4): kuch load nahi
   hota, "Store load nahi ho saka" + Retry dikhta hai — kabhi baghair store
   filter ke purana render nahi hota. */
/* Module 1: public storefront data comes from the get_public_storefront RPC
   (server-side projection), NOT from direct table reads. Direct anon SELECT
   on settings/products/categories/storefront_stores is revoked; the RPC is
   the only path. The RPC returns {store, settings, products, categories}
   for ONE resolved store, or null. The full result is cached so
   loadSettings/loadProducts/loadCategories reuse it without a second call. */
let __publicStorefront = null; /* cached RPC result for the resolved store */
async function fetchPublicStorefront(slug){
  /* [STEP5 SPEED] Server page ke saath trimmed data bhejta hai (__SN_BOOT__):
     wahi istemal karo, doosri 315KB RPC (1.5-2.2s) bilkul nahi. Boot na ho
     (middleware fail-open) to 5 min purana local cache foran, RPC peeche
     cache taza karne ke liye. Dono na hon to purani RPC. */
  try {
    var boot = window.__SN_BOOT__;
    if (boot && boot.data && boot.data.store && (boot.__for === slug || boot.data.store.slug === slug)){
      __publicStorefront = boot.data;
      try { localStorage.setItem("sn_boot_" + slug, JSON.stringify({ ts: Date.now(), data: boot.data })); } catch (e) {}
      return boot.data.store || null;
    }
  } catch (e) {}
  try {
    var rawCache = localStorage.getItem("sn_boot_" + slug);
    if (rawCache){
      var parsed = JSON.parse(rawCache);
      if (parsed && parsed.data && parsed.data.store && Date.now() - parsed.ts < 300000){
        __publicStorefront = parsed.data;
        sb.rpc("get_public_storefront", { p_slug: slug }).then(function(res){
          if (res && !res.error && res.data && res.data.store){
            try { localStorage.setItem("sn_boot_" + slug, JSON.stringify({ ts: Date.now(), data: res.data })); } catch (e) {}
          }
        }).catch(function(){});
        return parsed.data.store || null;
      }
    }
  } catch (e) {}
  const { data, error } = await sb.rpc("get_public_storefront", { p_slug: slug });
  if (error) throw error;
  if (!data || typeof data !== "object") return null;
  __publicStorefront = data;
  try { localStorage.setItem("sn_boot_" + slug, JSON.stringify({ ts: Date.now(), data: data })); } catch (e) {}
  return data.store || null;
}
/* [STEP5] Blog article body boot data mein trimmed hoti hai (sirf mojooda
   article ki rehti hai). Doosre article par jaayein aur body khaali ho to
   aik dafa RPC se fresh settings le kar body bhar do, phir dobara kholo. */
let __snBlogBodyFetched = false;
async function snEnsureBlogBody(slug){
  try {
    var posts = (SETTINGS && Array.isArray(SETTINGS.blogPosts)) ? SETTINGS.blogPosts : [];
    var post = posts.find(function(b){ return b && (b.slug === slug || slugify(b.title) === slug); });
    if (!post || (post.body && String(post.body).trim())) return false;
    if (__snBlogBodyFetched) return false;
    __snBlogBodyFetched = true;
    const { data, error } = await sb.rpc("get_public_storefront", { p_slug: STORE_SLUG });
    if (error || !data || !data.settings) return false;
    __publicStorefront = data;
    SETTINGS = mergeSettings(data.settings);
    return true;
  } catch (e) { return false; }
}
async function fetchStorefrontRow(slug){
  /* Kept as a thin wrapper (callers expect a store row). */
  return fetchPublicStorefront(slug);
}
async function resolveStore(){
  const paramSlug = (new URLSearchParams(location.search).get("store") || "").trim().toLowerCase();
  let slug = null;
  let explicit = false;
  let preRow = null; /* F-19: custom-domain RPC ka result — dobara fetch nahi hota. */
  if (paramSlug){
    slug = paramSlug; explicit = true;
    try { sessionStorage.setItem("sn_store_slug", slug); } catch (e) {}
  } else {
    try { slug = sessionStorage.getItem("sn_store_slug") || null; } catch (e) {}
    if (!slug){
      const host = (location.hostname || "").toLowerCase();
      if (host && !PLATFORM_HOSTS.includes(host)){
        /* Module 1: resolve a custom domain via the RPC (it tries the host
           as a slug, then as a custom_domain). No direct view query.
           F-19: is call ka result preRow mein rehta hai — neeche dobara
           get_public_storefront call nahi hoti (boot = EK RPC). */
        try {
          preRow = await fetchPublicStorefront(host);
          if (preRow && preRow.slug){
            slug = preRow.slug;
            try { sessionStorage.setItem("sn_store_slug", slug); } catch (e) {}
          } else { preRow = null; }
        } catch (e) { preRow = null; /* RPC fail — default/fallback neeche sambhal lega */ }
      }
    }
    if (!slug) slug = "shopnest";
  }
  STORE_SLUG = slug;
  /* F-19: custom-domain boot pehle hi resolve ho chuka ho to dobara RPC nahi. */
  let row = preRow;
  if (!row){
    try {
      row = await fetchStorefrontRow(slug);
    } catch (e) {
      console.warn("Store resolution fail — single-tenant fallback render.", e);
      STORE = null; STORE_ID = null;
      return "fallback";
    }
  }
  if (!row){
    if (explicit) return "notfound";
    if (slug !== "shopnest"){
      /* Session ka purana slug ab mojood nahi — saaf karke default try karein. */
      try { sessionStorage.removeItem("sn_store_slug"); } catch (e) {}
      STORE_SLUG = "shopnest";
      try { row = await fetchStorefrontRow("shopnest"); } catch (e) { row = null; }
      if (!row){ STORE = null; STORE_ID = null; return "fallback"; }
    } else {
      /* View hai lekin default store bhi nahi — purana single-tenant render. */
      STORE = null; STORE_ID = null;
      return "fallback";
    }
  }
  STORE = row;
  STORE_SLUG = row.slug || STORE_SLUG;
  if (row.status === "suspended") return "suspended";
  STORE_ID = row.id || null;
  return "ok";
}
/* Module 4: notice actions — Retry + Platform-home link. showStoreError
   (lookup fail) aur suspended notice dono mein Retry ka matlab hai (store
   dobara resolve hota hai); notfound par Retry bekaar hai (galat slug URL
   mein phir se aayega), is liye wahan sirf Platform-home link hota hai. */
function storeNoticeActions(withRetry){
  const box = $("#storeNotice");
  if (!box) return;
  let actions = $("#storeNoticeActions");
  if (!actions){
    actions = document.createElement("div");
    actions.id = "storeNoticeActions";
    actions.className = "store-notice-actions";
    actions.style.cssText = "display:flex;gap:10px;justify-content:center;margin-top:18px;flex-wrap:wrap";
    const card = box.querySelector(".store-notice-card");
    if (card) card.appendChild(actions);
  }
  actions.innerHTML = "";
  if (withRetry){
    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.id = "storeRetryBtn";
    retryBtn.className = "btn primary";
    retryBtn.textContent = "Dobara try karein";
    retryBtn.onclick = function(){ retryBoot(); };
    actions.appendChild(retryBtn);
  }
  const homeLink = document.createElement("a");
  homeLink.id = "storeHomeLink";
  homeLink.className = "btn outline";
  homeLink.href = "https://imalirazamansha.github.io/webalibabamarketingpro/shopnest.html";
  homeLink.textContent = "Platform home";
  actions.appendChild(homeLink);
}
function showStoreNotice(title, msg, withRetry){
  document.body.classList.add("store-closed");
  const box = $("#storeNotice");
  if (box){
    $("#noticeTitle").textContent = title;
    $("#noticeText").textContent = msg;
    storeNoticeActions(!!withRetry);
    box.hidden = false;
  }
  document.title = title;
}
/* Module 4: lookup-fail error state — Retry + platform-home link. */
function showStoreError(){
  document.body.classList.add("store-closed");
  const box = $("#storeNotice");
  if (box){
    $("#noticeTitle").textContent = "Store load nahi ho saka";
    $("#noticeText").textContent = "Store load nahi ho saka — internet check karke dobara try karein.";
    storeNoticeActions(true);
    box.hidden = false;
  }
  document.title = "Store load nahi ho saka";
}
/* Module 4: Retry — store resolution + boot dobara chalayeing. */
async function retryBoot(){
  const box = $("#storeNotice");
  if (box) box.hidden = true;
  document.body.classList.remove("store-closed");
  /* Stale session slug saaf karein — warna retry wahi purani slug se fail hota hai. */
  try { sessionStorage.removeItem("sn_store_slug"); } catch (e) {}
  PRODUCTS = [];
  CATEGORIES = [];
  STORE = null;
  STORE_ID = null;
  await boot();
}
/* SPEED FIX (2026-12-25): loader ab lazmi intezaar nahi karwata — 900ms wali
   shart khatam. hideStoreLoader() boot ke shuru mein hi chal jata hai taake
   header/skeleton foran nazar aaye aur data peeche bharta rahe (RPC ka
   1.5-2.2s intezaar customer ko khaali loader nahi dikhata). Fade-out waisa
   hi hai; skeleton renderGrid products aate hi badal dega. Idempotent. */
let __loaderHidden = false;
function hideStoreLoader(){ try{ var el=document.getElementById("storeLoader"); if(el&&el.parentNode) el.parentNode.removeChild(el); }catch(e){} }
   function showSkeletons(n){
     const g = document.getElementById("grid");
     if (!g) return;
     const one = '<article class="card sk-card" aria-hidden="true"><div class="sk-img"></div><div class="sk-body"><div class="sk-line sk-title"></div><div class="sk-line sk-price"></div><div class="sk-line sk-btn"></div></div></article>';
     g.innerHTML = one.repeat(n || 8);
}
async function boot(){
     showSkeletons(8);
     hideStoreLoader(); /* SPEED FIX: skeleton foran dikhayen, RPC peeche chale */
     const mode = await resolveStore();
     if (mode === "suspended"){
            showStoreNotice("Store band hai", "Ye store filhal band hai — jald wapis aayega.", true);
            hideStoreLoader();
            return;
     }
     if (mode === "notfound"){
            showStoreNotice("Store nahi mila", "Ye store nahi mila — link check karke dobara try karein.", false);
            hideStoreLoader();
            return;
     }
     if (mode === "fallback"){
            /* Module 4: fail-closed — lookup fail ho to kuch load na karein. */
            showStoreError();
            hideStoreLoader();
            return;
     }
     /* mode "ok": cart is store ke slug se load karein. */
     CART_KEY = "shopnest_cart_" + STORE_SLUG;
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || "{}") || {}; } catch (e) { cart = {}; }
  if (!cart || typeof cart !== "object" || Array.isArray(cart)) cart = {};
     trackPage("home"); /* pehla pageview — showPage init par nahi chalta */
     startPresence(); /* live visitors heartbeat shuru */
  /* SPEED FIX (2026-12-25): loader boot par hi hat chuka hota hai; ye calls
     sirf safety hain (idempotent). */
     loadSettings().then(hideStoreLoader, hideStoreLoader);
     loadProducts().catch(function(){});
     setTimeout(hideStoreLoader, 5000);
}

/* Footer ki default "Help & Policies" column ka HTML — footer_links (V2) set
   hon to renderFooterLinks isay Quick Links se badal deta hai, aur khaali hon
   to yehi wapis lagta hai. Pehli applySettings() se pehle capture lazmi hai. */
const DEFAULT_HELP_HTML = $("#footerHelpLinks") ? $("#footerHelpLinks").innerHTML : "";

applySettings();
renderFaq();
boot();


/* ===== [LANDING] Product landing pages (2026-12-31) =====
   Admin Products tab se bante hain (SETTINGS.landingPages). Har product ka
   aik hi page, store par list nahi, sirf direct link /<slug> ya
   ?landing=<slug>. Customer page asal PDP hi hai (openProduct reuse),
   sirf navigation/Add to Cart band. Qeemat snapshot ki hai lekin order
   server create_order mein landing record se dobara parhta hai. */
function landingList(){ return ((SETTINGS && Array.isArray(SETTINGS.landingPages)) ? SETTINGS.landingPages : []).filter(function(x){ return x && x.slug && x.active !== false; }); }
function findLanding(slug){ slug = String(slug || "").trim().toLowerCase(); return landingList().find(function(x){ return x.slug === slug; }) || null; }
function landingSlugFromUrl(){
  try { var q = new URLSearchParams(location.search).get("landing"); if (q) return q.trim().toLowerCase(); } catch (e) {}
  var seg = snRouteParts().join("/");
  if (!seg || seg.indexOf("/") !== -1) return null;
  if (/\.[a-z0-9]+$/i.test(seg)) return null;
  return seg.toLowerCase();
}
function landingPseudoProduct(lp){
  var parent = PRODUCTS.find(function(x){ return x.id === Number(lp.productId); });
  if (!parent) return null;
  var p = Object.assign({}, parent, {
    name: lp.name || parent.name, price: Number(lp.price) || 0,
    old: Number(lp.old) > 0 ? Number(lp.old) : null,
    cat: lp.cat || parent.cat, img: lp.img || parent.img,
    gallery: Array.isArray(lp.gallery) ? lp.gallery : [],
    desc: lp.desc || "", rating: Number(lp.rating) || parent.rating,
    reviews: Number(lp.reviews) || 0,
    delivery_fee: Number(lp.delivery_fee) || 0,
    discount_pct: Number(lp.discount_pct) > 0 ? Number(lp.discount_pct) : null,
    featured: lp.featured === true, fabric: lp.fabric || null,
    stock: parent.stock, active: true, seo_noindex: true
  });
  p.options = Object.assign({}, parent.options || {}, {
    sizes: Array.isArray(lp.sizes) ? lp.sizes : [],
    colors: Array.isArray(lp.colors) ? lp.colors : [],
    video_url: null
  });
  return p;
}
function landingContextFromUrl(preferredSlug){
  var slug = preferredSlug || landingSlugFromUrl();
  if (!slug) return null;
  var lp = findLanding(slug);
  if (!lp) return null;
  var p = landingPseudoProduct(lp);
  if (!p) return null;
  LANDING_PAGE = lp; LANDING_PRODUCT = p;
  document.body.classList.add("landing-open");
  return lp;
}
var __landingBackGuard = false;
function landingBackTrap(){
  /* Landing URL par hi trap entry: back press is entry par aata hai aur
     popstate guard isay dobara push kar deta hai, is liye home kabhi
     nahi khulta aur customer landing par hi rehta hai. */
  try { history.pushState({ view: "landing", landingSlug: LANDING_PAGE ? LANDING_PAGE.slug : null }, "", location.pathname + location.search); } catch (e) {}
}
function landingInstallBackGuard(){
  if (__landingBackGuard || !LANDING_PAGE) return;
  __landingBackGuard = true;
  try { history.replaceState({ view: "landing", landingSlug: LANDING_PAGE.slug }, "", location.pathname + location.search); } catch (e) {}
  landingBackTrap();
}
function landingRoute(){
  var lp = landingContextFromUrl();
  if (!lp) return false;
  openProduct(LANDING_PRODUCT.id, false);
  landingInstallBackGuard();
  return true;
}
function openLandingWhatsApp(){
  if (!LANDING_PAGE || !LANDING_PRODUCT) return;
  var wa = waDigits();
  if (!wa){ toast("WhatsApp number set nahi hai"); return; }
  var variant = variantText(pdpVariant);
  var text = "Assalam o alaikum, mujhe " + LANDING_PRODUCT.name + " order karna hai (" + fmt(LANDING_PRODUCT.price) + ")"
    + (variant ? " — " + variant : "") + ", quantity " + pdpQty + ".";
  window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(text), "_blank", "noopener");
}

/* ===== [FUNNEL] Campaign landing pages (2026-12-19) =====
   Admin Content tab se bante hain (SETTINGS.funnelPages). Sirf link se
   khulte hain: /<slug> ya ?funnel=<slug>. Store navigation/menu/sitemap
   mein nahi aate. Qeemat hamesha asal product ki hai (checkout wahi
   leta hai), oldPrice sirf kata hua dikhane ke liye hai. */
function funnelList(){ return ((SETTINGS && Array.isArray(SETTINGS.funnelPages)) ? SETTINGS.funnelPages : []).filter(function(f){ return f && f.slug && f.active !== false; }); }
function findFunnel(slug){ slug = String(slug || "").trim().toLowerCase(); return funnelList().find(function(f){ return f.slug === slug; }) || null; }
function funnelSlugFromUrl(){
  try { var q = new URLSearchParams(location.search).get("funnel"); if (q) return q.trim().toLowerCase(); } catch (e) {}
  var seg = snRouteParts().join("/");
  if (!seg || seg.indexOf("/") !== -1) return null;
  if (/\.[a-z0-9]+$/i.test(seg)) return null;
  return seg.toLowerCase();
}
function funnelProduct(f){
  if (!f) return null;
  if (f.productId) { var p = findP(f.productId); if (p) return p; }
  if (f.productSlug) return findBySlug(f.productSlug);
  return null;
}
function funnelLines(t){ return String(t || "").split(/\n/).map(function(x){ return x.trim(); }).filter(Boolean); }
function openFunnel(f){
  var p = funnelProduct(f);
  var el = document.getElementById("funnelPage");
  if (!el || !p) return false;
  var price = Number(p.price) || 0;
  var old = Number(f.oldPrice) || 0;
  var off = (old > price && price > 0) ? Math.round((1 - price / old) * 100) : 0;
  var img = String(f.img || "").trim() || p.img || "";
  var wa = String(SETTINGS.whatsapp_number || (SETTINGS.profile && SETTINGS.profile.phone) || (STORE && STORE.phone) || "").replace(/\D/g, "");
  var waText = encodeURIComponent("Assalam o alaikum, mujhe " + p.name + " order karna hai (" + fmt(price) + ").");
  var benefits = funnelLines(f.benefits);
  var steps = funnelLines(f.steps);
  var faqs = funnelLines(f.faqs).map(function(l){ var i = l.indexOf("|"); return i === -1 ? { q: l, a: "" } : { q: l.slice(0, i).trim(), a: l.slice(i + 1).trim() }; });
  var priceHtml = '<span class="fn-now">' + fmt(price) + '</span>' + (old > price ? '<span class="fn-old">' + fmt(old) + '</span><span class="fn-save">' + fmt(old - price) + ' bachat</span>' : '');
  el.innerHTML =
    '<div class="fn-strip">CASH ON DELIVERY &nbsp;|&nbsp; FREE DELIVERY</div>' +
    '<div class="fn-wrap">' +
    '<div class="fn-head"><div class="fn-logo">' + esc(SETTINGS.store_name || "Store") + '</div></div>' +
    '<div class="fn-hero"><h1>' + esc(f.headline || p.name) + '</h1>' + (f.sub ? '<p>' + esc(f.sub) + '</p>' : '') + '</div>' +
    (img ? '<div class="fn-img"><img src="' + imgSrc(img) + '" alt="' + esc(p.name) + '">' + (off ? '<span class="fn-off">' + off + '% OFF</span>' : '') + '</div>' : '') +
    '<div class="fn-body">' +
    '<div class="fn-price">' + priceHtml + '</div>' +
    '<div class="fn-free">Free Delivery hai, ghar baithe order karein aur paisay parcel milne par dein.</div>' +
    '<div class="fn-trust"><div><span>💵</span>Cash on<br>Delivery</div><div><span>🚚</span>3–5 Days<br>Delivery</div><div><span>✅</span>Quality<br>Checked</div></div>' +
    '<button class="fn-buy" type="button" data-fn-buy>Abhi Order Karein</button>' +
    (wa ? '<a class="fn-wa" href="https://wa.me/' + wa + '?text=' + waText + '" target="_blank" rel="noopener">WhatsApp Par Order Karein</a>' : '') +
    (f.desc ? '<p class="fn-desc">' + esc(f.desc) + '</p>' : '') +
    '<p class="fn-note">Order ke baad WhatsApp par confirm hoga, phir parcel bheja jayega. Kharab nikle to replacement milegi.</p>' +
    '</div>' +
    (benefits.length ? '<div class="fn-sec"><h3>Ye kyun pasand kiya jata hai?</h3>' + benefits.map(function(b){ var i = b.indexOf("|"); var t = i === -1 ? b : b.slice(0, i).trim(); var d = i === -1 ? "" : b.slice(i + 1).trim(); return '<div class="fn-benefit"><i>✓</i><div><strong>' + esc(t) + '</strong>' + (d ? '<br>' + esc(d) : '') + '</div></div>'; }).join("") + '</div>' : '') +
    (steps.length ? '<div class="fn-sec"><h3>Istemaal bohat asaan hai</h3>' + steps.map(function(s, i){ var j = s.indexOf("|"); var t = j === -1 ? s : s.slice(0, j).trim(); var d = j === -1 ? "" : s.slice(j + 1).trim(); return '<div class="fn-step"><b>' + (i + 1) + '</b><p><strong>' + esc(t) + '</strong>' + (d ? '<br>' + esc(d) : '') + '</p></div>'; }).join("") + '</div>' : '') +
    '<div class="fn-sec"><div class="fn-offer"><div class="fn-offer-t">Aaj ki qeemat</div><div class="fn-price">' + priceHtml + '</div><p>Free Delivery ke saath. Paisay parcel milne par dein, pehle kuch nahi dena.</p><button class="fn-buy" type="button" data-fn-buy>Abhi Order Karein</button></div></div>' +
    (faqs.length ? '<div class="fn-sec"><h3>Aksar poochay janay walay sawal</h3>' + faqs.map(function(x){ return '<div class="fn-faq"><b>' + esc(x.q) + '</b>' + (x.a ? '<p>' + esc(x.a) + '</p>' : '') + '</div>'; }).join("") + '</div>' : '') +
    '<div class="fn-sticky"><div class="fn-sticky-p">' + fmt(price) + '</div><button type="button" data-fn-buy>Abhi Order Karein</button></div>' +
    '</div>';
  el.querySelectorAll("[data-fn-buy]").forEach(function(b){ b.onclick = function(){ buyNow(p.id, 1); }; });
  document.title = (f.headline || p.name) + " | " + (SETTINGS.store_name || "");
  document.body.classList.add("funnel-open");
  showPage("funnelPage");
  try { if (typeof metaViewContent === "function") metaViewContent(p); } catch (e) {}
  return true;
}
function funnelRoute(){
  var slug = funnelSlugFromUrl();
  if (!slug) return false;
  var f = findFunnel(slug);
  if (!f) return false;
  return openFunnel(f);
}

/* [PRODUCT-VIDEO] Floating video bottom-left, sirf product page par (funnel par nahi). */
function hideFloatVideo(){ var el=document.getElementById("pdpFloatVideo"); if(el){ var v=el.querySelector("video"); if(v){ v.pause(); v.removeAttribute("src"); v.load(); } el.remove(); } }
function showFloatVideo(p){
  hideFloatVideo();
  var url = p && p.options && typeof p.options.video_url === "string" ? p.options.video_url.trim() : "";
  if (!url || !/^https?:\/\//i.test(url)) return;
  var box=document.createElement("div"); box.id="pdpFloatVideo";
  box.style.cssText="position:fixed;left:12px;bottom:84px;width:104px;aspect-ratio:9/16;max-height:190px;z-index:60;border-radius:14px;overflow:hidden;box-shadow:0 8px 28px rgba(0,0,0,.35);background:#000;cursor:pointer";
  var v=document.createElement("video"); v.src=url; v.muted=true; v.loop=true; v.playsInline=true; v.autoplay=true; v.preload="metadata";
  v.style.cssText="width:100%;height:100%;object-fit:cover;display:block";
  var close=document.createElement("button"); close.type="button"; close.textContent="✕"; close.setAttribute("aria-label","Video band karein");
  close.style.cssText="position:absolute;top:4px;right:4px;width:24px;height:24px;border:0;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:13px;line-height:1;cursor:pointer;z-index:2";
  close.onclick=function(e){ e.stopPropagation(); hideFloatVideo(); };
  box.onclick=function(){
    if (box.dataset.big){ box.dataset.big=""; box.style.width=(v.videoWidth>v.videoHeight)?"160px":"104px"; box.style.maxHeight="190px"; v.muted=true; }
    else { box.dataset.big="1"; box.style.width=(v.videoWidth>v.videoHeight)?"min(92vw,560px)":"min(78vw,320px)"; box.style.maxHeight="78vh"; v.muted=false; }
    v.play().catch(function(){});
  };
  v.addEventListener("loadedmetadata", function(){
    if (v.videoWidth && v.videoHeight){
      box.style.aspectRatio = v.videoWidth + "/" + v.videoHeight;
      if (v.videoWidth > v.videoHeight && !box.dataset.big) box.style.width = "160px";
    }
  });
  box.style.touchAction="none";
  var drag=null;
  box.addEventListener("pointerdown",function(e){ if(e.target===close) return; var r=box.getBoundingClientRect(); drag={x:e.clientX-r.left,y:e.clientY-r.top,moved:false}; try{box.setPointerCapture(e.pointerId);}catch(err){} });
  box.addEventListener("pointermove",function(e){ if(!drag) return; var nx=e.clientX-drag.x, ny=e.clientY-drag.y; if(Math.abs(nx-box.getBoundingClientRect().left)>4||Math.abs(ny-box.getBoundingClientRect().top)>4) drag.moved=true; if(drag.moved){ box.style.left=Math.max(0,Math.min(window.innerWidth-box.offsetWidth,nx))+"px"; box.style.top=Math.max(0,Math.min(window.innerHeight-box.offsetHeight,ny))+"px"; box.style.bottom="auto"; } });
  box.addEventListener("pointerup",function(){ if(drag&&drag.moved){ box.dataset.dragged="1"; setTimeout(function(){box.dataset.dragged="";},50); } drag=null; });
  var __oc=box.onclick; box.onclick=function(e){ if(box.dataset.dragged) return; __oc(e); };
  box.appendChild(v); box.appendChild(close); document.body.appendChild(box);
  v.play().catch(function(){});
}

/* [COMPACT-2026-12-20] arrows, cart popup, coupon visibility */
(function(){
  var prev=document.getElementById("pdpPrev"), next=document.getElementById("pdpNext");
  if(prev) prev.onclick=function(){ pdpGalShow(pdpGalIdx-1); pdpGalStart(); };
  if(next) next.onclick=function(){ pdpGalShow(pdpGalIdx+1); pdpGalStart(); };
})();
function showCartPopup(p,qty){
  var old=document.getElementById("cartPopup"); if(old) old.remove();
  var total=cartSubtotal();
  var box=document.createElement("div"); box.id="cartPopup";
  box.innerHTML='<div class="cp-sheet"><button type="button" class="cp-x" id="cpCloseBtn" aria-label="Close">✕</button><div class="cp-handle"></div>'+
   '<div class="cp-head"><div class="cp-tick"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg></div><div><b>Added to Cart</b><div style="font-size:12px;color:#5b6b7c">'+esc(p.name)+'</div></div><div style="margin-left:auto;font-weight:800">'+fmt(Number(p.price)*qty)+'</div></div>'+
   '<div class="cp-row"><span>Delivery</span><b style="color:#00A67E">FREE</b></div>'+
   '<div class="cp-total"><span>Total</span><span>'+fmt(total)+'</span></div>'+
   '<button type="button" class="cp-order" id="cpOrderBtn">ORDER NOW - Cash on Delivery</button>'+
   '<button type="button" class="cp-cont" id="cpContBtn">Continue Shopping</button>'+
   '<div style="text-align:center;font-size:11.5px;color:#5b6b7c;margin-top:10px">Paisay parcel milne par dein • 3-5 din delivery</div></div>';
  document.body.appendChild(box);
  box.onclick=function(e){ if(e.target===box) box.remove(); };
  document.getElementById("cpContBtn").onclick=function(){ box.remove(); }; var cx=document.getElementById("cpCloseBtn"); if(cx) cx.onclick=function(){ box.remove(); };
  document.getElementById("cpOrderBtn").onclick=function(){ box.remove(); checkoutState={source:"cart",entries:cartEntries()}; showCheckoutPage(); };
}
var __origAddToCart = addToCart;
addToCart = function(id,qty,variant){ var added = __origAddToCart(id,qty,variant); var p=findP(id); if(added > 0 && p && !document.getElementById("productPage").hidden) showCartPopup(p,added); return added; };
async function refreshCouponVisibility(){
  var box=document.getElementById("couponBox"); if(!box) return;
  try{ var r=await sb.rpc("has_active_coupon", STORE_ID?{p_store:STORE_ID}:{}); box.hidden = !(r && r.data===true); }
  catch(e){ box.hidden=true; }
}

/* [COMPACT-FIX4] WhatsApp float sirf product page par hide */
setInterval(function(){ var wa=document.getElementById("waFloat"), pp=document.getElementById("productPage"); var cp=document.getElementById("checkoutPage"); if(wa&&pp) wa.style.display = (!pp.hidden || (cp&&!cp.hidden)) ? "none" : ""; },400);
