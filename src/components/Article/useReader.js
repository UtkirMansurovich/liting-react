import {useEffect, useState} from "react";

/**
 * Matnning «o'qish bloklari»: abzats, butun ro'yxat (bandlari alohida emas), iqtibos, sarlavha, jadval
 * (ichma-ich bo'lsa — eng tashqisi).
 */
// .leaders («Rahbariyat» kartochkalari) — butunicha bitta blok, ichidagi abzatslar alohida emas
const BLOCK = "p, ul, ol, blockquote, h2, h3, h4, table, .leaders";
// Shundan qisqa abzats (bir qatorgacha: kirish jumlasi, «Talablar:») keyingi blok bilan bitta guruh bo'ladi
const SHORT_TEXT = 90;

export function readingBlocks(root) {
    if (!root) return [];
    return [...root.querySelectorAll(BLOCK)].filter((el) =>
        !el.parentElement?.closest(BLOCK) && (el.textContent.trim() || el.querySelector("img")));
}

// Kompaniya nomi shakli bilan (fixCompanyName natijasi): АО «…», JSC «…», «…» AJ, «…» АЖ
const BRAND = /(?:(?:АО|JSC)\s+)?«ÖZLITINEFTGAZ»(?:\s+(?:AJ|АЖ)(?![\p{L}]))?/gu;

/** Matndagi kompaniya nomini <span data-brand> ga o'raydi (havola, kod ichida emas). Qayta chaqirilsa takrorlamaydi. */
export function markBrand(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => (node.nodeValue.includes("ÖZLITINEFTGAZ")
            && !node.parentElement?.closest("a, script, style, code, pre, [data-brand]")
            ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
        const text = node.nodeValue;
        BRAND.lastIndex = 0;
        if (!BRAND.test(text)) return;
        BRAND.lastIndex = 0;
        const fragment = document.createDocumentFragment();
        let last = 0;
        text.replace(BRAND, (match, offset) => {
            if (offset > last) fragment.append(text.slice(last, offset));
            const span = document.createElement("span");
            span.dataset.brand = "";
            span.textContent = match;
            fragment.append(span);
            last = offset + match.length;
            return match;
        });
        if (last < text.length) fragment.append(text.slice(last));
        node.replaceWith(fragment);
    });
}

// Fayl turi havola manzilidan: kengaytma yoki Google Drive / Docs
const FILE_KINDS = [
    [/\.pdf$/i, "PDF"], [/\.docx?$/i, "DOC"], [/\.xlsx?$/i, "XLS"], [/\.pptx?$/i, "PPT"], [/\.(zip|rar|7z)$/i, "ZIP"],
];

function fileKind(href) {
    let url;
    try {
        url = new URL(href, window.location.href);
    } catch {
        return null;
    }
    // Admin havolalarida buzilgan %-kodlar uchraydi — decodeURIComponent xato bersa, xom yo'l olinadi
    let path = url.pathname;
    try {
        path = decodeURIComponent(path);
    } catch { /* xom yo'l */ }
    const found = FILE_KINDS.find(([re]) => re.test(path));
    if (found) return found[1];
    if (/(^|\.)docs\.google\.com$/.test(url.hostname)) {
        if (path.startsWith("/spreadsheets")) return "XLS";
        if (path.startsWith("/presentation")) return "PPT";
        return "DOC";
    }
    if (/(^|\.)drive\.google\.com$/.test(url.hostname)) return "FILE";
    return null;
}

const squash = (s) => (s || "").replace(/\s+/g, " ").trim();

// «Yozuv: havola» abzatsidagi yozuvning eng uzun bo'yi («Havolaga ötiş:», «Batafsil:»)
const MAX_LABEL = 40;

/** Blok matni havoladan oldin va keyin (Range orqali — havola ichma-ich teglarda bo'lsa ham). */
function textAround(block, link) {
    const before = document.createRange();
    before.setStart(block, 0);
    before.setEndBefore(link);
    const after = document.createRange();
    after.setStartAfter(link);
    after.setEnd(block, block.childNodes.length);
    return [before.toString(), after.toString()];
}

// Hujjat bloki bo'la oladigan <div> ichida bunday elementlar bo'lmasligi kerak (faqat havola va qator tashlash)
const NESTED_BLOCK = "p, div, table, ul, ol, li, h1, h2, h3, h4, h5, h6, blockquote, figure, img, iframe, video";

/**
 * Hujjatlar: faqat fayl havolalaridan (va <br>/bo'shliqdan) iborat abzats yoki oddiy <div> (jadval va ro'yxat
 * ichida emas) — hujjat kartochkalari (p[data-doc] > a[data-file="PDF"]). Admin bir abzatsga bir nechta
 * havolani <br> bilan yozgan bo'lsa yoki havola <div> ichida bo'lsa, blok har havola uchun alohida
 * p[data-doc] ga bo'linadi — ro'yxat qanday yozilganidan qat'i nazar bir xil ko'rinadi. «Qisqa yozuv: havola»
 * abzatsi («Havolaga ötiş: …», ≤ MAX_LABEL belgi, «:» bilan tugaydi) ham kartochka — yozuv sarlavha ustida
 * kichik harflarda (a > span[data-doc-text] > span[data-doc-label] + havola matni). Uzun gap ichidagi va
 * jadvaldagi fayl havolalari faqat data-file oladi (kichik belgi).
 * Admin matnida «Moliyaviy hisobotlar», «Muhim faktlar» kabi sahifalar shunday ro'yxatlar. → kartochkalar soni.
 * Qayta chaqirilsa (o'sha DOM) natija o'zgarmaydi.
 */
/** Kartochka sarlavhasi ustiga yozuv: havola ichi span[data-doc-text] ga o'raladi. */
function addDocLabel(link, label) {
    const text = document.createElement("span");
    text.dataset.docText = "";
    const caption = document.createElement("span");
    caption.dataset.docLabel = "";
    caption.textContent = label;
    text.append(caption, ...link.childNodes);
    link.append(text);
}

export function markDocuments(root) {
    if (!root) return 0;
    const blocks = new Set();
    root.querySelectorAll("a[href]").forEach((a) => {
        const kind = fileKind(a.getAttribute("href"));
        if (!kind || !a.textContent.trim()) return;
        a.dataset.file = kind;
        const block = a.closest("p, div");
        // RichText'ning o'zi (root ichidagi .prose) blok hisoblanmaydi
        if (!block || block === root || block.parentElement === root || !root.contains(block)) return;
        if (block.closest("table, li")) return;
        blocks.add(block);
    });
    let count = 0;
    blocks.forEach((block) => {
        if (block.querySelector(block.tagName === "DIV" ? NESTED_BLOCK : "img, iframe, video")) return;
        const links = [...block.querySelectorAll("a[href]")];
        if (!links.length || links.some((link) => link.dataset.file == null)) return;
        // Faqat harf va raqamlar solishtiriladi: <br> bo'shliq qoldirmaydi, admin havola yoniga qo'ygan bezak
        // belgilari (🔗, 📎, •, tire, vergul) matn hisoblanmaydi — blokda havolalardan boshqa so'z bo'lmasin
        const bare = (text) => text.replace(/[^\p{L}\p{N}]+/gu, "");
        if (bare(block.textContent) !== bare(links.map((link) => link.textContent).join(""))) {
            if (links.length !== 1 || block.tagName !== "P") return;
            const [before, after] = textAround(block, links[0]);
            const label = squash(before);
            if (bare(after) || !label.endsWith(":") || label.length > MAX_LABEL || !bare(label)) return;
            addDocLabel(links[0], label.slice(0, -1).trim());
        }
        // Blok qayta quriladi: har havola o'z p[data-doc] ida, bezak belgilari tashlab yuboriladi
        const fragment = document.createDocumentFragment();
        links.forEach((link) => {
            const p = document.createElement("p");
            p.dataset.doc = "";
            p.append(link);
            fragment.append(p);
        });
        block.replaceWith(fragment);
        count += links.length;
    });
    return count;
}

// Faqat bezak belgilari va bo'shliqdan iborat matn (🔗, 📎, •, &nbsp;) — harf yoki raqam yo'q, lekin bo'sh emas
const isDecor = (text) => /\S/.test(text) && !/[\p{L}\p{N}]/u.test(text);
const LINK_EMOJI = /[\u{1F517}\u{1F4CE}]/gu; // 🔗 📎

/** Havola yonidagi bezak matnini (🔗) olib tashlaydi: faqat belgilardan iborat qo'shni matn tugunlari. */
function dropDecor(link) {
    [link.previousSibling, link.nextSibling].forEach((node) => {
        if (node?.nodeType === Node.TEXT_NODE && isDecor(node.textContent)) node.remove();
    });
}

/**
 * Matn ichidagi havolalar (hujjat kartochkalaridan tashqari):
 *   jadval katagidagi fayl havolasi → «chip» tugma (a[data-chip], fayl turi plitkasi + ↗), yonidagi 🔗 olib tashlanadi;
 *   mailto: / tel: → data-link="mail" / "tel" (oldida belgi), boshqa saytga → data-link="external" (↗, title = domen),
 *   sahifa ichidagi #bo'lim → data-link="anchor" (Article silliq aylantiradi).
 * Havola qo'yilmagan, lekin 🔗 bilan yozilgan jadval kataklari («Автореферат 🔗») — span[data-missing] (xira,
 * punktir chegara, title = missingLabel), shunda foydalanuvchi bosib ko'rmaydi. Qayta chaqirilsa natija o'zgarmaydi.
 */
export function markLinks(root, {missingLabel = ""} = {}) {
    if (!root) return;
    root.querySelectorAll("a[href]").forEach((a) => {
        if (a.dataset.link || a.dataset.chip != null || a.closest("p[data-doc]") || a.querySelector("img")) return;
        const href = a.getAttribute("href") || "";
        if (a.dataset.file && a.closest("td, th") && a.textContent.trim()) {
            a.dataset.chip = "";
            dropDecor(a);
            return;
        }
        if (/^mailto:/i.test(href)) a.dataset.link = "mail";
        else if (/^tel:/i.test(href)) a.dataset.link = "tel";
        else if (href.startsWith("#") && href.length > 1) a.dataset.link = "anchor";
        else {
            let url;
            try {
                url = new URL(href, window.location.href);
            } catch {
                return;
            }
            if (/^https?:$/.test(url.protocol) && url.host !== window.location.host) {
                a.dataset.link = "external";
                if (!a.title) a.title = url.hostname.replace(/^www\./, "");
            }
        }
    });
    root.querySelectorAll("td, th").forEach((cell) => {
        LINK_EMOJI.lastIndex = 0;
        if (cell.querySelector("a[href], [data-missing], img, table") || !LINK_EMOJI.test(cell.textContent)) return;
        const text = squash(cell.textContent.replace(LINK_EMOJI, ""));
        if (!text || text.length > 60) return;
        const pill = document.createElement("span");
        pill.dataset.missing = "";
        pill.title = missingLabel;
        pill.textContent = text;
        const hint = document.createElement("span");
        hint.dataset.sr = "";
        hint.textContent = ` — ${missingLabel}`;
        pill.append(hint);
        cell.replaceChildren(pill);
    });
}

/**
 * Rahbariyat kartochkalari: admin `<div class="leaders">` ichida har odamga `<div class="leader">` yozadi —
 * rasm (ixtiyoriy), `<h3>` ism, `<p>` lavozim, `<p><a href="tel:…">` telefonlar. Bu yerda kartochka qismlarga
 * ajratiladi: [data-leader-photo] (rasm yoki rasm bo'lmasa bosh harflar), [data-leader-body], telefonlar bitta
 * [data-leader-phones] qatorida. Qayta chaqirilsa takrorlamaydi.
 */
export function markLeaders(root) {
    if (!root) return;
    root.querySelectorAll(".leader").forEach((card) => {
        if (card.dataset.leader != null) return;
        card.dataset.leader = "";
        const img = card.querySelector("img");
        const photo = document.createElement("div");
        photo.dataset.leaderPhoto = "";
        if (img) {
            const holder = img.parentElement !== card && !squash(img.parentElement.textContent) ? img.parentElement : null;
            photo.append(img);
            holder?.remove();
        } else {
            const name = squash(card.querySelector("h1, h2, h3, h4, h5, h6, b, strong")?.textContent || "");
            photo.dataset.initials = name.split(" ").slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();
            photo.setAttribute("aria-hidden", "true");
        }
        const body = document.createElement("div");
        body.dataset.leaderBody = "";
        const phones = document.createElement("div");
        phones.dataset.leaderPhones = "";
        [...card.children].forEach((el) => {
            if (!squash(el.textContent) && !el.querySelector("img")) el.remove();
            else if (el.querySelector('a[href^="tel:"]') && !squash(el.textContent.replace(/[\d\s()+\-.;,:]|tel/gi, ""))) {
                phones.append(...el.querySelectorAll('a[href^="tel:"]'));
                el.remove();
            } else body.append(el);
        });
        if (phones.childElementCount) body.append(phones);
        card.replaceChildren(photo, body);
    });
}

/**
 * «Soxta sarlavhalar»: admin ko'pincha sarlavhani qalin abzats qilib yozadi — butun matni <strong>/<b> ichida,
 * qisqa (< 120 belgi), havolasiz abzats data-heading oladi va h3 kabi bezaladi.
 */
export function markHeadings(root) {
    if (!root) return;
    // Haqiqiy h2–h4 (matnli, rasmsiz) ham data-heading oladi — bezak faqat shularga. Admin muharririda qolgan
    // bo'sh sarlavhalar (<h3>&nbsp;</h3>) data-empty bilan yashiriladi, rasm o'ralgan sarlavha bezaksiz qoladi
    // (masalan /page/12 «Rahbariyat»: aks holda chap chiziq bo'sh joyda va rasm yonida chiqardi).
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
        if (h.closest("table, li, blockquote, .leaders")) return;
        const media = h.querySelector("img, iframe, video, svg");
        if (!squash(h.textContent) && !media) h.dataset.empty = "";
        else if (!media && /^H[2-4]$/.test(h.tagName)) h.dataset.heading = "";
    });
    root.querySelectorAll("p").forEach((p) => {
        const text = squash(p.textContent);
        if (!text || text.length >= 120 || p.dataset.doc != null || p.closest("table, li, blockquote, .leaders")) return;
        if (p.querySelector("a, img")) return;
        const bold = squash([...p.querySelectorAll("strong, b")]
            .filter((el) => !el.parentElement.closest("strong, b"))
            .map((el) => el.textContent).join(" "));
        if (bold && bold.length >= text.length - 1) p.dataset.heading = "";
    });
}

/**
 * Bloklarni o'qish guruhlariga yig'adi: sarlavha va qisqa abzats o'zidan keyingi blok bilan birga
 * («kirish jumla + ro'yxat» bitta guruh) — bitta g'ildirak aylanishida bir nechta mayda blok sakrab o'tilmasin.
 * Har guruh: {els, items} — items — nuqta kuzatadigan qatorlar (ro'yxatda — bandlar, aks holda blokning o'zi).
 */
export function readingGroups(blocks) {
    const groups = [];
    let pending = [];
    blocks.forEach((el, i) => {
        pending.push(el);
        const text = el.textContent.trim();
        const short = /^H[2-4]$/.test(el.tagName)
            || (el.tagName === "P" && text.length < SHORT_TEXT && !el.querySelector("img"));
        if (short && i < blocks.length - 1) return;
        groups.push({
            els: pending,
            items: pending.flatMap((block) => (/^(UL|OL)$/.test(block.tagName)
                ? [...block.children].filter((child) => child.tagName === "LI")
                : [block])),
        });
        pending = [];
    });
    return groups;
}

/** [top, bottom] oralig'i chiziqni o'z ichiga olgan element, bo'lmasa chiziqqa eng yaqini. */
function pickByLine(list, rectOf, line) {
    let best = null;
    let bestDistance = Infinity;
    for (const entry of list) {
        const {top, bottom} = rectOf(entry);
        if (top <= line && bottom >= line) return entry;
        const distance = Math.min(Math.abs(top - line), Math.abs(bottom - line));
        if (distance < bestDistance) {
            bestDistance = distance;
            best = entry;
        }
    }
    return best;
}

/**
 * O'qish chizig'i va fokus: ekranning ~42% balandligidagi «o'qish chizig'i» bo'yicha
 *   wrap'ga --rp (0…1, chap chiziq to'lishi), --dot-y (px, nuqta joyi) va data-reading (chiziq matn ichida bo'lsa),
 *   faol guruhning barcha bloklariga data-active (fokus rejimi), boshqa bloklarda data-block yoziladi.
 * Faol guruh — chiziq ustidagi guruh, bo'shliqqa tushsa eng yaqini; nuqta guruh ichida chiziq ro'parasidagi
 * qatorni (ro'yxat bandini) kuzatadi. React state'siz, scroll'da bir kadrda bir marta; html o'zgarsa qayta yig'iladi.
 */
export function useReaderLine(wrapRef, contentRef, enabled, html) {
    useEffect(() => {
        const wrap = wrapRef.current;
        const root = contentRef.current;
        if (!enabled || !wrap || !root) return undefined;
        const groups = readingGroups(readingBlocks(root));
        groups.forEach((group) => group.els.forEach((el) => { el.dataset.block = ""; }));
        const groupRect = (group) => ({
            top: group.els[0].getBoundingClientRect().top,
            bottom: group.els[group.els.length - 1].getBoundingClientRect().bottom,
        });
        const itemRect = (el) => el.getBoundingClientRect();
        let active = null;
        let frame = 0;

        const setActive = (next) => {
            if (next === active) return;
            active?.els.forEach((el) => { delete el.dataset.active; });
            next?.els.forEach((el) => { el.dataset.active = ""; });
            active = next;
        };

        const update = () => {
            frame = 0;
            const rect = wrap.getBoundingClientRect();
            const line = window.innerHeight * 0.42;
            const fill = rect.height ? Math.min(1, Math.max(0, (line - rect.top) / rect.height)) : 0;
            wrap.style.setProperty("--rp", fill.toFixed(4));
            if (rect.top < line && rect.bottom > line) wrap.dataset.reading = "";
            else delete wrap.dataset.reading;

            setActive(groups.length ? pickByLine(groups, groupRect, line) : null);
            const item = active && pickByLine(active.items, itemRect, line);
            if (item) {
                const box = item.getBoundingClientRect();
                wrap.style.setProperty("--dot-y", `${Math.round(box.top + Math.min(box.height / 2, 14) - rect.top)}px`);
            }
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener("scroll", onScroll, {passive: true});
        window.addEventListener("resize", onScroll);
        const observer = typeof ResizeObserver === "function" ? new ResizeObserver(onScroll) : null;
        observer?.observe(wrap);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            observer?.disconnect();
            cancelAnimationFrame(frame);
            setActive(null);
            delete wrap.dataset.reading;
        };
    }, [wrapRef, contentRef, enabled, html]);
}

// Maqola matni o'lchami: 3 pog'ona (saytning umumiy shrift sozlamasiga ko'paytiriladi)
export const TEXT_SIZES = [1, 1.12, 1.25];
const SIZE_KEY = "articleTextSize";

export function useTextSize() {
    const [size, setSize] = useState(() => {
        try {
            const value = Number(localStorage.getItem(SIZE_KEY));
            return TEXT_SIZES[value] ? value : 0;
        } catch {
            return 0;
        }
    });
    const change = (next) => {
        setSize(next);
        try {
            localStorage.setItem(SIZE_KEY, String(next));
        } catch { /* private rejim */ }
    };
    return [size, change];
}
