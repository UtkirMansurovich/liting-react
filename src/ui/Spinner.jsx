import React from "react";
import {useTranslation} from "react-i18next";
import styles from "./Spinner.module.css";

/** Yuklanish ko'rsatkichi (oqimdagi blok, ekranni to'sib qo'ymaydi). label — ekran o'quvchi uchun matn. */
export function Spinner({label, minHeight, className = ""}) {
    const {t} = useTranslation();
    return (
        <div className={`${styles.wrap} ${className}`} style={minHeight ? {minHeight} : undefined} role="status">
            <span className={styles.spinner} aria-hidden="true"/>
            <span className={styles.label}>{label || t("Common.loading")}</span>
        </div>
    );
}
