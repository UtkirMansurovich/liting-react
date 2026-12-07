import {findMenuPath, menuHref, menuLabel} from "../Header/menu";
import {blogsPath} from "../../utills/slug";

/**
 * Kategoriya uchun breadcrumbs: «Bosh sahifa» / ota-guruhlar / kategoriya.
 * Menyu hali yuklanmagan bo'lsa — faqat fallbackName (API'dagi kategoriya nomi).
 *   linkLast — kategoriyaning o'zi ham havola bo'lsin (maqola sahifasida)
 */
export function categoryCrumbs({navParent, categoryId, lang, homeLabel, fallbackName, linkLast = false}) {
    const crumbs = [{label: homeLabel, to: "/"}];
    const path = findMenuPath(navParent, categoryId);
    if (path.length) {
        path.forEach((node, index) => {
            const isLast = index === path.length - 1;
            const label = menuLabel(node, lang);
            if (!label) return;
            crumbs.push({label, to: !isLast || linkLast ? menuHref(node, lang) : undefined});
        });
    } else if (fallbackName) {
        crumbs.push({label: fallbackName, to: linkLast ? blogsPath(categoryId, lang) : undefined});
    }
    return crumbs;
}

/** Kategoriya nomi: avval API obyektidagi, bo'lmasa menyudagi. */
export function categoryName({navParent, categoryId, lang, fromApi}) {
    if (fromApi) return fromApi;
    const path = findMenuPath(navParent, categoryId);
    return path.length ? menuLabel(path[path.length - 1], lang) : "";
}
