import React from "react";
import {Link} from "react-router-dom";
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

/**
 * Sahifalash: har bir sahifa — oddiy havola (URL'dagi ?page=N), shuning uchun orqaga/oldinga tugmalari,
 * yangi oynada ochish va qidiruv tizimlari ishlaydi.
 *   page      — joriy sahifa (0 dan)
 *   pageCount — jami sahifalar
 *   hrefFor   — (page) => "/blogs/9?page=3"
 */
export function Pagination({page, pageCount, hrefFor, className = ""}) {
    const {t} = useTranslation();
    if (!pageCount || pageCount < 2) return null;
    const current = Math.min(Math.max(page, 0), pageCount - 1);

    return (
        <nav className={`${styles.nav} ${className}`} aria-label={t("Pagination.label")}>
            <ul className={styles.list}>
                <li className={styles.edge}>
                    {current > 0
                        ? <Link to={hrefFor(current - 1)} className={styles.step} rel="prev">
                            <IconChevronLeft size={18}/><span className={styles.stepText}>{t("Pagination.previous")}</span>
                        </Link>
                        : <span className={`${styles.step} ${styles.disabled}`} aria-hidden="true">
                            <IconChevronLeft size={18}/><span className={styles.stepText}>{t("Pagination.previous")}</span>
                        </span>}
                </li>
                {pageItems(current, pageCount).map((item) => (
                    <li key={item} className={typeof item === "string" ? styles.gapItem : undefined}>
                        {typeof item === "string"
                            ? <span className={styles.gap} aria-hidden="true">…</span>
                            : item === current
                                ? <span className={`${styles.page} ${styles.current}`} aria-current="page"
                                        aria-label={t("Pagination.page", {n: item + 1})}>{item + 1}</span>
                                : <Link to={hrefFor(item)} className={styles.page}
                                        aria-label={t("Pagination.page", {n: item + 1})}>{item + 1}</Link>}
                    </li>
                ))}
                <li className={styles.edge}>
                    {current < pageCount - 1
                        ? <Link to={hrefFor(current + 1)} className={styles.step} rel="next">
                            <span className={styles.stepText}>{t("Pagination.next")}</span><IconChevronRight size={18}/>
                        </Link>
                        : <span className={`${styles.step} ${styles.disabled}`} aria-hidden="true">
                            <span className={styles.stepText}>{t("Pagination.next")}</span><IconChevronRight size={18}/>
                        </span>}
                </li>
            </ul>
        </nav>
    );
}
