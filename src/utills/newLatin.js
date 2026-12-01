// O'zbek lotin yozuvini yangi (2026) alifboga o'giradi:
//   oʻ → ö, gʻ → ğ, sh → ş, ch → ç, tutuq belgisi (' ’ ‘ `) → ʼ
// HTML teglar, HTML entity'lar, URL va e-mail manzillarga tegmaydi.
// Kirill harfi bor so'zlar o'zgarmaydi (ruscha matn aralashgan bo'lsa).

const APOS = "['‘’ʻ`ʼ′]";
const SKIP = /(<[^>]*>|&[a-zA-Z]+;|&#\d+;|https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|[\w.+-]+@[\w-]+\.[\w.]+)/;
const WORD = /[A-Za-zÀ-ɏЀ-ӿ'‘’ʻ`ʼ]+/g;
const CYRILLIC = /[Ѐ-ӿ]/;

const RULES = [
  [new RegExp(`O${APOS}`, "g"), "Ö"],
  [new RegExp(`o${APOS}`, "g"), "ö"],
  [new RegExp(`G${APOS}`, "g"), "Ğ"],
  [new RegExp(`g${APOS}`, "g"), "ğ"],
  [/S[hH]/g, "Ş"],
  [/s[hH]/g, "ş"],
  [/C[hH]/g, "Ç"],
  [/c[hH]/g, "ç"],
  // so'z ichidagi tutuq belgisi: ma'lumot → maʼlumot
  [new RegExp(`(?<=[A-Za-zÀ-ɏ])${APOS}(?=[A-Za-zÀ-ɏ])`, "g"), "ʼ"],
];

// Kompaniya nomi tarjima qilinmaydi: barcha ko'rinishlari (O‘ZLITINEFTGAZ, OZLITINEFTGAZ,
// УЗЛИТИНЕФТГАЗ, Ўзлитинефтгаз, UzLITIneftegaz, O’ZLITINEFGAZ...) → ÖZLITINEFTGAZ
const COMPANY =
  /(?<![A-Za-zÀ-ɏЀ-ӿ])[OОÖЎUУ]['‘’ʻ`ʼ′]?[ZЗ][LЛ][IИ][TТ][IИ][NН][EЕ][FФ][TТ]?[EЕ]?[GГ][AА][ZЗ][ZЗ]?/giu;
// nom HTML teglar bilan bo'lingan bo'lsa: «<span>O</span>‘<span>ZLITINEFTGAZ
const COMPANY_SPLIT = new RegExp(`[OО]((?:<[^>]*>)*)${APOS}((?:<[^>]*>)*)(?=ZLITINEF)`, "g");

// Kompaniya nomining har bir tildagi to'liq shakli
export const COMPANY_FULL = {
  en: "JSC «ÖZLITINEFTGAZ»",
  ru: "АО «ÖZLITINEFTGAZ»",
  uz: "«ÖZLITINEFTGAZ» АЖ",
  oz: "«ÖZLITINEFTGAZ» AJ",
};
// lotin/kirill harflari aralash yozilgan bo'lishi mumkin (masalan lotin "A" + kirill "Ж")
const FORM = "(?:PJSC|JSC|[OО][AА][OО]|[AА][OО]|[AА][JЖ]|[AА][KК])";
const OPEN_Q = `(?:«|"|“|„|&laquo;|&quot;|&ldquo;|&bdquo;|&#171;)`;
const CLOSE_Q = `(?:»|"|”|“|&raquo;|&quot;|&rdquo;|&ldquo;|&#187;)`;
const LETTER = "A-Za-z\\u00C0-\\u024F\\u0400-\\u04FFʼ'‘’";
// Nom va shakl orasida bo'sh joy yoki inline HTML teglar bo'lishi mumkin:
//   "O‘ZLITINEFTGAZ"</font><span>&nbsp;AJ Boshqaruvi  (blok teglar — td, p, div — hisobga olinmaydi)
const INLINE_TAG = "<\\/?(?:span|font|b|strong|i|em|u|a|sup|sub)\\b[^>]*>";
const GAP = `(?:\\s|&nbsp;|${INLINE_TAG})+`;
// [AO ]["]ÖZLITINEFTGAZ["][da][ AJ(da)]
const COMPANY_PHRASE = new RegExp(
  `(?<![${LETTER}])(?:(${FORM})(${GAP}))?(?:(${OPEN_Q})(?:\\s|&nbsp;)*)?ÖZLITINEFTGAZ(?:(?:\\s|&nbsp;)*(${CLOSE_Q})([${LETTER}]*))?` +
    `(?:(${GAP})(${FORM})([${LETTER}]*))?(?![A-Za-z\\u00C0-\\u024F\\u0400-\\u04FF])`,
  "g"
);
const tagsOf = (gap) => ((gap || "").match(/<[^>]*>/g) || []).join("");

// Nom atrofidagi matn qaysi tilda ekanini aniqlaydi (maydon tili — asosiy, gap boshqa tilda bo'lsa o'shani oladi)
const contextLang = (fieldLang, around) => {
  const plain = around.replace(/<[^>]*>|&[a-zA-Z]+;|ÖZLITINEFTGAZ/g, " ");
  const cyr = (plain.match(/[Ѐ-ӿ]/g) || []).length;
  const lat = (plain.match(/[A-Za-zÀ-ɏ]/g) || []).length;
  if (!cyr && !lat) return fieldLang;
  if (cyr > lat) {
    if (/[ўқғҳЎҚҒҲ]/.test(plain)) return "uz";
    if (/[ыэщъёЫЭЩЪЁ]/.test(plain) || /(?:^|[^Ѐ-ӿ])(?:в|и|с|на|по|для|от|года|при|его|свою)(?![Ѐ-ӿ])/i.test(plain)) return "ru";
    return fieldLang === "uz" ? "uz" : "ru";
  }
  const words = plain.toLowerCase().match(/[a-zÀ-ɏ'‘’ʻʼ`]+/g) || [];
  const en = words.filter((w) => EN_WORDS.has(w)).length;
  const uz =
    words.filter((w) => UZ_WORDS.has(w)).length +
    (plain.match(/[şçöğʼ]|[oOgG]['‘’ʻ`]/g) || []).length;
  if (fieldLang === "en") return uz > en ? "oz" : "en";
  if (fieldLang === "oz") return en > uz ? "en" : "oz";
  return uz >= en && uz > 0 ? "oz" : "en";
};

export const fixCompanyName = (text, lang = "oz") => {
  if (typeof text !== "string" || !text) return text;
  const named = text
    .replace(COMPANY_SPLIT, "Ö$1$2")
    .split(SKIP)
    .map((part, i) => (i % 2 === 1 ? part : part.replace(COMPANY, "ÖZLITINEFTGAZ")))
    .join("");
  return named.replace(COMPANY_PHRASE, (m, formBefore, gapBefore, openQ, closeQ, glued, gapAfter, formAfter, formSuffix, offset, all) => {
    // shaklsiz va qo'shtirnoqsiz nom (masalan "ÖZLITINEFTGAZ ilmiy kengashi") o'zgarmaydi
    if (!formBefore && !formAfter && !(openQ && closeQ)) return m;
    // qo'shtirnoqqa yopishgan qo'shimcha ("ÖZLITINEFTGAZ"da) va keyin yana shakl kelsa — tegmaymiz
    if (glued && formAfter) return m;
    // qo'shtirnoqqa yopishgan shakl: “O‘ZLITINEFTGAZ”AJ da → shakl, qo'shimcha emas
    const gluedForm = glued && glued.match(new RegExp(`^${FORM}`));
    if (gluedForm) formAfter = gluedForm[0];
    const suffix = gluedForm ? glued.slice(gluedForm[0].length) : glued || formSuffix;
    // atrofdagi ko'rinadigan matn (HTML teglar va ularning kesilgan bo'laklari olib tashlanadi)
    const before = all.slice(Math.max(0, offset - 1500), offset).replace(/<[^>]*>/g, " ").replace(/^[^<]*>/, "");
    const after = all.slice(offset + m.length, offset + m.length + 1500).replace(/<[^>]*>/g, " ").replace(/<[^>]*$/, "");
    const l = contextLang(lang, before.slice(-120) + " " + after.slice(0, 120));
    // shakl bilan nom orasidagi HTML teglar saqlanadi (faqat matn qismi almashtiriladi)
    const full = tagsOf(gapBefore) + COMPANY_FULL[l];
    if (suffix) return /^(uz|oz)$/.test(l) ? full + suffix + tagsOf(gapAfter) : m;
    return full + tagsOf(gapAfter);
  });
};

const convertWord = (word) => {
  if (CYRILLIC.test(word)) return word;
  return RULES.reduce((w, [re, to]) => w.replace(re, to), word);
};

export const toNewLatin = (text) => {
  if (typeof text !== "string" || !text) return text;
  return fixCompanyName(text)
    .split(SKIP)
    .map((part, i) => (i % 2 === 1 ? part : part.replace(WORD, convertWord)))
    .join("");
};

// --- en / ru / uz (kirill) matnlar uchun ---
// Bu tillardagi matnlarda faqat o'zbekcha lotin so'zlar (O‘ZLITINEFTGAZ, Farg‘ona, Sho‘rtan...)
// o'giriladi; inglizcha so'zlar (research, Chief...) va kirill matn o'zgarmaydi.
// Agar maydonga tarjima o'rniga butunlay o'zbekcha lotin matn qo'yilgan bo'lsa, u to'liq o'giriladi.

const UZ_APOS_WORD = new RegExp(
  `[A-Za-zÀ-ɏ]*[oOgG]${APOS}(?![sS]\\b)[A-Za-zÀ-ɏ]+(?:${APOS}[A-Za-z]+)*`,
  "g"
);
const EN_WORDS = new Set(
  "the and of to in is for with on by was are that this from as at be has have an its which were will".split(" ")
);
const UZ_WORDS = new Set(
  "va bilan uchun ham hamda bu esa yil yilda kabi qilish ishlari asosida haqida bo‘yicha bo'yicha bo‘lib".split(" ")
);
// lotin harflarida yozilgan ruscha matn (masalan: "V g. Ufa sostoyalis ... po modernizatsii")
const RU_LATIN_WORDS = new Set("i v s po na dlya ot pri ili kak ne chto mejdu".split(" "));

const isUzbekLatin = (plain) => {
  const words = plain.toLowerCase().match(/[a-zЀ-ӿ'‘’ʻ`]+/g) || [];
  if (!words.length) return false;
  const cyr = words.filter((w) => CYRILLIC.test(w)).length;
  if (cyr > words.length / 2) return false;
  const en = words.filter((w) => EN_WORDS.has(w)).length;
  const uz = words.filter((w) => UZ_WORDS.has(w)).length;
  const ruLat = words.filter((w) => RU_LATIN_WORDS.has(w)).length;
  if (ruLat > uz) return false;
  const uzApos = (plain.match(UZ_APOS_WORD) || []).length;
  return en === 0 ? uz + uzApos > 0 : uz > en * 2;
};

export const fixUzbekWords = (text, lang = "en") => {
  if (typeof text !== "string" || !text) return text;
  const plain = text.replace(new RegExp(SKIP.source, "g"), " ");
  if (isUzbekLatin(plain)) return toNewLatin(text);
  return fixCompanyName(text, lang)
    .split(SKIP)
    .map((part, i) => (i % 2 === 1 ? part : part.replace(UZ_APOS_WORD, convertWord)))
    .join("");
};

export default toNewLatin;
