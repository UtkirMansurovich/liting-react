import React from "react";
import {useTranslation} from "react-i18next";
import styles from "./Skeleton.module.css";

/**
 * Yuklanish skeletlari: ma'lumot kelguncha kontent shaklini ko'rsatadi (Spinner o'rniga, sahifa sakramasin).
 * Shimmer faqat transform bilan; reduced motion va oq-qora rejimda harakatsiz.
 * Ekran o'quvchi uchun: o'ram role="status" + «Yuklanmoqda» matni, shakllar aria-hidden.
 */
export function Skeleton({width, height = "1em", radius, className = "", style}) {
    return (
        <span className={`${styles.bone} ${className}`} aria-hidden="true"
              style={{width, height, borderRadius: radius, ...style}}/>
    );
}

/** Card shaklidagi skelet: rasm 16:10, meta, sarlavha (2 qator), anons (3 qator). */
export function SkeletonCard({image = true}) {
    return (
        <div className={styles.card} aria-hidden="true">
            {image && <span className={`${styles.bone} ${styles.media}`}/>}
            <div className={styles.body}>
                <Skeleton width="34%" height="1.25rem" radius="var(--radius-full)"/>
                <div className={styles.lines}>
                    <Skeleton width="92%" height="1.25rem"/>
                    <Skeleton width="68%" height="1.25rem"/>
                </div>
                <div className={styles.lines}>
                    <Skeleton width="100%" height="0.8rem"/>
                    <Skeleton width="96%" height="0.8rem"/>
                    <Skeleton width="58%" height="0.8rem"/>
                </div>
            </div>
        </div>
    );
}

/** Kartochkalar to'ri skeleti (BlogList, qidiruv): Grid bilan bir xil ustunlar. */
export function SkeletonGrid({count = 6, min = "300px", label, className = ""}) {
    const {t} = useTranslation();
    return (
        <div role="status" className={className}>
            <span className={styles.srOnly}>{label || t("Common.loading")}</span>
            <ul className={styles.grid} style={{"--grid-min": min}} aria-hidden="true">
                {Array.from({length: count}, (_, i) => <li key={i}><SkeletonCard/></li>)}
            </ul>
        </div>
    );
}

/** Bosh sahifadagi ScrollRow qatori skeleti: ScrollRow «md» bilan bir xil kenglikdagi kartochkalar. */
export function SkeletonRow({count = 3, label}) {
    const {t} = useTranslation();
    return (
        <div role="status">
            <span className={styles.srOnly}>{label || t("Common.loading")}</span>
            <ul className={styles.row} aria-hidden="true">
                {Array.from({length: count}, (_, i) => <li key={i}><SkeletonCard/></li>)}
            </ul>
        </div>
    );
}

/** Maqola skeleti: muqova rasmi va matn paragraflari. coverClassName — haqiqiy muqova joylashuvi (margin). */
export function SkeletonArticle({cover = true, coverClassName = ""}) {
    const {t} = useTranslation();
    return (
        <div role="status" className={styles.article}>
            <span className={styles.srOnly}>{t("Common.loading")}</span>
            {cover && <span className={`${styles.bone} ${styles.cover} ${coverClassName}`} aria-hidden="true"/>}
            {[0, 1, 2].map((p) => (
                <div key={p} className={styles.lines} aria-hidden="true">
                    <Skeleton width="100%"/>
                    <Skeleton width="97%"/>
                    <Skeleton width="99%"/>
                    <Skeleton width={p === 1 ? "45%" : "72%"}/>
                </div>
            ))}
        </div>
    );
}
