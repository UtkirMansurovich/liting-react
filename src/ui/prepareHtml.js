/*
 * API'dan keladigan HTML'ni (admin paneldagi WYSIWYG / Word'dan nusxa) ekranga moslash.
 * Matn mazmuni, teglar, havolalar va rasm manzillari (shu jumladan katta base64 <img>) o'zgarmaydi —
 * faqat joylashuvni buzadigan narsalar tozalanadi:
 *   - inline style'dan qat'iy o'lchamlar (width, height, min-width, font-size, font-family, line-height,
 *     float, position, margin-left, text-indent…) olib tashlanadi: matn shrift kattaligi rejimiga
 *     bo'ysunadi, telefonda ekrandan chiqmaydi;
 *   - <table> → gorizontal aylantiriladigan o'ram ichiga ([data-rt="table"]);
 *   - <iframe> (YouTube, xarita) → 16:9 moslashuvchan o'ram ([data-rt="embed"]);
 *   - <img> → loading="lazy", decoding="async";
 *   - katta base64 rasmlar (data:image/…, /page/12 da 24 ta, 15 MB) → Blob URL: HTML satri va DOM atributi
 *     megabaytlab matn bo'lib qolmaydi, rasm lazy-load bilan faqat ekranga yaqinlashganda dekodlanadi.
 *     Tarmoq hajmi o'zgarmaydi — base64 API javobining ichida keladi, backend'ni o'zgartirib bo'lmaydi;
 *   - nisbiy background-image (eski shablondan qolgan "assets/img/…", serverda yo'q) → olib tashlanadi;
 *   - tashqi havolalar → yangi oynada, rel="noopener noreferrer";
 *   - <script>, on* atributlari va javascript: havolalar olib tashlanadi.
 * Natija bir xil kirish uchun bir marta hisoblanadi (cache).
 */

const DROP_STYLE = new Set([
    "width", "min-width", "max-width", "height", "min-height", "max-height",
    "font-size", "font-family", "font", "line-height", "letter-spacing",
    "float", "position", "left", "right", "top", "bottom", "z-index",
    "margin-left", "margin-right", "margin-inline", "margin-inline-start", "margin-inline-end",
    "padding-left", "padding-right", "text-indent", "white-space", "overflow", "overflow-x",
    "mso-bidi-font-size", "mso-fareast-font-family",
]);

const SIZE_ATTRS = ["width", "height"];

// url(...) serverda yo'q nisbiy faylga (http/https, data:, / bilan boshlanmaydigan) — 404 va konsol xatosi beradi
const RELATIVE_URL = /url\(\s*(?:&quot;|["'])?\s*(?!\s|&quot;|["']|https?:|data:|blob:|\/)/i;

function cleanStyle(el) {
    const style = el.getAttribute("style");
    if (!style) return;
    const kept = style
        .split(";")
        .map((part) => part.trim())
        .filter((part) => {
            if (!part) return false;
            const prop = part.slice(0, part.indexOf(":")).trim().toLowerCase();
            if (prop.startsWith("background") && RELATIVE_URL.test(part)) return false;
            return prop && !DROP_STYLE.has(prop) && !prop.startsWith("mso-");
        });
    if (kept.length) el.setAttribute("style", kept.join("; "));
    else el.removeAttribute("style");
}

function wrap(doc, el, kind) {
    const wrapper = doc.createElement("div");
    wrapper.setAttribute("data-rt", kind);
    if (kind === "table") {
        // Klaviatura bilan ham aylantirish mumkin bo'lsin
        wrapper.setAttribute("tabindex", "0");
        wrapper.setAttribute("role", "region");
    }
    el.parentNode.insertBefore(wrapper, el);
    wrapper.appendChild(el);
}

function isExternal(href) {
    try {
        const url = new URL(href, window.location.href);
        return /^https?:$/.test(url.protocol) && url.host !== window.location.host;
    } catch {
        return false;
    }
}

// Bundan kichik data: rasmlar (ikonka, QR) joyida qoladi
const INLINE_LIMIT = 16 * 1024;

function dataUrlToObjectUrl(src) {
    const comma = src.indexOf(",");
    if (comma < 0) return null;
    const meta = src.slice(5, comma);
    const mime = meta.split(";")[0] || "application/octet-stream";
    if (!/;base64/i.test(meta) || !/^image\//i.test(mime)) return null;
    try {
        const binary = atob(src.slice(comma + 1).replace(/\s+/g, ""));
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        return URL.createObjectURL(new Blob([bytes], {type: mime}));
    } catch {
        return null; // buzilgan base64 — rasm avvalgidek data: bilan qoladi
    }
}

/** html → {html, urls}: urls — shu natija uchun yaratilgan Blob URL'lar (keshdan chiqqanda bo'shatiladi). */
function prepare(html) {
    const urls = [];
    if (typeof html !== "string" || !html.trim()) return {html: "", urls};
    if (typeof DOMParser === "undefined") return {html, urls};

    const doc = new DOMParser().parseFromString(`<div id="rt-root">${html}</div>`, "text/html");
    const root = doc.getElementById("rt-root");
    if (!root) return {html, urls};

    root.querySelectorAll("script, style, link, meta").forEach((el) => el.remove());

    root.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach((attr) => {
            const name = attr.name.toLowerCase();
            if (name.startsWith("on")) el.removeAttribute(attr.name);
            if ((name === "href" || name === "src") && /^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
        });
        cleanStyle(el);
        if (el.tagName === "TABLE" || el.tagName === "TD" || el.tagName === "TH" || el.tagName === "COL") {
            SIZE_ATTRS.forEach((a) => el.removeAttribute(a));
        }
    });

    root.querySelectorAll("table").forEach((table) => {
        if (!table.parentElement?.closest("table")) wrap(doc, table, "table");
    });

    root.querySelectorAll("iframe").forEach((frame) => {
        frame.setAttribute("loading", "lazy");
        frame.removeAttribute("width");
        frame.removeAttribute("height");
        if (!frame.getAttribute("title")) frame.setAttribute("title", "video");
        wrap(doc, frame, "embed");
    });

    root.querySelectorAll("img").forEach((img) => {
        img.setAttribute("loading", "lazy");
        img.setAttribute("decoding", "async");
        if (!img.hasAttribute("alt")) img.setAttribute("alt", "");
        const src = img.getAttribute("src") || "";
        if (src.length > INLINE_LIMIT && /^data:image\//i.test(src) && typeof URL.createObjectURL === "function") {
            const objectUrl = dataUrlToObjectUrl(src);
            if (objectUrl) {
                img.setAttribute("src", objectUrl);
                urls.push(objectUrl);
            }
        }
    });

    root.querySelectorAll("a[href]").forEach((a) => {
        if (isExternal(a.getAttribute("href"))) {
            a.setAttribute("target", "_blank");
            a.setAttribute("rel", "noopener noreferrer");
        }
    });

    return {html: root.innerHTML, urls};
}

// LRU: oxirgi ishlatilganlar oxirida. Chiqarilgan natijaning Blob URL'lari bo'shatiladi — ekrandagi sahifa
// eng oxirgi ishlatilgan bo'lgani uchun uning rasmlari bo'shatilmaydi.
const cache = new Map();
const CACHE_LIMIT = 30;

export function prepareHtmlCached(html) {
    if (cache.has(html)) {
        const hit = cache.get(html);
        cache.delete(html);
        cache.set(html, hit);
        return hit.html;
    }
    const result = prepare(html);
    cache.set(html, result);
    if (cache.size > CACHE_LIMIT) {
        const [oldKey, old] = cache.entries().next().value;
        cache.delete(oldKey);
        old.urls.forEach((url) => URL.revokeObjectURL(url));
    }
    return result.html;
}
