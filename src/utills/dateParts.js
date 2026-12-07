/*
 * Saytdagi barcha sanalar shu yerda formatlanadi — har til o'z odatida:
 *   formatDate  raqamli:  ru/uz/oz «25.11.2026», en «11/25/2026»
 *   fullDate    matnli:   oz «25-noyabr 2026», uz «25-ноябр 2026», ru «25 ноября 2026», en «November 25, 2026»
 *   dateParts   kalendar varag'i (kun + qisqa oy + yil), monthLabel — oylar bo'yicha guruh sarlavhasi
 *   isoDate     <time dateTime> uchun YYYY-MM-DD (ekrandagi kun bilan bir xil — mahalliy vaqt bo'yicha)
 * ru/en oy nomlari Intl orqali; o'zbek tillari uchun o'z jadvalimiz — brauzerlar Intl'da uz-Latn/uz-Cyrl
 * oy nomlarini bilmaydi va «M09» qaytaradi. oz — yangi alifboda. Raqamli sana Intl'siz yig'iladi,
 * shunda hamma brauzerda bir xil. Sertifikat sanalari bunga kirmaydi (CertificateSearch/certificateDate.js —
 * sertifikat matni har doim o'zbek lotinida).
 */

export const MONTH_LOCALE = {ru: "ru-RU", en: "en-US"};

const UZ_MONTHS = {
    oz: {
        long: ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"],
        short: ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"],
    },
    uz: {
        long: ["Январ", "Феврал", "Март", "Апрел", "Май", "Июн", "Июл", "Август", "Сентябр", "Октябр", "Ноябр", "Декабр"],
        short: ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
    },
};

/** Oy nomi joriy tilda: style — "long" | "short"; month — 0…11. */
function monthName(date, lang, style) {
    const own = UZ_MONTHS[lang];
    if (own) return own[style][date.getMonth()];
    try {
        const text = date.toLocaleDateString(MONTH_LOCALE[lang] ?? "ru-RU", {month: style});
        return style === "short" ? text.replace(/\.$/, "") : text;
    } catch {
        return String(date.getMonth() + 1).padStart(2, "0");
    }
}

/** Date yoki null. "2020-10-29" (vaqtsiz) mahalliy kun sifatida o'qiladi — UTC deb o'qilsa, kun siljiydi. */
const toDate = (value) => {
    if (!value) return null;
    const m = typeof value === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const date = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const pad = (n) => String(n).padStart(2, "0");

/** Raqamli sana joriy til odatida: ru/uz/oz «25.11.2026», en «11/25/2026». Noto'g'ri sana → "". */
export function formatDate(value, lang) {
    const date = toDate(value);
    if (!date) return "";
    const day = pad(date.getDate()), month = pad(date.getMonth() + 1), year = date.getFullYear();
    return lang === "en" ? `${month}/${day}/${year}` : `${day}.${month}.${year}`;
}

/** <time dateTime> uchun YYYY-MM-DD; mahalliy kun (ekranda ko'rinadigan bilan bir xil). */
export function isoDate(value) {
    const date = toDate(value);
    return date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : undefined;
}

/** Kalendar varag'i uchun: {day: "25", month: "нояб", year: 2026}; noto'g'ri sana → null. */
export function dateParts(value, lang) {
    const date = toDate(value);
    if (!date) return null;
    return {day: pad(date.getDate()), month: monthName(date, lang, "short"), year: date.getFullYear()};
}

/**
 * To'liq sana matn bilan: oz «25-noyabr 2026», uz «25-ноябр 2026», ru «25 ноября 2026», en «November 25, 2026».
 * Noto'g'ri sana → "".
 */
export function fullDate(value, lang) {
    const date = toDate(value);
    if (!date) return "";
    if (UZ_MONTHS[lang]) return `${date.getDate()}-${monthName(date, lang, "long").toLowerCase()} ${date.getFullYear()}`;
    if (lang === "en") return `${monthName(date, lang, "long")} ${date.getDate()}, ${date.getFullYear()}`;
    try {
        return date.toLocaleDateString(MONTH_LOCALE[lang] ?? "ru-RU", {day: "numeric", month: "long", year: "numeric"})
            .replace(/\s*г\.$/, "");
    } catch {
        return "";
    }
}

/** Guruh kaliti: "2026-11"; sana yo'q bo'lsa null. */
export function monthKey(value) {
    const date = toDate(value);
    return date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` : null;
}

/** "2026-11" → «Ноябрь 2026» / «November 2026» (bosh harf katta). */
export function monthLabel(key, lang) {
    if (!key) return "";
    const [year, month] = key.split("-").map(Number);
    // Ba'zi tillarda Intl «ноябрь 2026 г.» beradi — oy va yilni alohida olamiz
    const text = `${monthName(new Date(year, month - 1, 1), lang, "long")} ${year}`;
    return text.charAt(0).toUpperCase() + text.slice(1);
}
