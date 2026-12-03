import React, {Children, useCallback, useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {IconArrowLeft, IconArrowRight} from "./icons";
import {useReveal} from "./motion";
import styles from "./ScrollRow.module.css";

/**
 * Gorizontal kartochkalar qatori (react-slick o'rniga): CSS scroll-snap, barmoq/trackpad bilan suriladi,
 * «‹ ›» tugmalari bir sahifa suradi. Kartochkalar DOM'da doim bor (ekran o'quvchi va Tab ularni ko'radi).
 *   label — ro'yxat nomi (aria-label)
 *   size  — "md" (desktop'da 3 ta, planshetda 2) | "sm" (4 / 3) | "lg" (2 / 1)
 *   footer — tugmalar yonidagi qo'shimcha (masalan, «Barchasi» havolasi)
 */
export function ScrollRow({label, size = "md", footer, children, className = ""}) {
    const {t} = useTranslation();
    const trackRef = useRef(null);
    const [edges, setEdges] = useState({start: true, end: true});
    // Qator butunligicha paydo bo'ladi: yon tomonga surilgan kartochkalar track ichida kesilgan, ular alohida kuzatilmaydi
    const revealRef = useReveal();

    const update = useCallback(() => {
        const el = trackRef.current;
        if (!el) return;
        const max = el.scrollWidth - el.clientWidth;
        setEdges({start: el.scrollLeft <= 2, end: el.scrollLeft >= max - 2});
    }, []);

    useEffect(() => {
        const el = trackRef.current;
        if (!el) return undefined;
        update();
        el.addEventListener("scroll", update, {passive: true});
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
        ro?.observe(el);
        return () => {
            el.removeEventListener("scroll", update);
            ro?.disconnect();
        };
    }, [update, children]);

    const scroll = (dir) => {
        const el = trackRef.current;
        if (!el) return;
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        el.scrollBy({left: dir * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth"});
    };

    const items = Children.toArray(children).filter(Boolean);
    const scrollable = !(edges.start && edges.end);

    return (
        <div ref={revealRef} className={`${styles.root} ${styles[size] || ""} ${className}`}>
            <ul ref={trackRef} className={styles.track} aria-label={label}>
                {items.map((child, index) => (
                    <li key={child.key ?? index} className={styles.item}>{child}</li>
                ))}
            </ul>
            {(scrollable || footer) && (
                <div className={styles.controls}>
                    <div className={styles.footer}>{footer}</div>
                    {scrollable && (
                        <div className={styles.buttons}>
                            <button type="button" className={styles.arrow} onClick={() => scroll(-1)} disabled={edges.start}
                                    aria-label={t("Common.prev")}>
                                <IconArrowLeft/>
                            </button>
                            <button type="button" className={styles.arrow} onClick={() => scroll(1)} disabled={edges.end}
                                    aria-label={t("Common.next")}>
                                <IconArrowRight/>
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
