import React from "react";
import {useTranslation} from "react-i18next";

/*
 * Brend yuklanish ko'rsatkichi: 3D aylanadigan logo tangasi (tomchi + UNG, ostida «ÖZLITINEFTGAZ»), atrofida
 * ikki qiyshiq orbitada yuruvchi nuqtalar; 8 soniyadan keyin «internet sekin» yozuvi chiqadi (CSS kechikishi).
 * CSS index.html'da (.app-boot / .boot-*) — sayt JS'i kelguncha ham o'sha ko'rinish, keyin React ham shu
 * klasslarni ishlatadi, animatsiya uzilmaydi. Harakat kamaytirilganda va oq-qora rejimda — harakatsiz.
 */

// Tarjimalar yuklanmasdan oldin (index.jsx Boot) — index.html'dagi skript bilan bir xil matnlar
export const BOOT_TEXT = {
    ru: ["Загрузка…", "Интернет медленный — загрузка продолжается…"],
    en: ["Loading…", "Slow connection — still loading…"],
    uz: ["Юкланмоқда…", "Интернет секин — юкланиш давом этмоқда…"],
    oz: ["Yuklanmoqda…", "Internet sekin — yuklaniş davom etmoqda…"],
};

/**
 *   label/slow — yozuvlar (berilmasa — tarjima; i18n'dan oldin BOOT_TEXT bilan beriladi)
 *   tone="dark" — to'q fon ustida; size="sm" — kichikroq (bo'lim ichida)
 *   page — sahifa o'rnida (.app-boot: ekran balandligi, footer siljimaydi); aks holda oqimdagi blok
 *   showLabel — yozuv ko'rinadigan (aks holda faqat ekran o'quvchi uchun)
 */
export function BrandMark({label, slow, tone, size, showLabel = false}) {
    return (
        <div className="boot" data-tone={tone} data-size={size}>
            <div className="boot-stage" aria-hidden="true">
                <span className="boot-orbit"><i/></span>
                <span className="boot-orbit boot-orbit-b"><i/></span>
                <span className="boot-coin"><span className="boot-face"/></span>
            </div>
            <span className="boot-name" aria-hidden="true">ÖZLITINEFTGAZ</span>
            <span className={showLabel ? "boot-label" : "boot-sr"}>{label}</span>
            {slow && <p className="boot-slow" aria-hidden="true">{slow}</p>}
        </div>
    );
}

/** Tarjimalar bilan: sahifa (page) yoki bo'lim ichidagi brend ko'rsatkichi. minHeight — bo'lim balandligi. */
export function BrandLoader({label, tone, size, page = false, showLabel = false, minHeight, className = ""}) {
    const {t} = useTranslation();
    const mark = <BrandMark label={label || t("Common.loading")} slow={t("Common.slow")} tone={tone} size={size}
                            showLabel={showLabel}/>;
    if (page) return <div className={`app-boot ${className}`} role="status">{mark}</div>;
    return (
        <div className={className} role="status"
             style={{display: "grid", placeItems: "center", minHeight, padding: "var(--space-8) 0"}}>
            {mark}
        </div>
    );
}
