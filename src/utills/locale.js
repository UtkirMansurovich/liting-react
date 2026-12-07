import {useEffect, useState} from "react";

/*
 * Til manzilda: /ru/…, /en/…, /uz/…, /oz/… (havola ulashilganda qabul qiluvchida ham shu til ochiladi).
 * Router'ga basename="/<til>" beriladi (App.jsx), shuning uchun komponentlardagi <Link to="/page/1"> va
 * navigate("/search…") o'zgarmaydi — prefiksni router o'zi qo'shadi.
 * Prefiksi yo'q eski manzillar (sertifikat QR kodlari: /page/74?pnfl=…) yo'qolmaydi: ensureLocaleUrl() ularni
 * cookie'dagi (yoki standart) tilga o'tkazadi, query va hash saqlanadi. index.html'dagi oldindan yuklash
 * skripti ham shu qoidani takrorlaydi.
 */

export const LANGS = ["ru", "en", "uz", "oz"];
export const DEFAULT_LANG = "ru";
const LOCALE_EVENT = "localechange";

export const isLang = (value) => LANGS.includes(value);

/** "/en/page/1" → "en"; prefiks yo'q bo'lsa null. */
export function langFromPath(pathname) {
    const seg = (pathname || "").split("/")[1];
    return isLang(seg) ? seg : null;
}

/** "/en/page/1" → "/page/1", "/en" → "/". */
export function stripLang(pathname) {
    const lang = langFromPath(pathname);
    if (!lang) return pathname || "/";
    return pathname.slice(lang.length + 1) || "/";
}

/** ("/page/1", "en") → "/en/page/1"; ("/", "en") → "/en". */
export function withLang(path, lang) {
    const rest = !path || path === "/" ? "" : path;
    return `/${lang}${rest}`;
}

function cookieLang() {
    const m = typeof document !== "undefined" ? document.cookie.match(/(?:^|;\s*)i18next=([^;]+)/) : null;
    const value = m ? decodeURIComponent(m[1]) : "";
    return isLang(value) ? value : null;
}

/** Sayt yuklanganda bir marta (i18next init'dan oldin): manzilda til bo'lmasa — qo'shiladi (history.replaceState). */
export function ensureLocaleUrl() {
    if (typeof window === "undefined") return;
    const {pathname, search, hash} = window.location;
    if (langFromPath(pathname)) return;
    const lang = cookieLang() || DEFAULT_LANG;
    window.history.replaceState(window.history.state, "", withLang(pathname, lang) + search + hash);
}

/** Til almashtirish: manzil prefiksi joyida almashadi (tarixga yangi yozuv qo'shilmaydi), sahifa, query va hash saqlanadi. */
export function switchUrlLang(lang) {
    if (!isLang(lang)) return;
    const {pathname, search, hash} = window.location;
    if (langFromPath(pathname) === lang) return;
    window.history.replaceState(null, "", withLang(stripLang(pathname), lang) + search + hash);
    window.dispatchEvent(new Event(LOCALE_EVENT));
}

/** Manzildagi joriy til; «Orqaga» bilan boshqa tilli sahifaga qaytilganda ham yangilanadi. */
export function useUrlLang() {
    const [lang, setLang] = useState(() => langFromPath(window.location.pathname) || DEFAULT_LANG);
    useEffect(() => {
        const update = () => {
            // «Orqaga» bilan prefiksi yo'q yozuvga qaytilsa (birinchi kirishdan oldingi), uni ham tilli qilamiz
            ensureLocaleUrl();
            setLang(langFromPath(window.location.pathname) || DEFAULT_LANG);
        };
        window.addEventListener("popstate", update);
        window.addEventListener(LOCALE_EVENT, update);
        return () => {
            window.removeEventListener("popstate", update);
            window.removeEventListener(LOCALE_EVENT, update);
        };
    }, []);
    return lang;
}
