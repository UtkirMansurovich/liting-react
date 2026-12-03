import React from "react";
import {useReveal} from "./motion";
import styles from "./SectionHeading.module.css";

/**
 * Bo'lim sarlavhasi: ixtiyoriy kichik yorliq (eyebrow), sarlavha, lead matn va o'ng tomonda amal (action).
 * Sahifada faqat bitta h1 bo'lishi uchun darajani `as` bilan aniq bering (standart — h2).
 * Ekranga kirganda yumshoq paydo bo'ladi (useReveal).
 */
export function SectionHeading({eyebrow, title, lead, as: Tag = "h2", align = "start", action, className = ""}) {
    const ref = useReveal();
    return (
        <header ref={ref} className={`${styles.heading} ${align === "center" ? styles.center : ""} ${className}`}>
            <div className={styles.text}>
                {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
                <Tag className={`${styles.title} ${Tag === "h1" ? styles.h1 : ""}`}>{title}</Tag>
                {lead && <p className={styles.lead}>{lead}</p>}
            </div>
            {action && <div className={styles.action}>{action}</div>}
        </header>
    );
}
