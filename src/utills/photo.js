import {BASE_URL_PHOTO} from "./constant";

/*
 * API rasmlari (mainImage) uchun manzillar. Saytning o'z serverida (liting.uz) /img.php rasmni kerakli kenglikka
 * kichraytirib WebP qilib beradi (public/img.php); boshqa joyda (dev server, vite preview — PHP yo'q) asl rasm.
 * PRESETS — joy bo'yicha kengliklar va sizes. index.html dagi erta preload (PHOTO_PRESETS) bilan harfma-harf bir xil
 * bo'lishi shart, aks holda LCP rasmi ikki marta yuklanadi. Kenglik public/img.php WIDTHS ro'yxatida bo'lishi kerak.
 */
export const PHOTO_PROXY = "/img.php";

export const PHOTO_PRESETS = {
    // To'liq ekran (bosh sahifa Hero)
    hero: {widths: [720, 1280, 1920], sizes: "100vw"},
    // Maqola muqovasi (matn ustuni 820px)
    cover: {widths: [480, 720, 960, 1280, 1920], sizes: "(min-width: 900px) 820px, 100vw"},
    // Katta kartochka: yangiliklar ro'yxatidagi bosh yangilik, bosh sahifadagi katta yangilik
    wide: {widths: [480, 720, 960, 1280], sizes: "(min-width: 992px) 60vw, 100vw"},
    // Oddiy kartochka (3 ustunli to'r, karusel, laboratoriya halqasi)
    card: {widths: [320, 480, 720], sizes: "(min-width: 1200px) 380px, (min-width: 576px) 50vw, 100vw"},
};

const ON_SITE = typeof window !== "undefined" && /(^|\.)liting\.uz$/.test(window.location.hostname);

/** Asl rasm (galereya, og:image) — kichraytirilmagan. */
export const photoUrl = (image) => (image?.hashId ? BASE_URL_PHOTO + image.hashId : undefined);

/** Bitta kenglikdagi nusxa: kichik rasmchalar (w=160/320) va xiralashtirilgan fonlar (w=480). */
export function photoAt(image, width) {
    if (!image?.hashId) return undefined;
    return ON_SITE ? `${PHOTO_PROXY}?id=${encodeURIComponent(image.hashId)}&w=${width}` : photoUrl(image);
}

/** <img> uchun {src, srcSet, sizes} (preset nomi bo'yicha). Saytdan tashqarida — faqat asl src. */
export function photoSources(image, preset = "card") {
    if (!image?.hashId) return {};
    if (!ON_SITE) return {src: photoUrl(image)};
    const {widths, sizes} = PHOTO_PRESETS[preset] || PHOTO_PRESETS.card;
    return {
        src: photoAt(image, widths[Math.min(1, widths.length - 1)]),
        srcSet: widths.map((w) => `${photoAt(image, w)} ${w}w`).join(", "),
        sizes,
    };
}
