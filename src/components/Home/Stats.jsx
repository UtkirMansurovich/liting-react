import React from "react";
import styles from "./Stats.module.css";

/** Raqamlar qatori: [{icon, value, suffix, label}]. Raqam animatsiyasi — 6-bosqich (animatsiya). */
export function Stats({items, className = ""}) {
    return (
        <ul className={`${styles.stats} ${className}`}>
            {items.map(({icon, value, suffix = "", label}) => (
                <li key={label} className={styles.stat}>
                    {icon && <img src={icon} alt="" width="48" height="48" loading="lazy" className={styles.icon}/>}
                    <strong className={styles.value}>{value.toLocaleString("ru-RU")}{suffix}</strong>
                    <span className={styles.label}>{label}</span>
                </li>
            ))}
        </ul>
    );
}

/** Repodagi statik rasm yo'li: "../assets/x.jpg" → "/assets/x.jpg" (ichki sahifalarda ham to'g'ri ochilsin). */
export const assetUrl = (src) => (typeof src === "string" ? src.replace(/^(\.\.\/)+/, "/") : src);
