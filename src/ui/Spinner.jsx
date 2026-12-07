import React from "react";
import {useTranslation} from "react-i18next";
import styles from "./Spinner.module.css";

/**
 * Kichik yuklanish ko'rsatkichi (oqimdagi blok, ekranni to'sib qo'ymaydi): 3D «giroskop» — turli o'qlarda
 * aylanadigan ikki halqa va yorug' yadro, ostida yozuv; 8 soniyadan keyin «internet sekin» (CSS kechikishi).
 * Sertifikat qidiruvi va oynasi, O'quv markazi dasturlari. label — yozuv (berilmasa «Yuklanmoqda…»).
 */
export function Spinner({label, minHeight, tone, className = ""}) {
    const {t} = useTranslation();
    return (
        <div className={`${styles.wrap} ${className}`} style={minHeight ? {minHeight} : undefined} role="status"
             data-tone={tone}>
            <span className={styles.spinner} aria-hidden="true">
                <span className={styles.ring}/>
                <span className={`${styles.ring} ${styles.ringB}`}/>
                <span className={styles.core}/>
            </span>
            <span className={styles.label}>{label || t("Common.loading")}</span>
            <span className={styles.slow} aria-hidden="true">{t("Common.slow")}</span>
        </div>
    );
}
