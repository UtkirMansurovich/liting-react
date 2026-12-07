import {fixUzbekWords, toNewLatin} from "./newLatin.js";

/*
 * O'qiladigan manzillar: id + nom — /page/28-o-kompanii, /blogs/9-novosti/1234-mezhdunarodnaya-konferentsiya.
 * API faqat id bo'yicha ishlaydi, shuning uchun sahifa raqamni o'qiydi (idFromParam), nom esa faqat o'qish uchun:
 * sarlavha o'zgarsa ham eski havola ishlaydi, sahifa manzilni joriy nomga almashtiradi (useCanonicalPath).
 * Nom joriy tildagi sarlavhadan, faqat lotin harflari bilan (kirill transliteratsiya qilinadi, Ö Ğ Ş Ç → o g sh ch).
 * Bu fayl React'siz va importlari .js kengaytmali — scripts/sitemap.mjs ham shu funksiyalardan foydalanadi,
 * shuning uchun sitemap'dagi manzillar sayt yasaydigan manzillar bilan harfma-harf bir xil.
 */

const LANGS = ["ru", "en", "uz", "oz"];
const MAX_SLUG = 70;

const CYRILLIC = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l",
    м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh",
    щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
    // o'zbek kirill harflari
    ў: "o", қ: "q", ғ: "g", ҳ: "h",
};
// O'zbek kirillida х — x (ruscha kh emas), ж — j
const CYRILLIC_UZ = {...CYRILLIC, х: "x", ж: "j"};
const LATIN = {ö: "o", ğ: "g", ş: "sh", ç: "ch", ı: "i", ß: "ss", æ: "ae", ø: "o", đ: "d", ł: "l"};

/** Matn → manzil qismi: kichik lotin harflari, raqamlar va «-»; 70 belgigacha (so'z chegarasida). */
export function slugify(text, lang = "ru") {
    if (!text) return "";
    const table = lang === "uz" ? CYRILLIC_UZ : CYRILLIC;
    const plain = String(text)
        .replace(/<[^>]*>/g, " ")
        .replace(/&[a-z#0-9]+;/gi, " ")
        .toLowerCase()
        .replace(/[ʼʻ'’`´]/g, "")
        .replace(/[Ѐ-ӿ]/g, (ch) => table[ch] ?? "")
        .replace(/[öğşçıßæøđł]/g, (ch) => LATIN[ch])
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    if (plain.length <= MAX_SLUG) return plain;
    const cut = plain.slice(0, MAX_SLUG + 1);
    const end = cut.lastIndexOf("-");
    return (end > MAX_SLUG * 0.5 ? cut.slice(0, end) : plain.slice(0, MAX_SLUG)).replace(/-+$/, "");
}

const isFilled = (value) => typeof value === "string" ? value.replace(/<[^>]*>|&nbsp;/g, "").trim() !== "" : value != null;
const convert = (value, lang) => (lang === "oz" ? toNewLatin(value) : fixUzbekWords(value, lang));

/** lang.js pick() bilan bir xil: `${field}_${lang}` (bo'sh bo'lsa _ru) newLatin.js orqali. */
export function textOf(item, field, lang) {
    if (!item) return "";
    const l = LANGS.includes(lang) ? lang : "ru";
    const value = item[`${field}_${l}`];
    if (isFilled(value)) return convert(value, l);
    const fallback = item[`${field}_ru`];
    return isFilled(fallback) ? convert(fallback, "ru") : "";
}

/** (28, "О компании") → "28-o-kompanii"; nom bo'sh bo'lsa faqat "28". */
export function slugId(id, text, lang) {
    const slug = slugify(text, lang);
    return slug ? `${id}-${slug}` : String(id);
}

/** Manzil qismidan id: "28-o-kompanii" → "28", "28" → "28"; raqam bilan boshlanmasa — o'zi. */
export function idFromParam(param) {
    const m = /^(\d+)(?:-|$)/.exec(param || "");
    return m ? m[1] : param;
}

/** Kategoriya (menyu elementi yoki API'dagi item.category): PAGE → /page/…, BLOGS → /blogs/…, boshqasi null. */
export function categoryPath(node, lang) {
    if (!node || node.id == null) return null;
    const part = slugId(node.id, textOf(node, "name", lang), lang);
    if (node.type === "PAGE") return `/page/${part}`;
    if (node.type === "BLOGS") return `/blogs/${part}`;
    return null;
}

/** Yangiliklar ro'yxati (turi noma'lum kategoriya obyekti yoki faqat id ham bo'ladi). */
export function blogsPath(category, lang) {
    if (category == null) return null;
    const node = typeof category === "object" ? category : {id: category};
    return `/blogs/${slugId(node.id, textOf(node, "name", lang), lang)}`;
}

/** Bitta yozuv: /blogs/<kategoriya>/<id-sarlavha>. */
export function postPath(item, lang) {
    if (!item || item.id == null) return null;
    return `${blogsPath(item.category ?? {id: item.categoryId}, lang)}/${slugId(item.id, textOf(item, "title", lang), lang)}`;
}

/** Sahifa kaliti nomsiz: "/blogs/9-novosti/12-x" → "/blogs/9/12" (faqat nom o'zgarsa — o'sha sahifa). */
export function pageKey(pathname) {
    return (pathname || "").replace(/\/(\d+)-[^/]*/g, "/$1");
}

/** "/page/28-o-kompanii" yoki "/blogs/9-…/12" → "28" / "9" (menyuda joriy bo'limni topish uchun); aks holda null. */
export function categoryIdFromPath(pathname) {
    const m = /^\/(?:page|blogs)\/([^/]+)/.exec(pathname || "");
    return m ? idFromParam(m[1]) : null;
}
