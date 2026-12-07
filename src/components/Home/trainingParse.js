/*
 * «NEFTGAZ MALAKA» dastur matnlarini (/api/blog/all/57, admin paneldagi WYSIWYG HTML) tuzilmaga aylantirish.
 * Kirish — prepareHtmlCached() natijasi (base64 rasmlar allaqachon Blob URL). Tuzilma topilmasa {kind: "rich"} —
 * matn odatdagidek RichText bilan chiqadi, shuning uchun backend matni o'zgarsa ham hech narsa yo'qolmaydi.
 *   staff      — jadval: 1-katakda rasm, 2-katakda F.I.Sh., lavozim, «Тел:», «Внутренний телефон:», «Email:» (id 120);
 *   files      — jadval: raqam + tashqi havola (Google Drive), rasm yo'q (id 122);
 *   directions — mundarija jadvali (#One… havolalar) + id'li sarlavhalar ostida «Форма обучения:» kabi
 *                ma'lumotlar, «1. Mavzu» va «- band» qatorlari (id 121);
 *   empty      — jadval/rasm yo'q va matn juda qisqa (faqat sarlavha va «Учебная программа»: id 123, 125, 126).
 */

const clean = (s) => (s || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
const ROMAN = /^([IVXLC]+)\.\s*/;
const BOLD = 'b, strong, [style*="font-weight"]';

/** Element matni qatorlarga: <br>, <p>, <div> — qator chegarasi. Element o'zgartiriladi (o'zimizning nusxa). */
function linesOf(el) {
    el.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
    el.querySelectorAll("p, div").forEach((p) => p.append("\n"));
    return el.textContent.split("\n").map(clean).filter(Boolean);
}

function hostLabel(href) {
    try {
        const host = new URL(href).hostname.replace(/^www\./, "");
        if (/drive\.google\.|docs\.google\./.test(host)) return "Google Drive";
        return host;
    } catch {
        return "";
    }
}

function parseStaff(root) {
    const rows = [...root.querySelectorAll("table tr")];
    if (!rows.length) return null;
    const people = rows.map((tr) => {
        const cells = tr.querySelectorAll(":scope > td, :scope > th");
        if (cells.length < 2) return null;
        const img = cells[0].querySelector("img");
        if (!img) return null;
        const [name, ...rest] = linesOf(cells[1]);
        if (!name) return null;
        const person = {
            name,
            photo: img.getAttribute("src") || "",
            width: Number(img.getAttribute("width")) || 0,
            height: Number(img.getAttribute("height")) || 0,
            role: [],
            phones: [],
            ext: "",
            email: "",
        };
        rest.forEach((line) => {
            const m = line.match(/^([^:]{2,40}):\s*(.+)$/);
            const label = m ? m[1].toLowerCase() : "";
            if (m && /внутр|ички|ichki|intern|ext/.test(label)) person.ext = m[2];
            else if (m && /e-?mail|почт|pocht|poçt/.test(label)) person.email = m[2];
            else if (m && /тел|tel|phone/.test(label)) person.phones.push(m[2]);
            else person.role.push(line);
        });
        person.role = person.role.join(" ");
        return person;
    }).filter(Boolean);
    return people.length >= 2 && people.length >= rows.length * 0.6 ? {kind: "staff", people} : null;
}

function parseFiles(root) {
    if (root.querySelector("img")) return null;
    const rows = [...root.querySelectorAll("table tr")];
    if (rows.length < 2) return null;
    const items = rows.map((tr) => {
        const a = tr.querySelector("a[href]");
        const href = a?.getAttribute("href") || "";
        if (!/^https?:/i.test(href)) return null;
        const title = clean(a.textContent);
        return title ? {title, href, host: hostLabel(href)} : null;
    }).filter(Boolean);
    return items.length === rows.length ? {kind: "files", items} : null;
}

function parseDirections(root) {
    const toc = [...root.querySelectorAll('table a[href^="#"]')];
    if (toc.length < 2) return null;
    const titleById = new Map(toc.map((a) => [a.getAttribute("href").slice(1), clean(a.textContent)]));
    const sections = [];
    let section = null;
    let topic = null;

    [...root.children].forEach((el) => {
        if (el.matches("table, [data-rt]") || el.querySelector("table")) return;
        const text = clean(el.textContent);
        if (!text) return;

        const anchor = el.id ? el : el.querySelector("[id]");
        if (anchor && titleById.has(anchor.id)) {
            const num = (text.match(ROMAN) || [])[1] || String(sections.length + 1);
            section = {id: anchor.id, num, title: titleById.get(anchor.id) || text, meta: [], topics: [], notes: []};
            sections.push(section);
            topic = null;
            return;
        }
        if (!section) return;

        const numbered = text.match(/^(\d+)\.\s*(.*)$/);
        if (numbered) {
            const bold = clean(el.querySelector(BOLD)?.textContent);
            let title = numbered[2];
            let note = "";
            if (bold && /^\d+\./.test(bold) && text.startsWith(bold)) {
                title = bold.replace(/^\d+\.\s*/, "");
                note = clean(text.slice(bold.length));
            }
            topic = {n: numbered[1], title: title.replace(/\.$/, ""), note, items: []};
            section.topics.push(topic);
            return;
        }
        if (/^[-–—•]/.test(text)) {
            const item = clean(text.replace(/^[-–—•]\s*/, ""));
            if (item) (topic ? topic.items : section.notes).push(item);
            return;
        }
        const meta = text.match(/^([^:]{2,60}):\s*(.+)$/);
        if (meta && !section.topics.length) {
            section.meta.push({label: clean(meta[1]), value: clean(meta[2]).replace(/\.$/, "")});
            return;
        }
        (topic ? topic.items : section.notes).push(text);
    });

    return sections.length >= 2 ? {kind: "directions", sections} : null;
}

const cache = new Map();

/** prepared — prepareHtmlCached() natijasi. Natija bir xil kirish uchun bir marta hisoblanadi. */
export function parseProgram(prepared) {
    if (!prepared || typeof DOMParser === "undefined") return {kind: prepared ? "rich" : "empty"};
    if (cache.has(prepared)) return cache.get(prepared);
    const root = new DOMParser().parseFromString(`<body>${prepared}</body>`, "text/html").body;
    const hasMedia = root.querySelector("table, img, iframe");
    const result = parseStaff(root)
        || parseFiles(root)
        || parseDirections(root)
        || (!hasMedia && clean(root.textContent).length < 160 ? {kind: "empty"} : {kind: "rich"});
    cache.set(prepared, result);
    if (cache.size > 12) cache.delete(cache.keys().next().value);
    return result;
}

/** Tabdagi son: o'qituvchilar, yo'nalishlar yoki fayllar soni; bo'sh/oddiy matnda null. */
export function programCount(parsed) {
    if (parsed.kind === "staff") return parsed.people.length;
    if (parsed.kind === "files") return parsed.items.length;
    if (parsed.kind === "directions") return parsed.sections.length;
    return null;
}
