import {useContext} from "react";
import {useTranslation} from "react-i18next";
import {AppContext} from "../context";
import {fixUzbekWords, toNewLatin} from "./newLatin";

/*
 * Tilga qarab maydon tanlash — sahifalardagi `getCookie.i18next === "en" ? … : …` zanjirlari o'rniga.
 *
 *   const lang = useLang();
 *   pick(blog, "title", lang)        // API obyekti: title_<lang>, newLatin.js orqali o'tadi
 *   pickStatic(item, "name", lang)   // repodagi statik ma'lumot (SliderData.js va h.k.) — o'zgartirilmaydi
 */

export const LANGS = ["ru", "en", "uz", "oz"];

export const normalizeLang = (lang) => (LANGS.includes(lang) ? lang : "ru");

/** Joriy til: i18next cookie'si (context), bo'lmasa i18next'ning o'zi. */
export function useLang() {
    const {getCookie} = useContext(AppContext);
    const {i18n} = useTranslation();
    return normalizeLang(getCookie?.i18next || i18n.resolvedLanguage);
}

const convert = (value, lang) => (lang === "oz" ? toNewLatin(value) : fixUzbekWords(value, lang));

const isFilled = (value) => typeof value === "string" ? value.replace(/<[^>]*>|&nbsp;/g, "").trim() !== "" : value != null;

/**
 * API obyektidan `${field}_${lang}` ni oladi va newLatin.js orqali o'tkazadi
 * (_oz → toNewLatin, _en/_ru/_uz → fixUzbekWords(…, lang)). Maydon bo'sh bo'lsa — ruscha matn.
 */
export function pick(item, field, lang) {
    if (!item) return "";
    const l = normalizeLang(lang);
    const value = item[`${field}_${l}`];
    if (isFilled(value)) return convert(value, l);
    const fallback = item[`${field}_ru`];
    return isFilled(fallback) ? convert(fallback, "ru") : "";
}

/** Repodagi statik ma'lumot uchun (u allaqachon yangi alifboda yozilgan) — o'zgartirmasdan tanlaydi. */
export function pickStatic(item, field, lang) {
    if (!item) return "";
    const l = normalizeLang(lang);
    return item[`${field}_${l}`] ?? item[`${field}_ru`] ?? "";
}

/** Sana: 03.12.2026 (avvalgi sahifalardagi kabi barcha tillarda bir xil ko'rinish). */
export function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("ru-RU", {day: "2-digit", month: "2-digit", year: "numeric"});
}

/** <time dateTime> uchun YYYY-MM-DD. */
export function isoDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
}
