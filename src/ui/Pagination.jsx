import React, {useId, useLayoutEffect, useRef, useState} from "react";
import {Link, useNavigate} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {IconChevronLeft, IconChevronRight} from "./icons";
import styles from "./Pagination.module.css";

/** Ko'rsatiladigan sahifa raqamlari (0 dan boshlanadi) va "…" o'rinlari: 1 … 4 5 6 … 20 */
export function pageItems(page, pageCount, siblings = 1) {
    const items = [];
    const start = Math.max(1, page - siblings);
    const end = Math.min(pageCount - 2, page + siblings);
    items.push(0);
    if (start > 1) items.push(start === 2 ? 1 : "gap-start");
    for (let i = start; i <= end; i += 1) items.push(i);
    if (end < pageCount - 2) items.push(end === pageCount - 3 ? pageCount - 2 : "gap-end");
    if (pageCount > 1) items.push(pageCount - 1);
    return items;
}

// Shuncha sahifadan ko'p bo'lsa «… sahifaga o'tish» maydoni chiqadi
const JUMP_FROM = 8;

/**
 * Sahifalash: har bir sahifa — oddiy havola (URL'dagi ?page=N), shuning uchun orqaga/oldinga tugmalari,
 * yangi oynada ochish va qidiruv tizimlari ishlaydi. Joriy sahifa ostidagi to'q sariq «tabletka» bitta
 * element bo'lib suriladi (transform), sahifa ko'p bo'lsa — raqam kiritib o'tish maydoni.
 *   page       — joriy sahifa (0 dan)
 *   pageCount  — jami sahifalar
 *   hrefFor    — (page) => "/blogs/9-novosti?page=3"
 *   onPrefetch — (page) => void: kursor/fokus havolaga kelganda (o'sha sahifa ma'lumotini oldindan yuklash)
 */
export function Pagination({page, pageCount, hrefFor, onPrefetch, className = ""}) {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const listRef = useRef(null);
    const inputId = useId();
    const [indicator, setIndicator] = useState(null);
    const [jump, setJump] = useState("");
    const current = pageCount ? Math.min(Math.max(page, 0), pageCount - 1) : 0;

    // Tabletka joriy raqam ustiga: o'lcham va joy DOM'dan (raqamlar qatori sahifaga qarab o'zgaradi)
    useLayoutEffect(() => {
        const list = listRef.current;
        if (!list) return undefined;
        const measure = () => {
            const el = list.querySelector("[aria-current='page']");
            if (!el) return setIndicator(null);
            setIndicator({x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight});
        };
        measure();
        const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
        ro?.observe(list);
        return () => ro?.disconnect();
    }, [current, pageCount]);

    if (!pageCount || pageCount < 2) return null;

    const prefetch = (n) => () => onPrefetch?.(n);
    const onJump = (e) => {
        e.preventDefault();
        const n = Number.parseInt(jump, 10);
        if (!Number.isFinite(n)) return;
        const target = Math.min(Math.max(n, 1), pageCount) - 1;
        setJump("");
        if (target !== current) navigate(hrefFor(target));
    };

    return (
        <nav className={`${styles.nav} ${className}`} aria-label={t("Pagination.label")}>
            <ul ref={listRef} className={styles.list}>
                {indicator && (
                    <li className={styles.indicator} aria-hidden="true"
                        style={{"--x": `${indicator.x}px`, "--y": `${indicator.y}px`, "--w": `${indicator.w}px`, "--h": `${indicator.h}px`}}/>
                )}
                <li>
                    {current > 0
                        ? <Link to={hrefFor(current - 1)} className={styles.step} rel="prev"
                                onPointerEnter={prefetch(current - 1)} onFocus={prefetch(current - 1)}>
                            <IconChevronLeft size={18}/><span className={styles.stepText}>{t("Pagination.previous")}</span>
                        </Link>
                        : <span className={`${styles.step} ${styles.disabled}`} aria-hidden="true">
                            <IconChevronLeft size={18}/><span className={styles.stepText}>{t("Pagination.previous")}</span>
                        </span>}
                </li>
                {pageItems(current, pageCount).map((item) => (
                    <li key={item}>
                        {typeof item === "string"
                            ? <span className={styles.gap} aria-hidden="true">…</span>
                            : item === current
                                ? <span className={`${styles.page} ${styles.current}`} aria-current="page"
                                        aria-label={t("Pagination.page", {n: item + 1})}>{item + 1}</span>
                                : <Link to={hrefFor(item)} className={styles.page}
                                        aria-label={t("Pagination.page", {n: item + 1})}
                                        onPointerEnter={prefetch(item)} onFocus={prefetch(item)}>{item + 1}</Link>}
                    </li>
                ))}
                <li>
                    {current < pageCount - 1
                        ? <Link to={hrefFor(current + 1)} className={styles.step} rel="next"
                                onPointerEnter={prefetch(current + 1)} onFocus={prefetch(current + 1)}>
                            <span className={styles.stepText}>{t("Pagination.next")}</span><IconChevronRight size={18}/>
                        </Link>
                        : <span className={`${styles.step} ${styles.disabled}`} aria-hidden="true">
                            <span className={styles.stepText}>{t("Pagination.next")}</span><IconChevronRight size={18}/>
                        </span>}
                </li>
            </ul>

            {pageCount >= JUMP_FROM && (
                <form className={styles.jump} onSubmit={onJump}>
                    <label htmlFor={inputId}>{t("Pagination.goTo")}</label>
                    <input id={inputId} type="number" inputMode="numeric" min="1" max={pageCount} value={jump}
                           placeholder={String(current + 1)} onChange={(e) => setJump(e.target.value)}/>
                    <span className={styles.jumpOf} aria-hidden="true">/ {pageCount}</span>
                    <button type="submit" aria-label={t("Pagination.go")}><IconChevronRight size={16}/></button>
                </form>
            )}
        </nav>
    );
}
