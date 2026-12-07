import i18next from "i18next";
import {toNewLatin, fixUzbekWords} from "../../utills/newLatin";
import {categoryIdFromPath, categoryPath} from "../../utills/slug";

// Bosh sahifadagi bloklarda ko'rsatiladigan kategoriyalar (57 NEFTGAZ MALAKA, 58 Hamkor) — menyuda emas.
const HIDDEN_IDS = new Set([57, 58]);

/**
 * Menyu elementining manzili (id + joriy tildagi nom, utills/slug.js): PAGE → /page/28-o-kompanii,
 * BLOGS → /blogs/9-novosti, PARENT → null (faqat guruh). lang berilmasa — i18next'ning joriy tili.
 */
export function menuHref(node, lang = i18next.resolvedLanguage) {
    return categoryPath(node, lang);
}

/** Menyu nomi joriy tilda; backend matni har doim newLatin.js orqali o'tadi. */
export function menuLabel(node, lang) {
    let label;
    if (lang === "en") label = fixUzbekWords(node?.name_en, "en");
    else if (lang === "uz") label = fixUzbekWords(node?.name_uz, "uz");
    else if (lang === "oz") label = toNewLatin(node?.name_oz);
    else label = fixUzbekWords(node?.name_ru, "ru");
    return (label || fixUzbekWords(node?.name_ru, "ru") || "").trim();
}

/**
 * API daraxtini menyu uchun tozalaydi: bo'sh elementlar va yashirin kategoriyalar olib tashlanadi,
 * havolasi ham, ko'rinadigan bolasi ham yo'q PARENT (masalan, id 66) yashiriladi.
 * Asl navParent o'zgartirilmaydi.
 */
export function prepareMenu(nodes) {
    if (!Array.isArray(nodes)) return [];
    return nodes
        .filter((node) => node && !HIDDEN_IDS.has(node.id))
        .map((node) => ({...node, children: prepareMenu(node.children)}))
        .filter((node) => menuHref(node) || node.children.length > 0);
}

/**
 * API menyu daraxtida id bo'yicha element va uning ota-onalari: [ildiz, …, element] yoki [].
 * Ichki sahifalardagi breadcrumbs uchun (yashirin kategoriyalar ham topiladi — asl daraxt ishlatiladi).
 */
export function findMenuPath(nodes, id) {
    if (!Array.isArray(nodes) || id == null) return [];
    const target = String(id);
    for (const node of nodes) {
        if (!node) continue;
        if (String(node.id) === target) return [node];
        const rest = findMenuPath(node.children, id);
        if (rest.length) return [node, ...rest];
    }
    return [];
}

function containsId(node, id) {
    if (node.type !== "PARENT" && String(node.id) === id) return true;
    return (node.children || []).some((child) => containsId(child, id));
}

/**
 * Joriy sahifa shu element yoki uning ichidagi biror element bo'lsa true (accordion'ni ochiq boshlash uchun).
 * Manzildagi nom tilga qarab o'zgaradi, shuning uchun id bo'yicha solishtiriladi (/blogs/9-…/12 → 9).
 */
export function containsPath(node, pathname) {
    const id = categoryIdFromPath(pathname);
    return id != null && containsId(node, id);
}
