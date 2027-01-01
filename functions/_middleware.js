// [SERVER-META] (2026-12-12): WhatsApp/Facebook share preview ke liye
// server-side meta. Preview crawler JS nahi chalata, is liye product /
// category / policy / home ke document HTML mein title + meta description
// + og:/twitter: tags server par lagaye jate hain. Normal visitor ko SPA
// bilkul waisa hi milta hai. FAIL-OPEN rule: koi bhi error/timeout ho to
// asal index.html baghair tabdeeli ke serve hota hai — store kabhi is
// code ki wajah se nahi rukega. Admin (p-x7k94f) aur assets intercept
// nahi hote (_routes.json + neeche route check dono).
// Data: wahi public get_public_storefront RPC + anon key jo storefront
// script.js use karta hai (public data, koi secret nahi).

const SUPABASE_URL = "https://vyiwiqcbituttdjgsuwe.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ5aXdpcWNiaXR1dHRkamdzdXdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1MTQ0MTYsImV4cCI6MjEwODA5MDQxNn0.fQDW8_b27GzTpu5XBi_Nqw12mmJlJodE0yB3Ei1KLNo";
const RPC_TIMEOUT_MS = 3500; // [STEP6] RPC asal 1.5-2.2s (315KB), 1500 par theme aksar timeout ho jata tha
const CACHE_TTL_SECONDS = 300; // [STEP5] page edge-cache 5 min (data cache bhi 300s)
const INDEXNOW_KEY = "a7f3c9e21b4d48f0a6c5e9d2b8173f4a";
const PLATFORM_HOSTS = ["localhost", "127.0.0.1", "imalirazamansha.github.io"];
// script.js SLUG_RESERVED ki exact copy — in slugs ko product nahi samajhna.
const SLUG_RESERVED = ["admin", "cart", "checkout", "search", "login", "api", "pages", "product", "category", "categories", "home", "shop", "account", "track", "order", "orders", "wishlist", "compare", "sitemap", "robots", "shipping-policy", "refund-policy", "privacy-policy", "terms-of-service", "contact-us", "blog"];
const POLICY_TITLES = {
  "shipping-policy": "Shipping Policy",
  "refund-policy": "Refund Policy",
  "privacy-policy": "Privacy Policy",
  "terms-of-service": "Terms of Service",
  "contact-us": "Contact Us"
};

function slugify(name) {
  return String(name == null ? "" : name).toLowerCase().trim()
    .replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-").replace(/^-+|-+$/g, "");
}

// script.js buildSlugMap ki exact copy (RPC products ki tartib wahi hai jo
// storefront use karta hai, is liye duplicate/reserved slugs bhi match honge).
function buildSlugMap(products) {
  const bySlug = {};
  const used = {};
  (products || []).forEach(function (p) {
    let s = slugify(p && p.name);
    if (!s) s = "product-" + (p && p.id);
    if (SLUG_RESERVED.indexOf(s) !== -1) s = s + "-" + (p && p.id);
    while (used[s]) s = s + "-" + (p && p.id);
    used[s] = true;
    bySlug[s] = p;
  });
  return bySlug;
}

function cleanText(v) {
  let s = String(v == null ? "" : v).replace(/<[^>]*>/g, " ");
  s = s.split("&nbsp;").join(" ").split("&amp;").join("&")
    .split("&quot;").join('"').split("&#39;").join("'");
  s = s.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ");
  return s.trim();
}

function truncate(s, max) {
  s = String(s || "");
  if (s.length <= max) return s;
  let cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  if (sp > max * 0.6) cut = cut.slice(0, sp);
  return cut.trim() + "…";
}

function escAttr(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function absoluteImage(img, origin) {
  const t = String(img || "").trim();
  if (!t || /^data:/i.test(t) || /^javascript:/i.test(t)) return "";
  try { return new URL(t, origin + "/").href; } catch (e) { return ""; }
}

async function fetchStorefront(slug) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, RPC_TIMEOUT_MS) : null;
  try {
    const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/get_public_storefront", {
      method: "POST",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": "Bearer " + SUPABASE_ANON_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ p_slug: slug }),
      signal: ctrl ? ctrl.signal : undefined
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data !== "object" || !data.store) return null;
    return data;
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Storefront resolveStore jaisa: ?store= pehle, warna hostname (RPC slug
// phir custom_domain try karta hai), warna default shopnest.
// [STEP6] Storefront data edge-cache: aik route par RPC ho jaye to baaki
// routes (home/product/category/blog/contact/policy/cart/checkout) ko theme
// cache se foran milta hai, har route par 2s RPC nahi. Sirf kamyab data
// cache hota hai, 300s. Theme badle to server-paint max 5 min purana ho
// sakta hai; client applyTheme RPC ke baad waisay hi theek kar deta hai.
// Fail-open: cache ki koi ghalti ho to seedha RPC, page kabhi nahi rukta.
async function resolveStorefront(url, context) {
  const param = (url.searchParams.get("store") || "").trim().toLowerCase();
  const host = (url.hostname || "").toLowerCase();
  const keySlug = param || ((host && PLATFORM_HOSTS.indexOf(host) === -1) ? host : "shopnest");
  const cache = (typeof caches !== "undefined" && caches.default) ? caches.default : null;
  const cacheKey = url.origin + "/__sn_storefront_cache__?store=" + encodeURIComponent(keySlug) + "&__v=landing37";
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) { const d = await hit.json(); if (d && d.store) return d; }
    } catch (e) {}
  }
  let data = null;
  if (param) data = await fetchStorefront(param);
  else if (host && PLATFORM_HOSTS.indexOf(host) === -1) data = (await fetchStorefront(host)) || (await fetchStorefront("shopnest"));
  else data = await fetchStorefront("shopnest");
  if (data && cache) {
    try {
      const put = cache.put(cacheKey, new Response(JSON.stringify(data), { headers: { "content-type": "application/json", "cache-control": "public, s-maxage=300" } }));
      if (context && context.waitUntil) context.waitUntil(put); else await put;
    } catch (e) {}
  }
  return data;
}

function storeName(data) {
  const s = (data && data.settings) || {};
  return cleanText(s.store_name) || cleanText(data && data.store && data.store.name) || "ShopNest";
}

function blogPostsOf(data) {
  const s = (data && data.settings) || {};
  const list = Array.isArray(s.blogPosts) ? s.blogPosts : [];
  const used = {};
  return list.filter(function (b) { return b && cleanText(b.title); }).map(function (b) {
    let slug = slugify(b.slug) || slugify(b.title) || "post";
    while (used[slug]) slug = slug + "-2";
    used[slug] = true;
    return { title: cleanText(b.title), excerpt: cleanText(b.excerpt), img: b.img || "", body: String(b.body || ""), date: cleanText(b.date), slug: slug, seoTitle: cleanText(b.seoTitle), imgAlt: cleanText(b.imgAlt), authorName: cleanText(b.authorName), authorRole: cleanText(b.authorRole), authorImg: b.authorImg || "" };
  });
}

function metaForRoute(route, data, url) {
  const settings = (data && data.settings) || {};
  const store = storeName(data);
  const logo = absoluteImage(settings.logo_url, url.origin);
  const favicon = absoluteImage(settings.favicon_url, url.origin) || logo;
  if (route.kind === "home") {
    return {
      kind: "home",
      title: cleanText(settings.seo_title) || (store + " | Pakistan Ka Smart Store"),
      desc: truncate(cleanText(settings.seo_description) ||
        "Smart gadgets and everyday essentials with Cash on Delivery across Pakistan.", 200),
      image: logo, favicon: favicon, schema: schemaFor(route, data, url, store, logo), noindex: false
    };
  }
  if (route.kind === "policy") {
    const t = POLICY_TITLES[route.slug];
    return {
      kind: "policy",
      title: t + " | " + store,
      desc: t + " | " + store + ". Cash on Delivery across Pakistan.",
      image: logo, favicon: favicon, schema: schemaFor(route, data, url, store, logo), noindex: false
    };
  }
  if (route.kind === "category") {
    const cats = Array.isArray(data.categories) ? data.categories : [];
    let cat = null;
    for (const c of cats) {
      if (c && slugify(c.name) === route.slug) { cat = c; break; }
    }
    if (!cat) {
      // Categories table khaali ho to products se naam dhoondein (storefront fallback).
      const products = Array.isArray(data.products) ? data.products : [];
      for (const p of products) {
        if (p && slugify(p.cat) === route.slug) { cat = { name: p.cat, image: "" }; break; }
      }
    }
    if (!cat) return null;
    const name = cleanText(cat.name);
    return {
      kind: "category",
      title: name + " | " + store,
      desc: truncate(name + " products | " + store + " par Cash on Delivery ke saath order karein.", 200),
      image: absoluteImage(cat.image, url.origin) || logo, favicon: favicon, schema: schemaFor(route, data, url, store, logo), noindex: false
    };
  }
  if (route.kind === "blog") {
    return {
      kind: "blog", title: "Blog | " + store,
      desc: truncate("Buying guides aur tips | " + store + ". Cash on Delivery across Pakistan.", 200),
      image: logo, favicon: favicon, schema: schemaFor(route, data, url, store, logo), noindex: false
    };
  }
  if (route.kind === "blogpost") {
    const post = blogPostsOf(data).find(function (b) { return b.slug === route.slug; });
    if (!post) return null;
    return {
      kind: "blogpost", title: (function(){ var bt = truncate(post.seoTitle || post.title, 70); return bt.toLowerCase().endsWith("| " + String(store).toLowerCase()) ? bt : bt + " | " + store; })(),
      desc: truncate(post.excerpt || cleanText(post.body) || post.title, 200),
      image: absoluteImage(post.img, url.origin) || logo,
      favicon: favicon, schema: schemaFor(route, data, url, store, logo), noindex: false
    };
  }
  // product
  const products = Array.isArray(data.products) ? data.products : [];
  const p = buildSlugMap(products)[route.slug];
  if (!p) return null;
  const customTitle = cleanText(p.seo_title);
  const title = customTitle ? truncate(customTitle, 70)
    : ((cleanText(p.name) || "Product") + " | " + store);
  const customDesc = cleanText(p.seo_description);
  const desc = customDesc ? truncate(customDesc, 200)
    : (cleanText(p.desc) ? truncate(cleanText(p.desc), 155)
      : ((cleanText(p.name) || "Product") + " | " + store + " par Cash on Delivery ke saath order karein."));
  return {
    kind: "product", title: title, desc: desc,
    image: absoluteImage(p.img, url.origin) || logo,
    favicon: favicon, schema: schemaFor(route, data, url, store, logo), noindex: p.seo_noindex === true
  };
}

// [STEP2] Product breadcrumb ke liye canonical category item.
// Naam ki pehchan naram hai (& / and, punctuation, spaces) taake product
// par likha cat naam categories list ke asal naam se mil jaye.
function normCatName(v) {
  return cleanText(v).toLowerCase().replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/ {2,}/g, " ");
}
function categoryCrumbItem(p, data) {
  const rawCat = cleanText(p && p.cat);
  if (!rawCat) return null;
  const rawSlug = slugify(rawCat);
  if (!rawSlug || rawSlug === "all" || SLUG_RESERVED.indexOf(rawSlug) !== -1) return null;
  const cats = Array.isArray(data && data.categories) ? data.categories : [];
  for (const c of cats) {
    if (!c || !cleanText(c.name)) continue;
    if (slugify(c.name) === rawSlug || normCatName(c.name) === normCatName(rawCat)) {
      const s = slugify(c.name);
      if (s && s !== "all" && SLUG_RESERVED.indexOf(s) === -1) {
        return [cleanText(c.name), "/category/" + s];
      }
    }
  }
  return [rawCat, "/category/" + rawSlug];
}

function schemaFor(route, data, url, store, logo) {
  const settings = (data && data.settings) || {};
  const origin = url.origin;
  const crumb = (items) => ({ "@type": "BreadcrumbList", "itemListElement": items.map((it, i) => ({ "@type": "ListItem", "position": i + 1, "name": it[0], "item": origin + it[1] })) });
  const graph = [];
  if (route.kind === "home") {
    graph.push({ "@type": "WebSite", "name": store, "url": origin + "/" });
    graph.push({ "@type": "Organization", "name": store, "url": origin + "/", "logo": logo || undefined });
    const faqs = Array.isArray(settings.faqs) ? settings.faqs.filter(f => f && cleanText(f.q) && cleanText(f.a)) : [];
    if (faqs.length) graph.push({ "@type": "FAQPage", "mainEntity": faqs.slice(0, 10).map(f => ({ "@type": "Question", "name": cleanText(f.q), "acceptedAnswer": { "@type": "Answer", "text": cleanText(f.a) } })) });
  } else if (route.kind === "category") {
    const cats = Array.isArray(data.categories) ? data.categories : [];
    let cat = cats.find(c => c && slugify(c.name) === route.slug);
    if (!cat) { const pr = (data.products || []).find(p => p && slugify(p.cat) === route.slug); if (pr) cat = { name: pr.cat }; }
    if (cat) graph.push(crumb([["Home", "/"], [cleanText(cat.name), "/category/" + route.slug]]));
  } else if (route.kind === "blog") {
    graph.push(crumb([["Home", "/"], ["Blog", "/blog"]]));
  } else if (route.kind === "blogpost") {
    const post = blogPostsOf(data).find(function (b) { return b.slug === route.slug; });
    if (post) {
      const art = { "@type": "Article", "headline": truncate(post.seoTitle || post.title, 110), "description": truncate(post.excerpt || cleanText(post.body), 300), "image": absoluteImage(post.img, origin) || logo || undefined, "author": post.authorName ? { "@type": "Person", "name": post.authorName, "jobTitle": post.authorRole || undefined, "image": absoluteImage(post.authorImg, origin) || undefined } : { "@type": "Organization", "name": store }, "publisher": { "@type": "Organization", "name": store, "logo": logo ? { "@type": "ImageObject", "url": logo } : undefined }, "mainEntityOfPage": origin + url.pathname };
      if (/^\d{4}-\d{2}-\d{2}$/.test(post.date)) art.datePublished = post.date;
      graph.push(art);
      var __faq = []; var __lines = String(post.body || "").split(/\r?\n/); var __inFaq = false; var __q = ""; var __a = [];
      var __flush = function () { if (__q && __a.length) __faq.push({ "@type": "Question", "name": __q, "acceptedAnswer": { "@type": "Answer", "text": truncate(__a.join(" "), 500) } }); __q = ""; __a = []; };
      __lines.forEach(function (ln) { var t = ln.trim(); if (/^##\s*/.test(t) && !/^###/.test(t)) { __flush(); __inFaq = /sawal|faq/i.test(t); return; } if (!__inFaq) return; if (/^###\s*/.test(t)) { __flush(); __q = cleanText(t.replace(/^###\s*/, "")); return; } if (__q && t && !/^-/.test(t) && !/^!/.test(t)) __a.push(cleanText(t.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"))); });
      __flush();
      if (__faq.length) graph.push({ "@type": "FAQPage", "mainEntity": __faq });
      graph.push(crumb([["Home", "/"], ["Blog", "/blog"], [post.title, url.pathname]]));
    }
  } else if (route.kind === "product") {
    const p = buildSlugMap(Array.isArray(data.products) ? data.products : [])[route.slug];
    if (p) {
      const price = Number(p.price) || 0;
      const prod = { "@type": "Product", "name": cleanText(p.name), "description": truncate(cleanText(p.desc) || cleanText(p.name), 300), "image": absoluteImage(p.img, origin) || logo || undefined, "sku": String(p.id || route.slug), "brand": { "@type": "Brand", "name": store }, "offers": { "@type": "Offer", "url": origin + url.pathname, "priceCurrency": "PKR", "price": price, "availability": (p.stock === "out" || Number(p.stock) === 0 && p.stock !== null && p.stock !== undefined && p.stock !== "") ? "https://schema.org/OutOfStock" : "https://schema.org/InStock" } };
      const rating = ratingOfServer(p), reviews = seededReviewsServer(p); /* [STEP5-REVIEWS] */
      if (rating > 0 && reviews > 0) prod.aggregateRating = { "@type": "AggregateRating", "ratingValue": rating, "reviewCount": reviews };
      graph.push(prod);
      const items = [["Home", "/"]];
      // [STEP2] Breadcrumb category link hamesha asal category page
      // (/category/<slug>) par jaye — /collections/ wala link kabhi nahi
      // (live validator par wohi ghalat link dikha tha). Category pehle
      // categories list se canonical naam/slug se resolve hoti hai
      // (masalan product cat "Health and Beauty" -> asal category
      // "Health & Beauty" -> /category/health-beauty); list mein na mile
      // to product-cat slug wala /category/ link (ye route product
      // fallback se valid hai, Step1 404 isay nahi rokta). Cat khaali /
      // "All" / reserved ho to category item hi nahi lagta, toota link
      // kabhi schema mein nahi jata.
      const catItem = categoryCrumbItem(p, data);
      if (catItem) items.push(catItem);
      items.push([cleanText(p.name), url.pathname]);
      graph.push(crumb(items));
    }
  }
  if (!graph.length) return "";
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\u003c");
}

function injectMeta(html, meta, url) {
  if (!html || html.indexOf("</head>") === -1) return null;
  const title = escAttr(meta.title);
  const desc = escAttr(meta.desc);
  const img = escAttr(meta.image || "");
  const fav = escAttr(meta.favicon || "");
  const pageUrl = escAttr(url.origin + url.pathname);
  let out = html;
  if (/<title>[\s\S]*?<\/title>/i.test(out)) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, "<title>" + title + "</title>");
  }
  if (/<meta\s+name="description"[^>]*>/i.test(out)) {
    out = out.replace(/<meta\s+name="description"[^>]*>/i,
      '<meta name="description" content="' + desc + '">');
  }
  const tags = [
    '<meta property="og:type" content="' + (meta.kind === "product" ? "product" : (meta.kind === "blogpost" ? "article" : "website")) + '">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + desc + '">',
    img ? '<meta property="og:image" content="' + img + '">' : "",
    '<meta property="og:url" content="' + pageUrl + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + title + '">',
    '<meta name="twitter:description" content="' + desc + '">',
    img ? '<meta name="twitter:image" content="' + img + '">' : "",
    '<link rel="canonical" href="' + pageUrl + '">',
    fav ? '<link rel="icon" href="' + fav + '">' : "",
    meta.schema ? '<script type="application/ld+json">' + meta.schema + '</script>' : "",
  meta.noindex ? '<meta name="robots" content="noindex, nofollow">' : ""
  ].filter(Boolean).join("\n");
  out = out.replace("</head>", tags + "\n</head>");
  return out;
}

/* [SERVER-THEME] Phase 1 first-paint theme injection, parity with script.js applyTheme. Palette/layout copied from themes.js SHOPNEST_THEMES - KEEP IN SYNC. Only hardcoded whitelist values are interpolated; settings input is never output raw. Fail-open: any error returns original HTML. */ const SERVER_THEMES={general:{palette:{primary:"#0A2B4E",accent:"#22C55E",header:"#0A2B4E",footer:"#081F38",price:"#15803D",badge:"#22C55E"},heroStyle:"slider",cardStyle:"rounded",categoryStyle:"tiles",layout:{hero:"slider",header:"standard",grid:"dense",card:"compact",cats:"tiles",deals:"strip"}},fashion:{palette:{primary:"#7F1D1D",accent:"#C9A227",header:"#471515",footer:"#2B0A0A",price:"#7F1D1D",badge:"#C9A227"},heroStyle:"banner",cardStyle:"rounded",categoryStyle:"tiles",layout:{hero:"editorial",header:"centered",grid:"large",card:"large",cats:"circles",deals:"grid",footer:"centered",button:"pill-gold",heading:"serif-upper"}},beauty:{palette:{primary:"#BE185D",accent:"#EC4899",header:"#9D174D",footer:"#500724",price:"#BE185D",badge:"#EC4899"},heroStyle:"banner",cardStyle:"soft",categoryStyle:"pills",layout:{hero:"banner",header:"standard",grid:"standard",card:"standard",cats:"pills",deals:"strip",footer:"tinted",button:"pill-pink",heading:"soft"}},electronics:{palette:{primary:"#0F172A",accent:"#0EA5E9",header:"#0F172A",footer:"#020617",price:"#0284C7",badge:"#0EA5E9"},heroStyle:"minimal",cardStyle:"sharp",categoryStyle:"list",layout:{hero:"compact",header:"search-first",grid:"standard",card:"spec",cats:"bar",deals:"grid",footer:"dark",button:"sharp",heading:"condensed-upper"}},food:{palette:{primary:"#C2410C",accent:"#F59E0B",header:"#7C2D12",footer:"#431407",price:"#C2410C",badge:"#F59E0B"},heroStyle:"banner",cardStyle:"soft",categoryStyle:"tiles",layout:{hero:"banner",header:"standard",grid:"dense",card:"compact",cats:"bar",deals:"grid",footer:"warm",button:"rounded",heading:"bold-rounded"}},playful:{palette:{primary:"#241A4D",accent:"#FF7A1A",header:"#1B1440",footer:"#120D2E",price:"#241A4D",badge:"#FF7A1A"},heroStyle:"banner",cardStyle:"soft",categoryStyle:"tiles",layout:{hero:"banner",header:"standard",grid:"standard",card:"standard",cats:"circles",deals:"grid",footer:"dark",button:"rounded",heading:"bold-rounded"}},luxury:{palette:{primary:"#0B3D2E",accent:"#D92D20",header:"transparent",footer:"#FFFFFF",price:"#000000",badge:"#D92D20"},heroStyle:"banner",cardStyle:"sharp",categoryStyle:"tiles",layout:{hero:"image-only",header:"overlay",grid:"large",card:"aj",cats:"tiles",deals:"grid",footer:"light",button:"rounded",heading:"sans-title"}}}; function shadeColorServer(hex,amt){let n=parseInt(hex.slice(1),16);let r=(n>>16)&255,g=(n>>8)&255,b=n&255;const t=amt<0?0:255,p=Math.abs(amt);r=Math.round((t-r)*p)+r;g=Math.round((t-g)*p)+g;b=Math.round((t-b)*p)+b;return "#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);} function resolveServerTheme(data){try{const settings=(data&&data.settings)||{};const store=(data&&data.store)||{};const allowedRaw=Array.isArray(store.allowed_themes)?store.allowed_themes.filter(function(k){return SERVER_THEMES[k];}):[];const allowed=allowedRaw.length?allowedRaw:Object.keys(SERVER_THEMES);const pick=function(k){return (k&&SERVER_THEMES[k]&&allowed.indexOf(k)!==-1)?k:null;};const settingsKey=String(settings.theme==null?"":settings.theme).trim().toLowerCase();const key=pick(settingsKey)||pick(store.theme)||"general";const th=SERVER_THEMES[key],p=th.palette,l=th.layout;const classes=["theme-"+key,"hero-"+(th.heroStyle||"slider"),"cards-"+(th.cardStyle||"rounded"),"cats-"+(th.categoryStyle||"tiles"),"layout-hero-"+(l.hero||"slider"),"layout-header-"+(l.header||"standard"),"layout-grid-"+(l.grid||"standard"),"layout-card-"+(l.card||"standard"),"layout-cats-"+(l.cats||"tiles"),"layout-deals-"+(l.deals||"strip")];if(l.footer)classes.push("layout-footer-"+l.footer);if(l.button)classes.push("layout-button-"+l.button);if(l.heading)classes.push("layout-heading-"+l.heading);const custom=String(settings.theme_color==null?"":settings.theme_color).trim();const accent=/^#[0-9a-fA-F]{6}$/.test(custom)?custom:p.accent;const vars={"--theme-primary":p.primary,"--theme-accent":p.accent,"--theme-header":p.header,"--theme-footer":p.footer,"--theme-price":p.price,"--theme-badge":p.badge,"--green":accent,"--mint":shadeColorServer(accent,0.3),"--green-dark":shadeColorServer(accent,-0.3),"--accent":accent};return {key:key,classes:classes,vars:vars};}catch(e){return null;}} function injectHeroData(html,data){/* [STEP45] server banner hata diya: refresh par purana banner pehle dikhta tha phir asal. Ab heroTrack khaali bhejta hai, skeleton chalta hai, asal banner client settings aane par lagata hai. Fail-open: html waisa hi. */return html;} function injectTheme(html,theme){try{if(!html||!theme||html.indexOf('id="sn-server-theme"')!==-1)return html;const css=":root{"+Object.keys(theme.vars).map(function(k){return k+":"+theme.vars[k];}).join(";")+"}";let out=html.replace(/<\/head>/i,'<style id="sn-server-theme">'+css+"</style></head>");if(out===html)return html;const cls=theme.classes.join(" ")+" theme-ready";const bodyRe=/<body(\s[^>]*)?>/i;const m=out.match(bodyRe);if(!m)return html;const attrs=m[1]||"";const newAttrs=/class\s*=\s*"([^"]*)"/i.test(attrs)?attrs.replace(/class\s*=\s*"([^"]*)"/i,function(s,c){return 'class="'+(c?c+" ":"")+cls+'"';}):attrs+' class="'+cls+'"';out=out.replace(bodyRe,"<body"+newAttrs+' data-server-theme="'+theme.key+'">');return out;}catch(e){return html;}} // [SITEMAP] (2026-12-13): Dynamic sitemap.xml + robots.txt. Har request par
// database (get_public_storefront RPC) se banta hai — admin se naya product
// add ho to sitemap mein khud aa jata hai, dobara banana nahi parta.
// Har store ka apna sitemap: custom domain ho to wahi origin, warna
// request origin (+ ?store= suffix jab store param se resolve hua ho).
function xmlEsc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function sitemapBase(data, url) {
  const domain = cleanText(data && data.store && data.store.custom_domain).toLowerCase();
  if (domain && /^[a-z0-9.-]+$/.test(domain)) return { origin: "https://" + domain, suffix: "" };
  const param = (url.searchParams.get("store") || "").trim().toLowerCase();
  return { origin: url.origin, suffix: param ? "?store=" + encodeURIComponent(param) : "" };
}

function buildSitemapXml(data, url) {
  const base = sitemapBase(data, url);
  const entries = [];
  const seen = {};
  function add(path, lastmod, priority) {
    const loc = base.origin + path + base.suffix;
    if (seen[loc]) return;
    seen[loc] = true;
    entries.push({ loc: loc, lastmod: lastmod || "", priority: priority });
  }
  add("/", "", "1.0");
  const cats = Array.isArray(data.categories) ? data.categories : [];
  cats.forEach(function (c) {
    if (!c || c.visible === false) return;
    const s = slugify(c.name);
    if (s) add("/category/" + s, "", "0.8");
  });
  const products = Array.isArray(data.products) ? data.products : [];
  const slugMap = buildSlugMap(products);
  Object.keys(slugMap).forEach(function (slug) {
    const p = slugMap[slug];
    if (!p || p.active === false || p.seo_noindex === true) return;
    let lastmod = "";
    const created = String(p.created_at || "").slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(created)) lastmod = created;
    add("/" + slug, lastmod, "0.9");
  });
  Object.keys(POLICY_TITLES).forEach(function (slug) { add("/" + slug, "", "0.5"); });
  const posts = blogPostsOf(data);
  if (posts.length) {
    add("/blog", "", "0.7");
    posts.forEach(function (b) { add("/blog/" + b.slug, /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : "", "0.8"); });
  }
  const urls = entries.map(function (e) {
    return "<url><loc>" + xmlEsc(e.loc) + "</loc>" +
      (e.lastmod ? "<lastmod>" + e.lastmod + "</lastmod>" : "") +
      "<priority>" + e.priority + "</priority></url>";
  }).join("\n");
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "\n</urlset>\n";
}

// [LLMS] (2026-12-13): llms.txt — AI tools ke liye saaf text list. Site
// JavaScript se banti hai jo AI robots nahi chalate, is liye store,
// categories aur products (naam + price + link) yahan database se
// dynamic bante hain. Naya product khud shamil ho jata hai.
function buildLlmsTxt(data, url) {
  const base = sitemapBase(data, url);
  const settings = (data && data.settings) || {};
  const store = storeName(data);
  const desc = cleanText(settings.seo_description) ||
    "Online store in Pakistan with Cash on Delivery (COD) across Pakistan.";
  const lines = [];
  lines.push("# " + store);
  lines.push("");
  lines.push("> " + desc);
  lines.push("");
  lines.push("- Website: " + base.origin + "/" + base.suffix);
  lines.push("- Delivery: Cash on Delivery (COD) across Pakistan");
  const wa = String(settings.whatsapp_number || "").replace(/[^0-9]/g, "");
  if (wa) lines.push("- WhatsApp: " + wa);
  lines.push("");
  const cats = Array.isArray(data.categories) ? data.categories : [];
  const catNames = cats.filter(function (c) { return c && c.visible !== false && slugify(c.name); });
  if (catNames.length) {
    lines.push("## Categories");
    catNames.forEach(function (c) {
      lines.push("- [" + cleanText(c.name) + "](" + base.origin + "/category/" + slugify(c.name) + base.suffix + ")");
    });
    lines.push("");
  }
  const products = Array.isArray(data.products) ? data.products : [];
  const slugMap = buildSlugMap(products);
  const items = Object.keys(slugMap).filter(function (slug) {
    const p = slugMap[slug];
    return p && p.active !== false && p.seo_noindex !== true;
  });
  if (items.length) {
    lines.push("## Products");
    items.forEach(function (slug) {
      const p = slugMap[slug];
      const price = Number(p.price) || 0;
      const cat = cleanText(p.cat);
      lines.push("- [" + cleanText(p.name) + "](" + base.origin + "/" + slug + base.suffix + ")" +
        (price ? ": Rs " + price.toLocaleString("en-PK") : "") +
        (cat ? " (" + cat + ")" : ""));
    });
    lines.push("");
  }
  lines.push("## Policies");
  Object.keys(POLICY_TITLES).forEach(function (slug) {
    lines.push("- [" + POLICY_TITLES[slug] + "](" + base.origin + "/" + slug + base.suffix + ")");
  });
  lines.push("");
  return lines.join("\n");
}

// [MERCHANT-FEED] (2026-12-13): Google Merchant Center product feed
// (/feed.xml). Database se dynamic — naya product/price khud update.
// Merchant Center mein ye URL aik dafa feed ke tor par de dein.
function buildMerchantFeed(data, url) {
  const base = sitemapBase(data, url);
  const store = storeName(data);
  const products = Array.isArray(data.products) ? data.products : [];
  const slugMap = buildSlugMap(products);
  const items = [];
  Object.keys(slugMap).forEach(function (slug) {
    const p = slugMap[slug];
    if (!p || p.active === false || p.seo_noindex === true) return;
    const price = Number(p.price) || 0;
    if (!price) return;
    const old = Number(p.old) || 0;
    const img = absoluteImage(p.img, base.origin);
    const desc = truncate(cleanText(p.desc) || (cleanText(p.name) + " | " + store), 500);
    const stock = (p.stock === null || p.stock === undefined) ? null : Number(p.stock);
    const availability = (stock !== null && stock <= 0) ? "out_of_stock" : "in_stock";
    let item = "<item>" +
      "<g:id>" + xmlEsc(String(p.id)) + "</g:id>" +
      "<g:title>" + xmlEsc(truncate(cleanText(p.name), 150)) + "</g:title>" +
      "<g:description>" + xmlEsc(desc) + "</g:description>" +
      "<g:link>" + xmlEsc(base.origin + "/" + slug + base.suffix) + "</g:link>" +
      (img ? "<g:image_link>" + xmlEsc(img) + "</g:image_link>" : "") +
      "<g:availability>" + availability + "</g:availability>" +
      "<g:price>" + (old > price ? old : price).toFixed(2) + " PKR</g:price>" +
      (old > price ? "<g:sale_price>" + price.toFixed(2) + " PKR</g:sale_price>" : "") +
      "<g:brand>" + xmlEsc(store) + "</g:brand>" +
      "<g:condition>new</g:condition>" +
      (cleanText(p.cat) ? "<g:product_type>" + xmlEsc(cleanText(p.cat)) + "</g:product_type>" : "") +
      "</item>";
    items.push(item);
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>' +
    "<title>" + xmlEsc(store) + "</title>" +
    "<link>" + xmlEsc(base.origin + "/" + base.suffix) + "</link>" +
    "<description>" + xmlEsc(store + " products") + "</description>" +
    items.join("\n") + "</channel></rss>\n";
}

async function handleSitemapRobots(url) {
  const data = await resolveStorefront(url);
  if (!data) return null; // fail-open: SPA fallback
  const base = sitemapBase(data, url);
  if (url.pathname === "/robots.txt") {
    // [AI-BOTS] AI tools (ChatGPT/Claude/Gemini/Perplexity) ko naam le kar
    // allow — taake wo site parh kar logon ko refer kar sakein.
    const aiBots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "Amazonbot", "Google-Extended", "PerplexityBot", "Perplexity-User", "CCBot", "Applebot-Extended", "Meta-ExternalAgent"];
    const aiBlock = aiBots.map(function (b) { return "User-agent: " + b + "\nAllow: /\n"; }).join("\n");
    const body = "User-agent: *\nAllow: /\n\n" + aiBlock + "\nSitemap: " + base.origin + "/sitemap.xml" + base.suffix + "\n";
    return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" } });
  }
  if (url.pathname === "/llms.txt") {
    return new Response(buildLlmsTxt(data, url), {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" }
    });
  }
  if (url.pathname === "/feed.xml") {
    return new Response(buildMerchantFeed(data, url), {
      headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" }
    });
  }
  return new Response(buildSitemapXml(data, url), {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" }
  });
}

function parseRoute(pathname) {
  const path = String(pathname || "/");
  if (path === "/" || path === "/index.html") return { kind: "home" };
  const seg = path.replace(/^\/+|\/+$/g, "");
  if (!seg) return { kind: "home" };
  const parts = seg.split("/");
  if (parts.length === 1 && parts[0].toLowerCase() === "blog") return { kind: "blog" };
  if (parts.length === 2 && parts[0].toLowerCase() === "blog" && parts[1] && parts[1].indexOf(".") === -1) {
    return { kind: "blogpost", slug: parts[1].toLowerCase() };
  }
  if (parts.length === 2 && parts[0] === "category" && parts[1] && parts[1].indexOf(".") === -1) {
    return { kind: "category", slug: parts[1].toLowerCase() };
  }
  // [STEP6] Baaki har SPA route (cart/checkout/search/funnel/custom page/
  // multi-segment) par bhi server theme lagega. Sirf asset (dot wala
  // segment, masalan script.js / p-x7k94f.html admin) intercept nahi hota.
  if (parts.some(function (p) { return p.indexOf(".") !== -1; })) return null;
  if (parts.length !== 1) return { kind: "spa" };
  const slug = parts[0].toLowerCase();
  if (POLICY_TITLES[slug]) return { kind: "policy", slug: slug };
  if (SLUG_RESERVED.indexOf(slug) !== -1) return { kind: "spa" };
  return { kind: "product", slug: slug };
}


/* [OPTIONA-PHASE1] Server pehchan: naam/logo/footer/announcement/nav har route
   par page mein likha aaye. Har store apna data settings se, hard-code kuch
   nahi. Fail-open: koi ghalti ho to asal html wapas. */
function setInnerById(html, id, inner) {
  const re = new RegExp('(<[^>]*\\bid="' + id + '"[^>]*>)[\\s\\S]*?(</[^>]+>)');
  return html.replace(re, function (m, open, close) { return open + inner + close; });
}
function setAttrById(html, id, attr, val) {
  const re = new RegExp('(<[^>]*\\bid="' + id + '"[^>]*)(>)');
  return html.replace(re, function (m, open, gt) {
    let o = open.replace(new RegExp('\\s' + attr + '="[^"]*"'), '');
    return o + ' ' + attr + '="' + escAttr(val) + '"' + gt;
  });
}
function removeAttrById(html, id, attr) {
  const re = new RegExp('(<[^>]*\\bid="' + id + '"[^>]*)(>)');
  return html.replace(re, function (m, open, gt) {
    return open.replace(new RegExp('\\s' + attr + '(="[^"]*")?'), '') + gt;
  });
}
function addAttrById(html, id, attr) {
  const re = new RegExp('(<[^>]*\\bid="' + id + '"[^>]*)(>)');
  return html.replace(re, function (m, open, gt) {
    return (open.indexOf(' ' + attr) !== -1 ? open : open + ' ' + attr) + gt;
  });
}
function injectIdentity(html, data, url, route) {
  try {
    const s = (data && data.settings) || {};
    const store = storeName(data);
    const logo = absoluteImage(s.logo_url || (s.profile && s.profile.logo_url), url.origin);
    let out = html;
    // Title har route par (cart/checkout sameet) — meta wala title pehle se
    // lag chuka ho to wohi rehta hai, spa route par yahan banta hai.
    if (route && (route.kind === 'spa')) {
      const slug = url.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
      const label = slug === 'cart' ? 'Shopping Cart' : slug === 'checkout' ? 'Checkout'
        : slug === 'search' ? 'Search' : slug ? slug.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }) : store;
      out = out.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + escAttr(label + ' | ' + store) + '</title>');
    }
    out = setInnerById(out, 'logoName', escAttr(store));
    out = setInnerById(out, 'footerLogoName', escAttr(store));
    out = setInnerById(out, 'copyStoreName', escAttr(store));
    const about = cleanText(s.footer_text) || cleanText(s.about_text);
    if (about) out = setInnerById(out, 'footerAbout', escAttr(truncate(about, 220)));
    if (logo) {
      out = setAttrById(out, 'logoImg', 'src', logo);
      out = setAttrById(out, 'logoImg', 'alt', store);
      out = removeAttrById(out, 'logoImg', 'hidden');
      out = addAttrById(out, 'logoName', 'hidden');
      out = setAttrById(out, 'footerLogoImg', 'src', logo);
      out = setAttrById(out, 'footerLogoImg', 'alt', store);
      out = removeAttrById(out, 'footerLogoImg', 'hidden');
      out = addAttrById(out, 'footerBagIcon', 'hidden');
      out = addAttrById(out, 'headerBagIcon', 'hidden');
    } else {
      out = removeAttrById(out, 'logoName', 'hidden');
    }
    const ann = Array.isArray(s.announcements) ? s.announcements.map(function (t) {
      return cleanText(String(t).replaceAll('{STORE}', store).replaceAll('{Store}', store));
    }).filter(Boolean) : [];
    if (ann.length) {
      const group = '<div class="marquee-group">' + ann.map(function (m) { return '<span>' + escAttr(m) + '</span>'; }).join('') + '</div>';
      out = setInnerById(out, 'announceTrack', group + group);
    }
    const cats = (Array.isArray(data.categories) ? data.categories : [])
      .filter(function (c) { return c && c.visible !== false && cleanText(c.name); })
      .map(function (c) { return cleanText(c.name); });
    const catNames = cats.length ? cats : Array.from(new Set((data.products || []).map(function (p) { return cleanText(p && p.cat); }).filter(Boolean)));
    if (catNames.length) {
      const activeSlug = (route && route.kind === 'category') ? route.slug : '';
      const nav = '<button type="button"' + (activeSlug ? '' : ' class="active"') + ' data-nav-cat="All">All</button>' +
        catNames.map(function (c) { return '<button type="button"' + (slugify(c) === activeSlug ? ' class="active"' : '') + ' data-nav-cat="' + escAttr(c) + '">' + escAttr(c) + '</button>'; }).join('') +
        (Array.isArray(s.customPages) ? s.customPages.filter(function (p) { return p && p.slug && p.showInHeader; }).map(function (p) { return '<button type="button" data-custompage="' + escAttr(p.slug) + '">' + escAttr(cleanText(p.title)) + '</button>'; }).join('') : '') +
        (blogPostsOf(data).length ? '<button type="button" data-blognav="1">Blog</button>' : '');
      out = setInnerById(out, 'catNav', nav);
      out = setInnerById(out, 'footerCats', catNames.map(function (c) {
        return '<a href="/category/' + slugify(c) + '">' + escAttr(c) + '</a>';
      }).join(''));
    }
    // Section headings settings.sectionText se (na ho to default waisa hi)
    const st = (s.sectionText && typeof s.sectionText === 'object') ? s.sectionText : {};
    const secMap = { categories: 'categories', best_sellers: 'best', all_products: 'all_products', hot: 'hot', new_arrivals: 'arrivals', deals: 'deals', budget: 'budget', how_to_order: 'howto', faq: 'faq', testimonials: 'reviews' };
    Object.keys(secMap).forEach(function (sec) {
      const c = st[secMap[sec]] || {};
      if (!c.title && !c.eyebrow) return;
      const re = new RegExp('(<[^>]*data-section="' + sec + '"[^>]*>[\\s\\S]*?)(</section>|</main>)');
      out = out.replace(re, function (m, body, close) {
        let b = body;
        if (c.title) b = b.replace(/(<h2[^>]*class="[^"]*section-title[^"]*"[^>]*>)[\s\S]*?(<\/h2>)/, function (x, o, cl) { return o + escAttr(cleanText(c.title)) + cl; });
        if (c.eyebrow) b = b.replace(/(<p[^>]*class="eyebrow"[^>]*>)[\s\S]*?(<\/p>)/, function (x, o, cl) { return o + escAttr(cleanText(c.eyebrow)) + cl; });
        return b + close;
      });
    });
    out = out.replace(/Loading products…/g, '');
    return out;
  } catch (e) { return html; }
}

/* [OPTIONA-PHASE2] Har page ka pehla content server se: refresh par wohi
   page direct khule, home ki jhalak na aaye. Client baad mein page zinda
   kar deta hai. Fail-open har jagah. */
function showOnlyPage(html, pageId) {
  const pages = ['homeView','collectionPage','customPage','blogPage','blogPostPage','policyPage','funnelPage','productPage','cartPage','checkoutPage','successPage'];
  let out = html;
  pages.forEach(function (id) {
    out = (id === pageId) ? removeAttrById(out, id, 'hidden') : addAttrById(out, id, 'hidden');
  });
  return out;
}
function fmtRs(n) { const v = Number(n) || 0; return 'Rs.' + v.toLocaleString('en-PK'); }
/* [STEP47] Server card asal cardHTML jaisa: refresh par saada tasveer+naam+qeemat
   wala kharab card kabhi na dikhe. Badge, rating, purani qeemat, FREE Delivery
   aur Add to Cart / Order Now button sab server se. Client data aane par
   renderInto wohi card dobara bana kar buttons bind kar deta hai. */
function pctOf(p) {
  const custom = Number(p && p.discount_pct);
  if (Number.isFinite(custom) && custom > 0) return Math.min(90, Math.round(custom));
  return (p && Number(p.old) > Number(p.price)) ? Math.round((1 - Number(p.price) / Number(p.old)) * 100) : 0;
}
function starsOf(r) {
  const f = Math.max(0, Math.min(5, Math.round(Number(r) || 0)));
  return '★'.repeat(f) + '☆'.repeat(5 - f);
}
/* [STEP5-REVIEWS] Client script.js reviewSeed/seededReviews/seededRating
   ki exact copy: server card/PDP/schema par wohi reviews number jo client
   baad mein lagata hai — refresh par number badalta nahi. 250-1400,
   har product id se seeded. */
function reviewSeedServer(p) {
  const s = (p && p.id != null && String(p.id) !== '') ? ('id:' + String(p.id)) : ('name:' + String((p && p.name) || ''));
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}
function seededReviewsServer(p) {
  const idNum = Number(p && p.id);
  if (isFinite(idNum) && idNum > 0) return 250 + ((Math.floor(idNum) * 389 + 271) % 1151);
  return 250 + (reviewSeedServer(p) % 1151);
}
function ratingOfServer(p) {
  if (p && Number(p.rating) > 0) return Number(p.rating);
  return Math.round((4.3 + ((reviewSeedServer(p) >>> 8) % 7) / 10) * 10) / 10;
}
/* [STEP5-DELIVERY] Store delivery free hai ya nahi (client
   isFreeDeliveryStore jaisa hisaab): flat 0, ya flat unset aur saaray
   active products fee 0. */
function isFreeDeliveryStoreServer(data) {
  const s = (data && data.settings) || {};
  const flat = (typeof s.delivery_fee_flat === 'number' && isFinite(s.delivery_fee_flat) && s.delivery_fee_flat >= 0) ? Math.floor(s.delivery_fee_flat) : null;
  if (flat !== null) return flat === 0;
  if (typeof s.free_delivery_min === 'number' && Math.floor(s.free_delivery_min) === 0) return true;
  const list = (Array.isArray(data && data.products) ? data.products : []).filter(function (p) { return p && p.active !== false; });
  return list.length > 0 && list.every(function (p) { return Math.max(0, Number(p.delivery_fee) || 0) === 0; });
}
function slugOfProduct(p, slugMap) {
  if (slugMap) { for (const k in slugMap) { if (slugMap[k] === p) return k; } }
  return slugify(p && p.name) || ('product-' + (p && p.id));
}
function serverCard(p, url, slugMap) {
  const im = absoluteImage(p.img, url.origin);
  const slug = slugOfProduct(p, slugMap);
  const off = pctOf(p);
  const out = p.stock === 'out';
  const badge = off > 0 ? '<span class="discount-badge">-' + off + '%</span>' : '';
  const oosBadge = out ? '<span class="oos-badge">OUT OF STOCK</span>' : '';
  const actions = out
    ? '<button class="mini-btn oos" type="button" disabled>OUT OF STOCK</button>'
    : '<button class="mini-btn add" type="button" data-add="' + escAttr(p.id) + '">Add to Cart</button><button class="mini-btn order" type="button" data-order="' + escAttr(p.id) + '">Order Now</button>';
  const rating = ratingOfServer(p); /* [STEP5-REVIEWS] */
  const reviews = seededReviewsServer(p);
  const fee = Math.max(0, Number(p.delivery_fee) || 0);
  const deliv = fee === 0
    ? '<svg class="ic ic-inline" aria-hidden="true"><use href="#i-truck"/></svg> FREE Delivery'
    : '<svg class="ic ic-inline" aria-hidden="true"><use href="#i-truck"/></svg> Delivery: ' + escAttr(fmtRs(fee));
  return '<article class="card reveal' + (out ? ' is-oos' : '') + '" data-card="' + escAttr(p.id) + '">' +
    '<a class="card-imgwrap" href="/' + slug + '" data-view="' + escAttr(p.id) + '">' +
    (im ? '<img src="' + escAttr(im) + '" alt="' + escAttr(cleanText(p.name)) + '" loading="lazy" width="800" height="800">' : '') +
    badge + oosBadge + (out ? '' : '<button type="button" class="lux-plus" data-add="' + escAttr(p.id) + '" aria-label="Add to cart">+</button>') + '</a>' +
    '<div class="card-body">' +
    '<p class="card-fabric' + (p.fabric ? ' has-fabric' : '') + '">' + escAttr(cleanText(p.fabric)) + '</p>' +
    '<a class="card-title" href="/' + slug + '" data-view="' + escAttr(p.id) + '">' + escAttr(cleanText(p.name)) + '</a>' +
    '<p class="stars">' + starsOf(rating) + ' <small>' + rating.toFixed(1) + ' (' + reviews + ')</small></p>' +
    '<div class="price"><strong>' + escAttr(fmtRs(p.price)) + '</strong>' +
    (Number(p.old) > Number(p.price) ? '<del>' + escAttr(fmtRs(p.old)) + '</del>' : '') +
    (off > 0 ? '<span class="sale-off-badge">-' + off + '%</span>' : '') + '</div>' +
    '<p class="deliv' + (fee ? ' paid' : '') + '">' + deliv + '</p>' +
    '<div class="card-actions">' + actions + '</div>' +
    '</div></article>';
}
/* [STEP47] Client liveCfg/liveSeeded ki exact copy: server par wohi live
   numbers jo client baad mein lagata hai, 0 kabhi na dikhe. */
function liveCfgServer(settings) {
  const s = settings || {};
  function num(v, def, lo, hi) { const n = (typeof v === 'number' && isFinite(v)) ? Math.floor(v) : def; return Math.max(lo, Math.min(hi, n)); }
  function bool(v, def) { return (typeof v === 'boolean') ? v : def; }
  let sMin = num(s.live_sold_min, 8, 0, 10000);
  let sMax = num(s.live_sold_max, 45, 0, 10000); if (sMax < sMin) sMax = sMin;
  let vMin = num(s.live_view_min, 3, 0, 1000);
  let vMax = num(s.live_view_max, 25, 0, 1000); if (vMax < vMin) vMax = vMin;
  return { show: bool(s.live_show, true), soldMin: sMin, soldMax: sMax, viewMin: vMin, viewMax: vMax,
    stockShow: bool(s.live_stock_show, true), stockLimit: num(s.live_stock_limit, 5, 1, 100) };
}
function liveSeededServer(id, min, max, salt) {
  if (max <= min) return min;
  const n = Math.abs(Math.floor(Number(id) || 0)) + (salt || 0);
  const h = (n * 2654435761) % 4294967296;
  return min + (h % (max - min + 1));
}
function pktDateText(days) {
  try {
    const d = new Date(Date.now() + days * 86400000);
    return new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', weekday: 'short', day: 'numeric', month: 'short' }).format(d);
  } catch (e) { return ''; }
}
function megaTimerText(settings) {
  try {
    const raw = settings && settings.mega_sale_end;
    let end = raw ? new Date(raw) : null;
    if (!end || !isFinite(end.getTime())) {
      // Aaj raat 23:59:59 PKT = 18:59:59 UTC (client rolling wala hi hisaab).
      end = new Date(); end.setUTCHours(18, 59, 59, 999);
      if (end.getTime() <= Date.now()) end.setUTCDate(end.getUTCDate() + 1);
    }
    let ms = end.getTime() - Date.now();
    if (ms <= 0) return null;
    const sec = Math.floor(ms / 1000);
    const hh = String(Math.floor(sec / 3600)).padStart(2, '0');
    const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return hh + ':' + mm + ':' + ss;
  } catch (e) { return null; }
}
function injectFirstContent(html, data, url, route) {
  try {
    const s = (data && data.settings) || {};
    const store = storeName(data);
    let out = html;
    const slug = url.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    if (route.kind === 'home') {
      out = showOnlyPage(out, 'homeView');
      const prods = (Array.isArray(data.products) ? data.products : []).filter(function (p) { return p && p.active !== false; });
      const cats = (Array.isArray(data.categories) ? data.categories : []).filter(function (c) { return c && c.visible !== false && cleanText(c.name); });
      if (cats.length) out = setInnerById(out, 'catTiles', cats.slice(0, 8).map(function (c) {
        const im = absoluteImage(c.image, url.origin);
        return '<a class="cat-tile" href="/category/' + slugify(c.name) + '">' +
          (im ? '<img src="' + escAttr(im) + '" alt="' + escAttr(cleanText(c.name)) + '" loading="lazy">' : '') +
          '<span>' + escAttr(cleanText(c.name)) + '</span></a>';
      }).join(''));
      const best = prods.filter(function (p) { return p.featured; });
      const bestList = (best.length ? best : prods).slice(0, 8);
      const slugMapHome = buildSlugMap(data.products);
      if (bestList.length) out = setInnerById(out, 'bestGrid', bestList.map(function (p) { return serverCard(p, url, slugMapHome); }).join(''));
      /* [STEP6-LOADMORE] All Products pehli paint par bhi pehle 8 hi
         (client renderGrid jaisi newest tartib, duplicate id aik dafa),
         taake refresh par 12 dikh kar 8 par na gire. Mazeed hon to Load
         More button pehli paint se dikhta hai; client baad mein wohi
         hisaab dobara laga deta hai. */
      const seenIds = new Set();
      const gridProds = prods.filter(function (p) {
        const key = (p.id !== undefined && p.id !== null && p.id !== '') ? 'id:' + p.id
          : 'slug:' + String(p.slug || p.name || '').trim().toLowerCase();
        if (seenIds.has(key)) return false;
        seenIds.add(key); return true;
      }).sort(function (a, b) {
        return (new Date(b.created_at || 0) - new Date(a.created_at || 0)) ||
               (Number(b.id || 0) - Number(a.id || 0));
      });
      if (gridProds.length) {
        out = setInnerById(out, 'grid', gridProds.slice(0, 8).map(function (p) { return serverCard(p, url, slugMapHome); }).join(''));
        out = setInnerById(out, 'resultsText',
          gridProds.length > 8 ? ('8 of ' + gridProds.length + ' products') : (gridProds.length + ' products'));
        if (gridProds.length > 8) out = removeAttrById(out, 'loadMoreBtn', 'hidden');
      }
      return out;
    }
    if (route.kind === 'product') {
      const p = buildSlugMap(Array.isArray(data.products) ? data.products : [])[route.slug];
      if (!p) {
        const custom = Array.isArray(s.customPages) ? s.customPages.find(function (x) { return x && String(x.slug || '').toLowerCase() === route.slug; }) : null;
        if (custom) {
          out = showOnlyPage(out, 'customPage');
          out = setInnerById(out, 'customPageTitle', escAttr(cleanText(custom.title)));
          const body = truncate(cleanText(custom.body || custom.content), 800);
          if (body) out = setInnerById(out, 'customPageBody', '<p>' + escAttr(body) + '</p>');
          out = out.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + escAttr(cleanText(custom.title) + ' | ' + store) + '</title>');
          return out;
        }
      }
      out = showOnlyPage(out, 'productPage');
      if (p) {
        out = setInnerById(out, 'pdpTitle', escAttr(cleanText(p.name)));
        out = setInnerById(out, 'pdpCrumbName', escAttr(cleanText(p.name)));
        if (cleanText(p.cat)) out = setInnerById(out, 'pdpCrumbCat', escAttr(cleanText(p.cat)));
        const img = absoluteImage(p.img, url.origin);
        if (img) { out = setAttrById(out, 'pdpImg', 'src', img); out = setAttrById(out, 'pdpImg', 'alt', cleanText(p.name)); }
        /* [STEP47] Product page ki saari asal cheezein server se: rating,
           badges, stock, live numbers, mega sale, delivery date. Refresh
           par saada page (live 0, cheezein ghayab) kabhi na dikhe. Client
           openProduct baad mein wohi values dobara laga kar buttons zinda
           karta hai (script.js guard fix). */
        const pct = pctOf(p);
        const saveAmt = Number(p.old) > Number(p.price) ? Number(p.old) - Number(p.price) : 0;
        let pill = '';
        if (saveAmt) pill = '<span class="save-pill">Save ' + escAttr(fmtRs(saveAmt)) + (pct ? ' (-' + pct + '%)' : '') + '</span>';
        else if (pct) pill = '<span class="save-pill">-' + pct + '% OFF</span>';
        const isOut = p.stock === 'out';
        out = setInnerById(out, 'pdpPrice', '<strong>' + escAttr(fmtRs(p.price)) + '</strong>' +
          (saveAmt ? '<del>' + escAttr(fmtRs(p.old)) + '</del>' : '') + pill +
          (isOut ? '<span class="save-pill oos-pill">OUT OF STOCK</span>' : ''));
        const rating = ratingOfServer(p); /* [STEP5-REVIEWS] */
        const reviews = seededReviewsServer(p);
        const fee = Math.max(0, Number(p.delivery_fee) || 0);
        out = setInnerById(out, 'pdpRating', starsOf(rating) + ' <small>' + rating.toFixed(1) + ' (' + reviews + '+ Reviews)</small>' +
          (fee === 0 ? ' <span class="pdp-free-del">🚚 FREE Delivery</span>' : ''));
        out = p.featured ? removeAttrById(out, 'pdpBadgeBest', 'hidden') : addAttrById(out, 'pdpBadgeBest', 'hidden');
        if (pct > 0) { out = setInnerById(out, 'pdpBadgeOff', '-' + pct + '%'); out = removeAttrById(out, 'pdpBadgeOff', 'hidden'); }
        else out = addAttrById(out, 'pdpBadgeOff', 'hidden');
        out = setInnerById(out, 'pdpStock', '<span class="stock-dot"></span> ' + (isOut ? 'Out of Stock' : 'In Stock'));
        const lc = liveCfgServer(s);
        if (!lc.show) {
          out = addAttrById(out, 'pdpLiveLine', 'hidden');
          out = addAttrById(out, 'pdpStockLine', 'hidden');
        } else {
          out = removeAttrById(out, 'pdpLiveLine', 'hidden');
          out = setInnerById(out, 'pdpSold', String(liveSeededServer(p.id, lc.soldMin, lc.soldMax, 0)));
          out = setInnerById(out, 'pdpVisiting', String(liveSeededServer(p.id, lc.viewMin, lc.viewMax, 101)));
          if (lc.stockShow && !isOut) {
            const left = (p.options && typeof p.options.items_left === 'number' && isFinite(p.options.items_left) && p.options.items_left > 0)
              ? Math.max(1, Math.min(100, Math.floor(p.options.items_left)))
              : 10; /* [STEP4-STOCK] stock na likha ho to display + limit dono 10 — dikhai dene wala number aur rok aik hi. */
            out = setInnerById(out, 'pdpStockLeft', String(left));
            out = removeAttrById(out, 'pdpStockLine', 'hidden');
          } else out = addAttrById(out, 'pdpStockLine', 'hidden');
        }
        const megaText = megaTimerText(s);
        if (megaText) {
          out = removeAttrById(out, 'pdpMegaBar', 'hidden');
          out = setInnerById(out, 'pdpMegaTimer', megaText);
          if (pct > 0) {
            out = setInnerById(out, 'pdpMegaOffPct', pct + '% OFF');
            if (saveAmt > 0) { out = setInnerById(out, 'pdpMegaOffSave', 'Save ' + escAttr(fmtRs(saveAmt))); out = removeAttrById(out, 'pdpMegaOffSave', 'hidden'); }
            else out = addAttrById(out, 'pdpMegaOffSave', 'hidden');
            out = removeAttrById(out, 'pdpMegaOff', 'hidden');
          } else out = addAttrById(out, 'pdpMegaOff', 'hidden');
        }
        out = setInnerById(out, 'pdpEtaText', 'Get it by ' + pktDateText(3) + ' – ' + pktDateText(5));
        out = setInnerById(out, 'pdpD1', pktDateText(0));
        out = setInnerById(out, 'pdpD2', pktDateText(1));
        out = setInnerById(out, 'pdpD3', pktDateText(3) + ' – ' + pktDateText(5));
        out = setInnerById(out, 'pdpStickyPrice', escAttr(fmtRs(p.price)));
        out = setInnerById(out, 'pdpStickyName', escAttr(cleanText(p.name)));
        if (isOut) {
          out = addAttrById(out, 'pdpAdd', 'disabled'); out = setInnerById(out, 'pdpAdd', 'OUT OF STOCK');
          out = addAttrById(out, 'pdpOrder', 'disabled'); out = setInnerById(out, 'pdpOrder', 'OUT OF STOCK');
          out = addAttrById(out, 'pdpStickyAdd', 'disabled');
          out = addAttrById(out, 'pdpStickyOrder', 'disabled');
        }
        const descRaw = String(p.desc || '').trim();
        const descParas = descRaw
          ? descRaw.split(/\n\s*\n/).map(function (b) { return '<p>' + escAttr(cleanText(b)) + '</p>'; }).join('')
          : '<p>Quality checked product — dispatch se pehle test kiya jata hai.</p>';
        out = setInnerById(out, 'pdpDesc', descParas +
          '<p style="margin-top:12px">' + escAttr(cleanText(p.name)) + ' online Pakistan mein ' + escAttr(store) +
          ' par sirf ' + escAttr(fmtRs(p.price)) + ' mein | Cash on Delivery available hai, payment parcel milne par karein. ' +
          (cleanText(p.cat) ? escAttr(cleanText(p.cat)) + ' category ka ye product quality checked hai aur poore Pakistan mein delivery hoti hai.' : 'Quality checked product, poore Pakistan mein delivery.') + '</p>');
      }
      return out;
    }
    if (route.kind === 'category') {
      out = showOnlyPage(out, 'collectionPage');
      const cats = Array.isArray(data.categories) ? data.categories : [];
      let cat = cats.find(function (c) { return c && slugify(c.name) === route.slug; });
      if (!cat) { const pr = (data.products || []).find(function (p) { return p && slugify(p.cat) === route.slug; }); if (pr) cat = { name: pr.cat }; }
      if (cat) {
        out = setInnerById(out, 'collTitle', escAttr(cleanText(cat.name)));
        const img = absoluteImage(cat.image, url.origin);
        if (img) { out = setAttrById(out, 'collImg', 'src', img); out = removeAttrById(out, 'collImg', 'hidden'); }
        /* [STEP47] Category card asal cardHTML jaisa server se + collSub
           wohi line jo client renderCollection lagata hai. */
        const pool = (data.products || []).filter(function (p) { return p && p.active !== false && slugify(p.cat) === route.slug; });
        const collRows = Array.isArray(s.collectionPages) ? s.collectionPages : [];
        const collRow = collRows.find(function (x) { return x && String(x.cat || '').trim().toLowerCase() === cleanText(cat.name).toLowerCase(); });
        const collTitle = collRow && String(collRow.title || '').trim() ? String(collRow.title).trim() : cleanText(cat.name);
        if (collTitle !== cleanText(cat.name)) out = setInnerById(out, 'collTitle', escAttr(collTitle));
        const collSub = collRow && String(collRow.subtitle || '').trim() ? String(collRow.subtitle).trim()
          : collTitle + ' online Pakistan mein | ' + pool.length + (pool.length === 1 ? ' product' : ' products') +
            ', sab Cash on Delivery ke saath. Quality checked products, ghar baithe order karein, payment parcel milne par.';
        out = setInnerById(out, 'collSub', escAttr(collSub));
        if (pool.length) {
          const slugMapCat = buildSlugMap(data.products);
          out = setInnerById(out, 'collectionGrid', pool.slice(0, 24).map(function (p) { return serverCard(p, url, slugMapCat); }).join(''));
        }
      }
      return out;
    }
    if (route.kind === 'blog') {
      out = showOnlyPage(out, 'blogPage');
      const posts = blogPostsOf(data).slice(0, 12);
      if (posts.length) out = setInnerById(out, 'blogListGrid', posts.map(function (b) {
        const im = absoluteImage(b.img, url.origin);
        return '<article class="blog-card"><a href="/blog/' + b.slug + '">' +
          (im ? '<img src="' + escAttr(im) + '" alt="' + escAttr(b.imgAlt || b.title) + '" loading="lazy">' : '') +
          '<h3>' + escAttr(b.title) + '</h3>' +
          (b.excerpt ? '<p>' + escAttr(truncate(b.excerpt, 160)) + '</p>' : '') + '</a></article>';
      }).join(''));
      return out;
    }
    if (route.kind === 'blogpost') {
      out = showOnlyPage(out, 'blogPostPage');
      const post = blogPostsOf(data).find(function (b) { return b.slug === route.slug; });
      if (post) {
        out = setInnerById(out, 'blogPostTitle', escAttr(post.title));
        const im = absoluteImage(post.img, url.origin);
        if (im) { out = setAttrById(out, 'blogPostImg', 'src', im); out = setAttrById(out, 'blogPostImg', 'alt', post.imgAlt || post.title); out = removeAttrById(out, 'blogPostImg', 'hidden'); }
        const first = truncate(cleanText(post.excerpt || post.body), 600);
        if (first) out = setInnerById(out, 'blogPostBody', '<p>' + escAttr(first) + '</p>');
      }
      return out;
    }
    if (route.kind === 'policy') {
      const isContact = route.slug === 'contact-us';
      out = showOnlyPage(out, 'policyPage');
      out = setInnerById(out, 'policyPageTitle', escAttr(POLICY_TITLES[route.slug] || 'Policy'));
      const pages = (s.policies && typeof s.policies === 'object') ? s.policies : {};
      const raw = cleanText(pages[route.slug] || pages[route.slug.replace(/-/g, '_')] || '');
      /* [STEP5-DELIVERY] Free delivery store par shipping policy ki pehli
         paint bhi free wali hi ho, charges wali purani baat nahi. */
      if (route.slug === 'shipping-policy' && isFreeDeliveryStoreServer(data)) {
        out = setInnerById(out, 'policyPageBody', '<p>Orders aam taur par 3–5 working days mein deliver kiye jate hain. Delivery bilkul FREE hai — koi delivery charges nahi hain.</p><p>Har parcel dispatch se pehle quality-check kiya jata hai.</p>');
      }
      else if (raw) out = setInnerById(out, 'policyPageBody', '<p>' + escAttr(truncate(raw, 800)) + '</p>');
      else if (isContact) {
        const prof = s.profile || {};
        const bits = [cleanText(prof.phone), cleanText(prof.email), cleanText(prof.address)].filter(Boolean);
        if (bits.length) out = setInnerById(out, 'policyPageBody', bits.map(function (b) { return '<p>' + escAttr(b) + '</p>'; }).join(''));
      }
      return out;
    }
    // spa: cart / checkout / custom page / funnel / search
    if (slug === 'cart') {
      out = showOnlyPage(out, 'cartPage');
      /* [STEP5-DELIVERY] Cart note pehli paint par bhi asal fee jaisa:
         free store par free, paid store par charges total mein shamil. */
      out = setInnerById(out, 'cpSummaryNote', isFreeDeliveryStoreServer(data)
        ? 'FREE Delivery hai — delivery charges nahi hain.'
        : 'Delivery charges upar total mein shamil hain.');
      return out;
    }
    if (slug === 'checkout') return showOnlyPage(out, 'checkoutPage');
    const custom = Array.isArray(s.customPages) ? s.customPages.find(function (p) { return p && String(p.slug || '').toLowerCase() === slug; }) : null;
    if (custom) {
      out = showOnlyPage(out, 'customPage');
      out = setInnerById(out, 'customPageTitle', escAttr(cleanText(custom.title)));
      const body = truncate(cleanText(custom.body || custom.content), 800);
      if (body) out = setInnerById(out, 'customPageBody', '<p>' + escAttr(body) + '</p>');
      return out;
    }
    return showOnlyPage(out, 'homeView');
  } catch (e) { return html; }
}

// [STEP5 SPEED] Server ne jo storefront data page banane ke liye pehle hi
// fetch kiya hai, wahi trimmed karke page ke saath bhej do — browser ko
// doosri dafa wahi 315KB RPC (1.5-2.2s) nahi karni paregi. Blog bodies
// sab se bhaari hain: sirf mojooda article ki body rehti hai, baaki khaali
// (blog list ko body nahi chahiye; article par jaane par client purani
// body na mile to RPC se fresh le lega — script.js snEnsureBlogBody).
function injectBootData(html, data, url, route) {
  try {
    const param = (url.searchParams.get("store") || "").trim().toLowerCase();
    const host = (url.hostname || "").toLowerCase();
    const keySlug = param || ((host && PLATFORM_HOSTS.indexOf(host) === -1) ? host : "shopnest");
    const clone = JSON.parse(JSON.stringify(data));
    const posts = clone && clone.settings && Array.isArray(clone.settings.blogPosts) ? clone.settings.blogPosts : [];
    const keepSlug = route && route.kind === "blogpost" ? route.slug : null;
    posts.forEach(function (b) {
      if (!b) return;
      const bs = slugify(b.slug) || slugify(b.title);
      if (bs !== keepSlug) { b.body = ""; }
    });
    const payload = JSON.stringify({ __for: keySlug, data: clone }).replace(/</g, "\\u003c");
    const tag = "<script>window.__SN_BOOT__=" + payload + ";</" + "script>";
    let i = html.indexOf('<script defer src="/script.js');
    if (i === -1) i = html.indexOf('<script src="/script.js');
    if (i === -1) return html;
    return html.slice(0, i) + tag + html.slice(i);
  } catch (e) { return html; }
}


/* [STEP1-404] Ghalat / purana link asal 404 de, nakli product page nahi.
   Route data se verify hota hai: product / custom page / funnel slug,
   category, blog article mojood ho tab hi page banta hai. Asal pages
   (home, blog, policy/contact, cart, checkout) hamesha valid hain.
   Admin (p-x7k94f) aur assets intercept hi nahi hote. Legacy extension
   (.shtml/.php waghera) kabhi asal page nahi ho sakti, is liye data na
   mile tab bhi 404. Baaki har surat mein fail-open: data na mile ya
   validation mein ghalti ho to purana behaviour, asal page kabhi
   ghalti se 404 nahi hoga. Pehle walay fix (refresh/banner/jhalak/
   button/speed) is code se bilkul nahi chhute: valid route par aage
   ka saara flow waisa hi hai. */
function routeExists(route, data, url) {
  try {
    if (!route) return false;
    if (route.kind === "home" || route.kind === "blog" || route.kind === "policy") return true;
    const s = (data && data.settings) || {};
    if (route.kind === "blogpost") {
      return blogPostsOf(data).some(function (b) { return b.slug === route.slug; });
    }
    if (route.kind === "category") {
      const cats = Array.isArray(data.categories) ? data.categories : [];
      if (cats.some(function (c) { return c && slugify(c.name) === route.slug; })) return true;
      const prods = Array.isArray(data.products) ? data.products : [];
      return prods.some(function (p) { return p && slugify(p.cat) === route.slug; });
    }
    if (route.kind === "product") {
      const products = Array.isArray(data.products) ? data.products : [];
      const slugMap = buildSlugMap(products);
      if (slugMap[route.slug]) return true;
      const custom = Array.isArray(s.customPages) ? s.customPages : [];
      if (custom.some(function (x) { return x && String(x.slug || "").toLowerCase() === route.slug; })) return true;
      const landings = Array.isArray(s.landingPages) ? s.landingPages : [];
      const lp = landings.find(function (x) {
        return x && x.active !== false && String(x.slug || "").trim().toLowerCase() === route.slug;
      });
      if (lp) {
        return !!(lp.productId && products.some(function (pr) { return Number(pr && pr.id) === Number(lp.productId); }));
      }
      const funnels = Array.isArray(s.funnelPages) ? s.funnelPages : [];
      const f = funnels.find(function (x) {
        return x && x.active !== false && String(x.slug || "").trim().toLowerCase() === route.slug;
      });
      if (f) {
        // Funnel tab hi asal page hai jab us ka product bhi mojood ho
        // (client openFunnel product ke baghair page nahi kholta).
        if (f.productId && products.some(function (p) { return Number(p && p.id) === Number(f.productId); })) return true;
        if (f.productSlug && slugMap[String(f.productSlug).trim().toLowerCase()]) return true;
        return false;
      }
      return false;
    }
    // spa: sirf cart / checkout asal pages hain. Baaki reserved naam
    // (search, shop, login...) aur multi-segment path asal page nahi.
    const parts = url.pathname.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
    return parts.length === 1 && (parts[0] === "cart" || parts[0] === "checkout");
  } catch (e) {
    return true; // fail-open
  }
}

function notFoundResponse(data, url) {
  const s = (data && data.settings) || {};
  const store = data ? storeName(data) : "Store";
  const logo = data ? absoluteImage(s.logo_url || (s.profile && s.profile.logo_url), url.origin) : "";
  const favicon = (data ? absoluteImage(s.favicon_url, url.origin) : "") || logo;
  const theme = data ? resolveServerTheme(data) : null;
  const vars = (theme && theme.vars) || {};
  const primary = vars["--theme-primary"] || "#0A2B4E";
  const accent = vars["--accent"] || vars["--theme-accent"] || "#22C55E";
  const header = vars["--theme-header"] && vars["--theme-header"] !== "transparent" ? vars["--theme-header"] : primary;
  const cats = (data && Array.isArray(data.categories) ? data.categories : [])
    .filter(function (c) { return c && c.visible !== false && cleanText(c.name); })
    .slice(0, 8);
  const catLinks = cats.map(function (c) {
    return '<a class="nf-cat" href="/category/' + slugify(c.name) + '">' + escAttr(cleanText(c.name)) + "</a>";
  }).join("");
  const blogLink = (data && blogPostsOf(data).length)
    ? '<a class="nf-cat" href="/blog">Blog</a>' : "";
  const wa = String(s.whatsapp_number || "").replace(/[^0-9]/g, "");
  const waBtn = wa
    ? '<a class="nf-btn nf-wa" href="https://wa.me/' + wa + '" target="_blank" rel="noopener">WhatsApp Par Rabta Karein</a>' : "";
  const html = "<!DOCTYPE html>\n" +
    '<html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    "<title>Page Not Found | " + escAttr(store) + "</title>" +
    '<meta name="robots" content="noindex, nofollow">' +
    '<meta name="description" content="Ye page mojood nahi hai | ' + escAttr(store) + '">' +
    (favicon ? '<link rel="icon" href="' + escAttr(favicon) + '">' : "") +
    "<style>" +
    "*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;background:#f6f8fa;color:#14202e}" +
    ".nf-head{background:" + header + ";padding:14px 20px;text-align:center}" +
    ".nf-head a{color:#fff;text-decoration:none;font-weight:800;font-size:22px}" +
    ".nf-head img{max-height:52px;max-width:220px;vertical-align:middle}" +
    ".nf-main{max-width:640px;margin:0 auto;padding:56px 20px 72px;text-align:center}" +
    ".nf-code{font-size:84px;font-weight:900;line-height:1;color:" + primary + ";margin:0}" +
    ".nf-main h1{font-size:28px;margin:14px 0 8px}" +
    ".nf-main p{color:#4b5b6b;font-size:16px;line-height:1.6;margin:0 0 26px}" +
    ".nf-btn{display:inline-block;background:" + accent + ";color:#fff;text-decoration:none;font-weight:700;padding:13px 26px;border-radius:10px;margin:0 6px 12px}" +
    ".nf-wa{background:" + primary + "}" +
    ".nf-cats{margin-top:26px}.nf-cats h2{font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#4b5b6b}" +
    ".nf-cat{display:inline-block;background:#fff;border:1px solid #dbe3ea;color:" + primary + ";text-decoration:none;font-weight:600;padding:9px 16px;border-radius:999px;margin:4px}" +
    ".nf-foot{text-align:center;color:#7a8a99;font-size:13px;padding:0 20px 34px}" +
    "</style></head><body>" +
    '<header class="nf-head"><a href="/">' +
    (logo ? '<img src="' + escAttr(logo) + '" alt="' + escAttr(store) + '">' : escAttr(store)) +
    "</a></header>" +
    '<main class="nf-main"><p class="nf-code">404</p>' +
    "<h1>Page Not Found</h1>" +
    "<p>Ye page mojood nahi hai ya hata diya gaya hai. Neeche se asal products dekh lein, Cash on Delivery poore Pakistan mein available hai.</p>" +
    '<a class="nf-btn" href="/">Home Par Jayein</a>' + waBtn +
    ((catLinks || blogLink) ? '<div class="nf-cats"><h2>Categories</h2>' + catLinks + blogLink + "</div>" : "") +
    "</main>" +
    '<footer class="nf-foot">' + escAttr(store) + " | Cash on Delivery across Pakistan</footer>" +
    "</body></html>";
  return new Response(html, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
      "x-server-meta": "not-found",
      "X-Robots-Tag": "noindex"
    }
  });
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  // Purana behaviour: pages.dev hamesha asal domain par redirect.
  if (url.pathname === "/" + INDEXNOW_KEY + ".txt") { return new Response(INDEXNOW_KEY, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } }); } if (url.hostname.endsWith(".pages.dev") && url.hostname.split(".").length === 3) {
    url.hostname = "tapkart.store";
    url.protocol = "https:";
    return Response.redirect(url.toString(), 301);
  }
  try {
    if (context.request.method !== "GET") return context.next();
    // [SITEMAP] sitemap.xml / robots.txt pehle — parseRoute inhein asset
    // samajh kar chhor deta hai. Fail-open: data na mile to asal behaviour.
    if (url.pathname === "/sitemap.xml" || url.pathname === "/robots.txt" || url.pathname === "/llms.txt" || url.pathname === "/feed.xml") {
      const sm = await handleSitemapRobots(url);
      if (sm) return sm;
      return context.next();
    }
    // [STEP1-404] Admin kabhi intercept nahi hota.
    const pathLower = url.pathname.toLowerCase();
    if (pathLower === "/p-x7k94f" || pathLower === "/p-x7k94f.html") return context.next();
    // [STEP1-404] Legacy extension asal page kabhi nahi ho sakti
    // (purane .shtml/.php walay link). Baaki dot walay path assets hain.
    const legacy = /\.(shtml|shtm|php|asp|aspx|jsp|cfm|cgi|pl)$/i.test(url.pathname);
    const route = parseRoute(url.pathname);
    if (!route && !legacy) return context.next();

    // Cache: host + path + store param key hai — doosri store ka meta
    // kabhi mix nahi hoga. Sirf kamyab injection cache hoti hai.
    const cacheKeyUrl = url.origin + url.pathname +
      (url.searchParams.get("store") ? "?store=" + url.searchParams.get("store") : "") + (url.searchParams.get("store") ? "&" : "?") + "__v=landing37";
    const cache = (typeof caches !== "undefined" && caches.default) ? caches.default : null;
    if (cache && !legacy) {
      const hit = await cache.match(cacheKeyUrl);
      if (hit) return hit;
    }

    const data = await resolveStorefront(url, context);
    if (!data) {
      // Fail-open: data na mile to asal page rokna nahi. Sirf legacy
      // extension par 404 pakka hai, data ke baghair bhi.
      if (legacy) return notFoundResponse(null, url);
      return context.next();
    }
    // [STEP1-404] Route data mein mojood na ho to asal 404 (status bhi
    // 404, Google ko bhi wahi signal). 404 cache nahi hota taake naya
    // product/article lagte hi page foran khul jaye.
    if (legacy || !routeExists(route, data, url)) return notFoundResponse(data, url);
    const meta = metaForRoute(route, data, url); // [STEP6] meta na mile (unknown slug/cart/checkout) tab bhi theme lagega, page fail-open

    const original = await context.next();
    const contentType = original.headers.get("content-type") || "";
    if (!original.ok || contentType.indexOf("text/html") === -1) return original;
    const html = await original.clone().text();
    const serverTheme = resolveServerTheme(data);     const injected = injectBootData(injectHeroData(injectFirstContent(injectIdentity(injectTheme(meta ? injectMeta(html, meta, url) : html, serverTheme), data, url, route), data, url, route), data), data, url, route);
    if (!injected) return original; // fail-open

    const headers = new Headers(original.headers);
    headers.delete("content-length");
    headers.set("cache-control", "public, max-age=0, must-revalidate");
    headers.set("x-server-meta", meta ? meta.kind : route.kind); if (serverTheme) headers.set("x-server-theme", serverTheme.key); if (url.hostname.endsWith(".pages.dev")) headers.set("X-Robots-Tag", "noindex");
    const response = new Response(injected, { status: original.status, headers: headers });

    if (cache) {
      const storeHeaders = new Headers(headers);
      storeHeaders.set("cache-control", "public, s-maxage=" + CACHE_TTL_SECONDS);
      const toStore = new Response(injected, { status: original.status, headers: storeHeaders });
      const put = cache.put(cacheKeyUrl, toStore);
      if (context.waitUntil) context.waitUntil(put); else await put;
    }
    return response;
  } catch (e) {
    return context.next(); // fail-open: store kabhi nahi rukega
  }
}
