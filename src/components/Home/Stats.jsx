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
 * variant="panel" — shisha «asboblar paneli»: 3D plitkadagi ikonka, gradientli raqam, plitkalar orasida chiziq.
 */
export function Stats({items, variant, className = ""}) {
    const ref = useRef(null);
    const inView = useInViewOnce(ref);
    const progress = useProgress(inView);

    return (
        <ul ref={ref} className={`${styles.stats} ${variant === "panel" ? styles.panel : ""} ${className}`}>
            {items.map(({icon, value, suffix = "", label}) => (
                <Reveal as="li" key={label} className={styles.stat}>
                    {icon && (
                        <span className={styles.iconTile}>
                            <img src={icon} alt="" width="48" height="48" loading="lazy" decoding="async" className={styles.icon}/>
                        </span>
                    )}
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
