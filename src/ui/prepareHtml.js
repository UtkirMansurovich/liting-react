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

/** PNG/JPEG/GIF/WebP sarlavhasidan {width, height} (topilmasa null) — joy oldindan ajratiladi (CLS). */
function imageSize(b) {
    const u16 = (i) => (b[i] << 8) | b[i + 1];
    const u32 = (i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
    const le16 = (i) => b[i] | (b[i + 1] << 8);
    if (b[0] === 0x89 && b[1] === 0x50) return {width: u32(16), height: u32(20)}; // PNG IHDR
    if (b[0] === 0x47 && b[1] === 0x49) return {width: le16(6), height: le16(8)}; // GIF
    if (b[0] === 0x52 && b[8] === 0x57 && b[12] === 0x56) { // WebP
        const chunk = String.fromCharCode(b[12], b[13], b[14], b[15]);
        if (chunk === "VP8X") return {width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16))};
        if (chunk === "VP8 ") return {width: le16(26) & 0x3fff, height: le16(28) & 0x3fff};
        if (chunk === "VP8L") return {width: 1 + (le16(21) & 0x3fff), height: 1 + (((b[22] >> 6) | (b[23] << 2) | ((b[24] & 0x0f) << 10)))};
        return null;
    }
    if (b[0] === 0xff && b[1] === 0xd8) { // JPEG: SOFn markerini qidirish
        let i = 2;
        while (i + 9 < b.length) {
            if (b[i] !== 0xff) { i += 1; continue; }
            const marker = b[i + 1];
            if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
                return {width: u16(i + 7), height: u16(i + 5)};
            }
            if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0xff) { i += marker === 0xff ? 1 : 2; continue; }
            i += 2 + u16(i + 2);
        }
    }
    return null;
}

/** data: URL → {url, size}: Blob URL va rasm o'lchami (o'lcham noma'lum bo'lsa size = null). */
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
        let size = null;
        try {
            size = imageSize(bytes);
        } catch {
            size = null;
        }
        return {url: URL.createObjectURL(new Blob([bytes], {type: mime})), size};
    } catch {
        return null; // buzilgan base64 — rasm avvalgidek data: bilan qoladi
    }
}

// Faqat rasmdan iborat (matnsiz) havola uchun nom: fayl nomi ("…/Rahbariyat_2024.pdf" → "Rahbariyat 2024")
function linkLabel(href) {
    try {
        const path = new URL(href, window.location.href).pathname;
        const file = decodeURIComponent(path.split("/").filter(Boolean).pop() || "");
        return file.replace(/\.[a-z0-9]{1,5}$/i, "").replace(/[_+]+/g, " ").trim();
    } catch {
        return "";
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
            const converted = dataUrlToObjectUrl(src);
            if (converted) {
                img.setAttribute("src", converted.url);
                urls.push(converted.url);
                // width/height atributi joyni oldindan band qiladi; .prose img {max-width:100%; height:auto}
                // tufayli ko'rinish o'zgarmaydi
                const {size} = converted;
                if (size && size.width > 0 && size.height > 0 && !img.hasAttribute("width") && !img.hasAttribute("height")) {
                    img.setAttribute("width", String(size.width));
                    img.setAttribute("height", String(size.height));
                }
            }
        }
    });

    root.querySelectorAll("a[href]").forEach((a) => {
        if (isExternal(a.getAttribute("href"))) {
            a.setAttribute("target", "_blank");
            a.setAttribute("rel", "noopener noreferrer");
        }
        // Ichida faqat alt'siz rasm bo'lgan havola ekran o'quvchida nomsiz bo'ladi
        const hasName = a.textContent.trim() || a.getAttribute("aria-label") || a.getAttribute("title")
            || [...a.querySelectorAll("img[alt]")].some((img) => img.getAttribute("alt").trim());
        if (!hasName) {
            const label = linkLabel(a.getAttribute("href"));
            if (label) a.setAttribute("aria-label", label);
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
