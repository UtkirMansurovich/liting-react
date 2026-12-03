// Sertifikatdagi sanalar (avval dayjs + "uz-latn" lokali bilan formatlanardi; natija aynan shunday qoladi).
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentyabr", "oktabr", "noyabr", "dekabr"];

/** "2024-03-05" mahalliy sana sifatida (UTC emas), qolganlari Date orqali — dayjs(value) bilan bir xil. */
function toDate(value) {
    if (value == null || value === "") return new Date();
    const m = typeof value === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return new Date(value);
}

const pad = (n) => String(n).padStart(2, "0");

/** "2024 yil 5 mart" (dayjs format "YYYY [yil] D MMMM"). Noto'g'ri sana — "Invalid Date" o'rniga bo'sh. */
export function formatLong(value) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()} yil ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "05.03.2024" */
export function formatShort(value) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "";
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}
