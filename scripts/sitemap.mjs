// public/sitemap.xml ni API'dan yig'adi: menyudagi sahifalar (/page/<id>), yangilik ro'yxatlari (/blogs/<id>)
// va har bir yozuv (/blogs/<id>/<postId>). Ishga tushirish (Node 18+, internet kerak): npm run sitemap
// Build'dan oldin vaqti-vaqti bilan (yangi bo'lim yoki ko'p yangilik qo'shilganda) qayta yarating va commit qiling.
import {writeFile} from "node:fs/promises";

const API = "https://api.liting.uz";
const SITE = "https://liting.uz";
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

const urls = [{loc: `${SITE}/`, changefreq: "daily", priority: "1.0"}];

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
        urls.push({loc: `${SITE}/page/${cat.id}`, lastmod: day(cat.updatedAt || cat.createdAt), changefreq: "monthly", priority: "0.7"});
    } else if (cat.type === "BLOGS") {
        urls.push({loc: `${SITE}/blogs/${cat.id}`, changefreq: "weekly", priority: "0.6"});
        const posts = (await getJson(`${API}/api/blog/all/${cat.id}?page=0&pageSize=1000`)).object || [];
        for (const post of posts) {
            urls.push({loc: `${SITE}/blogs/${cat.id}/${post.id}`, lastmod: day(post.updatedAt || post.publishDate), priority: "0.5"});
        }
    }
}

const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(({loc, lastmod, changefreq, priority}) => [
        "  <url>",
        `    <loc>${loc}</loc>`,
        lastmod && `    <lastmod>${lastmod}</lastmod>`,
        changefreq && `    <changefreq>${changefreq}</changefreq>`,
        priority && `    <priority>${priority}</priority>`,
        "  </url>",
    ].filter(Boolean).join("\n")),
    "</urlset>",
    "",
].join("\n");

await writeFile(new URL("../public/sitemap.xml", import.meta.url), xml);
console.log(`public/sitemap.xml: ${urls.length} URL`);
