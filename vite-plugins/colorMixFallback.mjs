/*
 * Eski brauzerlar uchun color-mix() zaxirasi (Vite plagini, tashqi kutubxonasiz).
 *
 * color-mix() Chrome 111, Safari 16.2, Firefox 113 dan ishlaydi; Windows 7/8 dagi Chrome 109 va eski
 * iPhone'larda u bor deklaratsiya butunlay tashlab yuboriladi (fon, chegara, soya yo'qoladi). Plagin har bir
 * shunday deklaratsiya oldiga tayyor hisoblangan rangli nusxasini qo'yadi:
 *     background: color-mix(in srgb, var(--color-bg) 80%, transparent);
 *  →  background: rgba(255, 255, 255, 0.8); background: color-mix(in srgb, var(--color-bg) 80%, transparent);
 * Yangi brauzer ikkinchisini oladi (o'zgarish yo'q, bw rejimi va JS o'zgaruvchilari ishlayveradi), eskisi
 * birinchisini. Ranglar src/styles/tokens.css dagi :root (oddiy rejim) qiymatlaridan hisoblanadi; JS yoki
 * komponent yozadigan o'zgaruvchi (--tint-c, --tile…) yoki currentColor bo'lsa — deklaratsiya o'zgarmaydi.
 * Custom property (--x: color-mix(...)) ham o'zgarmaydi: unga zaxira nusxa yordam bermaydi.
 */
import fs from "node:fs";

const MIX = "color-mix(";

/** :root { … } blokidagi o'zgaruvchilar (birinchi :root — oddiy rejim). */
export function parseTokens(css) {
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const start = clean.search(/:root\s*\{/);
    if (start < 0) return {};
    const open = clean.indexOf("{", start);
    let depth = 0;
    let end = open;
    for (; end < clean.length; end++) {
        if (clean[end] === "{") depth++;
        else if (clean[end] === "}" && --depth === 0) break;
    }
    const tokens = {};
    for (const m of clean.slice(open + 1, end).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokens[m[1]] = m[2].trim();
    return tokens;
}

/** `open` dagi "(" ga mos ")" indeksi. */
function closing(text, open) {
    let depth = 0;
    for (let i = open; i < text.length; i++) {
        if (text[i] === "(") depth++;
        else if (text[i] === ")" && --depth === 0) return i;
    }
    return -1;
}

/** Eng yuqori darajadagi vergul/bo'shliq bo'yicha bo'lish (qavs ichidagilar emas). */
function splitTop(text, sep) {
    const parts = [];
    let depth = 0;
    let last = 0;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === "(") depth++;
        else if (ch === ")") depth--;
        else if (depth === 0 && (sep === "," ? ch === "," : /\s/.test(ch))) {
            parts.push(text.slice(last, i));
            last = i + 1;
        }
    }
    parts.push(text.slice(last));
    return parts.map((p) => p.trim()).filter(Boolean);
}

/** var(--x) larni tokenlar bilan almashtiradi; noma'lum o'zgaruvchi (fallback'siz) → null. */
function resolveVars(value, tokens, depth = 0) {
    if (depth > 12) return null;
    let out = value;
    for (let i = out.lastIndexOf("var("); i >= 0; i = out.lastIndexOf("var(")) {
        const end = closing(out, i + 3);
        if (end < 0) return null;
        const [name, ...rest] = splitTop(out.slice(i + 4, end), ",");
        let replacement = tokens[name];
        if (replacement == null) replacement = rest.length ? rest.join(", ") : null;
        if (replacement == null) return null;
        const resolved = resolveVars(replacement, tokens, depth + 1);
        if (resolved == null) return null;
        out = out.slice(0, i) + resolved + out.slice(end + 1);
    }
    return out;
}

const NAMED = {transparent: [0, 0, 0, 0], white: [255, 255, 255, 1], black: [0, 0, 0, 1]};

/** Rang → [r, g, b, a] yoki null (hex, rgb/rgba, transparent/white/black). */
function parseColor(text) {
    const value = text.trim().toLowerCase();
    if (NAMED[value]) return NAMED[value];
    let m = value.match(/^#([0-9a-f]{3,8})$/);
    if (m) {
        let hex = m[1];
        if (hex.length === 3 || hex.length === 4) hex = [...hex].map((c) => c + c).join("");
        if (hex.length !== 6 && hex.length !== 8) return null;
        const n = (k) => parseInt(hex.slice(k, k + 2), 16);
        return [n(0), n(2), n(4), hex.length === 8 ? n(6) / 255 : 1];
    }
    m = value.match(/^rgba?\((.*)\)$/);
    if (m) {
        const parts = m[1].replace(/\//g, " ").split(/[\s,]+/).filter(Boolean);
        if (parts.length < 3) return null;
        const channel = (p) => (p.endsWith("%") ? parseFloat(p) * 2.55 : parseFloat(p));
        const alpha = parts[3] == null ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
        const rgba = [channel(parts[0]), channel(parts[1]), channel(parts[2]), alpha];
        return rgba.every(Number.isFinite) ? rgba : null;
    }
    return null;
}

/** color-mix(in srgb, …) argumentlari (qavs ichi, var'lar ochilgan) → [r, g, b, a] yoki null. */
function mixColors(args) {
    const [space, ...items] = splitTop(args, ",");
    if (space.replace(/\s+/g, " ") !== "in srgb" || items.length !== 2) return null;
    const parsed = items.map((item) => {
        const tokens = splitTop(item, " ");
        let pct = null;
        const rest = tokens.filter((t) => {
            if (/^-?\d*\.?\d+%$/.test(t)) {
                pct = parseFloat(t);
                return false;
            }
            return true;
        });
        return {color: parseColor(rest.join(" ")), pct};
    });
    if (parsed.some((p) => !p.color)) return null;
    let [p1, p2] = parsed.map((p) => p.pct);
    if (p1 == null && p2 == null) [p1, p2] = [50, 50];
    else if (p1 == null) p1 = 100 - p2;
    else if (p2 == null) p2 = 100 - p1;
    const sum = p1 + p2;
    if (sum <= 0) return null;
    const w1 = p1 / sum;
    const w2 = p2 / sum;
    const [c1, c2] = parsed.map((p) => p.color);
    // srgb'da oldindan ko'paytirilgan (premultiplied) alfa bilan aralashtirish — CSS Color 5 bo'yicha
    const alpha = c1[3] * w1 + c2[3] * w2;
    const rgb = [0, 1, 2].map((k) => (alpha ? (c1[k] * c1[3] * w1 + c2[k] * c2[3] * w2) / alpha : 0));
    return [...rgb, alpha * Math.min(1, sum / 100)];
}

const format = ([r, g, b, a]) => {
    const c = (v) => Math.round(Math.min(255, Math.max(0, v)));
    const alpha = Math.round(Math.min(1, Math.max(0, a)) * 1000) / 1000;
    return alpha === 1 ? `rgb(${c(r)}, ${c(g)}, ${c(b)})` : `rgba(${c(r)}, ${c(g)}, ${c(b)}, ${alpha})`;
};

/** Qiymatdagi barcha color-mix() larni tayyor rangga aylantiradi; birortasi hisoblanmasa → null. */
export function staticValue(value, tokens) {
    let out = value;
    // Ichkaridan tashqariga: eng oxirgi color-mix( ichida boshqasi bo'lmaydi
    for (let i = out.lastIndexOf(MIX); i >= 0; i = out.lastIndexOf(MIX)) {
        const end = closing(out, i + MIX.length - 1);
        if (end < 0) return null;
        const args = resolveVars(out.slice(i + MIX.length, end), tokens);
        const color = args && mixColors(args);
        if (!color) return null;
        out = out.slice(0, i) + format(color) + out.slice(end + 1);
    }
    return out;
}

/** CSS matniga zaxira deklaratsiyalarni qo'shadi. → {code, added, skipped} */
export function addColorMixFallbacks(css, tokens) {
    // Izohlar o'rni bo'shliq bilan yopiladi (indekslar saqlanadi) — izoh ichidagi matn deklaratsiya bo'lib ketmasin
    const masked = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
    const re = /(^|[;{}\s])([a-zA-Z][\w-]*)\s*:\s*([^;{}]*?color-mix\([^;{}]*?)\s*(?=;|\})/g;
    const inserts = [];
    let skipped = 0;
    for (const m of masked.matchAll(re)) {
        const start = m.index + m[1].length;
        const value = css.slice(start, start + m[0].length - m[1].length).replace(/^[a-zA-Z][\w-]*\s*:\s*/, "");
        const fallback = staticValue(value, tokens);
        if (fallback == null) {
            skipped++;
            continue;
        }
        inserts.push([start, `${m[2]}: ${fallback.replace(/\s+/g, " ").trim()}; `]);
    }
    let code = css;
    for (const [at, text] of inserts.reverse()) code = code.slice(0, at) + text + code.slice(at);
    return {code, added: inserts.length, skipped};
}

/** Vite plagini: src ichidagi barcha .css (CSS Modules ham) — dev va build'da. */
export function colorMixFallback({tokensFile}) {
    let tokens = null;
    const load = () => {
        tokens = parseTokens(fs.readFileSync(tokensFile, "utf8"));
    };
    return {
        name: "color-mix-fallback",
        enforce: "pre",
        transform(code, id) {
            const file = id.split("?")[0];
            if (!file.endsWith(".css") || file.includes("node_modules") || !code.includes(MIX)) return null;
            if (!tokens) load();
            this.addWatchFile?.(tokensFile);
            return {code: addColorMixFallbacks(code, tokens).code, map: null};
        },
        handleHotUpdate(ctx) {
            if (ctx.file.replace(/\\/g, "/").endsWith("src/styles/tokens.css")) tokens = null;
        },
    };
}
