import {useEffect, useMemo} from "react";
import {useLocation} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {useLang} from "./lang";
import {DEFAULT_LANG, LANGS, stripLang, withLang} from "./locale";

/*
 * Sahifa sarlavhasi va meta teglari (SEO, ijtimoiy tarmoqlar): <title>, description, canonical, og:*, robots.
 * index.html'da standart qiymatlar bor (JS ishlatmaydigan Telegram/Facebook botlari faqat shularni ko'radi);
 * Google JS'ni bajaradi va shu hook qo'ygan qiymatlarni oladi.
 *
 *   useDocumentMeta({title, description, image, noindex})
 *   title — sahifa nomi (kompaniya nomi oxiriga qo'shiladi); bo'sh bo'lsa faqat kompaniya nomi
 *   description — oddiy matn yoki HTML (teglari olib tashlanadi, ~160 belgigacha qisqartiriladi)
 */

const SITE = "https://liting.uz";
const DEFAULT_IMAGE = `${SITE}/og-image.jpg`;
const OG_LOCALE = {ru: "ru_RU", en: "en_US", uz: "uz_UZ", oz: "uz_UZ"};
// hreflang (BCP 47): uz — kirill, oz — lotin yozuvi
const HREFLANG = {ru: "ru", en: "en", uz: "uz-Cyrl", oz: "uz-Latn"};

function setMeta(attr, key, content) {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!content) {
        el?.remove();
        return;
    }
    if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
    }
    el.setAttribute("content", content);
}

function setCanonical(href) {
    let el = document.head.querySelector('link[rel="canonical"]');
    if (!el) {
        el = document.createElement("link");
        el.setAttribute("rel", "canonical");
        document.head.appendChild(el);
    }
    el.setAttribute("href", href);
}

/** Har bir til uchun <link rel="alternate" hreflang> (+ x-default): Google tillarni bitta sahifaning variantlari deb biladi. */
function setAlternates(pathname) {
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
    const path = stripLang(pathname);
    const add = (hreflang, lang) => {
        const el = document.createElement("link");
        el.setAttribute("rel", "alternate");
        el.setAttribute("hreflang", hreflang);
        el.setAttribute("href", `${SITE}${withLang(path, lang)}`);
        document.head.appendChild(el);
    };
    LANGS.forEach((lang) => add(HREFLANG[lang], lang));
    add("x-default", DEFAULT_LANG);
}

/** HTML → bitta qatorli matn, so'z chegarasida qisqartiriladi. */
export function toDescription(value, max = 160) {
    if (!value) return "";
    let text = String(value);
    if (/[<&]/.test(text) && typeof DOMParser !== "undefined") {
        // base64 rasmlar katta: matn olishdan oldin atributlarini tashlab yuboramiz
        const light = text.replace(/<img\b[^>]*>/gi, " ");
        text = new DOMParser().parseFromString(light, "text/html").body.textContent || "";
    }
    text = text.replace(/\s+/g, " ").trim();
    if (text.length <= max) return text;
    const cut = text.slice(0, max - 1);
    return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).trim()}…`;
}

export function useDocumentMeta({title, description, image, noindex = false} = {}) {
    const {t} = useTranslation();
    const lang = useLang();
    const {pathname} = useLocation(); // basename'siz: "/page/1"
    const site = t("Title");
    const fullTitle = title && title !== site ? `${title} — ${site}` : site;
    const plain = useMemo(() => toDescription(description), [description]);
    const desc = plain || `${site} — ${t("LoadingText.text")}`;

    useEffect(() => {
        const url = `${SITE}${window.location.pathname}`; // til prefiksi bilan: /en/page/1
        document.title = fullTitle;
        setMeta("name", "description", desc);
        setMeta("name", "robots", noindex ? "noindex" : "");
        setCanonical(url);
        setAlternates(window.location.pathname);
        setMeta("property", "og:title", fullTitle);
        setMeta("property", "og:description", desc);
        setMeta("property", "og:url", url);
        setMeta("property", "og:type", title ? "article" : "website");
        setMeta("property", "og:image", image || DEFAULT_IMAGE);
        // index.html'dagi o'lchamlar faqat standart og-image.jpg ga tegishli
        setMeta("property", "og:image:width", image ? "" : "1200");
        setMeta("property", "og:image:height", image ? "" : "630");
        setMeta("property", "og:locale", OG_LOCALE[lang] || "ru_RU");
    }, [fullTitle, desc, image, noindex, lang, title, pathname]);
}
