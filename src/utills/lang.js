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

const sameText = (a, b) => a.replace(/\s+/g, " ").trim().toLowerCase() === b.replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Yozuvning qisqacha matni (anons) — sarlavhani takrorlasa bo'sh qaytaradi: admin panelda ko'p yozuvlarning
 * anons_ru maydoniga sarlavhaning o'zi kiritilgan, kartochkada bir gap ikki marta chiqmasin.
 */
export function pickAnons(item, lang) {
    const anons = pick(item, "anons", lang);
    return anons && !sameText(anons, pick(item, "title", lang)) ? anons : "";
}

/** Repodagi statik ma'lumot uchun (u allaqachon yangi alifboda yozilgan) — o'zgartirmasdan tanlaydi. */
export function pickStatic(item, field, lang) {
    if (!item) return "";
    const l = normalizeLang(lang);
    return item[`${field}_${l}`] ?? item[`${field}_ru`] ?? "";
}

/** Sanalar — utills/dateParts.js (bitta joyda, tilga qarab); mavjud importlar uchun shu yerdan ham eksport. */
export {formatDate, isoDate} from "./dateParts";
