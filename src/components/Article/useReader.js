import {useEffect, useState} from "react";

/** Matnning «o'qish bloklari»: abzats, ro'yxat bandi, iqtibos, sarlavha, jadval (ichma-ich bo'lsa — eng tashqisi). */
const BLOCK = "p, li, blockquote, h2, h3, h4, table";

export function readingBlocks(root) {
    if (!root) return [];
    return [...root.querySelectorAll(BLOCK)].filter((el) =>
        !el.parentElement?.closest(BLOCK) && (el.textContent.trim() || el.querySelector("img")));
}

// Kompaniya nomi shakli bilan (fixCompanyName natijasi): АО «…», JSC «…», «…» AJ, «…» АЖ
const BRAND = /(?:(?:АО|JSC)\s+)?«ÖZLITINEFTGAZ»(?:\s+(?:AJ|АЖ)(?![\p{L}]))?/gu;

/** Matndagi kompaniya nomini <span data-brand> ga o'raydi (havola, kod ichida emas). Qayta chaqirilsa takrorlamaydi. */
export function markBrand(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => (node.nodeValue.includes("ÖZLITINEFTGAZ")
            && !node.parentElement?.closest("a, script, style, code, pre, [data-brand]")
            ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
        const text = node.nodeValue;
        BRAND.lastIndex = 0;
        if (!BRAND.test(text)) return;
        BRAND.lastIndex = 0;
        const fragment = document.createDocumentFragment();
        let last = 0;
        text.replace(BRAND, (match, offset) => {
            if (offset > last) fragment.append(text.slice(last, offset));
            const span = document.createElement("span");
            span.dataset.brand = "";
            span.textContent = match;
            fragment.append(span);
            last = offset + match.length;
            return match;
        });
        if (last < text.length) fragment.append(text.slice(last));
        node.replaceWith(fragment);
    });
}

/**
 * O'qish chizig'i va fokus: ekranning ~42% balandligidagi «o'qish chizig'i» bo'yicha
 *   wrap'ga --rp (0…1, chap chiziq to'lishi), --dot-y (px, o'qilayotgan blok markazi) va data-reading
 *   (chiziq matn ichida bo'lsa), o'qilayotgan blokka data-active yoziladi; boshqa bloklarda data-block.
 * React state'siz, scroll'da bir kadrda bir marta. html o'zgarsa bloklar qayta yig'iladi.
 */
export function useReaderLine(wrapRef, contentRef, enabled, html) {
    useEffect(() => {
        const wrap = wrapRef.current;
        const root = contentRef.current;
        if (!enabled || !wrap || !root) return undefined;
        const blocks = readingBlocks(root);
        blocks.forEach((el) => { el.dataset.block = ""; });
        let active = null;
        let frame = 0;

        const update = () => {
            frame = 0;
            const rect = wrap.getBoundingClientRect();
            const line = window.innerHeight * 0.42;
            const fill = rect.height ? Math.min(1, Math.max(0, (line - rect.top) / rect.height)) : 0;
            wrap.style.setProperty("--rp", fill.toFixed(4));
            if (rect.top < line && rect.bottom > line) wrap.dataset.reading = "";
            else delete wrap.dataset.reading;

            let next = null;
            for (const el of blocks) {
                if (el.getBoundingClientRect().top <= line) next = el;
                else break;
            }
            if (next !== active) {
                if (active) delete active.dataset.active;
                if (next) next.dataset.active = "";
                active = next;
            }
            if (active) {
                const box = active.getBoundingClientRect();
                wrap.style.setProperty("--dot-y", `${Math.round(box.top + Math.min(box.height / 2, 14) - rect.top)}px`);
            }
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener("scroll", onScroll, {passive: true});
        window.addEventListener("resize", onScroll);
        const observer = typeof ResizeObserver === "function" ? new ResizeObserver(onScroll) : null;
        observer?.observe(wrap);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            observer?.disconnect();
            cancelAnimationFrame(frame);
            if (active) delete active.dataset.active;
            delete wrap.dataset.reading;
        };
    }, [wrapRef, contentRef, enabled, html]);
}

// Maqola matni o'lchami: 3 pog'ona (saytning umumiy shrift sozlamasiga ko'paytiriladi)
export const TEXT_SIZES = [1, 1.12, 1.25];
const SIZE_KEY = "articleTextSize";

export function useTextSize() {
    const [size, setSize] = useState(() => {
        try {
            const value = Number(localStorage.getItem(SIZE_KEY));
            return TEXT_SIZES[value] ? value : 0;
        } catch {
            return 0;
        }
    });
    const change = (next) => {
        setSize(next);
        try {
            localStorage.setItem(SIZE_KEY, String(next));
        } catch { /* private rejim */ }
    };
    return [size, change];
}
