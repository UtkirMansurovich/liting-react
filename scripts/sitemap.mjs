// public/sitemap.xml ni API'dan yig'adi: menyudagi sahifalar (/page/<id>), yangilik ro'yxatlari (/blogs/<id>)
// va har bir yozuv (/blogs/<id>/<postId>). Ishga tushirish (Node 18+, internet kerak): npm run sitemap
// Build'dan oldin vaqti-vaqti bilan (yangi bo'lim yoki ko'p yangilik qo'shilganda) qayta yarating va commit qiling.
// Har bir manzil 4 tilda (/ru, /en, /uz, /oz — src/utills/locale.js), har biri boshqa tillarga xhtml:link hreflang bilan bog'lanadi.
// Manzillar «id-nom» (/ru/blogs/9-novosti/1234-sarlavha): nom src/utills/slug.js bilan yasaladi — sayt havolalari bilan bir xil.
import {writeFile} from "node:fs/promises";
import {postPath, slugId, textOf} from "../src/utills/slug.js";

const API = "https://api.liting.uz";
const SITE = "https://liting.uz";
const LANGS = ["ru", "en", "uz", "oz"];
const DEFAULT_LANG = "ru";
const HREFLANG = {ru: "ru", en: "en", uz: "uz-Cyrl", oz: "uz-Latn"};
const HIDDEN = new Set([57, 58]); // menyuda yo'q, bosh sahifa bloklari (src/components/Header/menu.js)

const getJson = async (url) => {
    const res = await fetch(url, {headers: {Accept: "application/json"}});
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return res.json();
};

const day = (value) => {
    const d = value ? new Date(value) : null;
    return d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : undefined;
};

const localized = (path, lang) => `${SITE}/${lang}${path === "/" ? "" : path}`;

// path(lang) — tilsiz yo'l ("/", "/page/11-o-kompanii"); har til uchun alohida <url> yoziladi
const urls = [{path: () => "/", changefreq: "daily", priority: "1.0"}];

const walk = (nodes, out = []) => {
    for (const node of nodes || []) {
        if (!node || HIDDEN.has(node.id)) continue;
        out.push(node);
        walk(node.children, out);
    }
    return out;
};

const categories = walk((await getJson(`${API}/api/category/all/sort`)).object);

for (const cat of categories) {
    if (cat.type === "PAGE") {
        urls.push({path: (lang) => `/page/${slugId(cat.id, textOf(cat, "name", lang), lang)}`, lastmod: day(cat.updatedAt || cat.createdAt), changefreq: "monthly", priority: "0.7"});
    } else if (cat.type === "BLOGS") {
        urls.push({path: (lang) => `/blogs/${slugId(cat.id, textOf(cat, "name", lang), lang)}`, changefreq: "weekly", priority: "0.6"});
        const posts = (await getJson(`${API}/api/blog/all/${cat.id}?page=0&pageSize=1000`)).object || [];
        for (const post of posts) {
            urls.push({path: (lang) => postPath({...post, category: post.category ?? cat}, lang), lastmod: day(post.updatedAt || post.publishDate), priority: "0.5"});
        }
    }
}

const entry = ({path, lastmod, changefreq, priority}, lang) => [
    "  <url>",
    `    <loc>${localized(path(lang), lang)}</loc>`,
    ...LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${localized(path(l), l)}"/>`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${localized(path(DEFAULT_LANG), DEFAULT_LANG)}"/>`,
    lastmod && `    <lastmod>${lastmod}</lastmod>`,
    changefreq && `    <changefreq>${changefreq}</changefreq>`,
    priority && `    <priority>${priority}</priority>`,
    "  </url>",
].filter(Boolean).join("\n");

const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls.flatMap((url) => LANGS.map((lang) => entry(url, lang))),
    "</urlset>",
    "",
].join("\n");

await writeFile(new URL("../public/sitemap.xml", import.meta.url), xml);
console.log(`public/sitemap.xml: ${urls.length * LANGS.length} URL (${urls.length} × ${LANGS.length} til)`);
