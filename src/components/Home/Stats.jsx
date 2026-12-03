import React, {useRef} from "react";
import {Reveal} from "../../ui";
import {useInViewOnce, useProgress} from "../../ui/motion";
import styles from "./Stats.module.css";

const format = (n) => n.toLocaleString("ru-RU");

/**
 * Raqamlar qatori: [{icon, value, suffix, label}]. Qator ekranga kirganda raqamlar 0 dan sanaladi
 * (--duration-count; reduced motion / oq-qora rejimda darhol yakuniy qiymat).
 * Kenglik sakramasin: yakuniy qiymat ko'rinmas holda joyni band qiladi, sanoq uning ustida turadi.
 * Ekran o'quvchi faqat yakuniy qiymatni o'qiydi (sanoq aria-hidden).
 */
export function Stats({items, className = ""}) {
    const ref = useRef(null);
    const inView = useInViewOnce(ref);
    const progress = useProgress(inView);

    return (
        <ul ref={ref} className={`${styles.stats} ${className}`}>
            {items.map(({icon, value, suffix = "", label}) => (
                <Reveal as="li" key={label} className={styles.stat}>
                    {icon && <img src={icon} alt="" width="48" height="48" loading="lazy" decoding="async" className={styles.icon}/>}
                    <strong className={styles.value}>
                        <span className={styles.ghost} aria-hidden="true">{format(value)}{suffix}</span>
                        <span className={styles.count} aria-hidden="true">{format(Math.round(value * progress))}{suffix}</span>
                        <span className={styles.srOnly}>{format(value)}{suffix}</span>
                    </strong>
                    <span className={styles.label}>{label}</span>
                </Reveal>
            ))}
        </ul>
    );
}

/** Repodagi statik rasm yo'li: "../assets/x.jpg" → "/assets/x.jpg" (ichki sahifalarda ham to'g'ri ochilsin). */
export const assetUrl = (src) => (typeof src === "string" ? src.replace(/^(\.\.\/)+/, "/") : src);
