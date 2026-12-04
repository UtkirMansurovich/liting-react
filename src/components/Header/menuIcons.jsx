import React from "react";

/*
 * Mega-menu bandlari uchun minimalist ikonkalar. API'da ikonka maydoni yo'q, shuning uchun ikonka
 * bandning ruscha nomidagi kalit so'z bo'yicha tanlanadi (name_ru doim to'ldirilgan, tilga bog'liq emas).
 * Yangi kategoriya qo'shilsa va mos kalit topilmasa — umumiy «hujjat» ikonkasi chiqadi.
 * Hammasi currentColor, 24×24 viewBox, aria-hidden (ma'noni havola matni beradi).
 */
const P = {
    building: <><path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16"/><path d="M15 9h4a1 1 0 0 1 1 1v11"/><path d="M8 8h3M8 12h3M8 16h3M3 21h18"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    users: <><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/></>,
    sitemap: <><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/></>,
    shield: <><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2 2 4-4"/></>,
    pie: <><path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/></>,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></>,
    phone: <path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>,
    trend: <><path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/></>,
    compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></>,
    ruler: <><path d="m3 17 14-14 4 4-14 14z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/></>,
    atom: <><circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)"/></>,
    file: <><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></>,
    award: <><circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/></>,
    chart: <><path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/></>,
    layers: <><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></>,
    clipboard: <><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 12l2 2 4-4"/></>,
    flask: <><path d="M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7.5 15h9"/></>,
    cpu: <><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></>,
    target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></>,
    vote: <><path d="M4 14h16v7H4z"/><path d="m8 9 3 3 5-6"/></>,
    coins: <><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.7-2.7-3-6-3"/></>,
    heart: <path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 3c0 5.6-7.5 10-7.5 10"/>,
    scale: <><path d="M12 4v17M7 21h10M5 7h14"/><path d="m5 7-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/></>,
    presentation: <><rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v4M8 21l4-1 4 1M7 12l3-3 2 2 4-4"/></>,
    megaphone: <><path d="M3 10v4h4l9 5V5L7 10z"/><path d="M19 9a4 4 0 0 1 0 6"/></>,
    news: <><rect x="3" y="4" width="15" height="16" rx="1"/><path d="M18 8h3v10a2 2 0 0 1-4 0M7 8h7M7 12h7M7 16h4"/></>,
    book: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 1 2-2h13v2"/></>,
    download: <><path d="M12 4v11M7 10l5 5 5-5M4 20h16"/></>,
    cap: <><path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/></>,
};

// Tartib muhim: aniqroq kalitlar umumiylaridan oldin («скачать сертификат» → download, «сертификат» → award)
const RULES = [
    ["скачать", "download"],
    ["о нас", "building"], ["о компании", "building"],
    ["истори", "clock"],
    ["руковод", "user"],
    ["структура капитала", "pie"], ["структур", "sitemap"],
    ["коллеги", "users"], ["член", "users"], ["аффилир", "users"], ["преподават", "cap"],
    ["комплаенс", "shield"], ["безопасност", "shield"],
    ["долям", "pie"],
    ["ваканс", "briefcase"],
    ["контакт", "phone"],
    ["инвест", "trend"],
    ["проектно", "ruler"],
    ["испытательн", "flask"],
    ["шкаф", "cpu"], ["диссертац", "book"], ["методолог", "book"],
    ["научн", "atom"], ["технолог", "atom"],
    ["патент", "award"], ["образц", "award"], ["сертификат", "award"],
    ["анализ", "chart"], ["финанс", "chart"],
    ["реализован", "layers"],
    ["направлен", "compass"],
    ["аудит", "clipboard"],
    ["бизнес", "target"], ["стратег", "target"],
    ["факт", "info"],
    ["голосован", "vote"],
    ["прибыл", "coins"], ["дивиденд", "coins"], ["вознагражд", "coins"],
    ["благотвор", "heart"],
    ["соблюдай", "scale"],
    ["семинар", "presentation"],
    ["объявлен", "megaphone"],
    ["новост", "news"],
];

export function menuIconName(node) {
    const name = `${node?.name_ru || ""} ${node?.name_en || ""}`.toLowerCase();
    return RULES.find(([key]) => name.includes(key))?.[1] || "file";
}

export function MenuIcon({node, size = 18}) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            {P[menuIconName(node)]}
        </svg>
    );
}
