import React from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {IconArrowRight} from "../../ui/icons";
import {photoAt} from "../../utills/photo";
import styles from "./AllNewsLink.module.css";

/**
 * «Barcha yangiliklar» havolasi: gradient ramkali kapsula, hover/focus'da chapdan apelsin fon to'ladi va strelka ↗
 * ga buriladi; oldida berilgan yozuvlardan 3 tasining rasmi (ustma-ust, hover'da yoyiladi), count berilsa —
 * jami materiallar soni. Bosh sahifadagi yangiliklar bo'limi va maqola ostidagi «Boshqa yangiliklar».
 *   block — to'liq kenglik (telefonda kartochkalar ostida)
 */
export function AllNewsLink({to, label, items = [], count, block = false, className = ""}) {
    const {t} = useTranslation();
    const thumbs = items.map((item) => photoAt(item?.mainImage, 160)).filter(Boolean).slice(0, 3);
    return (
        <Link to={to} className={`${styles.allLink} ${className}`} data-block={block || undefined}>
            <span className={styles.allFill} aria-hidden="true"/>
            {thumbs.length > 0 && (
                <span className={styles.stack} aria-hidden="true">
                    {thumbs.map((src, i) => (
                        <img key={src} src={src} alt="" width="32" height="32" loading="lazy" decoding="async"
                             style={{"--i": i}}/>
                    ))}
                </span>
            )}
            <span className={styles.allLabel}>{label}</span>
            {count > 0 && (
                <span className={styles.allCount}>
                    <span className={styles.srOnly}>{t("BlogList.total")}: </span>
                    {count}
                </span>
            )}
            <span className={styles.allIcon} aria-hidden="true"><IconArrowRight size={16}/></span>
        </Link>
    );
}
